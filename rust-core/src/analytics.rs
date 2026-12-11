use crate::categories::category_group;
use crate::payday::{compute_payday_window_core, CivilDate};
use crate::types::{DailyPoint, GroupSpent, Workspace, WorkspaceAnalytics};
use std::collections::BTreeMap;

fn round1(v: f64) -> f64 {
    (v * 10.0).round() / 10.0
}

pub fn compute_workspace_analytics_core(ws: &Workspace, today_iso: &str) -> WorkspaceAnalytics {
    let cycle = compute_payday_window_core(ws.settings.payday_day, today_iso);

    let mut wallet_balances: BTreeMap<String, i64> = BTreeMap::new();
    for w in &ws.wallets {
        wallet_balances.insert(w.id.clone(), w.initial_balance);
    }

    let mut cycle_income: i64 = 0;
    let mut cycle_expense: i64 = 0;
    let mut cycle_saved: i64 = 0;
    let mut cat_spent: BTreeMap<String, i64> = BTreeMap::new();
    let mut group_spent = GroupSpent {
        needs: 0,
        wants: 0,
        debt: 0,
        savings: 0,
    };
    let mut daily_spend_map: BTreeMap<String, i64> = BTreeMap::new();

    for tx in &ws.transactions {
        let amt = tx.amount.max(0);
        match tx.tx_type.as_str() {
            "income" => {
                if let Some(bal) = wallet_balances.get_mut(&tx.wallet_id) {
                    *bal = bal.saturating_add(amt);
                }
            }
            "expense" => {
                if let Some(bal) = wallet_balances.get_mut(&tx.wallet_id) {
                    *bal = bal.saturating_sub(amt);
                }
            }
            "transfer" => {
                if let Some(bal) = wallet_balances.get_mut(&tx.wallet_id) {
                    *bal = bal.saturating_sub(amt);
                }
                if let Some(to_id) = &tx.to_wallet_id {
                    if let Some(bal) = wallet_balances.get_mut(to_id) {
                        *bal = bal.saturating_add(amt);
                    }
                }
            }
            _ => {}
        }

        if tx.date.as_str() >= cycle.start_iso.as_str() && tx.date.as_str() < cycle.end_iso.as_str()
        {
            match tx.tx_type.as_str() {
                "income" => {
                    cycle_income = cycle_income.saturating_add(amt);
                }
                "expense" => {
                    cycle_expense = cycle_expense.saturating_add(amt);
                    let cat_entry = cat_spent.entry(tx.category_id.clone()).or_insert(0);
                    *cat_entry = cat_entry.saturating_add(amt);
                    match category_group(&tx.category_id) {
                        "needs" => group_spent.needs = group_spent.needs.saturating_add(amt),
                        "wants" => group_spent.wants = group_spent.wants.saturating_add(amt),
                        "debt" => group_spent.debt = group_spent.debt.saturating_add(amt),
                        "savings" => group_spent.savings = group_spent.savings.saturating_add(amt),
                        _ => group_spent.needs = group_spent.needs.saturating_add(amt),
                    }
                    let day_entry = daily_spend_map.entry(tx.date.clone()).or_insert(0);
                    *day_entry = day_entry.saturating_add(amt);
                }
                "transfer" if tx.category_id == "tabungan" => {
                    cycle_saved = cycle_saved.saturating_add(amt);
                    group_spent.savings = group_spent.savings.saturating_add(amt);
                }
                _ => {}
            }
        }
    }

    let total_liquid_balance: i64 = wallet_balances
        .values()
        .copied()
        .fold(0i64, i64::saturating_add);
    let base_income = ws.settings.monthly_income.max(0);
    let effective_income = base_income.max(cycle_income);

    let mut unpaid_bills_total: i64 = 0;
    let mut monthly_debt_bills: i64 = group_spent.debt;
    for bill in &ws.bills {
        let amt = bill.amount.max(0);
        if bill.paid_cycle != cycle.cycle_key {
            unpaid_bills_total = unpaid_bills_total.saturating_add(amt);
            if bill.is_debt {
                monthly_debt_bills = monthly_debt_bills.saturating_add(amt);
            }
        }
    }

    let total_budget_limit: i64 = ws
        .budgets
        .iter()
        .map(|b| b.limit.max(0))
        .fold(0i64, i64::saturating_add);
    let safety_buffer = ws.settings.safety_buffer.clamp(0, 1_000_000_000_000);

    let liquid_pool = total_liquid_balance
        .saturating_sub(safety_buffer)
        .saturating_sub(unpaid_bills_total);
    let budget_pool = effective_income
        .saturating_sub(safety_buffer)
        .max(total_budget_limit)
        .saturating_sub(cycle_expense)
        .saturating_sub(unpaid_bills_total);
    let spendable_pool = liquid_pool.min(budget_pool).max(0);
    let safe_daily = (spendable_pool / cycle.days_remaining.max(1)).max(0);

    let net_surplus = effective_income
        .saturating_sub(cycle_expense)
        .saturating_sub(unpaid_bills_total)
        .max(0);
    let savings_rate = if effective_income > 0 {
        let raw = ((cycle_saved as f64 + net_surplus as f64 * 0.25) / effective_income as f64)
            * 100.0;
        round1(raw.clamp(0.0, 95.0))
    } else {
        0.0
    };
    let dsr_pct = if effective_income > 0 {
        round1((monthly_debt_bills as f64 / effective_income as f64) * 100.0)
    } else {
        0.0
    };

    let today = CivilDate::parse_iso(today_iso).unwrap_or(CivilDate {
        year: 2026,
        month: 12,
        day: 10,
    });
    let mut trend_14d = Vec::with_capacity(14);
    for offset in (0..14).rev() {
        let d = today.add_days(-offset);
        let iso = d.to_iso();
        let amount = daily_spend_map.get(&iso).copied().unwrap_or(0);
        trend_14d.push(DailyPoint {
            date: iso,
            label: d.short_label(),
            amount,
        });
    }

    WorkspaceAnalytics {
        cycle,
        wallet_balances,
        total_liquid_balance,
        effective_income,
        cycle_income,
        cycle_expense,
        cycle_saved,
        cat_spent,
        group_spent,
        daily_spend_map,
        trend_14d,
        unpaid_bills_total,
        monthly_debt_bills,
        total_budget_limit,
        spendable_pool,
        safe_daily,
        savings_rate,
        dsr_pct,
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::types::{Bill, BudgetItem, Transaction, Wallet, WorkspaceSettings};

    fn fixture_workspace() -> Workspace {
        Workspace {
            settings: WorkspaceSettings {
                monthly_income: 8_500_000,
                payday_day: 25,
                safety_buffer: 500_000,
            },
            wallets: vec![
                Wallet {
                    id: "w-bca".into(),
                    name: "BCA".into(),
                    wallet_type: "Bank".into(),
                    initial_balance: 5_000_000,
                    aliases: vec![],
                },
                Wallet {
                    id: "w-save".into(),
                    name: "SeaBank".into(),
                    wallet_type: "Tabungan".into(),
                    initial_balance: 2_000_000,
                    aliases: vec![],
                },
            ],
            budgets: vec![BudgetItem {
                category_id: "makan".into(),
                limit: 1_800_000,
            }],
            transactions: vec![
                Transaction {
                    id: "t1".into(),
                    date: "2026-12-01".into(),
                    tx_type: "expense".into(),
                    title: "Makan".into(),
                    category_id: "makan".into(),
                    wallet_id: "w-bca".into(),
                    to_wallet_id: None,
                    amount: 500_000,
                },
                Transaction {
                    id: "t2".into(),
                    date: "2026-12-02".into(),
                    tx_type: "transfer".into(),
                    title: "Auto-Save".into(),
                    category_id: "tabungan".into(),
                    wallet_id: "w-bca".into(),
                    to_wallet_id: Some("w-save".into()),
                    amount: 1_000_000,
                },
            ],
            bills: vec![
                Bill {
                    id: "b1".into(),
                    name: "PayLater".into(),
                    amount: 3_000_000,
                    due_day: 15,
                    category_id: "cicilan".into(),
                    wallet_id: "w-bca".into(),
                    is_debt: true,
                    paid_cycle: "".into(),
                },
                Bill {
                    id: "b2".into(),
                    name: "WiFi Lunas".into(),
                    amount: 300_000,
                    due_day: 5,
                    category_id: "hunian".into(),
                    wallet_id: "w-bca".into(),
                    is_debt: false,
                    paid_cycle: "2026-11".into(),
                },
            ],
            goals: vec![],
        }
    }

    #[test]
    fn transfer_not_expense_and_paid_bill_excluded() {
        let a = compute_workspace_analytics_core(&fixture_workspace(), "2026-12-10");
        assert_eq!(a.cycle.cycle_key, "2026-11");
        assert_eq!(a.cycle_expense, 500_000);
        assert_eq!(a.cycle_saved, 1_000_000);
        assert_eq!(a.wallet_balances["w-bca"], 3_500_000);
        assert_eq!(a.wallet_balances["w-save"], 3_000_000);
        assert_eq!(a.unpaid_bills_total, 3_000_000);
        assert!(a.dsr_pct > 30.0);
        assert_eq!(a.trend_14d.len(), 14);
        assert_eq!(a.trend_14d.last().unwrap().date, "2026-12-10");
    }

    #[test]
    fn safe_daily_never_negative() {
        let mut ws = fixture_workspace();
        ws.settings.safety_buffer = 99_000_000;
        let a = compute_workspace_analytics_core(&ws, "2026-12-10");
        assert_eq!(a.spendable_pool, 0);
        assert_eq!(a.safe_daily, 0);
    }

    #[test]
    fn partial_workspace_json_deserializes_with_defaults() {
        let partial = r#"{"wallets":[{"id":"w1","name":"BCA","initialBalance":1000000}]}"#;
        let ws: Workspace = serde_json::from_str(partial).expect("partial workspace must parse");
        assert_eq!(ws.settings.payday_day, 25);
        assert_eq!(ws.settings.monthly_income, 8_500_000);
        let a = compute_workspace_analytics_core(&ws, "2026-12-10");
        assert_eq!(a.total_liquid_balance, 1_000_000);
    }

    #[test]
    fn extreme_i64_values_saturate_without_panic() {
        let mut ws = fixture_workspace();
        ws.wallets[0].initial_balance = i64::MAX;
        ws.wallets[1].initial_balance = i64::MAX;
        ws.transactions.push(Transaction {
            id: "t-huge-1".into(),
            date: "2026-12-03".into(),
            tx_type: "expense".into(),
            title: "Huge".into(),
            category_id: "makan".into(),
            wallet_id: "w-bca".into(),
            to_wallet_id: None,
            amount: i64::MAX,
        });
        ws.transactions.push(Transaction {
            id: "t-huge-2".into(),
            date: "2026-12-03".into(),
            tx_type: "expense".into(),
            title: "Huge 2".into(),
            category_id: "makan".into(),
            wallet_id: "w-bca".into(),
            to_wallet_id: None,
            amount: i64::MAX,
        });
        let a = compute_workspace_analytics_core(&ws, "2026-12-10");
        assert_eq!(a.cycle_expense, i64::MAX);
        assert_eq!(a.wallet_balances["w-bca"], i64::MIN);
        assert_eq!(a.wallet_balances["w-save"], i64::MAX);
        assert_eq!(a.total_liquid_balance, -1);
        assert!(a.safe_daily >= 0);

        let mut ws_pos = fixture_workspace();
        ws_pos.transactions.clear();
        ws_pos.wallets[0].initial_balance = i64::MAX;
        ws_pos.wallets[1].initial_balance = i64::MAX;
        let a_pos = compute_workspace_analytics_core(&ws_pos, "2026-12-10");
        assert_eq!(a_pos.total_liquid_balance, i64::MAX);
        assert!(a_pos.safe_daily >= 0);
    }

    #[test]
    fn empty_zero_workspace_shows_all_zeros() {
        let ws = Workspace {
            settings: WorkspaceSettings {
                monthly_income: 0,
                payday_day: 25,
                safety_buffer: 0,
            },
            wallets: vec![Wallet {
                id: "w-utama".into(),
                name: "Dompet Utama".into(),
                wallet_type: "Bank".into(),
                initial_balance: 0,
                aliases: vec![],
            }],
            budgets: vec![],
            transactions: vec![],
            bills: vec![],
            goals: vec![],
        };
        let a = compute_workspace_analytics_core(&ws, "2026-12-11");
        assert_eq!(a.total_liquid_balance, 0);
        assert_eq!(a.effective_income, 0);
        assert_eq!(a.safe_daily, 0);
        assert_eq!(a.savings_rate, 0.0);
        assert_eq!(a.dsr_pct, 0.0);
    }
}

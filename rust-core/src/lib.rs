pub mod analytics;
pub mod categories;
pub mod parser;
pub mod payday;
pub mod simulator;
pub mod types;

use wasm_bindgen::prelude::*;

use crate::analytics::compute_workspace_analytics_core;
use crate::parser::parse_quick_input_core;
use crate::payday::compute_payday_window_core;
use crate::simulator::simulate_salary_audit_core;
use crate::types::{EngineMeta, SimInput, Wallet, Workspace};

#[wasm_bindgen]
pub fn engine_meta() -> String {
    let meta = EngineMeta {
        engine: "sakurapi-rust-core".to_string(),
        version: env!("CARGO_PKG_VERSION").to_string(),
        target: if cfg!(target_arch = "wasm32") {
            "wasm32".to_string()
        } else {
            "native".to_string()
        },
    };
    serde_json::to_string(&meta).unwrap_or_else(|_| "{}".to_string())
}

#[wasm_bindgen]
pub fn parse_quick_input(raw_text: &str, wallets_json: &str) -> String {
    let wallets: Vec<Wallet> = serde_json::from_str(wallets_json).unwrap_or_default();
    match parse_quick_input_core(raw_text, &wallets) {
        Some(parsed) => serde_json::to_string(&parsed).unwrap_or_else(|_| "null".to_string()),
        None => "null".to_string(),
    }
}

#[wasm_bindgen]
pub fn compute_payday_window(payday_day: u32, today_iso: &str) -> String {
    let win = compute_payday_window_core(payday_day, today_iso);
    serde_json::to_string(&win).unwrap_or_else(|_| "{}".to_string())
}

#[wasm_bindgen]
pub fn compute_workspace_analytics(workspace_json: &str, today_iso: &str) -> String {
    let ws: Workspace = serde_json::from_str(workspace_json).unwrap_or_default();
    let analytics = compute_workspace_analytics_core(&ws, today_iso);
    serde_json::to_string(&analytics).unwrap_or_else(|_| "{}".to_string())
}

#[wasm_bindgen]
pub fn simulate_salary_audit(input_json: &str) -> String {
    let input: SimInput = serde_json::from_str(input_json).unwrap_or(SimInput {
        monthly_income: 8_500_000,
        fixed_needs: 3_500_000,
        debt_paylater: 650_000,
        daily_lifestyle: 75_000,
        target_savings: 1_500_000,
    });
    let res = simulate_salary_audit_core(&input);
    serde_json::to_string(&res).unwrap_or_else(|_| "{}".to_string())
}

#[cfg(test)]
mod parity_tests {
    use super::*;
    use crate::parser::parse_quick_input_core;

    fn seed_wallets() -> Vec<Wallet> {
        vec![
            Wallet {
                id: "w-bca".into(),
                name: "BCA Payroll Utama".into(),
                wallet_type: "Bank".into(),
                initial_balance: 6_450_000,
                aliases: vec!["bca".into(), "bank".into(), "debit".into(), "transfer".into()],
            },
            Wallet {
                id: "w-qris".into(),
                name: "GoPay / QRIS Harian".into(),
                wallet_type: "E-Wallet".into(),
                initial_balance: 850_000,
                aliases: vec![
                    "qris".into(),
                    "gopay".into(),
                    "ovo".into(),
                    "dana".into(),
                    "shopeepay".into(),
                    "ewallet".into(),
                ],
            },
            Wallet {
                id: "w-save".into(),
                name: "SeaBank Dana Darurat".into(),
                wallet_type: "Tabungan".into(),
                initial_balance: 12_500_000,
                aliases: vec!["seabank".into(), "jago".into(), "blu".into(), "tabungan".into()],
            },
            Wallet {
                id: "w-cash".into(),
                name: "Dompet Tunai".into(),
                wallet_type: "Tunai".into(),
                initial_balance: 350_000,
                aliases: vec!["tunai".into(), "cash".into(), "dompet".into()],
            },
        ]
    }

    #[test]
    fn parity_20_indonesian_sentences() {
        let wallets = seed_wallets();
        let cases: &[(&str, &str, i64, &str, &str)] = &[
            ("kopi kenangan 28rb qris", "expense", 28_000, "makan", "w-qris"),
            ("bakso 24.5rb gopay", "expense", 24_500, "makan", "w-qris"),
            ("nasi padang 24,5rb", "expense", 24_500, "makan", "w-qris"),
            ("bensin pertamax 55k", "expense", 55_000, "transport", "w-qris"),
            ("servis motor 350rb bca", "expense", 350_000, "transport", "w-bca"),
            ("bayar kos 1.5jt transfer", "expense", 1_500_000, "hunian", "w-bca"),
            ("token listrik Rp 200.000", "expense", 200_000, "hunian", "w-bca"),
            ("wifi indihome 285000", "expense", 285_000, "hunian", "w-bca"),
            ("transfer ortu 500rb bca", "expense", 500_000, "keluarga", "w-bca"),
            ("beli vitamin apotek 75ribu cash", "expense", 75_000, "keluarga", "w-cash"),
            ("belanja shopee 189.000", "expense", 189_000, "belanja", "w-bca"),
            ("nonton bioskop 90rb ovo", "expense", 90_000, "belanja", "w-qris"),
            ("cicilan spaylater 650rb bca", "expense", 650_000, "cicilan", "w-bca"),
            ("kartu kredit 1,2jt", "expense", 1_200_000, "cicilan", "w-bca"),
            ("nabung dana darurat 1juta seabank", "expense", 1_000_000, "tabungan", "w-save"),
            ("+gaji bulanan 8.5jt bca", "income", 8_500_000, "gaji", "w-bca"),
            ("bonus proyek 2,5jt", "income", 2_500_000, "gaji", "w-bca"),
            ("freelance cair 1500000", "income", 1_500_000, "gaji", "w-bca"),
            ("+ 450rb", "income", 450_000, "gaji", "w-bca"),
            ("parkir stasiun 5000 tunai", "expense", 5_000, "transport", "w-cash"),
        ];

        for &(input, exp_type, exp_amt, exp_cat, exp_wallet) in cases {
            let parsed = parse_quick_input_core(input, &wallets)
                .unwrap_or_else(|| panic!("Failed to parse: {}", input));
            assert_eq!(parsed.tx_type, exp_type, "type mismatch on '{}'", input);
            assert_eq!(parsed.amount, exp_amt, "amount mismatch on '{}'", input);
            assert_eq!(parsed.category_id, exp_cat, "cat mismatch on '{}'", input);
            assert_eq!(parsed.wallet_id, exp_wallet, "wallet mismatch on '{}'", input);
        }
    }

    #[test]
    fn wasm_wrapper_smoke_and_meta() {
        let meta = engine_meta();
        assert!(meta.contains("sakurapi-rust-core"));
        assert!(meta.contains("5.0.0"));
        assert_eq!(parse_quick_input("halo tanpa angka", "[]"), "null");
    }

    #[test]
    fn giant_utf8_input_and_extreme_sim_do_not_panic() {
        let wallets = seed_wallets();
        let mut huge = "kopi 28rb qris ".to_string();
        huge.push_str(&"é".repeat(2000));
        let parsed = parse_quick_input_core(&huge, &wallets).expect("should parse prefix safely");
        assert_eq!(parsed.amount, 28_000);
        assert!(parsed.title.len() <= 512);

        let sim = simulate_salary_audit_core(&SimInput {
            monthly_income: i64::MAX,
            fixed_needs: i64::MAX,
            debt_paylater: i64::MAX,
            daily_lifestyle: i64::MAX,
            target_savings: i64::MAX,
        });
        assert!(sim.score >= 5 && sim.score <= 100);
        assert!(sim.safe_daily >= 0);
    }
}

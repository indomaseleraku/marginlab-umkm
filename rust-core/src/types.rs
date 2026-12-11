use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WorkspaceSettings {
    #[serde(default = "default_income")]
    pub monthly_income: i64,
    #[serde(default = "default_payday")]
    pub payday_day: u32,
    #[serde(default = "default_buffer")]
    pub safety_buffer: i64,
}

fn default_income() -> i64 {
    8_500_000
}
fn default_payday() -> u32 {
    25
}
fn default_buffer() -> i64 {
    500_000
}

impl Default for WorkspaceSettings {
    fn default() -> Self {
        Self {
            monthly_income: default_income(),
            payday_day: default_payday(),
            safety_buffer: default_buffer(),
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Wallet {
    pub id: String,
    pub name: String,
    #[serde(default = "default_wallet_type", rename = "type")]
    pub wallet_type: String,
    #[serde(default)]
    pub initial_balance: i64,
    #[serde(default)]
    pub aliases: Vec<String>,
}

fn default_wallet_type() -> String {
    "Bank".to_string()
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BudgetItem {
    pub category_id: String,
    #[serde(default)]
    pub limit: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Transaction {
    pub id: String,
    #[serde(default)]
    pub date: String,
    #[serde(default = "default_tx_type", rename = "type")]
    pub tx_type: String,
    #[serde(default)]
    pub title: String,
    #[serde(default = "default_cat")]
    pub category_id: String,
    #[serde(default)]
    pub wallet_id: String,
    #[serde(default)]
    pub to_wallet_id: Option<String>,
    #[serde(default)]
    pub amount: i64,
}

fn default_tx_type() -> String {
    "expense".to_string()
}
fn default_cat() -> String {
    "makan".to_string()
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Bill {
    pub id: String,
    pub name: String,
    #[serde(default)]
    pub amount: i64,
    #[serde(default = "default_due_day")]
    pub due_day: u32,
    #[serde(default = "default_cat")]
    pub category_id: String,
    #[serde(default)]
    pub wallet_id: String,
    #[serde(default)]
    pub is_debt: bool,
    #[serde(default)]
    pub paid_cycle: String,
}

fn default_due_day() -> u32 {
    10
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Goal {
    pub id: String,
    pub name: String,
    #[serde(default)]
    pub target_amount: i64,
    #[serde(default)]
    pub current_amount: i64,
    #[serde(default)]
    pub monthly_plan: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct Workspace {
    #[serde(default)]
    pub settings: WorkspaceSettings,
    #[serde(default)]
    pub wallets: Vec<Wallet>,
    #[serde(default)]
    pub budgets: Vec<BudgetItem>,
    #[serde(default)]
    pub transactions: Vec<Transaction>,
    #[serde(default)]
    pub bills: Vec<Bill>,
    #[serde(default)]
    pub goals: Vec<Goal>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PaydayWindow {
    pub start_iso: String,
    pub end_iso: String,
    pub total_days: i64,
    pub days_elapsed: i64,
    pub days_remaining: i64,
    pub payday_day: u32,
    pub cycle_key: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GroupSpent {
    pub needs: i64,
    pub wants: i64,
    pub debt: i64,
    pub savings: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DailyPoint {
    pub date: String,
    pub label: String,
    pub amount: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WorkspaceAnalytics {
    pub cycle: PaydayWindow,
    pub wallet_balances: BTreeMap<String, i64>,
    pub total_liquid_balance: i64,
    pub effective_income: i64,
    pub cycle_income: i64,
    pub cycle_expense: i64,
    pub cycle_saved: i64,
    pub cat_spent: BTreeMap<String, i64>,
    pub group_spent: GroupSpent,
    pub daily_spend_map: BTreeMap<String, i64>,
    pub trend_14d: Vec<DailyPoint>,
    pub unpaid_bills_total: i64,
    pub monthly_debt_bills: i64,
    pub total_budget_limit: i64,
    pub spendable_pool: i64,
    pub safe_daily: i64,
    pub savings_rate: f64,
    pub dsr_pct: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ParsedInput {
    #[serde(rename = "type")]
    pub tx_type: String,
    pub amount: i64,
    pub category_id: String,
    pub category_name: String,
    pub wallet_id: String,
    pub wallet_name: String,
    pub title: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SimInput {
    pub monthly_income: i64,
    pub fixed_needs: i64,
    pub debt_paylater: i64,
    pub daily_lifestyle: i64,
    pub target_savings: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SimResult {
    pub score: u32,
    pub status: String,
    pub monthly_expense: i64,
    pub monthly_surplus: i64,
    pub safe_daily: i64,
    pub annual_leak: i64,
    pub needs_pct: f64,
    pub wants_pct: f64,
    pub debt_pct: f64,
    pub savings_pct: f64,
    pub ideal_needs: i64,
    pub ideal_wants: i64,
    pub ideal_savings: i64,
    pub recommendations: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct EngineMeta {
    pub engine: String,
    pub version: String,
    pub target: String,
}

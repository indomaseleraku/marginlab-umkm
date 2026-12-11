use crate::types::{SimInput, SimResult};

fn round1(v: f64) -> f64 {
    (v * 10.0).round() / 10.0
}

pub fn simulate_salary_audit_core(input: &SimInput) -> SimResult {
    let income = input.monthly_income.max(1);
    let fixed_needs = input.fixed_needs.max(0);
    let debt_paylater = input.debt_paylater.max(0);
    let daily_lifestyle = input.daily_lifestyle.max(0);
    let target_savings = input.target_savings.max(0);

    let monthly_wants = daily_lifestyle.saturating_mul(30);
    let monthly_expense = fixed_needs
        .saturating_add(debt_paylater)
        .saturating_add(monthly_wants);
    let monthly_surplus = income.saturating_sub(monthly_expense).max(0);

    let ideal_needs = ((income as i128 * 50) / 100) as i64;
    let ideal_wants = ((income as i128 * 30) / 100) as i64;
    let ideal_savings = ((income as i128 * 20) / 100) as i64;

    let needs_pct = round1((fixed_needs as f64 / income as f64) * 100.0);
    let wants_pct = round1((monthly_wants as f64 / income as f64) * 100.0);
    let debt_pct = round1((debt_paylater as f64 / income as f64) * 100.0);
    let savings_pct = round1((monthly_surplus as f64 / income as f64) * 100.0);

    let safe_pool = income
        .saturating_sub(fixed_needs)
        .saturating_sub(debt_paylater)
        .saturating_sub(target_savings)
        .max(0);
    let safe_daily = safe_pool / 30;

    let excess_wants = monthly_wants.saturating_sub(ideal_wants).max(0);
    let excess_debt = debt_paylater.saturating_sub(ideal_savings).max(0);
    let deficit_spend = monthly_expense.saturating_sub(income).max(0);
    let monthly_leak = excess_wants.saturating_add(excess_debt).max(deficit_spend);
    let annual_leak = monthly_leak.saturating_mul(12);

    let mut score: i32 = 100;
    if debt_pct > 30.0 {
        score -= 35;
    } else if debt_pct > 20.0 {
        score -= 20;
    } else if debt_pct > 10.0 {
        score -= 8;
    }

    if wants_pct > 40.0 {
        score -= 28;
    } else if wants_pct > 30.0 {
        score -= 15;
    }

    if savings_pct < 10.0 {
        score -= 25;
    } else if savings_pct < 20.0 {
        score -= 12;
    }

    if monthly_expense > income {
        score -= 25;
    }

    let clamped_score = score.clamp(5, 100) as u32;
    let status = if clamped_score >= 75 {
        "Aman"
    } else if clamped_score >= 45 {
        "Waspada"
    } else {
        "Kritis"
    }
    .to_string();

    let mut recs: Vec<String> = Vec::with_capacity(3);
    if debt_pct > 20.0 {
        recs.push(format!(
            "Rasio cicilan & PayLater ({:.1}%) melampaui batas sehat 20%. Prioritaskan pelunasan cicilan bunga tertinggi dulu.",
            debt_pct
        ));
    } else {
        recs.push(format!(
            "Rasio cicilan ({:.1}%) masih terkendali di bawah batas aman 20% gaji.",
            debt_pct
        ));
    }

    if monthly_wants > ideal_wants {
        let cut_per_day = (monthly_wants.saturating_sub(ideal_wants) / 30).max(1_000);
        recs.push(format!(
            "Jajan harian melampaui porsi 30%. Turunkan sekitar Rp {}/hari agar hemat hingga Rp {}/tahun.",
            fmt_dots(cut_per_day),
            fmt_dots(cut_per_day.saturating_mul(360))
        ));
    } else {
        recs.push(format!(
            "Pengeluaran gaya hidup ({:.1}%) masuk koridor sehat. Kunci batas aman Rp {}/hari di aplikasi.",
            wants_pct,
            fmt_dots(safe_daily)
        ));
    }

    if monthly_surplus < target_savings {
        let gap = target_savings.saturating_sub(monthly_surplus);
        recs.push(format!(
            "Surplus bulanan masih kurang Rp {} dari target tabungan. Pisahkan tabungan otomatis di hari pertama gajian.",
            fmt_dots(gap)
        ));
    } else {
        recs.push(format!(
            "Surplus Rp {}/bulan mencukupi target tabungan. Alokasikan otomatis ke rekening dana darurat terpisah.",
            fmt_dots(monthly_surplus)
        ));
    }

    SimResult {
        score: clamped_score,
        status,
        monthly_expense,
        monthly_surplus,
        safe_daily,
        annual_leak,
        needs_pct,
        wants_pct,
        debt_pct,
        savings_pct,
        ideal_needs,
        ideal_wants,
        ideal_savings,
        recommendations: recs,
    }
}

fn fmt_dots(n: i64) -> String {
    let s = n.unsigned_abs().to_string();
    let mut out = String::new();
    for (idx, ch) in s.chars().rev().enumerate() {
        if idx > 0 && idx % 3 == 0 {
            out.push('.');
        }
        out.push(ch);
    }
    let formatted: String = out.chars().rev().collect();
    if n < 0 {
        format!("-{}", formatted)
    } else {
        formatted
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn healthy_budget_scores_aman() {
        let res = simulate_salary_audit_core(&SimInput {
            monthly_income: 10_000_000,
            fixed_needs: 4_000_000,
            debt_paylater: 500_000,
            daily_lifestyle: 80_000,
            target_savings: 2_000_000,
        });
        assert_eq!(res.status, "Aman");
        assert!(res.score >= 80);
        assert_eq!(res.recommendations.len(), 3);
    }

    #[test]
    fn high_debt_and_deficit_scores_kritis() {
        let res = simulate_salary_audit_core(&SimInput {
            monthly_income: 6_000_000,
            fixed_needs: 2_500_000,
            debt_paylater: 2_200_000,
            daily_lifestyle: 110_000,
            target_savings: 1_000_000,
        });
        assert_eq!(res.status, "Kritis");
        assert!(res.score < 45);
        assert!(res.annual_leak > 0);
        assert_eq!(res.monthly_surplus, 0);
    }

    #[test]
    fn zero_or_negative_inputs_are_clamped_safely() {
        let res = simulate_salary_audit_core(&SimInput {
            monthly_income: 0,
            fixed_needs: -500_000,
            debt_paylater: -100_000,
            daily_lifestyle: -50_000,
            target_savings: 0,
        });
        assert!(res.score >= 5 && res.score <= 100);
        assert!(res.safe_daily >= 0);
        assert!(res.monthly_expense >= 0);
    }
}

use crate::types::PaydayWindow;

#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord)]
pub struct CivilDate {
    pub year: i32,
    pub month: u32,
    pub day: u32,
}

impl CivilDate {
    pub fn parse_iso(s: &str) -> Option<Self> {
        let trimmed = s.trim();
        let parts: Vec<&str> = trimmed.split('-').collect();
        if parts.len() != 3 {
            return None;
        }
        let year = parts[0].parse::<i32>().ok()?;
        let month = parts[1].parse::<u32>().ok()?;
        let day = parts[2].parse::<u32>().ok()?;
        if !(1..=12).contains(&month) {
            return None;
        }
        let max_d = days_in_month(year, month);
        if day < 1 || day > max_d {
            return None;
        }
        Some(Self { year, month, day })
    }

    pub fn to_iso(self) -> String {
        format!("{:04}-{:02}-{:02}", self.year, self.month, self.day)
    }

    pub fn short_label(self) -> String {
        format!("{:02}/{:02}", self.day, self.month)
    }

    /// Howard Hinnant civil-from-days / days-from-civil algorithm (exact Gregorian, zero external deps).
    pub fn to_days_since_epoch(self) -> i64 {
        let y = self.year as i64 - if self.month <= 2 { 1 } else { 0 };
        let era = if y >= 0 { y } else { y - 399 } / 400;
        let yoe = (y - era * 400) as u64;
        let m = self.month as u64;
        let d = self.day as u64;
        let doy = (153 * (if m > 2 { m - 3 } else { m + 9 }) + 2) / 5 + d - 1;
        let doe = yoe * 365 + yoe / 4 - yoe / 100 + doy;
        era * 146097 + doe as i64 - 719468
    }

    pub fn from_days_since_epoch(z: i64) -> Self {
        let z = z + 719468;
        let era = if z >= 0 { z } else { z - 146096 } / 146097;
        let doe = (z - era * 146097) as u64;
        let yoe = (doe - doe / 1460 + doe / 36524 - doe / 146096) / 365;
        let y = yoe as i64 + era * 400;
        let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
        let mp = (5 * doy + 2) / 153;
        let d = doy - (153 * mp + 2) / 5 + 1;
        let m = if mp < 10 { mp + 3 } else { mp - 9 };
        let year = (y + if m <= 2 { 1 } else { 0 }) as i32;
        Self {
            year,
            month: m as u32,
            day: d as u32,
        }
    }

    pub fn add_days(self, delta: i64) -> Self {
        Self::from_days_since_epoch(self.to_days_since_epoch() + delta)
    }
}

pub fn is_leap_year(year: i32) -> bool {
    (year % 4 == 0 && year % 100 != 0) || (year % 400 == 0)
}

pub fn days_in_month(year: i32, month: u32) -> u32 {
    match month {
        1 | 3 | 5 | 7 | 8 | 10 | 12 => 31,
        4 | 6 | 9 | 11 => 30,
        2 => {
            if is_leap_year(year) {
                29
            } else {
                28
            }
        }
        _ => 30,
    }
}

fn prev_month(year: i32, month: u32) -> (i32, u32) {
    if month == 1 {
        (year - 1, 12)
    } else {
        (year, month - 1)
    }
}

fn next_month(year: i32, month: u32) -> (i32, u32) {
    if month == 12 {
        (year + 1, 1)
    } else {
        (year, month + 1)
    }
}

pub fn compute_payday_window_core(payday_day: u32, today_iso: &str) -> PaydayWindow {
    let day = payday_day.clamp(1, 28);
    let today = CivilDate::parse_iso(today_iso).unwrap_or(CivilDate {
        year: 2026,
        month: 12,
        day: 10,
    });

    let this_month_start = CivilDate {
        year: today.year,
        month: today.month,
        day,
    };

    let start = if today < this_month_start {
        let (py, pm) = prev_month(today.year, today.month);
        CivilDate {
            year: py,
            month: pm,
            day,
        }
    } else {
        this_month_start
    };

    let (ny, nm) = next_month(start.year, start.month);
    let end = CivilDate {
        year: ny,
        month: nm,
        day,
    };

    let total_days = (end.to_days_since_epoch() - start.to_days_since_epoch()).max(28);
    let days_elapsed = (today.to_days_since_epoch() - start.to_days_since_epoch() + 1).max(1);
    let days_remaining = (end.to_days_since_epoch() - today.to_days_since_epoch()).max(1);
    let cycle_key = format!("{:04}-{:02}", start.year, start.month);

    PaydayWindow {
        start_iso: start.to_iso(),
        end_iso: end.to_iso(),
        total_days,
        days_elapsed,
        days_remaining,
        payday_day: day,
        cycle_key,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn payday_across_year_boundary_jan_3() {
        let win = compute_payday_window_core(25, "2027-01-03");
        assert_eq!(win.start_iso, "2026-12-25");
        assert_eq!(win.end_iso, "2027-01-25");
        assert_eq!(win.cycle_key, "2026-12");
        assert_eq!(win.total_days, 31);
        assert_eq!(win.days_elapsed, 10);
        assert_eq!(win.days_remaining, 22);
    }

    #[test]
    fn payday_clamps_31_to_28() {
        let win = compute_payday_window_core(31, "2026-02-15");
        assert_eq!(win.payday_day, 28);
        assert_eq!(win.start_iso, "2026-01-28");
        assert_eq!(win.end_iso, "2026-02-28");
    }

    #[test]
    fn payday_on_exact_payday() {
        let win = compute_payday_window_core(25, "2026-12-25");
        assert_eq!(win.start_iso, "2026-12-25");
        assert_eq!(win.end_iso, "2027-01-25");
        assert_eq!(win.days_elapsed, 1);
        assert_eq!(win.days_remaining, 31);
    }

    #[test]
    fn payday_leap_year_feb_29() {
        let win = compute_payday_window_core(25, "2028-02-29");
        assert_eq!(win.start_iso, "2028-02-25");
        assert_eq!(win.end_iso, "2028-03-25");
        assert_eq!(win.total_days, 29);
        assert_eq!(win.days_elapsed, 5);
        assert_eq!(win.days_remaining, 25);
    }
}

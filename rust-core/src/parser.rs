use crate::categories::CATEGORIES;
use crate::types::{ParsedInput, Wallet};

fn is_word_byte(b: u8) -> bool {
    b.is_ascii_alphanumeric() || b == b'_'
}

fn is_space_or_nbsp(bytes: &[u8], idx: usize) -> Option<usize> {
    let b = *bytes.get(idx)?;
    if b.is_ascii_whitespace() {
        return Some(1);
    }
    // UTF-8 NBSP (U+00A0 = 0xC2 0xA0), common in pasted bank/e-wallet receipts
    if b == 0xC2 && bytes.get(idx + 1) == Some(&0xA0) {
        return Some(2);
    }
    None
}

fn skip_spaces(bytes: &[u8], mut idx: usize) -> usize {
    while let Some(step) = is_space_or_nbsp(bytes, idx) {
        idx += step;
    }
    idx
}

fn next_char_boundary(s: &str, idx: usize) -> usize {
    if idx >= s.len() {
        return s.len();
    }
    let ch = s[idx..].chars().next();
    match ch {
        Some(c) => idx + c.len_utf8(),
        None => s.len(),
    }
}

fn contains_ascii_word(haystack_ascii_lower: &str, word_ascii_lower: &str) -> bool {
    if word_ascii_lower.is_empty() {
        return false;
    }
    let hb = haystack_ascii_lower.as_bytes();
    let wb = word_ascii_lower.as_bytes();
    if wb.len() > hb.len() {
        return false;
    }
    let mut start = 0;
    while start < haystack_ascii_lower.len() {
        let Some(pos) = haystack_ascii_lower[start..].find(word_ascii_lower) else {
            break;
        };
        let abs = start + pos;
        let left_ok = abs == 0 || !is_word_byte(hb[abs - 1]);
        let right = abs + wb.len();
        let right_ok = right == hb.len() || !is_word_byte(hb[right]);
        if left_ok && right_ok {
            return true;
        }
        start = next_char_boundary(haystack_ascii_lower, abs);
    }
    false
}

fn strip_ascii_word_ci(text: &str, word: &str) -> String {
    if word.is_empty() {
        return text.to_string();
    }
    let wl = word.to_ascii_lowercase();
    let lower = text.to_ascii_lowercase();
    let bytes = lower.as_bytes();
    let mut out = String::with_capacity(text.len());
    let mut cursor = 0;

    while cursor < text.len() {
        let Some(rel) = lower[cursor..].find(&wl) else {
            out.push_str(&text[cursor..]);
            break;
        };
        let abs = cursor + rel;
        let right = abs + wl.len();
        let left_ok = abs == 0 || !is_word_byte(bytes[abs - 1]);
        let right_ok = right == bytes.len() || !is_word_byte(bytes[right]);
        if left_ok && right_ok {
            out.push_str(&text[cursor..abs]);
            out.push(' ');
            cursor = right;
        } else {
            let next_c = next_char_boundary(text, abs);
            out.push_str(&text[cursor..next_c]);
            cursor = next_c;
        }
    }
    out
}

fn has_plus_amount(ascii_lower: &str) -> bool {
    let b = ascii_lower.as_bytes();
    for (i, &ch) in b.iter().enumerate() {
        if ch == b'+' && (i == 0 || !is_word_byte(b[i - 1])) {
            let mut j = skip_spaces(b, i + 1);
            if b.get(j..j + 2) == Some(b"rp") {
                j += 2;
                if b.get(j) == Some(&b'.') {
                    j += 1;
                }
                j = skip_spaces(b, j);
            }
            if b.get(j).is_some_and(u8::is_ascii_digit) {
                return true;
            }
        }
    }
    false
}

enum AmountScan {
    Valid(usize, usize, i64),
    RejectedNegative,
    NoneFound,
}

/// UTF-8 safe scanner over ASCII-lowercased byte slice (preserving exact byte offsets of `raw`).
fn find_amount_span(raw: &str) -> AmountScan {
    let lower = raw.to_ascii_lowercase();
    let b = lower.as_bytes();
    let n = b.len();
    let mut i = 0;

    while i < n {
        if !raw.is_char_boundary(i) {
            i += 1;
            continue;
        }
        let start = i;
        let mut cur = i;
        let mut is_attached_negative = false;

        if b[cur] == b'+' {
            if cur > 0 && is_word_byte(b[cur - 1]) {
                i = next_char_boundary(raw, i);
                continue;
            }
            cur = skip_spaces(b, cur + 1);
        } else if b[cur] == b'-' {
            if cur > 0 && is_word_byte(b[cur - 1]) {
                i = next_char_boundary(raw, i);
                continue;
            }
            // Directly attached minus ("-28rb", "-50000", "-Rp 50.000") is a negative nominal and must be rejected;
            // separated hyphen ("kopi - 28rb") is treated as a punctuation separator.
            let next_byte = b.get(cur + 1).copied();
            let attached_rp = b.get(cur + 1..cur + 3) == Some(b"rp");
            if next_byte.is_some_and(|c| c.is_ascii_digit()) || attached_rp {
                is_attached_negative = true;
                cur += 1;
            } else {
                i = next_char_boundary(raw, i);
                continue;
            }
        }

        let mut has_rp = false;
        if b.get(cur..cur + 2) == Some(b"rp") && (cur == 0 || !is_word_byte(b[cur - 1])) {
            let mut after_rp = cur + 2;
            if b.get(after_rp) == Some(&b'.') {
                after_rp += 1;
            }
            after_rp = skip_spaces(b, after_rp);
            if b.get(after_rp).is_some_and(u8::is_ascii_digit) {
                has_rp = true;
                cur = after_rp;
            }
        }

        if cur >= n || !b[cur].is_ascii_digit() {
            i = next_char_boundary(raw, i);
            continue;
        }
        if !has_rp && !is_attached_negative && start == cur && cur > 0 && is_word_byte(b[cur - 1]) {
            i = next_char_boundary(raw, i);
            continue;
        }

        let num_start = cur;
        while cur < n && (b[cur].is_ascii_digit() || b[cur] == b'.' || b[cur] == b',') {
            cur += 1;
        }
        while cur > num_start && (b[cur - 1] == b'.' || b[cur - 1] == b',') {
            cur -= 1;
        }
        let num_str = &lower[num_start..cur];
        let after_num = skip_spaces(b, cur);

        let suffixes: &[(&[u8], i64)] = &[
            (b"juta", 1_000_000),
            (b"jt", 1_000_000),
            (b"ribu", 1_000),
            (b"rb", 1_000),
            (b"k", 1_000),
        ];

        let mut matched_mult: Option<(usize, i64)> = None;
        for &(suf, mult) in suffixes {
            if b[after_num..].starts_with(suf) {
                let end = after_num + suf.len();
                if end == n || !is_word_byte(b[end]) {
                    matched_mult = Some((end, mult));
                    break;
                }
            }
        }

        let candidate = if let Some((end, mult)) = matched_mult {
            parse_scaled_decimal(num_str, mult).map(|val| (start, end, val))
        } else {
            let digits_only: String = num_str.chars().filter(|c| c.is_ascii_digit()).collect();
            let valid_grouped = is_thousand_grouped(num_str);
            let valid_plain = num_str.chars().all(|c| c.is_ascii_digit())
                && digits_only.len() >= 3
                && digits_only.len() <= 9;
            if valid_grouped || valid_plain {
                digits_only.parse::<i64>().ok().map(|v| (start, cur, v))
            } else {
                None
            }
        };

        if let Some((s, e, val)) = candidate {
            if is_attached_negative {
                return AmountScan::RejectedNegative;
            }
            if val > 0 {
                return AmountScan::Valid(s, e, val);
            }
        }

        i = next_char_boundary(raw, cur.max(i));
    }

    AmountScan::NoneFound
}

fn is_thousand_grouped(s: &str) -> bool {
    let sep = if s.contains('.') && !s.contains(',') {
        '.'
    } else if s.contains(',') && !s.contains('.') {
        ','
    } else {
        return false;
    };
    let parts: Vec<&str> = s.split(sep).collect();
    if parts.len() < 2 {
        return false;
    }
    let first_ok =
        !parts[0].is_empty() && parts[0].len() <= 3 && parts[0].chars().all(|c| c.is_ascii_digit());
    let rest_ok = parts[1..]
        .iter()
        .all(|p| p.len() == 3 && p.chars().all(|c| c.is_ascii_digit()));
    first_ok && rest_ok
}

fn parse_scaled_decimal(num_str: &str, mult: i64) -> Option<i64> {
    let norm = num_str.replace(',', ".");
    if norm.matches('.').count() > 1 {
        return None;
    }
    if let Some((whole_s, frac_s)) = norm.split_once('.') {
        let whole = whole_s.parse::<i128>().ok()?;
        if frac_s.is_empty() || !frac_s.chars().all(|c| c.is_ascii_digit()) {
            return None;
        }
        // Cap fractional digits at 7 (preserving nearest-Rupiah rounding for 1_000_000 scale without overflow).
        let capped = &frac_s[..frac_s.len().min(7)];
        let scale = 10_i128.checked_pow(capped.len() as u32)?;
        let frac = capped.parse::<i128>().ok()?;
        let mult128 = mult as i128;
        let frac_part = (frac * mult128 + scale / 2) / scale;
        let total = whole.checked_mul(mult128)?.checked_add(frac_part)?;
        i64::try_from(total).ok()
    } else {
        norm.parse::<i64>().ok()?.checked_mul(mult)
    }
}

const MAX_QUICK_INPUT_BYTES: usize = 512;

fn truncate_utf8_bytes(s: &str, max_bytes: usize) -> &str {
    if s.len() <= max_bytes {
        return s;
    }
    let mut idx = max_bytes;
    while idx > 0 && !s.is_char_boundary(idx) {
        idx -= 1;
    }
    &s[..idx]
}

pub fn parse_quick_input_core(raw_text: &str, wallets: &[Wallet]) -> Option<ParsedInput> {
    let raw = truncate_utf8_bytes(raw_text.trim(), MAX_QUICK_INPUT_BYTES).trim();
    if raw.is_empty() {
        return None;
    }

    let lower = raw.to_ascii_lowercase();
    let income_words = ["gaji", "bonus", "thr", "freelance", "masuk", "cair", "honor"];
    let is_plus =
        has_plus_amount(&lower) || income_words.iter().any(|w| contains_ascii_word(&lower, w));

    let (span_start, span_end, amount) = match find_amount_span(raw) {
        AmountScan::Valid(s, e, amt) if amt > 0 => (s, e, amt),
        AmountScan::RejectedNegative | AmountScan::NoneFound | AmountScan::Valid(_, _, _) => {
            return None;
        }
    };

    let lower_for_wallet = lower.replace("dana darurat", "            ");
    let mut chosen_wallet = wallets
        .iter()
        .find(|w| {
            let first_word = w.name.to_ascii_lowercase();
            let first_token = first_word.split_whitespace().next().unwrap_or("");
            !first_token.is_empty() && contains_ascii_word(&lower_for_wallet, first_token)
        })
        .or_else(|| {
            wallets.iter().find(|w| {
                w.aliases
                    .iter()
                    .any(|a| contains_ascii_word(&lower_for_wallet, &a.to_ascii_lowercase()))
            })
        });

    if chosen_wallet.is_none() {
        chosen_wallet = if is_plus {
            wallets.iter().find(|w| w.wallet_type == "Bank").or_else(|| wallets.first())
        } else if amount <= 150_000 {
            wallets
                .iter()
                .find(|w| w.wallet_type == "E-Wallet")
                .or_else(|| wallets.first())
        } else {
            wallets.iter().find(|w| w.wallet_type == "Bank").or_else(|| wallets.first())
        };
    }

    let category = if is_plus {
        CATEGORIES.iter().find(|c| c.id == "gaji").unwrap_or(&CATEGORIES[0])
    } else {
        CATEGORIES
            .iter()
            .find(|c| c.group != "income" && c.keywords.iter().any(|kw| lower.contains(kw)))
            .unwrap_or(&CATEGORIES[0])
    };

    let mut clean = format!("{} {}", &raw[..span_start], &raw[span_end..]);
    if let Some(w) = chosen_wallet {
        for al in &w.aliases {
            clean = strip_ascii_word_ci(&clean, al);
        }
    }
    let collapsed = clean.split_whitespace().collect::<Vec<_>>().join(" ");
    let trimmed = collapsed.trim_matches(|c: char| matches!(c, '-' | '+' | ':' | ',' | '.' | ' ' | '–' | '—'));

    let title = if trimmed.is_empty() {
        category.name.to_string()
    } else {
        let mut chars = trimmed.chars();
        match chars.next() {
            Some(first) => first.to_uppercase().collect::<String>() + chars.as_str(),
            None => category.name.to_string(),
        }
    };

    Some(ParsedInput {
        tx_type: if is_plus { "income" } else { "expense" }.to_string(),
        amount,
        category_id: category.id.to_string(),
        category_name: category.name.to_string(),
        wallet_id: chosen_wallet.map(|w| w.id.clone()).unwrap_or_else(|| "w-bca".to_string()),
        wallet_name: chosen_wallet
            .map(|w| w.name.clone())
            .unwrap_or_else(|| "Dompet Utama".to_string()),
        title,
    })
}

use sakurapi_core::parser::parse_quick_input_core;
use sakurapi_core::types::Wallet;

fn sample_wallets() -> Vec<Wallet> {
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
            ],
        },
        Wallet {
            id: "w-save".into(),
            name: "SeaBank Dana Darurat".into(),
            wallet_type: "Tabungan".into(),
            initial_balance: 12_500_000,
            aliases: vec!["seabank".into(), "tabungan".into()],
        },
        Wallet {
            id: "w-cash".into(),
            name: "Dompet Tunai".into(),
            wallet_type: "Tunai".into(),
            initial_balance: 350_000,
            aliases: vec!["tunai".into(), "cash".into()],
        },
    ]
}

#[test]
fn parses_rb_decimal_juta_rp_and_k() {
    let ws = sample_wallets();
    let r1 = parse_quick_input_core("kopi kenangan 28rb qris", &ws).unwrap();
    assert_eq!((r1.amount, r1.category_id.as_str(), r1.wallet_id.as_str()), (28_000, "makan", "w-qris"));

    let r2 = parse_quick_input_core("bakso 24.5rb", &ws).unwrap();
    let r3 = parse_quick_input_core("bakso 24,5rb", &ws).unwrap();
    assert_eq!(r2.amount, 24_500);
    assert_eq!(r3.amount, 24_500);

    let r4 = parse_quick_input_core("+gaji bulanan 8.5jt bca", &ws).unwrap();
    assert_eq!((r4.tx_type.as_str(), r4.amount, r4.category_id.as_str()), ("income", 8_500_000, "gaji"));

    let r5 = parse_quick_input_core("bensin pertamax Rp 85.000", &ws).unwrap();
    assert_eq!((r5.amount, r5.category_id.as_str()), (85_000, "transport"));

    let r6 = parse_quick_input_core("parkir 55k cash", &ws).unwrap();
    assert_eq!((r6.amount, r6.wallet_id.as_str()), (55_000, "w-cash"));
}

#[test]
fn rejects_empty_zero_negative_and_no_amount() {
    let ws = sample_wallets();
    assert!(parse_quick_input_core("", &ws).is_none());
    assert!(parse_quick_input_core("makan siang enak", &ws).is_none());
    assert!(parse_quick_input_core("kopi 0rb", &ws).is_none());
    assert!(parse_quick_input_core("kopi -28rb", &ws).is_none());
    assert!(parse_quick_input_core("-50000", &ws).is_none());
    assert!(parse_quick_input_core("-Rp 50.000 bensin", &ws).is_none());
}

#[test]
fn allows_separated_hyphen_punctuation() {
    let ws = sample_wallets();
    let r = parse_quick_input_core("kopi - 28rb qris", &ws).unwrap();
    assert_eq!(r.amount, 28_000);
    assert_eq!(r.title, "Kopi");
}

#[test]
fn utf8_non_ascii_receipts_never_panic() {
    let ws = sample_wallets();
    let nbsp = parse_quick_input_core("Rp\u{00a0}85.000 bensin", &ws).unwrap();
    assert_eq!((nbsp.amount, nbsp.category_id.as_str()), (85_000, "transport"));

    let endash = parse_quick_input_core("kopi \u{2013} 28rb qris", &ws).unwrap();
    assert_eq!((endash.amount, endash.wallet_id.as_str()), (28_000, "w-qris"));

    let accented = parse_quick_input_core("Kafe \u{00c9}clair 45rb", &ws).unwrap();
    assert_eq!(accented.amount, 45_000);

    let symbol_prefix = parse_quick_input_core("\u{2615} kopi 28rb qris", &ws).unwrap();
    assert_eq!(symbol_prefix.amount, 28_000);

    let turkish = parse_quick_input_core("\u{0130}brahim makan 50rb bca", &ws).unwrap();
    assert_eq!((turkish.amount, turkish.wallet_id.as_str()), (50_000, "w-bca"));
}

#[test]
fn long_fractional_decimal_does_not_overflow() {
    let ws = sample_wallets();
    let r = parse_quick_input_core("bayar kos 1.123456789012345jt bca", &ws).unwrap();
    assert_eq!(r.amount, 1_123_457);
}

#[test]
fn dana_darurat_does_not_false_match_dana_ewallet() {
    let ws = sample_wallets();
    let r = parse_quick_input_core("nabung dana darurat 1juta seabank", &ws).unwrap();
    assert_eq!((r.wallet_id.as_str(), r.category_id.as_str(), r.amount), ("w-save", "tabungan", 1_000_000));
}

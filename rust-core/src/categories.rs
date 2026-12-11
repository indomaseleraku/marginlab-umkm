pub struct CategoryMeta {
    pub id: &'static str,
    pub name: &'static str,
    pub group: &'static str,
    pub keywords: &'static [&'static str],
}

pub const CATEGORIES: &[CategoryMeta] = &[
    CategoryMeta {
        id: "makan",
        name: "Makan & Ngopi Harian",
        group: "needs",
        keywords: &[
            "kopi", "kenangan", "fore", "starbucks", "makan", "sarapan", "siang", "malam",
            "warteg", "nasi", "ayam", "gofood", "grabfood", "shopeefood", "bakso", "mie",
            "sate", "minum", "es ",
        ],
    },
    CategoryMeta {
        id: "transport",
        name: "Transport, BBM & Parkir",
        group: "needs",
        keywords: &[
            "bensin", "pertamax", "pertalite", "shell", "grab", "gojek", "goride", "gocar",
            "krl", "mrt", "lrt", "tj", "transjakarta", "parkir", "tol", "oli", "servis",
        ],
    },
    CategoryMeta {
        id: "hunian",
        name: "Kos / KPR, Listrik & WiFi",
        group: "needs",
        keywords: &[
            "kos", "kontrakan", "kpr", "sewa", "listrik", "token", "pln", "wifi",
            "indihome", "biznet", "air", "pdam", "pulsa", "kuota", "telkomsel", "gas", "galon",
        ],
    },
    CategoryMeta {
        id: "keluarga",
        name: "Kesehatan, Ortu & Sosial",
        group: "needs",
        keywords: &[
            "ortu", "ibu", "ayah", "keluarga", "obat", "dokter", "apotek", "bpjs",
            "vitamin", "kondangan", "sedekah", "zakat", "infaq", "kado",
        ],
    },
    CategoryMeta {
        id: "belanja",
        name: "Belanja, Hiburan & Gaya Hidup",
        group: "wants",
        keywords: &[
            "shopee", "tokped", "tokopedia", "tiktok", "lazada", "uniqlo", "baju", "sepatu",
            "skincare", "nonton", "bioskop", "netflix", "spotify", "youtube", "game",
            "steam", "nongkrong", "mall", "gym",
        ],
    },
    CategoryMeta {
        id: "cicilan",
        name: "Cicilan, PayLater & Utang",
        group: "debt",
        keywords: &[
            "paylater", "spaylater", "gopaylater", "kredivo", "akulaku", "traveloka paylater",
            "kartu kredit", "cicilan", "pinjaman", "utang", "kredit",
        ],
    },
    CategoryMeta {
        id: "tabungan",
        name: "Tabungan & Investasi",
        group: "savings",
        keywords: &[
            "tabung", "nabung", "reksadana", "bibit", "emas", "saham", "deposito",
            "dana darurat", "sinking",
        ],
    },
    CategoryMeta {
        id: "gaji",
        name: "Gaji, Bonus & Freelance",
        group: "income",
        keywords: &[
            "gaji", "payroll", "bonus", "thr", "freelance", "proyek", "komisi",
            "dividen", "cair", "honor",
        ],
    },
];

pub fn category_group(category_id: &str) -> &'static str {
    CATEGORIES
        .iter()
        .find(|c| c.id == category_id)
        .map(|c| c.group)
        .unwrap_or("needs")
}

(() => {
  const SUPABASE_URL = "https://qrrdfbdzcozjdaysfimi.supabase.co";
  const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFycmRmYmR6Y296amRheXNmaW1pIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTEyMDgwMjgsImV4cCI6MjEwNjc4NDAyOH0.gE9hqWfJ2jz56q-_3OMWCbKuRSto28OzcooD8jsb_MA";

  const CATEGORIES = [
    { id: "makan", name: "Makan & Ngopi Harian", group: "needs", keywords: ["kopi", "kenangan", "fore", "starbucks", "makan", "sarapan", "siang", "malam", "warteg", "nasi", "ayam", "gofood", "grabfood", "shopeefood", "bakso", "mie", "sate", "minum", "es "] },
    { id: "transport", name: "Transport, BBM & Parkir", group: "needs", keywords: ["bensin", "pertamax", "pertalite", "shell", "grab", "gojek", "goride", "gocar", "krl", "mrt", "lrt", "tj", "transjakarta", "parkir", "tol", "oli", "servis"] },
    { id: "hunian", name: "Kos / KPR, Listrik & WiFi", group: "needs", keywords: ["kos", "kontrakan", "kpr", "sewa", "listrik", "token", "pln", "wifi", "indihome", "biznet", "air", "pdam", "pulsa", "kuota", "telkomsel", "gas", "galon"] },
    { id: "keluarga", name: "Kesehatan, Ortu & Sosial", group: "needs", keywords: ["ortu", "ibu", "ayah", "keluarga", "obat", "dokter", "apotek", "bpjs", "vitamin", "kondangan", "sedekah", "zakat", "infaq", "kado"] },
    { id: "belanja", name: "Belanja, Hiburan & Gaya Hidup", group: "wants", keywords: ["shopee", "tokped", "tokopedia", "tiktok", "lazada", "uniqlo", "baju", "sepatu", "skincare", "nonton", "bioskop", "netflix", "spotify", "youtube", "game", "steam", "nongkrong", "mall", "gym"] },
    { id: "cicilan", name: "Cicilan, PayLater & Utang", group: "debt", keywords: ["paylater", "spaylater", "gopaylater", "kredivo", "akulaku", "traveloka paylater", "kartu kredit", "cicilan", "pinjaman", "utang", "kredit"] },
    { id: "tabungan", name: "Tabungan & Investasi", group: "savings", keywords: ["tabung", "nabung", "reksadana", "bibit", "emas", "saham", "deposito", "dana darurat", "sinking"] },
    { id: "gaji", name: "Gaji, Bonus & Freelance", group: "income", keywords: ["gaji", "payroll", "bonus", "thr", "freelance", "proyek", "komisi", "dividen", "cair", "honor"] }
  ];

  const isoDaysAgo = (daysAgo) => {
    const d = new Date();
    d.setDate(d.getDate() - daysAgo);
    return d.toISOString().slice(0, 10);
  };

  const buildSeedWorkspace = () => ({
    settings: {
      monthlyIncome: 8500000,
      paydayDay: 25,
      safetyBuffer: 500000
    },
    wallets: [
      { id: "w-bca", name: "BCA Payroll Utama", type: "Bank", initialBalance: 6450000, aliases: ["bca", "bank", "debit", "transfer"] },
      { id: "w-qris", name: "GoPay / QRIS Harian", type: "E-Wallet", initialBalance: 850000, aliases: ["qris", "gopay", "ovo", "dana", "shopeepay", "ewallet"] },
      { id: "w-save", name: "SeaBank Dana Darurat", type: "Tabungan", initialBalance: 12500000, aliases: ["seabank", "jago", "blu", "tabungan"] },
      { id: "w-cash", name: "Dompet Tunai", type: "Tunai", initialBalance: 350000, aliases: ["tunai", "cash", "dompet"] }
    ],
    budgets: [
      { categoryId: "makan", limit: 1800000 },
      { categoryId: "transport", limit: 750000 },
      { categoryId: "hunian", limit: 1700000 },
      { categoryId: "keluarga", limit: 600000 },
      { categoryId: "belanja", limit: 1100000 },
      { categoryId: "cicilan", limit: 850000 }
    ],
    transactions: [
      { id: "tx-1", date: isoDaysAgo(11), type: "income", title: "Gaji Bulanan Masuk", categoryId: "gaji", walletId: "w-bca", amount: 8500000 },
      { id: "tx-2", date: isoDaysAgo(10), type: "expense", title: "Bayar Kos & Listrik Token", categoryId: "hunian", walletId: "w-bca", amount: 1450000 },
      { id: "tx-3", date: isoDaysAgo(9), type: "transfer", title: "Auto-Save Dana Darurat Awal Gajian", categoryId: "tabungan", walletId: "w-bca", toWalletId: "w-save", amount: 1000000 },
      { id: "tx-4", date: isoDaysAgo(7), type: "expense", title: "Belanja Bulanan Minimarket & Skincare", categoryId: "belanja", walletId: "w-qris", amount: 345000 },
      { id: "tx-5", date: isoDaysAgo(6), type: "expense", title: "Bensin Pertamax & Parkir Kantor", categoryId: "transport", walletId: "w-qris", amount: 135000 },
      { id: "tx-6", date: isoDaysAgo(4), type: "expense", title: "Makan Siang & Kopi Susu Kantor", categoryId: "makan", walletId: "w-qris", amount: 68000 },
      { id: "tx-7", date: isoDaysAgo(3), type: "expense", title: "Transfer Uang Bulanan Orang Tua", categoryId: "keluarga", walletId: "w-bca", amount: 500000 },
      { id: "tx-8", date: isoDaysAgo(2), type: "expense", title: "Order GoFood Malam & Ongkir", categoryId: "makan", walletId: "w-qris", amount: 84000 },
      { id: "tx-9", date: isoDaysAgo(1), type: "expense", title: "Kopi Kenangan & Roti Sarapan", categoryId: "makan", walletId: "w-qris", amount: 39000 },
      { id: "tx-10", date: isoDaysAgo(0), type: "expense", title: "KRL / Ojek Stasiun Pulang Pergi", categoryId: "transport", walletId: "w-qris", amount: 32000 }
    ],
    bills: [
      { id: "b-1", name: "WiFi Rumah & Kuota HP", amount: 285000, dueDay: 15, categoryId: "hunian", walletId: "w-bca", isDebt: false, paidCycle: "" },
      { id: "b-2", name: "Tagihan SPayLater / Cicilan Gadget", amount: 650000, dueDay: 5, categoryId: "cicilan", walletId: "w-bca", isDebt: true, paidCycle: "" },
      { id: "b-3", name: "Langganan Spotify & Netflix Sharing", amount: 99000, dueDay: 18, categoryId: "belanja", walletId: "w-qris", isDebt: false, paidCycle: "" },
      { id: "b-4", name: "Iuran BPJS Kesehatan Mandiri", amount: 150000, dueDay: 10, categoryId: "keluarga", walletId: "w-bca", isDebt: false, paidCycle: "" }
    ],
    goals: [
      { id: "g-1", name: "Dana Darurat Aman (6x Pengeluaran)", targetAmount: 30000000, currentAmount: 13500000, monthlyPlan: 1200000 },
      { id: "g-2", name: "Tabungan Liburan / Mudik Lebaran", targetAmount: 6000000, currentAmount: 2450000, monthlyPlan: 500000 },
      { id: "g-3", name: "Upgrade Laptop Kerja Tanpa Cicilan", targetAmount: 11500000, currentAmount: 4200000, monthlyPlan: 800000 }
    ]
  });

  const parseSmartInput = (rawText, wallets = []) => {
    const raw = String(rawText || "").trim();
    if (!raw) return null;

    const lower = raw.toLowerCase();
    const isPlus = /(?:^|\s)\+\s*\d/.test(lower) || /\b(gaji|bonus|thr|freelance|masuk|cair|honor)\b/.test(lower);

    // Match Indonesian nominal formats: 24rb, 24.5rb, 24,5rb, 1.5jt, 55k, 55.000, 8500000
    const amtRegex = /([+-]?\s*(?:rp\.?\s*)?\d+(?:[.,]\d+)?\s*(?:jt|juta|rb|ribu|k)\b|[+-]?\s*(?:rp\.?\s*)?\d{1,3}(?:[.,]\d{3})+|[+-]?\s*(?:rp\.?\s*)?\d{3,9})/i;
    const match = raw.match(amtRegex);
    if (!match) return null;

    let token = match[0].toLowerCase().replace(/rp\.?|\s|\+/g, "").replace(/^-/, "");
    let mult = 1;
    if (/(jt|juta)$/.test(token)) {
      mult = 1000000;
      token = token.replace(/(jt|juta)$/, "").replace(",", ".");
    } else if (/(rb|ribu|k)$/.test(token)) {
      mult = 1000;
      token = token.replace(/(rb|ribu|k)$/, "").replace(",", ".");
    } else {
      token = token.replace(/[.,]/g, "");
    }

    const amount = Math.round(Number(token) * mult);
    if (!Number.isFinite(amount) || amount <= 0) return null;

    let wallet = wallets.find((w) => {
      const nameHit = lower.includes(w.name.toLowerCase().split(" ")[0]);
      const aliasHit = Array.isArray(w.aliases) && w.aliases.some((a) => new RegExp(`\\b${a}\\b`, "i").test(lower));
      return nameHit || aliasHit;
    });
    if (!wallet) {
      wallet = isPlus
        ? (wallets.find((w) => w.type === "Bank") || wallets[0])
        : (amount <= 150000 ? (wallets.find((w) => w.type === "E-Wallet") || wallets[0]) : (wallets.find((w) => w.type === "Bank") || wallets[0]));
    }

    let category = isPlus
      ? CATEGORIES.find((c) => c.id === "gaji")
      : CATEGORIES.find((c) => c.group !== "income" && c.keywords.some((kw) => lower.includes(kw)));
    if (!category) category = CATEGORIES[0];

    let cleanTitle = raw.replace(match[0], " ");
    if (wallet?.aliases) {
      wallet.aliases.forEach((al) => {
        cleanTitle = cleanTitle.replace(new RegExp(`\\b${al}\\b`, "ig"), " ");
      });
    }
    cleanTitle = cleanTitle.replace(/\s+/g, " ").replace(/^[-+:,.\s]+|[-+:,.\s]+$/g, "");
    if (!cleanTitle) cleanTitle = category.name;
    cleanTitle = cleanTitle.charAt(0).toUpperCase() + cleanTitle.slice(1);

    return {
      type: isPlus ? "income" : "expense",
      amount,
      categoryId: category.id,
      categoryName: category.name,
      walletId: wallet ? wallet.id : "w-bca",
      walletName: wallet ? wallet.name : "Dompet Utama",
      title: cleanTitle
    };
  };

  const callRpc = async (fnName, payload) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    try {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fnName}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${SUPABASE_ANON_KEY}`
        },
        body: JSON.stringify(payload),
        signal: controller.signal
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data?.ok === false) {
        throw new Error(data?.error || data?.message || data?.error_description || `Gangguan server (${res.status})`);
      }
      return data;
    } finally {
      clearTimeout(timer);
    }
  };

  const requestEmailOtp = async (email, purpose = "register") => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    try {
      const res = await fetch(`${SUPABASE_URL}/functions/v1/send-otp`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${SUPABASE_ANON_KEY}`
        },
        body: JSON.stringify({ email, purpose }),
        signal: controller.signal
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data?.ok === false) {
        const err = new Error(data?.error || data?.message || `Gagal mengirim OTP (${res.status})`);
        err.retryAfterSec = Number(data?.retryAfterSec || 0);
        throw err;
      }
      return data;
    } finally {
      clearTimeout(timer);
    }
  };

  window.SAKURAPI_CONFIG = {
    SUPABASE_URL,
    CATEGORIES,
    buildSeedWorkspace,
    parseSmartInput,
    callRpc,
    requestEmailOtp
  };
})();

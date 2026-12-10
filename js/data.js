window.SAKURAPI_DATA = {
  product: {
    brand: "SakuRapi ID",
    name: "SakuRapi Cloud OS v4.0 — Aplikasi Pengeluaran Bulanan & Budgeting Gaji",
    anchorPrice: 19000,
    promoPrice: 5000,
    savingPercent: 74,
    defaultMayarUrl: "https://warung-koh-kim.myr.id/pl/sakurapi-cloud-os-pro-bulanan",
    bundleFilename: "SakuRapi-Bonus-Kit-v4.zip"
  },
  calculatorPresets: [
    {
      id: "freshgrad",
      label: "Fresh Grad Anak Kos (5,5 Jt)",
      income: 5500000,
      fixedNeeds: 2300000,
      dailyWants: 1950000,
      debtBills: 650000,
      daysLeft: 16
    },
    {
      id: "karyawan",
      label: "Karyawan Urban (8,5 Jt)",
      income: 8500000,
      fixedNeeds: 3200000,
      dailyWants: 2850000,
      debtBills: 1150000,
      daysLeft: 15
    },
    {
      id: "freelancer",
      label: "Freelancer / Remote (14 Jt)",
      income: 14000000,
      fixedNeeds: 4600000,
      dailyWants: 4200000,
      debtBills: 1400000,
      daysLeft: 18
    },
    {
      id: "keluarga",
      label: "Pasangan Muda (18,5 Jt)",
      income: 18500000,
      fixedNeeds: 7800000,
      dailyWants: 4900000,
      debtBills: 2400000,
      daysLeft: 14
    }
  ],
  painPoints: [
    "Gajian tanggal 25, tapi tanggal 10 bulan depan saldo sudah menipis tanpa tahu uangnya habis bocor ke mana.",
    "Ngopi Rp 25 ribu, ongkir makanan, checkout diskon malam, dan auto-debit langganan diam-diam menguras Rp 1,5 juta+ sebulan.",
    "Malas mencatat di file Excel karena ribet dibuka dari HP saat sedang bayar QRIS di kasir atau parkiran.",
    "Aplikasi keuangan di Play Store / App Store memungut biaya langganan mahal Rp 65.000 - Rp 99.000 terus-menerus setiap bulan."
  ],
  gainPoints: [
    "Catat pengeluaran dalam 3 detik lewat Quick-Parse Bahasa Indonesia: cukup ketik \"Kopi 24rb qris\", otomatis masuk kategori & potong saldo.",
    "Radar Safe-to-Spend mengikuti tanggal gajian Anda (tgl 25/28/1), memberi tahu batas aman jajan harian agar gaji utuh sampai akhir siklus.",
    "Cloud Sync real-time lintas HP & laptop (installable PWA) + pengawal rasio cicilan/PayLater sesuai batas aman <= 30% OJK.",
    "Cukup Rp 5.000 per bulan untuk akses Cloud Pro penuh — hemat lebih dari 90% dibanding aplikasi budgeting luar negeri."
  ],
  comparisonRows: [
    {
      aspect: "Kecepatan Catat di HP",
      manual: "Buka file Excel kecil di layar HP, geser-geser sel, dan ketik rumus manual.",
      sakurapi: "Install PWA di layar HP + ketik singkat \"Bensin 50rb bca\" otomatis terklasifikasi.",
      impact: "10x lebih konsisten karena hanya butuh 3 detik seusai bayar QRIS."
    },
    {
      aspect: "Sinkronisasi Lintas Perangkat",
      manual: "File tersebar di laptop/HP, tidak sinkron, rawan hilang saat ganti perangkat.",
      sakurapi: "Akun Cloud Database terenkripsi — input di HP langsung tampil real-time di laptop.",
      impact: "Data keuangan aman & selalu terhubung kapan saja."
    },
    {
      aspect: "Siklus Tanggal Gajian",
      manual: "Terpaksa mengikuti kalender tanggal 1-30 padahal gajian tanggal 25.",
      sakurapi: "Siklus gajian bebas diatur (tgl 1-28) lengkap hitung mundur & jatah harian.",
      impact: "Anti-boncos di minggu kritis menjelang tanggal tua."
    },
    {
      aspect: "Kontrol PayLater & Tagihan",
      manual: "Baru kaget saat jatuh tempo SPayLater/kartu kredit menumpuk di awal bulan.",
      sakurapi: "Radar jatuh tempo + meteran Debt-Service Ratio (DSR <= 30%) + 1-klik lunas.",
      impact: "Bebas denda keterlambatan & terhindar jerat bunga PayLater."
    },
    {
      aspect: "Skema Biaya Akses",
      manual: "Aplikasi budgeting premium menarik langganan Rp 59.000 - Rp 99.000/bulan.",
      sakurapi: "Hanya Rp 5.000 / bulan untuk akses Cloud Pro lengkap via Mayar.id.",
      impact: "Cuma seharga segelas es teh per bulan, hemat ratusan ribu tiap tahun."
    }
  ],
  modules: [
    {
      id: "cloud-pwa",
      bentoClass: "bento-wide",
      format: "CLOUD WEB APP + PWA • MULTI-DEVICE",
      title: "Aplikasi Cloud Sync & Installable PWA (HP + Laptop)",
      summary: "Bukan sekadar file template statis. Anda mendapatkan akun Cloud dengan sinkronisasi database real-time yang bisa di-install langsung ke layar utama Android, iPhone, maupun laptop.",
      bullets: [
        "Login akun pribadi: input mutasi di jalan lewat HP, evaluasi grafik layar penuh di laptop",
        "4 Dompet konsolidasi otomatis (Bank Payroll, QRIS/E-Wallet, Rekening Tabungan, Tunai)",
        "Tetap responsif saat sinyal lemah berkat arsitektur Progressive Web App (PWA)"
      ],
      previewTitle: "Arsitektur Cloud & PWA SakuRapi v4.0",
      previewRows: [
        ["Cloud Database Sync", "Tersimpan aman lintas perangkat dengan enkripsi kata sandi"],
        ["Installable PWA", "Tambah ke Home Screen HP tanpa perlu lewat app store"],
        ["Multi-Wallet Engine", "Saldo BCA, GoPay/QRIS, SeaBank, & Tunai terhitung otomatis"],
        ["Ekspor Fleksibel", "Unduh mutasi ke CSV Excel, Backup JSON, & Cetak PDF"]
      ]
    },
    {
      id: "quick-parse",
      bentoClass: "bento-wide",
      format: "NATURAL LANGUAGE • INPUT 3 DETIK",
      title: "Parser Pintar Bahasa Indonesia & Radar Safe-to-Spend",
      summary: "Tidak perlu pilih banyak dropdown. Ketik kalimat sehari-hari seperti chat WhatsApp, sistem mengenali angka ribuan/jutaan, kategori pengeluaran, dan dompet sumber.",
      bullets: [
        "Ketik \"Kopi Kenangan 24rb qris\" -> otomatis Rp 24.000, Makan & Ngopi, potong saldo QRIS",
        "Hitung otomatis batas aman jajan harian (Safe-to-Spend) berdasarkan sisa hari ke gajian",
        "Grafik Burn-Rate 30 hari membandingkan laju belanja aktual vs garis plafon aman"
      ],
      previewTitle: "Contoh Deteksi Otomatis Quick-Parse SakuRapi",
      previewRows: [
        ["\"Kopi susu 22rb qris\"", "Pengeluaran • Rp 22.000 • Makan & Ngopi • GoPay/QRIS"],
        ["\"Bensin Pertamax 60k bca\"", "Pengeluaran • Rp 60.000 • Transport & BBM • BCA Utama"],
        ["\"Bonus proyek +1.5jt bca\"", "Pemasukan • +Rp 1.500.000 • Gaji & Freelance • BCA Utama"],
        ["Safe-to-Spend Harian", "(Sisa Plafon - Tagihan Belum Lunas) / Sisa Hari Gajian"]
      ]
    },
    {
      id: "amplop-503020",
      bentoClass: "",
      format: "AUTO-BUDGET • METODE 50/30/20",
      title: "Amplop Kategori Anti-Boncos",
      summary: "Bagi gaji dalam 1 klik ke amplop Makan, Transport, Hunian, Gaya Hidup, & Cicilan dengan lampu indikator peringatan dini.",
      bullets: [
        "Alert otomatis Hijau (Aman), Kuning (>=75%), dan Merah (Overbudget)",
        "Menampilkan sisa jatah rupiah per hari untuk tiap kategori"
      ],
      previewTitle: "Sistem Amplop Anggaran 50/30/20",
      previewRows: [
        ["50% Kebutuhan Pokok", "Kos/KPR, Makan Harian, Transport, Listrik & Kuota"],
        ["30% Gaya Hidup", "Ngopi, Nongkrong, Belanja Marketplace & Streaming"],
        ["20% Tabungan & Utang", "Auto-Save Dana Darurat & Pelunasan Cicilan"]
      ]
    },
    {
      id: "paylater-guard",
      bentoClass: "",
      format: "DEBT GUARD • STANDAR OJK <=30%",
      title: "Pengawal Tagihan & PayLater",
      summary: "Pantau jadwal jatuh tempo WiFi, kos, kartu kredit, & PayLater beserta meteran rasio cicilan sehat terhadap gaji.",
      bullets: [
        "1-klik \"Bayar & Catat\" langsung memotong dompet & membuat mutasi",
        "Detektor bahaya jika total cicilan melampaui 30% penghasilan"
      ],
      previewTitle: "Radar Tagihan Rutin & Rasio Cicilan (DSR)",
      previewRows: [
        ["DSR <= 30% Gaji", "Zona Sehat — Arus kas aman & layak menabung"],
        ["DSR > 35% Gaji", "Zona Bahaya — Prioritaskan tutup PayLater berbunga tinggi"]
      ]
    },
    {
      id: "sinking-funds",
      bentoClass: "",
      format: "GOAL TRACKER • DANA DARURAT",
      title: "Target Tabungan & Bonus Kit",
      summary: "Lacak progres Dana Darurat 6x pengeluaran, liburan, atau gadget baru — lengkap dengan bonus Workbook Tahunan (.xlsx) & E-Book Anti-Boncos (.pdf).",
      bullets: [
        "Estimasi otomatis berapa bulan lagi target impian tercapai",
        "Bonus spreadsheet Net-Worth 12 Bulan & PDF Panduan Gaji Rapi"
      ],
      previewTitle: "Sinking Funds + Bonus Offline Kit",
      previewRows: [
        ["Goal Progress Tracker", "Alokasi setoran 1-klik dari rekening gaji ke tabungan"],
        ["Bonus Excel 12 Bulan", "Rekap Kekayaan Bersih (Net Worth) & Perencana Tahunan"],
        ["Bonus E-Book PDF", "Panduan Psikologi Anti-Impulsif & Strategi Gaji 50/30/20"]
      ]
    }
  ],
  testimonials: [
    {
      quote: "Selama 2 tahun pakai Excel selalu berhenti di minggu kedua karena malas buka laptop. Pakai SakuRapi tinggal ketik 'makan 28rb qris' di HP habis bayar, tahu-tahu bulan pertama berhasil sisa Rp 1,4 juta.",
      author: "Raka Pradana",
      business: "Product Engineer, Jakarta Selatan",
      impact: "Nabung +Rp 1,4 Jt/bln",
      avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=800&q=85"
    },
    {
      quote: "Fitur siklus gajian tanggal 25 dan angka Safe-to-Spend harian itu penyelamat banget. Sekarang sebelum checkout Shopee atau pesan GoFood langsung kelihatan jatah jajan hari ini tinggal berapa.",
      author: "Nadira Putri",
      business: "Marketing Specialist, Bandung",
      impact: "0 Boncos Tgl Tua",
      avatar: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=800&q=85"
    },
    {
      quote: "Tadinya langganan aplikasi budgeting Rp 65 ribu tiap bulan. Pindah ke SakuRapi cuma Rp 5.000 per bulan via QRIS Mayar, bisa sinkron HP-laptop dan pantau limit PayLater suami-istri.",
      author: "Clarissa & Dimas",
      business: "Pasangan Muda, Surabaya",
      impact: "Hemat Rp 700 Rb/thn",
      avatar: "https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=800&q=85"
    }
  ],
  paymentChannels: [
    "QRIS Instan",
    "VA BCA",
    "VA Mandiri",
    "VA BNI / BRI",
    "GoPay & OVO",
    "DANA & ShopeePay"
  ],
  faqs: [
    {
      q: "Apa bedanya SakuRapi dengan jualan template file Excel biasa?",
      a: "SakuRapi adalah aplikasi web interaktif penuh (Progressive Web App) yang terhubung ke database Cloud. Anda bisa install ke layar HP, membuat akun login pribadi, mencatat pengeluaran dalam 3 detik dengan ketik singkat Bahasa Indonesia, melihat grafik burn-rate real-time, dan menyinkronkan data antara HP serta laptop. Anda juga tetap mendapat bonus workbook tahunan Excel & panduan PDF."
    },
    {
      q: "Apakah benar biayanya hanya Rp 5.000 per bulan tanpa biaya tersembunyi?",
      a: "Benar 100%. Paket SakuRapi Cloud Pro hanya Rp 5.000 per bulan untuk semua fitur Cloud Sync, Quick-Parse, Amplop 50/30/20, Pengawal PayLater, dan paket bonus offline — tanpa kontrak panjang dan bebas berhenti kapan saja."
    },
    {
      q: "Bagaimana cara mengakses aplikasi dan kode lisensi setelah bayar?",
      a: "Begitu pembayaran QRIS, Virtual Account, atau E-Wallet terkonfirmasi otomatis oleh Mayar.id, Anda langsung diarahkan ke Portal Member yang mengaktifkan kode Lisensi Pro Anda secara instan untuk mendaftar akun Cloud Sync."
    },
    {
      q: "Apakah bisa dipakai di HP Android, iPhone (iOS), dan Laptop sekaligus?",
      a: "Bisa. Aplikasi berjalan langsung di browser modern (Chrome, Safari, Edge) dan dapat di-install ke Home Screen HP sebagai PWA. Cukup login dengan email akun SakuRapi Anda untuk sinkronisasi lintas perangkat."
    },
    {
      q: "Apakah cocok jika tanggal gajian saya bukan tanggal 1 (misal tanggal 25 atau 28)?",
      a: "Sangat cocok. Anda bebas mengatur tanggal gajian antara tanggal 1 hingga 28, dan seluruh perhitungan sisa hari serta batas jajan harian (Safe-to-Spend) otomatis mengikuti siklus gajian Anda."
    }
  ]
};

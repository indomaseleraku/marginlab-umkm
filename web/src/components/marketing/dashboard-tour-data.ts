export interface TourHighlight {
  badge: string;
  title: string;
  metric: string;
  detail: string;
  extraRows?: Array<{ label: string; value: string }>;
}

export interface DashboardTourItem {
  id: string;
  stepNum: string;
  title: string;
  desc: string;
  category: "harian" | "cloud";
  categoryLabel: string;
  routePath: string;
  screenSrc: string;
  screenAlt: string;
  showMobileCompanion?: boolean;
  highlight: TourHighlight;
}

export const DASHBOARD_TOUR_ITEMS: readonly DashboardTourItem[] = [
  {
    id: "ringkasan",
    stepNum: "01",
    title: "Ringkasan & Safe-to-Spend harian",
    desc: "Begitu membuka aplikasi, kartu Prism 3D langsung menampilkan batas aman jajan hari ini setelah memotong tagihan belum lunas dan dana buffer, lengkap dengan grafik tren 14 hari.",
    category: "harian",
    categoryLabel: "Termasuk Cloud Pro · Rp 9.900/bulan",
    routePath: "/app/",
    screenSrc: "/screens/screen-ringkasan.webp",
    screenAlt: "Tangkapan layar Dashboard Ringkasan SakuRapi dengan kartu Safe-to-Spend dan KPI",
    highlight: {
      badge: "RUST i64 ENGINE",
      title: "Batas Aman Hari Ini",
      metric: "Rp 277.533",
      detail: "Sisa pool Rp 4,16 jt dibagi 15 hari menuju gajian berikutnya.",
      extraRows: [
        { label: "Saldo Likuid", value: "Rp 25.997.000" },
        { label: "Buffer Aman", value: "Rp 500.000" },
      ],
    },
  },
  {
    id: "transaksi",
    stepNum: "02",
    title: "Catat cepat 1 baris & riwayat mutasi",
    desc: "Ketik bebas seperti chat ('kopi kenangan 28rb qris') dan mesin Rust WASM otomatis mengisi nominal, kategori, serta dompet — plus filter, pencarian, transfer antar dompet, dan ekspor CSV.",
    category: "harian",
    categoryLabel: "Termasuk Cloud Pro · Rp 9.900/bulan",
    routePath: "/app/transaksi/",
    screenSrc: "/screens/screen-transaksi.webp",
    screenAlt: "Tangkapan layar halaman Transaksi dan Quick-Parse Rust WASM SakuRapi",
    highlight: {
      badge: "PARSER < 0,3 MS",
      title: '"kopi kenangan 28rb qris"',
      metric: "-Rp 28.000",
      detail: "Auto-deteksi: Makan & Ngopi Harian · GoPay / QRIS Harian.",
      extraRows: [
        { label: "Format Didukung", value: "rb, k, jt, Rp, koma" },
        { label: "Ekspor", value: "Mutasi CSV instan" },
      ],
    },
  },
  {
    id: "amplop",
    stepNum: "03",
    title: "Amplop budget 50/30/20 & alarm limit",
    desc: "Setiap pengeluaran otomatis masuk ke pos Kebutuhan, Keinginan, atau Tabungan. Bar progres berubah warna saat menyentuh 80% dan kamu bisa ubah batas limit per kategori kapan saja.",
    category: "harian",
    categoryLabel: "Termasuk Cloud Pro · Rp 9.900/bulan",
    routePath: "/app/amplop/",
    screenSrc: "/screens/screen-amplop.webp",
    screenAlt: "Tangkapan layar halaman Amplop Budget 50/30/20 SakuRapi",
    highlight: {
      badge: "ALARM 80% LIMIT",
      title: "Status Amplop Siklus Ini",
      metric: "27% / 4% / 12%",
      detail: "Kebutuhan, Keinginan, dan Tabungan terpantau real-time.",
      extraRows: [
        { label: "Kos & Listrik", value: "Mendekati Limit (85%)" },
        { label: "Makan Harian", value: "Aman (11%)" },
      ],
    },
  },
  {
    id: "tagihan",
    stepNum: "04",
    title: "Penjaga tagihan, PayLater & target tabungan",
    desc: "Pantau rasio cicilan/PayLater (DSR) agar selalu di bawah ambang sehat 20%. Satu klik 'Tandai Lunas' langsung mencatat pembayaran ke mutasi, sambil mengawal progres dana darurat.",
    category: "harian",
    categoryLabel: "Termasuk Cloud Pro · Rp 9.900/bulan",
    routePath: "/app/tagihan/",
    screenSrc: "/screens/screen-tagihan.webp",
    screenAlt: "Tangkapan layar halaman Tagihan, PayLater DSR, dan Target Tabungan SakuRapi",
    highlight: {
      badge: "RADAR DSR PAYLATER",
      title: "Rasio Utang Bulanan",
      metric: "7,6% · Aman",
      detail: "Tagihan belum lunas otomatis memotong jatah harian sebelum jatuh tempo.",
      extraRows: [
        { label: "Tandai Lunas", value: "Auto catat mutasi" },
        { label: "Target Darurat", value: "45% tercapai" },
      ],
    },
  },
  {
    id: "cloud-sync",
    stepNum: "05",
    title: "Sinkronisasi Cloud lintas HP & laptop",
    desc: "Catat kopi di HP saat di jalan, lalu cek grafik lengkapnya di laptop saat malam hari. Seluruh dompet, mutasi, amplop, dan tagihan tersinkron otomatis ke Supabase dengan isolasi Zero-Trust RLS.",
    category: "cloud",
    categoryLabel: "Cloud & Bonus · Rp 9.900/bulan",
    routePath: "/app/ (Desktop + Mobile 390px)",
    screenSrc: "/screens/screen-ringkasan.webp",
    screenAlt: "Tangkapan layar sinkronisasi SakuRapi Cloud Pro di desktop dan HP secara bersamaan",
    showMobileCompanion: true,
    highlight: {
      badge: "CLOUD SYNC",
      title: "Auto-Sync Multi Perangkat",
      metric: "HP <-> Laptop",
      detail: "Enkripsi sesi token + Row Level Security Supabase per akun.",
      extraRows: [
        { label: "Aktivasi", value: "Otomatis via Webhook Lynk.id" },
        { label: "Kode Lisensi", value: "Unik SR-XXXX per email" },
      ],
    },
  },
  {
    id: "backup-json",
    stepNum: "06",
    title: "Backup & restore database pribadi (.JSON)",
    desc: "Pegang kendali penuh atas catatan keuanganmu. Ekspor seluruh riwayat transaksi, dompet, amplop, dan target ke satu file .JSON cadangan lalu pulihkan kapan pun tanpa kehilangan data.",
    category: "cloud",
    categoryLabel: "Cloud & Bonus · Rp 9.900/bulan",
    routePath: "/app/pengaturan/",
    screenSrc: "/screens/screen-pengaturan.webp",
    screenAlt: "Tangkapan layar Pengaturan, Manajemen Dompet, dan Backup JSON SakuRapi Cloud Pro",
    highlight: {
      badge: "ARSIP PRIBADI",
      title: "Arsip Data Penuh (.JSON)",
      metric: "1 Klik Backup",
      detail: "SakuRapi-Backup.json menyimpan 100% dompet, mutasi, tagihan, dan target.",
      extraRows: [
        { label: "Portabilitas", value: "Restore kapan saja" },
        { label: "Privasi", value: "Zero admin snooping" },
      ],
    },
  },
  {
    id: "cetak-rapor",
    stepNum: "07",
    title: "Cetak rapor pengeluaran bulanan (PDF/Print)",
    desc: "Butuh evaluasi akhir bulan atau arsip rapi untuk pasangan/keluarga? Cetak ringkasan arus kas, rasio DSR, dan performa amplop 50/30/20 dalam tata letak cetak bersih bebas tombol UI.",
    category: "cloud",
    categoryLabel: "Cloud & Bonus · Rp 9.900/bulan",
    routePath: "/app/pengaturan/ -> Cetak Rapor",
    screenSrc: "/screens/screen-amplop.webp",
    screenAlt: "Pratinjau laporan evaluasi bulanan dan alokasi amplop SakuRapi Cloud Pro",
    highlight: {
      badge: "RAPOR BULANAN",
      title: "Rapor Evaluasi Bulanan",
      metric: "Siap Simpan PDF",
      detail: "Layout khusus @media print menampilkan angka bersih tanpa navigasi.",
      extraRows: [
        { label: "Isi Rapor", value: "Safe-to-Spend, 50/30/20, DSR" },
        { label: "Format", value: "Print / Save as PDF" },
      ],
    },
  },
  {
    id: "workbook-bonus",
    stepNum: "08",
    title: "Bonus Workbook Excel Tahunan 12 Bulan (6 Sheet)",
    desc: "Langganan Cloud Pro langsung membuka unduhan terenkripsi kit Excel 12 bulan (6 sheet otomatis: Dashboard Gaji, Cashflow Jan–Des, Tracker Utang, & Net-Worth) langsung dari server Supabase.",
    category: "cloud",
    categoryLabel: "Cloud & Bonus · Rp 9.900/bulan",
    routePath: "/app/pengaturan/ & /masuk/?tab=klaim",
    screenSrc: "/screens/screen-pengaturan.webp",
    screenAlt: "Portal unduh Bonus Workbook Excel 12 Bulan SakuRapi Cloud Pro",
    highlight: {
      badge: "BONUS DELIVERABLE",
      title: "SakuRapi-Workbook-Tahunan-12Bulan.xlsx",
      metric: "6 Sheet Rumus Aktif",
      detail: "Dikemas di SakuRapi-Bonus-Kit-v4.zip & diunduh aman via server RPC fin_get_deliverable.",
      extraRows: [
        { label: "Sheet Utama", value: "00_DASHBOARD_GAJI" },
        { label: "Cakupan", value: "Cashflow 12 Bln + Net-Worth" },
      ],
    },
  },
] as const;

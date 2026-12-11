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
    title: "Ringkasan & batas aman harian",
    desc: "Begitu membuka aplikasi, langsung terlihat batas aman jajan hari ini setelah menyisihkan tagihan belum lunas dan dana cadangan, lengkap dengan grafik tren 14 hari.",
    category: "harian",
    categoryLabel: "Termasuk di Paket Pro",
    routePath: "Ringkasan Keuangan",
    screenSrc: "/screens/screen-ringkasan.webp",
    screenAlt: "Tangkapan layar Dashboard Ringkasan SakuRapi dengan batas aman harian",
    highlight: {
      badge: "BATAS HARIAN",
      title: "Batas Aman Hari Ini",
      metric: "Rp 297.357",
      detail: "Sisa dana aman Rp 4,16 jt dibagi 14 hari menuju gajian berikutnya.",
      extraRows: [
        { label: "Saldo Tersedia", value: "Rp 25.997.000" },
        { label: "Dana Cadangan", value: "Rp 500.000" },
      ],
    },
  },
  {
    id: "transaksi",
    stepNum: "02",
    title: "Catat cepat 1 baris & riwayat mutasi",
    desc: "Ketik bebas seperti chat ('kopi kenangan 28rb qris'), nominal, kategori, dan dompet langsung terisi otomatis — lengkap dengan pencarian, transfer antar dompet, dan ekspor CSV.",
    category: "harian",
    categoryLabel: "Termasuk di Paket Pro",
    routePath: "Transaksi",
    screenSrc: "/screens/screen-transaksi.webp",
    screenAlt: "Tangkapan layar halaman Transaksi dan Catat Cepat SakuRapi",
    highlight: {
      badge: "CATAT CEPAT",
      title: '"kopi kenangan 28rb qris"',
      metric: "-Rp 28.000",
      detail: "Otomatis masuk: Makan & Ngopi Harian · GoPay / QRIS Harian.",
      extraRows: [
        { label: "Format Didukung", value: "rb, k, jt, Rp, koma" },
        { label: "Ekspor", value: "Riwayat CSV instan" },
      ],
    },
  },
  {
    id: "amplop",
    stepNum: "03",
    title: "Amplop budget 50/30/20 & alarm limit",
    desc: "Setiap pengeluaran otomatis masuk ke pos Kebutuhan, Keinginan, atau Tabungan. Bar progres berubah warna saat menyentuh 80% dan batas limit tiap kategori bisa diubah kapan saja.",
    category: "harian",
    categoryLabel: "Termasuk di Paket Pro",
    routePath: "Amplop 50/30/20",
    screenSrc: "/screens/screen-amplop.webp",
    screenAlt: "Tangkapan layar halaman Amplop Budget 50/30/20 SakuRapi",
    highlight: {
      badge: "ALARM LIMIT 80%",
      title: "Status Amplop Siklus Ini",
      metric: "27% / 4% / 12%",
      detail: "Kebutuhan, Keinginan, dan Tabungan terpantau otomatis.",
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
    desc: "Pantau rasio cicilan agar tetap di bawah batas sehat 20%. Satu klik 'Tandai Lunas' langsung mencatat pembayaran ke riwayat mutasi, sambil memantau progres dana darurat.",
    category: "harian",
    categoryLabel: "Termasuk di Paket Pro",
    routePath: "Tagihan & Target",
    screenSrc: "/screens/screen-tagihan.webp",
    screenAlt: "Tangkapan layar halaman Tagihan, PayLater, dan Target Tabungan SakuRapi",
    highlight: {
      badge: "RADAR CICILAN",
      title: "Rasio Cicilan Bulanan",
      metric: "7,6% · Aman",
      detail: "Tagihan belum lunas langsung disisihkan sebelum tanggal jatuh tempo.",
      extraRows: [
        { label: "Tandai Lunas", value: "Otomatis masuk mutasi" },
        { label: "Dana Darurat", value: "45% tercapai" },
      ],
    },
  },
  {
    id: "cloud-sync",
    stepNum: "05",
    title: "Sinkronisasi Cloud lintas HP & laptop",
    desc: "Catat kopi di HP saat di jalan, lalu cek ringkasan lengkapnya di laptop saat malam hari. Seluruh dompet, mutasi, amplop, dan tagihan tersinkron otomatis dan privat per akun.",
    category: "cloud",
    categoryLabel: "Cloud & Bonus Pro",
    routePath: "Desktop & Mobile",
    screenSrc: "/screens/screen-ringkasan.webp",
    screenAlt: "Tangkapan layar sinkronisasi SakuRapi di desktop dan HP",
    showMobileCompanion: true,
    highlight: {
      badge: "CLOUD SYNC",
      title: "Sinkron Multi Perangkat",
      metric: "HP <-> Laptop",
      detail: "Masuk dengan akun yang sama di HP maupun laptop, data selalu terbaru.",
      extraRows: [
        { label: "Aktivasi", value: "Otomatis via Lynk.id" },
        { label: "Keamanan", value: "Data privat per akun" },
      ],
    },
  },
  {
    id: "backup-json",
    stepNum: "06",
    title: "Backup & pulihkan data pribadi",
    desc: "Pegang kendali penuh atas catatan keuanganmu. Ekspor seluruh riwayat transaksi, dompet, amplop, dan target ke satu file cadangan lalu pulihkan kapan pun tanpa kehilangan data.",
    category: "cloud",
    categoryLabel: "Cloud & Bonus Pro",
    routePath: "Pengaturan",
    screenSrc: "/screens/screen-pengaturan.webp",
    screenAlt: "Tangkapan layar Pengaturan, Dompet, dan Backup Data SakuRapi",
    highlight: {
      badge: "ARSIP PRIBADI",
      title: "Cadangan Data Penuh",
      metric: "1 Klik Backup",
      detail: "Menyimpan 100% dompet, transaksi, tagihan, dan target tabunganmu.",
      extraRows: [
        { label: "Portabilitas", value: "Pulihkan kapan saja" },
        { label: "Privasi", value: "100% milik akunmu" },
      ],
    },
  },
  {
    id: "cetak-rapor",
    stepNum: "07",
    title: "Cetak rapor pengeluaran bulanan (PDF)",
    desc: "Butuh evaluasi akhir bulan atau arsip rapi untuk keluarga? Cetak ringkasan arus kas, rasio cicilan, dan performa amplop 50/30/20 dalam tampilan cetak yang bersih.",
    category: "cloud",
    categoryLabel: "Cloud & Bonus Pro",
    routePath: "Cetak Rapor",
    screenSrc: "/screens/screen-amplop.webp",
    screenAlt: "Pratinjau laporan evaluasi bulanan SakuRapi",
    highlight: {
      badge: "RAPOR BULANAN",
      title: "Evaluasi Akhir Bulan",
      metric: "Siap Simpan PDF",
      detail: "Tata letak cetak bersih khusus untuk arsip pribadi maupun keluarga.",
      extraRows: [
        { label: "Ringkasan", value: "Batas Harian, 50/30/20, Cicilan" },
        { label: "Format", value: "Cetak / Simpan PDF" },
      ],
    },
  },
  {
    id: "workbook-bonus",
    stepNum: "08",
    title: "Bonus Workbook Excel Tahunan 12 Bulan",
    desc: "Langganan Pro langsung membuka unduhan kit Workbook Excel 12 bulan (6 sheet otomatis: Dashboard Gaji, Arus Kas Jan–Des, Tracker Utang, & Kekayaan Bersih).",
    category: "cloud",
    categoryLabel: "Cloud & Bonus Pro",
    routePath: "Bonus Member",
    screenSrc: "/screens/screen-pengaturan.webp",
    screenAlt: "Portal unduh Bonus Workbook Excel 12 Bulan SakuRapi",
    highlight: {
      badge: "BONUS EXCEL",
      title: "Workbook Tahunan 12 Bulan",
      metric: "6 Sheet Rumus Aktif",
      detail: "Tersedia langsung di menu Pengaturan setelah akun Pro aktif.",
      extraRows: [
        { label: "Isi Sheet", value: "Dashboard Gaji & Arus Kas" },
        { label: "Cakupan", value: "12 Bulan + Net-Worth" },
      ],
    },
  },
] as const;

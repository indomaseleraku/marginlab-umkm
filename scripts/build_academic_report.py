import argparse
import sys
from pathlib import Path
from docx import Document
from docx.shared import Cm, Pt
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT

from docx_formal_helpers import (
    BLACK,
    add_body_parts,
    add_bullet_parts,
    add_caption,
    add_centered_image,
    add_formal_table,
    add_heading_1,
    add_heading_2,
    add_page_number_footer,
    style_run,
)

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")

ROOT = Path(__file__).resolve().parent.parent
REPORT_DIR = ROOT / "report"
ASSETS_DIR = REPORT_DIR / "assets"


def build_docx(args: argparse.Namespace) -> Path:
    doc = Document()

    # Configure A4 + UNPAM 4-3-3-3 margins (effective print width = 14.0 cm)
    sec = doc.sections[0]
    sec.page_width = Cm(21.0)
    sec.page_height = Cm(29.7)
    sec.left_margin = Cm(4.0)
    sec.top_margin = Cm(3.0)
    sec.right_margin = Cm(3.0)
    sec.bottom_margin = Cm(3.0)
    add_page_number_footer(sec)

    normal = doc.styles["Normal"]
    normal.font.name = "Times New Roman"
    normal.font.size = Pt(12)
    normal.font.color.rgb = BLACK

    # ================= COVER PAGE =================
    def add_cover_line(text: str, size: int = 12, bold: bool = False, space_before: int = 0, space_after: int = 6):
        p = doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p.paragraph_format.line_spacing = 1.3
        p.paragraph_format.space_before = Pt(space_before)
        p.paragraph_format.space_after = Pt(space_after)
        r = p.add_run(text)
        style_run(r, size=size, bold=bold)

    add_cover_line("LAPORAN TUGAS PROYEK", size=14, bold=True, space_before=18, space_after=10)
    add_cover_line(
        "MEMBANGUN LANDING PAGE DAN MONETISASI PRODUK DIGITAL\nMENGGUNAKAN LYNK.ID (STUDI KASUS: SAKURAPI PRO v5.0)",
        size=14,
        bold=True,
        space_before=6,
        space_after=24,
    )
    add_cover_line(
        f"Diajukan untuk Memenuhi Tugas Mata Kuliah\n{args.matkul}",
        size=12,
        bold=False,
        space_before=12,
        space_after=48,
    )
    add_cover_line("Disusun Oleh:", size=12, bold=True, space_before=12, space_after=8)

    cov_tbl = doc.add_table(rows=4, cols=3)
    cov_tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    cov_tbl.autofit = False
    cov_widths = [4.0, 0.5, 6.5]
    cov_rows = [
        ("Nama Mahasiswa", ":", args.nama),
        ("NIM", ":", args.nim),
        ("Kelas", ":", args.kelas),
        ("Dosen Pengampu", ":", "Sofa Sofiana"),
    ]
    for r_i, (k, sep, v) in enumerate(cov_rows):
        for c_i, txt in enumerate((k, sep, v)):
            cell = cov_tbl.rows[r_i].cells[c_i]
            cell.width = Cm(cov_widths[c_i])
            p = cell.paragraphs[0]
            p.paragraph_format.line_spacing = 1.35
            p.paragraph_format.space_before = Pt(2)
            p.paragraph_format.space_after = Pt(2)
            r = p.add_run(txt)
            style_run(r, size=12, bold=(c_i == 0))

    add_cover_line(
        "PROGRAM STUDI TEKNIK INFORMATIKA S-1\nFAKULTAS ILMU KOMPUTER\nUNIVERSITAS PAMULANG\nTANGERANG SELATAN\n2026",
        size=13,
        bold=True,
        space_before=96,
        space_after=0,
    )

    # ================= BAB I =================
    add_heading_1(doc, "BAB I\nIDENTITAS PROYEK DAN TAUTAN PRODUKSI", page_break_before=True)
    add_heading_2(doc, "1.1 Identitas dan Profil Bisnis")
    for label, val in [
        ("Nama Mahasiswa", args.nama),
        ("NIM / Kelas", f"{args.nim} / {args.kelas}"),
        ("Program Studi / Kampus", "Teknik Informatika S-1 — Universitas Pamulang (UNPAM)"),
        ("Mata Kuliah / Dosen", f"{args.matkul} (Dosen Pengampu: Sofa Sofiana)"),
        ("Nama Brand & Produk", "SakuRapi Pro (v5.0) — Aplikasi Pengatur Pengeluaran Bulanan, Batas Aman Harian, dan Cloud Sync"),
        ("Kategori Penawaran", "Produk Digital Langganan (Web App + Installable PWA HP/Laptop + Bonus Workbook Excel 12 Bulan)"),
        ("Model Harga & Platform", "Langganan Rp 9.900/bulan via Lynk.id dengan otomatisasi webhook ke Supabase Cloud"),
    ]:
        add_bullet_parts(doc, [(f"{label}: ", True, False), (val, False, False)])

    add_heading_2(doc, "1.2 Tautan Aktif Produksi (Live URL)")
    base = args.web_url.rstrip("/")
    for label, url in [
        ("Landing Page Konversi", f"{base}/"),
        ("Simulator Kesehatan Gaji", f"{base}/simulator/"),
        ("Halaman Paket Harga & FAQ", f"{base}/harga/"),
        ("Portal Masuk & Klaim OTP", f"{base}/masuk/?tab=klaim"),
        ("Aplikasi Utama (Web & PWA)", f"{base}/app/"),
        ("Checkout Resmi (Lynk.id)", args.lynk_url),
        ("Webhook Otomasi Lisensi", "https://qrrdfbdzcozjdaysfimi.supabase.co/functions/v1/lynk-webhook"),
    ]:
        add_bullet_parts(doc, [(f"{label}: ", True, False), (url, False, False)], justify=False)

    # ================= BAB II =================
    add_heading_1(doc, "BAB II\nKONSEP BISNIS, ANALISIS TARGET PASAR, DAN LEAN CANVAS", page_break_before=True)
    add_heading_2(doc, "2.1 Segmentasi dan Analisis Target Pasar")
    add_body_parts(doc, [
        ("Pemilihan target pasar ", False, False),
        ("SakuRapi Pro", True, False),
        (" didasarkan pada pola konsumsi pekerja muda di Indonesia yang semakin bergantung pada pembayaran nontunai (QRIS, ", False, False),
        ("e-wallet", False, True),
        (", dan ", False, False),
        ("PayLater", False, True),
        ("). Kemudahan transaksi satu pindai membuat pengeluaran harian sering terjadi tanpa terasa hingga saldo menipis sebelum akhir bulan. Target pasar utama dibagi ke dalam tiga segmen spesifik:", False, False),
    ])
    add_bullet_parts(doc, [
        ("First Jobber & Anak Kos (Rp 4.000.000 – Rp 7.000.000/bulan): ", True, False),
        ("Rutin membeli kopi, pesan makan daring, dan membayar ojol lewat QRIS. Gaji sering habis sebelum minggu keempat karena tidak memiliki batas jajan aman per hari.", False, False),
    ])
    add_bullet_parts(doc, [
        ("Karyawan Kantoran di Perkotaan (Rp 7.000.000 – Rp 12.000.000/bulan): ", True, False),
        ("Siklus gajian tanggal 25 atau 28 tidak selaras dengan aplikasi kalender tanggal 1–30, sementara tagihan kos, listrik, kirim orang tua, dan cicilan PayLater jatuh tempo di tanggal berbeda.", False, False),
    ])
    add_bullet_parts(doc, [
        ("Freelancer & Pekerja Proyek (Rp 8.000.000 – Rp 15.000.000/bulan): ", True, False),
        ("Pemasukan proyek cair tidak menentu sehingga dana operasional harian sering tercampur dengan dana darurat dan tabungan pribadi.", False, False),
    ])

    add_heading_2(doc, "2.2 Analisis Celah Pasar terhadap Alternatif Eksisting")
    add_body_parts(doc, [
        ("Ketiga segmen di atas kerap berhenti mencatat pengeluaran setelah satu hingga dua minggu karena hambatan kepraktisan dan biaya pada alternatif yang ada saat ini:", False, False),
    ])
    add_bullet_parts(doc, [
        ("Spreadsheet / Excel Manual: ", True, False),
        ("Sulit diisi cepat lewat layar ponsel dan rumusnya rentan rusak jika salah ketik. SakuRapi mengatasinya dengan Catat Cepat satu baris ('kopi 28rb qris') di HP maupun laptop serta tetap menyertakan bonus Workbook Excel 12 Bulan.", False, False),
    ])
    add_bullet_parts(doc, [
        ("Catatan WA / Notes Ponsel: ", True, False),
        ("Cepat ditulis, tetapi tidak otomatis menghitung sisa jatah harian, amplop budget, maupun rasio cicilan. SakuRapi membaca nominal, kategori, dan dompet secara otomatis untuk menghitung Batas Aman Harian.", False, False),
    ])
    add_bullet_parts(doc, [
        ("Aplikasi Budgeting Asing: ", True, False),
        ("Biaya langganannya mahal (Rp 75.000–Rp 150.000/bulan) dan tidak mengenali istilah lokal (rb, jt, QRIS). SakuRapi hadir seharga Rp 9.900/bulan dengan parser Bahasa Indonesia dan siklus gajian fleksibel tanggal 1–28.", False, False),
    ])

    add_heading_2(doc, "2.3 Strategi Penetapan Harga, Unit Economics, dan Monetisasi Lynk.id")
    add_body_parts(doc, [
        ("Penetapan harga menggunakan strategi ", False, False),
        ("price anchoring", False, True),
        (" dari harga normal Rp 19.000/bulan menjadi harga promo langganan ", False, False),
        ("Rp 9.900/bulan", True, False),
        (" (hemat 48%). Dari sisi daya beli target pasar, nominal Rp 9.900 setara kurang dari 0,2% gaji Rp 5.000.000/bulan atau lebih murah dari segelas kopi susu, sehingga hambatan pembelian (", False, False),
        ("friction", False, True),
        (") sangat rendah. Dari sisi ", False, False),
        ("unit economics", False, True),
        (", biaya variabel transaksi ", False, False),
        ("Lynk.id", True, False),
        (" hanya berkisar 1%–2% (~Rp 100–Rp 198 per transaksi berbayar) dengan biaya infrastruktur mendekati nol (GitHub Pages, Cloudflare, dan Supabase Cloud), menghasilkan ", False, False),
        ("gross margin", False, True),
        (" sekitar 97%–98% sehingga biaya domain tahunan (~Rp 165.000/tahun) sudah tertutup dari 17 langganan aktif.", False, False),
    ])
    add_body_parts(doc, [
        ("Seluruh pembayaran diproses melalui ", False, False),
        ("Lynk.id", True, False),
        (" (QRIS, ", False, False),
        ("e-wallet", False, True),
        (", dan ", False, False),
        ("Virtual Account", False, True),
        ("). Ketika pembayaran berstatus lunas, ", False, False),
        ("webhook", False, True),
        (" Lynk.id secara otomatis mengirim notifikasi ke Supabase ", False, False),
        ("Edge Function", False, True),
        (" untuk mencatat transaksi, menerbitkan kode lisensi unik berformat SR-XXXX-XXXX-XXXX, dan mengaktifkan akun Pro selama 30 hari melalui verifikasi OTP ", False, False),
        ("email", False, True),
        (" 6 digit beserta akses unduhan bonus ", False, False),
        ("Workbook Excel", False, True),
        (" 12 Bulan.", False, False),
    ])

    add_heading_2(doc, "2.4 Diagram 9-Block Lean Canvas")
    lean_png = REPORT_DIR / "Lean_Canvas_SakuRapi.png"
    if lean_png.exists():
        add_centered_image(doc, lean_png, width_cm=14.0)
        add_caption(doc, "Gambar 2.1 Diagram 9-Block Lean Canvas (Ash Maurya) untuk model bisnis SakuRapi Pro v5.0.")

    # ================= BAB III =================
    add_heading_1(doc, "BAB III\nIMPLEMENTASI SISTEM DAN BUKTI PENGUJIAN", page_break_before=True)
    add_heading_2(doc, "3.1 Tampilan Landing Page Versi Desktop dan Mobile")
    add_body_parts(doc, [
        ("Halaman ", False, False),
        ("landing page", False, True),
        (" dibangun menggunakan pendekatan ", False, False),
        ("conversion-oriented design", False, True),
        (" dengan panggung interaktif 2.5D ringan (tanpa beban kanvas WebGL berat), struktur navigasi 4 menu tanpa duplikasi (Beranda, Simulator Gaji, Harga & FAQ, dan Masuk), tur visual isi aplikasi, tabel perbandingan, serta responsivitas penuh pada perangkat desktop (1280px) maupun mobile (390px–500px).", False, False),
    ])

    desk_png = ASSETS_DIR / "screenshot_desktop.png"
    mob_png = ASSETS_DIR / "screenshot_mobile.png"
    if desk_png.exists():
        add_centered_image(doc, desk_png, width_cm=13.5)
        add_caption(doc, "Gambar 3.1 Tampilan Landing Page Live SakuRapi pada layar Desktop (1280px).")
    if mob_png.exists():
        add_centered_image(doc, mob_png, width_cm=6.2)
        add_caption(doc, "Gambar 3.2 Tampilan Landing Page Live SakuRapi pada layar Mobile (responsif).")

    add_heading_2(doc, "3.2 Simulator Kesehatan Gaji dan Halaman Penawaran Pro")
    sim_png = ASSETS_DIR / "screenshot_simulator.png"
    harga_png = ASSETS_DIR / "screenshot_harga.png"
    if sim_png.exists():
        add_centered_image(doc, sim_png, width_cm=13.2)
        add_caption(doc, "Gambar 3.3 Simulator Kesehatan Gaji Interaktif (/simulator/) dengan skor kesehatan dan batas jajan rekomendasi.")
    if harga_png.exists():
        add_centered_image(doc, harga_png, width_cm=13.2)
        add_caption(doc, "Gambar 3.4 Halaman Penawaran SakuRapi Pro Rp 9.900/bulan dan FAQ (/harga/).")

    add_heading_2(doc, "3.3 Halaman Checkout Lynk.id dan Portal Klaim Akses OTP")
    chk_png = ASSETS_DIR / "screenshot_lynk_checkout.png"
    if chk_png.exists():
        add_centered_image(doc, chk_png, width_cm=13.4)
        add_caption(doc, "Gambar 3.5 Halaman Checkout Resmi Lynk.id menampilkan produk SakuRapi Pro Rp 9.900, kolom voucher, dan pemilihan metode pembayaran.")

    portal_png = ASSETS_DIR / "screenshot_portal_gate.png"
    if portal_png.exists():
        add_centered_image(doc, portal_png, width_cm=13.2)
        add_caption(doc, "Gambar 3.6 Portal Masuk dan Klaim Pembayaran Lynk.id (/masuk/?tab=klaim) berbasis OTP 6 digit.")

    add_body_parts(doc, [
        ("Dari sisi keamanan, seluruh proses autentikasi dilindungi pembatasan percobaan (", False, False),
        ("rate-limit", False, True),
        ("), verifikasi OTP ", False, False),
        ("email", False, True),
        (" 6 digit, isolasi data antar-akun berbasis ", False, False),
        ("Row Level Security", False, True),
        (" (RLS), validasi kedaluwarsa langganan otomatis di sisi server, serta proteksi ", False, False),
        ("CSV formula-injection", False, True),
        (" pada fitur ekspor mutasi.", False, False),
    ])

    add_heading_2(doc, "3.4 Bukti Pengujian 2 Transaksi Pembeli Nyata via Lynk.id")
    add_body_parts(doc, [
        ("Pengujian ", False, False),
        ("end-to-end", False, True),
        (" dilakukan langsung pada halaman ", False, False),
        ("checkout", False, True),
        (" produksi ", False, False),
        ("Lynk.id", True, False),
        (" menggunakan dua akun pembeli berbeda dengan kode voucher uji coba ", False, False),
        ("SAKURAPI100", True, False),
        (". Kedua transaksi berhasil memicu ", False, False),
        ("webhook", False, True),
        (" otomatis, menerbitkan kode lisensi unik per akun, menyelesaikan verifikasi OTP, dan mengaktifkan akses penuh SakuRapi Pro sebagaimana disajikan pada Tabel 3.1.", False, False),
    ])

    add_caption(doc, "Tabel 3.1 Bukti 2 Transaksi Pembeli Nyata di Lynk.id yang Tercatat di Database Produksi", is_table=True)
    add_formal_table(
        doc,
        headers=["No", "Pembeli & Email", "ID Transaksi Lynk.id", "Nilai / Status", "Lisensi & Masa Aktif"],
        rows=[
            [
                "1",
                "Kimy Eka Ardiansyah\nindomaseleraku@gmail.com",
                "lynk_20261211_195526_\nindomaseleraku\n(11 Des 2026)",
                "Rp 9.900\nVoucher: SAKURAPI100\nPAID",
                "SR-ABEA-0890-FBD5\nPro Aktif s/d\n11 Jan 2027",
            ],
            [
                "2",
                "Surti\ncalonhengkerterbaik@gmail.com",
                "lynk_9890b9871d0ad2bf\nb210874d3d407a5b\n(13 Des 2026, 15:49 WIB)",
                "Rp 9.900\nVoucher: SAKURAPI100\nPAID",
                "SR-CA5B-DFB1-BAEF\nPro Aktif s/d\n13 Jan 2027",
            ],
        ],
        col_widths_cm=[0.7, 4.7, 3.4, 2.4, 2.8],
        font_size=8.2,
        center_cols={0},
    )

    dash_png = ASSETS_DIR / "screenshot_lynk_dashboard.png"
    if dash_png.exists():
        add_centered_image(doc, dash_png, width_cm=13.6)
        add_caption(doc, "Gambar 3.7 Bukti 2 Transaksi Berhasil (SUCCESS) pada Dashboard Orders Lynk.id (calonhengkerterbaik@gmail.com dan indomaseleraku@gmail.com).")

    # ================= BAB IV =================
    add_heading_1(doc, "BAB IV\nLEMBAR PENILAIAN TUGAS", page_break_before=True)
    add_caption(doc, "Tabel 4.1 Rubrik Penilaian Tugas Proyek (Diisi oleh Dosen Pengampu)", is_table=True)
    add_formal_table(
        doc,
        headers=["Kriteria Penilaian", "Bobot", "Indikator Keberhasilan"],
        rows=[
            ["Struktur & Copywriting", "30%", "Headline menarik, alur persuasif jelas (pain-gain-solution), bahasa rapi, dan tombol CTA efektif."],
            ["Desain & UI/UX", "25%", "Tata letak bersih, pemilihan warna & tipografi konsisten, visual produk jelas, responsif mobile."],
            ["Fungsionalitas Pembayaran", "30%", "Tautan Lynk.id aktif tanpa error, alur checkout lancar, dan aktivasi produk otomatis terkonfirmasi."],
            ["Kelengkapan Laporan", "15%", "Dokumen rapi sesuai standar akademik, analisis pasar logis, dan bukti 2 transaksi pembeli nyata lengkap."],
        ],
        col_widths_cm=[4.2, 1.6, 8.2],
        font_size=10.0,
        center_cols={1},
        bold_first_col=True,
    )

    p_sp = doc.add_paragraph()
    p_sp.paragraph_format.space_before = Pt(6)
    p_sp.paragraph_format.space_after = Pt(2)

    add_caption(doc, "Tabel 4.2 Lembar Rekapitulasi Nilai Akhir", is_table=True)
    add_formal_table(
        doc,
        headers=None,
        rows=[
            ["Nama Mahasiswa", f":  {args.nama}"],
            ["NIM / Kelas", f":  {args.nim} / {args.kelas}"],
            ["Produk / URL Checkout", f":  SakuRapi Pro (v5.0) | {args.lynk_url}"],
            ["URL Website Produksi", f":  {args.web_url}"],
            ["Nilai Akhir & Catatan", ":  ............ / 100   |   Catatan: ........................................................"],
        ],
        col_widths_cm=[4.6, 9.4],
        font_size=10.0,
        bold_first_col=True,
    )

    out_docx = REPORT_DIR / "Laporan_Tugas_SakuRapi_Lynk.docx"
    doc.save(str(out_docx))
    print(f"[OK] Built formal UNPAM DOCX: {out_docx} ({out_docx.stat().st_size} bytes)")
    return out_docx


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Build Formal UNPAM 4-3-3-3 SakuRapi Report DOCX")
    parser.add_argument("--nama", default="Kimy Eka Ardiansyah")
    parser.add_argument("--nim", default="241011401392")
    parser.add_argument("--kelas", default="05TPLP006")
    parser.add_argument("--matkul", default="Kewirausahaan Digital / Sistem Informasi Berbasis Web")
    parser.add_argument("--web-url", default="https://sakurapi.kimyekaardiansyah.my.id/")
    parser.add_argument("--lynk-url", default="https://lynk.id/arkyma/dndwpkgmnmnq/checkout")
    return parser.parse_args()


if __name__ == "__main__":
    build_docx(parse_args())

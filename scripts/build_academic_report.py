import argparse
import sys
from pathlib import Path
from xml.sax.saxutils import escape as xml_escape
from PIL import Image as PILImage
from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.lib.units import cm
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, Image as RLImage, PageBreak, KeepTogether
)

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")

ROOT = Path(__file__).resolve().parent.parent
REPORT_DIR = ROOT / "report"
ASSETS_DIR = REPORT_DIR / "assets"


def esc(text: str) -> str:
    return xml_escape(str(text))


def scaled_image(img_path: Path, max_w: float, max_h: float) -> RLImage:
    with PILImage.open(img_path) as im:
        w, h = im.size
    ratio = min(max_w / w, max_h / h)
    return RLImage(str(img_path), width=w * ratio, height=h * ratio)


def make_info_box(html_text: str, body_style: ParagraphStyle) -> Table:
    st = ParagraphStyle("InfoInner", parent=body_style, textColor=colors.HexColor("#0F172A"), spaceAfter=0)
    tbl = Table([[Paragraph(html_text, st)]], colWidths=[17.0 * cm])
    tbl.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#ECFDF5")),
        ("BOX", (0, 0), (-1, -1), 1.0, colors.HexColor("#065F46")),
        ("TOPPADDING", (0, 0), (-1, -1), 10),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 10),
        ("LEFTPADDING", (0, 0), (-1, -1), 12),
        ("RIGHTPADDING", (0, 0), (-1, -1), 12),
    ]))
    return tbl


def build_report(args: argparse.Namespace) -> Path:
    out_pdf = REPORT_DIR / "Laporan_Tugas_SakuRapi_Lynk.pdf"
    doc = SimpleDocTemplate(
        str(out_pdf),
        pagesize=A4,
        leftMargin=2.0 * cm,
        rightMargin=2.0 * cm,
        topMargin=2.0 * cm,
        bottomMargin=1.8 * cm,
        title="Laporan Tugas Proyek — Landing Page & Monetisasi SakuRapi Pro dengan Lynk.id",
        author=args.nama,
    )

    styles = getSampleStyleSheet()
    eyebrow = ParagraphStyle("Eyebrow", parent=styles["Normal"], fontName="Helvetica-Bold", fontSize=9, textColor=colors.HexColor("#065F46"))
    title_st = ParagraphStyle("DocTitle", parent=styles["Title"], fontName="Helvetica-Bold", fontSize=17.0, leading=22.0, textColor=colors.HexColor("#0F172A"), alignment=0, spaceAfter=6)
    h1_st = ParagraphStyle("H1", parent=styles["Heading1"], fontName="Helvetica-Bold", fontSize=13, leading=17, textColor=colors.HexColor("#065F46"), spaceBefore=12, spaceAfter=6)
    h2_st = ParagraphStyle("H2", parent=styles["Heading2"], fontName="Helvetica-Bold", fontSize=10.5, leading=14, textColor=colors.HexColor("#0F172A"), spaceBefore=10, spaceAfter=6)
    body_st = ParagraphStyle("Body", parent=styles["BodyText"], fontName="Helvetica", fontSize=9.5, leading=14.0, textColor=colors.HexColor("#1E293B"), spaceAfter=6)
    caption_st = ParagraphStyle("Caption", parent=styles["Normal"], fontName="Helvetica-Oblique", fontSize=8.4, leading=12, textColor=colors.HexColor("#475569"), alignment=1, spaceAfter=8)

    th_st = ParagraphStyle("TH", fontName="Helvetica-Bold", fontSize=8.6, leading=12, textColor=colors.white)
    th_ctr = ParagraphStyle("THC", parent=th_st, alignment=1)
    td_bold = ParagraphStyle("TDB", fontName="Helvetica-Bold", fontSize=8.6, leading=12.3, textColor=colors.HexColor("#0F172A"))
    td_norm = ParagraphStyle("TDN", fontName="Helvetica", fontSize=8.6, leading=12.3, textColor=colors.HexColor("#1E293B"))
    td_ctr = ParagraphStyle("TDC", parent=td_norm, alignment=1)

    story = [
        Paragraph("LAPORAN TUGAS PROYEK PERKULIAHAN — UNIVERSITAS PAMULANG", eyebrow),
        Paragraph("Membangun Landing Page &amp; Monetisasi Produk Digital dengan Lynk.id", title_st),
        Paragraph("Implementasi Conversion-Oriented Design, Aplikasi Keuangan Modern Fintech Studio &amp; Otomatisasi Pembayaran Digital — Studi Kasus: <b>SakuRapi Pro (v5.0)</b>", body_st),
        Spacer(1, 6),
    ]

    # Bagian 1: Identitas & Profil Bisnis
    story.append(Paragraph("1. Identitas &amp; Profil Bisnis", h1_st))
    id_raw = [
        ("Nama Mahasiswa", args.nama),
        ("NIM & Kelas", f"{args.nim} / {args.kelas}"),
        ("Program Studi / Kampus", "Teknik Informatika S-1 — Universitas Pamulang (UNPAM)"),
        ("Mata Kuliah", args.matkul),
        ("Dosen Pengampu", "Sofa Sofiana"),
        ("Nama Brand & Produk", "SakuRapi — Aplikasi Pengatur Pengeluaran Bulanan, Batas Aman Harian & Cloud Sync (v5.0)"),
        ("Kategori Penawaran", "Produk Digital Langganan (Web App + Installable PWA HP/Laptop + Bonus Workbook Excel 12 Bulan)"),
        ("Model Harga & Platform", "Langganan SakuRapi Pro Rp 9.900/bulan via Lynk.id + Real-Time Webhook ke Supabase Cloud"),
    ]
    id_rows = [[Paragraph(esc(k), td_bold), Paragraph(esc(v), td_norm)] for k, v in id_raw]
    id_tbl = Table(id_rows, colWidths=[5.2 * cm, 11.8 * cm])
    id_tbl.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (0, -1), colors.HexColor("#ECFDF5")),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
        ("PADDING", (0, 0), (-1, -1), 6),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
    ]))
    story.append(id_tbl)

    # Bagian 2: Tautan Aktif (Live URL)
    story.append(Paragraph("2. Tautan Aktif (Live URL)", h1_st))
    base = args.web_url.rstrip("/")
    url_raw = [
        ("Landing Page Konversi (Custom Domain)", f"{base}/"),
        ("Simulator Kesehatan Gaji Interaktif", f"{base}/simulator/"),
        ("Halaman Paket Harga Pro & FAQ", f"{base}/harga/"),
        ("Portal Masuk & Klaim Akses OTP", f"{base}/masuk/?tab=klaim"),
        ("Aplikasi Utama SakuRapi (Web & PWA)", f"{base}/app/"),
        ("Checkout Produk Digital (Lynk.id)", args.lynk_url),
        ("Webhook Otomasi Lisensi (Supabase)", "https://qrrdfbdzcozjdaysfimi.supabase.co/functions/v1/lynk-webhook"),
    ]
    url_rows = [[Paragraph("Komponen Akses", th_st), Paragraph("Tautan Aktif / Endpoint Produksi", th_st)]]
    url_rows.extend([[Paragraph(esc(k), td_bold), Paragraph(esc(v), td_norm)] for k, v in url_raw])
    url_tbl = Table(url_rows, colWidths=[6.0 * cm, 11.0 * cm])
    url_tbl.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#065F46")),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
        ("PADDING", (0, 0), (-1, -1), 6),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
    ]))
    story.append(url_tbl)

    # Bagian 3: Konsep Bisnis Singkat & Lean Canvas
    story.append(Paragraph("3. Konsep Bisnis Singkat &amp; Lean Canvas", h1_st))
    story.append(Paragraph(
        "<b>Segmen Target Pasar:</b> Karyawan urban, fresh graduate anak kos, freelancer, serta pasangan muda di Indonesia dengan penghasilan Rp 4 juta hingga Rp 20 juta per bulan yang aktif bertransaksi menggunakan QRIS, e-wallet, dan PayLater, namun kesulitan menjaga batas pengeluaran harian hingga gajian berikutnya.",
        body_st,
    ))
    story.append(Paragraph(
        "<b>Masalah yang Diselesaikan (Pain &amp; Gain):</b> Mayoritas pekerja merasa gaji cepat habis sebelum tanggal tua akibat pengeluaran mikro (kopi, ongkir, belanja impulsif) tanpa batas harian yang jelas, siklus gajian tanggal 25/28 tidak selaras dengan kalender tanggal 1-30, serta aplikasi budgeting asing mengenakan biaya langganan Rp 75.000-Rp 150.000 per bulan. <b>SakuRapi Pro</b> hadir sebagai Web App + Installable PWA dengan Catat Cepat 1 baris Bahasa Indonesia, Batas Aman Harian otomatis sesuai tanggal gajian, Amplop Budget 50/30/20 (dilengkapi 1-klik Bagi Otomatis), Penjaga Tagihan &amp; Rasio Cicilan (DSR), serta sinkronisasi Cloud lintas HP dan laptop.",
        body_st,
    ))
    story.append(Paragraph(
        "<b>Strategi Penetapan Harga &amp; Monetisasi Lynk.id:</b> Diterapkan strategi <i>Price Anchoring</i> dari harga normal Rp 19.000/bulan menjadi <b>Rp 9.900/bulan</b> (hemat 48%, lebih murah dari segelas kopi susu). Integrasi Webhook resmi <b>Lynk.id</b> ke Supabase Edge Function secara otomatis mencatat pelunasan, menerbitkan kode lisensi unik <b>SR-XXXX-XXXX-XXXX</b>, dan mengaktifkan akun Pro 30 hari melalui verifikasi OTP email 6 digit beserta unduhan bonus Workbook Excel 12 Bulan.",
        body_st,
    ))

    lean_png = REPORT_DIR / "Lean_Canvas_SakuRapi.png"
    if lean_png.exists():
        story.append(KeepTogether([
            Paragraph("3.1 Diagram 9-Block Lean Canvas — SakuRapi Pro (v5.0)", h2_st),
            scaled_image(lean_png, max_w=17.0 * cm, max_h=11.0 * cm),
            Paragraph("Gambar 1. Lean Canvas 9 Blok (Ash Maurya) untuk model bisnis produk digital SakuRapi Pro dengan monetisasi Lynk.id.", caption_st),
        ]))

    story.append(PageBreak())

    # Bagian 4: Lampiran Bukti Implementasi (Screenshot & Bukti Transaksi Nyata)
    story.append(Paragraph("4. Lampiran Bukti Implementasi &amp; Pengujian Sistem", h1_st))
    story.append(Paragraph("<b>(a) Tampilan Landing Page Versi Desktop &amp; Mobile (Optimasi 2.5D Ringan)</b>", h2_st))
    story.append(Paragraph(
        "Landing page menerapkan conversion-oriented design dengan panggung interaktif 2.5D ringan (tanpa beban WebGL berat), navigasi 4 menu tanpa duplikasi (Beranda, Simulator Gaji, Harga &amp; FAQ, Masuk), tur visual seluruh isi aplikasi, tabel perbandingan, dan responsivitas penuh pada desktop (1280px) maupun mobile (390px).",
        body_st,
    ))

    desk_png = ASSETS_DIR / "screenshot_desktop.png"
    mob_png = ASSETS_DIR / "screenshot_mobile.png"
    if desk_png.exists() and mob_png.exists():
        img_tbl = Table(
            [[scaled_image(desk_png, 11.4 * cm, 11.5 * cm), scaled_image(mob_png, 4.6 * cm, 11.5 * cm)]],
            colWidths=[11.8 * cm, 5.2 * cm],
        )
        img_tbl.setStyle(TableStyle([
            ("ALIGN", (0, 0), (-1, -1), "CENTER"),
            ("VALIGN", (0, 0), (-1, -1), "TOP"),
            ("BOX", (0, 0), (0, 0), 0.5, colors.HexColor("#CBD5E1")),
            ("BOX", (1, 0), (1, 0), 0.5, colors.HexColor("#CBD5E1")),
            ("PADDING", (0, 0), (-1, -1), 4),
        ]))
        story.append(img_tbl)
        story.append(Paragraph("Gambar 2. Tampilan Landing Page Live SakuRapi — Kiri: Desktop (1280px) | Kanan: Mobile (500px).", caption_st))

    sim_png = ASSETS_DIR / "screenshot_simulator.png"
    harga_png = ASSETS_DIR / "screenshot_harga.png"
    if sim_png.exists() and harga_png.exists():
        story.append(KeepTogether([
            Paragraph("<b>(b) Simulator Kesehatan Gaji Interaktif &amp; Halaman Penawaran Pro (Lynk.id)</b>", h2_st),
            Table(
                [[scaled_image(sim_png, 8.2 * cm, 7.2 * cm), scaled_image(harga_png, 8.2 * cm, 7.2 * cm)]],
                colWidths=[8.5 * cm, 8.5 * cm],
                style=TableStyle([
                    ("ALIGN", (0, 0), (-1, -1), "CENTER"),
                    ("VALIGN", (0, 0), (-1, -1), "TOP"),
                    ("BOX", (0, 0), (0, 0), 0.5, colors.HexColor("#CBD5E1")),
                    ("BOX", (1, 0), (1, 0), 0.5, colors.HexColor("#CBD5E1")),
                    ("PADDING", (0, 0), (-1, -1), 4),
                ]),
            ),
            Paragraph("Gambar 3. Kiri: Simulator Gaji Interaktif (/simulator/) | Kanan: Halaman Paket Pro Rp 9.900/bulan &amp; FAQ (/harga/).", caption_st),
        ]))

    story.append(PageBreak())
    story.append(Paragraph("<b>(c) Portal Klaim Akses OTP &amp; Keamanan Akun Pasca-Bayar</b>", h2_st))
    portal_png = ASSETS_DIR / "screenshot_portal_gate.png"
    if portal_png.exists():
        story.append(scaled_image(portal_png, 16.0 * cm, 9.2 * cm))
        story.append(Paragraph("Gambar 4. Portal Masuk &amp; Klaim Akses Lynk.id (/masuk/?tab=klaim) dengan verifikasi OTP email 6 digit dan auto-redirect ke dashboard.", caption_st))

    story.append(Paragraph("<b>(d) Bukti 2 Transaksi Pembeli Nyata &amp; Otomatisasi Webhook Lynk.id -&gt; Supabase</b>", h2_st))
    story.append(Paragraph(
        "Pengujian end-to-end dilakukan langsung pada halaman checkout produksi <b>Lynk.id</b> menggunakan 2 akun pembeli berbeda (voucher uji coba <b>SAKURAPI100</b>). Kedua transaksi berhasil memicu Webhook <i>lynk-webhook</i> secara otomatis, menerbitkan lisensi unik per akun, mengirim OTP verifikasi email, dan membuka akses penuh ke aplikasi SakuRapi Pro.",
        body_st,
    ))

    tx_rows = [
        [
            Paragraph("No", th_ctr),
            Paragraph("Pembeli &amp; Email", th_st),
            Paragraph("ID Transaksi Lynk.id", th_st),
            Paragraph("Nilai / Voucher", th_st),
            Paragraph("Lisensi &amp; Status Akun", th_st),
        ],
        [
            Paragraph("1", td_ctr),
            Paragraph("<b>Kimy Eka Ardiansyah</b><br/><font size='7.8'>indomaseleraku@gmail.com</font>", td_norm),
            Paragraph("<font size='7.8'>lynk_20261211_195526_<br/>indomaseleraku</font><br/><i>11 Des 2026</i>", td_norm),
            Paragraph("Rp 9.900<br/>Voucher: SAKURAPI100<br/><b>PAID</b>", td_norm),
            Paragraph("<b>SR-ABEA-0890-FBD5</b><br/>Pro Aktif s/d 11 Jan 2027", td_norm),
        ],
        [
            Paragraph("2", td_ctr),
            Paragraph("<b>Surti</b><br/><font size='7.8'>calonhengkerterbaik@gmail.com</font>", td_norm),
            Paragraph("<font size='7.8'>lynk_9890b9871d0ad2bf<br/>b210874d3d407a5b</font><br/><i>13 Des 2026, 15:49 WIB</i>", td_norm),
            Paragraph("Rp 9.900<br/>Voucher: SAKURAPI100<br/><b>PAID</b>", td_norm),
            Paragraph("<b>SR-CA5B-DFB1-BAEF</b><br/>Pro Aktif s/d 13 Jan 2027", td_norm),
        ],
    ]
    tx_tbl = Table(tx_rows, colWidths=[0.8 * cm, 5.1 * cm, 4.1 * cm, 3.1 * cm, 3.9 * cm])
    tx_tbl.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#065F46")),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
        ("PADDING", (0, 0), (-1, -1), 5.5),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
    ]))
    story.append(tx_tbl)
    story.append(Paragraph("Tabel 1. Bukti 2 transaksi pembeli nyata melalui Lynk.id yang tercatat otomatis di tabel produksi public.fin_payments &amp; public.fin_accounts.", caption_st))

    story.append(make_info_box(
        "<b>Ringkasan Pengujian Keamanan &amp; Kualitas Produksi:</b> Seluruh alur autentikasi dilindungi pembatasan percobaan (rate-limit), verifikasi OTP email 6 digit, isolasi data antar-akun berbasis Row Level Security (RLS), validasi kedaluwarsa langganan otomatis di server, proteksi CSV formula-injection, serta arsitektur PWA siap install di desktop dan mobile.",
        body_st,
    ))

    # Bagian 5: Lembar Penilaian Tugas
    story.append(PageBreak())
    story.append(Paragraph("5. Lembar Penilaian Tugas (Diisi oleh Dosen)", h1_st))
    rubric_raw = [
        ("Struktur & Copywriting", "30%", "Headline menarik, alur persuasif jelas (pain-gain-solution), bahasa rapi, dan tombol CTA efektif."),
        ("Desain & UI/UX", "25%", "Tata letak bersih, pemilihan warna & tipografi konsisten, visual produk jelas, responsif mobile."),
        ("Fungsionalitas Sistem Pembayaran", "30%", "Tautan Lynk.id aktif tanpa error, alur checkout lancar, dan aktivasi produk otomatis terkonfirmasi."),
        ("Kelengkapan Laporan & Pengujian", "15%", "Dokumen rapi, analisis target pasar logis, dan bukti 2 transaksi pembeli nyata lengkap."),
    ]
    rubric_rows = [[Paragraph("Kriteria Penilaian", th_st), Paragraph("Bobot", th_ctr), Paragraph("Indikator Keberhasilan", th_st)]]
    rubric_rows.extend([[Paragraph(esc(k), td_bold), Paragraph(esc(b), td_ctr), Paragraph(esc(i), td_norm)] for k, b, i in rubric_raw])
    rtbl = Table(rubric_rows, colWidths=[4.8 * cm, 1.8 * cm, 10.4 * cm])
    rtbl.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#065F46")),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
        ("PADDING", (0, 0), (-1, -1), 6),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
    ]))
    story.append(rtbl)
    story.append(Spacer(1, 10))

    grade_raw = [
        ("Nama Mahasiswa", f":  {args.nama}"),
        ("NIM & Kelas", f":  {args.nim} / {args.kelas}"),
        ("Nama Produk / URL Checkout", f":  SakuRapi Pro (v5.0)  |  {args.lynk_url}"),
        ("URL Website Produksi", f":  {args.web_url}"),
        ("Nilai Akhir & Catatan Dosen", ":  ............ / 100    |    Catatan: ................................................................."),
    ]
    grade_rows = [[Paragraph(esc(k), td_bold), Paragraph(esc(v), td_norm)] for k, v in grade_raw]
    gtbl = Table(grade_rows, colWidths=[5.2 * cm, 11.8 * cm])
    gtbl.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (0, -1), colors.HexColor("#ECFDF5")),
        ("GRID", (0, 0), (-1, -1), 0.6, colors.HexColor("#0F172A")),
        ("PADDING", (0, 0), (-1, -1), 7),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
    ]))
    story.append(gtbl)

    doc.build(story)
    print(f"[OK] Built academic report PDF: {out_pdf} ({out_pdf.stat().st_size} bytes)")
    return out_pdf


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Build SakuRapi Pro Academic Report PDF")
    parser.add_argument("--nama", default="Kimy Eka Ardiansyah")
    parser.add_argument("--nim", default="241011401392")
    parser.add_argument("--kelas", default="05TPLP006")
    parser.add_argument("--matkul", default="Kewirausahaan Digital / Sistem Informasi Berbasis Web")
    parser.add_argument("--web-url", default="https://sakurapi.kimyekaardiansyah.my.id/")
    parser.add_argument("--lynk-url", default="https://lynk.id/arkyma/dndwpkgmnmnq/checkout")
    return parser.parse_args()


if __name__ == "__main__":
    build_report(parse_args())

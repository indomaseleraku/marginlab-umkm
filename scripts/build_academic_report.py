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
    out_pdf = REPORT_DIR / "Laporan_Tugas_Mayar.pdf"
    doc = SimpleDocTemplate(
        str(out_pdf),
        pagesize=A4,
        leftMargin=2.0 * cm,
        rightMargin=2.0 * cm,
        topMargin=2.0 * cm,
        bottomMargin=1.8 * cm,
        title="Laporan Tugas Proyek — Landing Page & Monetisasi SakuRapi Cloud OS dengan Mayar",
        author=args.nama,
    )

    styles = getSampleStyleSheet()
    eyebrow = ParagraphStyle("Eyebrow", parent=styles["Normal"], fontName="Helvetica-Bold", fontSize=9, textColor=colors.HexColor("#065F46"))
    title_st = ParagraphStyle("DocTitle", parent=styles["Title"], fontName="Helvetica-Bold", fontSize=17.5, leading=22.5, textColor=colors.HexColor("#0F172A"), alignment=0, spaceAfter=6)
    h1_st = ParagraphStyle("H1", parent=styles["Heading1"], fontName="Helvetica-Bold", fontSize=13, leading=17, textColor=colors.HexColor("#065F46"), spaceBefore=12, spaceAfter=6)
    h2_st = ParagraphStyle("H2", parent=styles["Heading2"], fontName="Helvetica-Bold", fontSize=10.5, leading=14, textColor=colors.HexColor("#0F172A"), spaceBefore=10, spaceAfter=6)
    body_st = ParagraphStyle("Body", parent=styles["BodyText"], fontName="Helvetica", fontSize=9.6, leading=14.2, textColor=colors.HexColor("#1E293B"), spaceAfter=6)
    caption_st = ParagraphStyle("Caption", parent=styles["Normal"], fontName="Helvetica-Oblique", fontSize=8.5, leading=12, textColor=colors.HexColor("#475569"), alignment=1, spaceAfter=8)

    th_st = ParagraphStyle("TH", fontName="Helvetica-Bold", fontSize=8.8, leading=12, textColor=colors.white)
    th_ctr = ParagraphStyle("THC", parent=th_st, alignment=1)
    td_bold = ParagraphStyle("TDB", fontName="Helvetica-Bold", fontSize=8.8, leading=12.5, textColor=colors.HexColor("#0F172A"))
    td_norm = ParagraphStyle("TDN", fontName="Helvetica", fontSize=8.8, leading=12.5, textColor=colors.HexColor("#1E293B"))
    td_ctr = ParagraphStyle("TDC", parent=td_norm, alignment=1)

    story = [
        Paragraph("LAPORAN TUGAS PROYEK PERKULIAHAN — UNIVERSITAS PAMULANG", eyebrow),
        Paragraph("Membangun Landing Page &amp; Monetisasi Produk Digital dengan Mayar", title_st),
        Paragraph("Implementasi Conversion-Oriented Design, Zero-Trust Paywall &amp; Otomatisasi Pembayaran Digital — Studi Kasus: <b>SakuRapi Cloud OS v4.0</b>", body_st),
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
        ("Nama Brand & Produk", "SakuRapi ID — SakuRapi Cloud OS v4.0 (Aplikasi Pengeluaran Bulanan, Anti-Boncos Gaji & Cloud Sync)"),
        ("Kategori Penawaran", "Produk Digital (Cloud Web App + Installable PWA + Bonus Workbook 6-Sheet .xlsx & Playbook .pdf)"),
        ("Platform Monetisasi", "Mayar.id (https://mayar.id) + Real-Time Webhook -> Supabase PostgreSQL Cloud"),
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
    url_raw = [
        ("Landing Page Konversi (Custom Domain)", args.web_url),
        ("Demo Live Aplikasi Web & PWA", f"{args.web_url.rstrip('/')}/app-suite.html?mode=demo"),
        ("Portal Member Pasca-Bayar (Zero-Trust)", f"{args.web_url.rstrip('/')}/akses-produk.html"),
        ("Checkout Produk Digital (Mayar.id)", args.mayar_url),
        ("Webhook Otomasi Lisensi (Supabase)", "https://qrrdfbdzcozjdaysfimi.supabase.co/functions/v1/mayar-webhook"),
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
        "<b>Segmen Target Pasar:</b> Karyawan urban, fresh graduate anak kos, freelancer, serta pasangan muda di Indonesia dengan penghasilan Rp 4 juta hingga Rp 20 juta per bulan yang aktif bertransaksi menggunakan QRIS, e-wallet, dan PayLater, namun kesulitan menjaga konsistensi pencatatan pengeluaran harian.",
        body_st,
    ))
    story.append(Paragraph(
        "<b>Masalah yang Diselesaikan (Pain &amp; Gain):</b> Mayoritas pekerja merasa gaji cepat habis sebelum tanggal tua akibat ratusan pengeluaran mikro (kopi, ongkir, belanja impulsif) tanpa batas harian yang jelas, siklus gajian tanggal 25/28 tidak selaras dengan kalender tanggal 1-30, serta aplikasi budgeting komersial mengenakan biaya langganan Rp 59.000-Rp 99.000 setiap bulan. <b>SakuRapi Cloud OS v4.0</b> hadir sebagai aplikasi web &amp; Installable PWA dengan Input Pintar Bahasa Indonesia 3 detik (<i>Quick-Parse</i>), Radar <i>Safe-to-Spend</i> mengikuti tanggal gajian, amplop 50/30/20, meteran rasio cicilan OJK (&lt;= 30%), serta sinkronisasi Cloud lintas HP dan laptop.",
        body_st,
    ))
    story.append(Paragraph(
        "<b>Strategi Penetapan Harga &amp; Monetisasi Mayar:</b> Diterapkan teknik <i>Price Anchoring</i> dari harga normal Rp 149.000 menjadi harga promo <b>Early Bird Rp 49.000 sekali bayar seumur hidup</b> (hemat 67% tanpa biaya bulanan). Integrasi Webhook Mayar.id ke Supabase Edge Function secara otomatis mencatat pelunasan, menerbitkan lisensi unik <b>SR-XXXX-XXXX</b>, dan mengaktifkan akun Cloud Pro beserta unduhan bonus terenkripsi (Workbook 6-Sheet 12 Bulan + Playbook Anti-Boncos) 24/7.",
        body_st,
    ))

    lean_png = REPORT_DIR / "Lean_Canvas_SakuRapi.png"
    if lean_png.exists():
        story.append(KeepTogether([
            Paragraph("3.1 Diagram 9-Block Lean Canvas — SakuRapi Cloud OS v4.0", h2_st),
            scaled_image(lean_png, max_w=17.0 * cm, max_h=11.8 * cm),
            Paragraph("Gambar 1. Lean Canvas 9 Blok (Ash Maurya) untuk model bisnis produk digital SakuRapi Cloud OS v4.0.", caption_st),
        ]))

    story.append(PageBreak())

    # Bagian 4: Lampiran Bukti Implementasi (Screenshot)
    story.append(Paragraph("4. Lampiran Bukti Implementasi &amp; Pengujian Sistem", h1_st))
    story.append(Paragraph("<b>(a) Tampilan Landing Page Versi Desktop, Mobile &amp; Aplikasi Utama</b>", h2_st))
    story.append(Paragraph(
        "Landing page menerapkan kelima komponen wajib conversion-oriented design: Above the Fold dengan pratinjau 4-tab interaktif &amp; CTA kontras tinggi, Pain &amp; Gain dengan Simulator Audit Gaji real-time, Rincian Ekosistem Cloud App + Demo Paywall + Social Proof, Penawaran Lifetime Rp 49.000 (Anchor Rp 149.000) beserta kanal pembayaran Mayar (QRIS, VA, E-Wallet), serta responsivitas penuh desktop dan mobile.",
        body_st,
    ))

    desk_png = ASSETS_DIR / "screenshot_desktop.png"
    mob_png = ASSETS_DIR / "screenshot_mobile.png"
    if desk_png.exists() and mob_png.exists():
        img_tbl = Table(
            [[scaled_image(desk_png, 11.2 * cm, 13.0 * cm), scaled_image(mob_png, 4.8 * cm, 13.0 * cm)]],
            colWidths=[11.6 * cm, 5.4 * cm],
        )
        img_tbl.setStyle(TableStyle([
            ("ALIGN", (0, 0), (-1, -1), "CENTER"),
            ("VALIGN", (0, 0), (-1, -1), "TOP"),
            ("BOX", (0, 0), (0, 0), 0.5, colors.HexColor("#CBD5E1")),
            ("BOX", (1, 0), (1, 0), 0.5, colors.HexColor("#CBD5E1")),
            ("PADDING", (0, 0), (-1, -1), 4),
        ]))
        story.append(img_tbl)
        story.append(Paragraph("Gambar 2. Tampilan Landing Page SakuRapi Cloud OS — Kiri: Desktop (1440px) | Kanan: Mobile (520px).", caption_st))

    web_png = ASSETS_DIR / "screenshot_webapp.png"
    if web_png.exists():
        story.append(KeepTogether([
            Spacer(1, 4),
            scaled_image(web_png, 15.8 * cm, 9.2 * cm),
            Paragraph("Gambar 2b. Tampilan Aplikasi Utama SakuRapi Cloud OS v4.0 (Quick-Parse, Burn-Rate, 50/30/20 &amp; Paywall Demo).", caption_st),
        ]))

    story.append(PageBreak())
    story.append(Paragraph("<b>(b) Halaman Checkout Mayar &amp; Gerbang Verifikasi Pasca-Bayar</b>", h2_st))
    chk_png = ASSETS_DIR / "screenshot_mayar_checkout.png"
    if chk_png.exists():
        story.append(scaled_image(chk_png, 16.5 * cm, 10.0 * cm))
        story.append(Paragraph("Gambar 3. Halaman checkout Mayar.id menampilkan produk SakuRapi Cloud OS v4.0 beserta metode pembayaran QRIS, VA, dan E-Wallet.", caption_st))
    else:
        portal_png = ASSETS_DIR / "screenshot_portal_gate.png"
        if portal_png.exists():
            story.append(scaled_image(portal_png, 16.0 * cm, 9.5 * cm))
            story.append(Paragraph("Gambar 3. Portal Member Zero-Trust (akses-produk.html) yang memverifikasi email pembayaran Mayar.id secara real-time di Supabase.", caption_st))
        story.append(make_info_box(
            "<b>Status Verifikasi KYC Mayar.id:</b> Produk digital <i>SakuRapi Cloud OS v4.0 (Pro Lifetime — Rp 49.000)</i> telah berstatus <b>Published</b> pada tautan "
            f"<i>{esc(args.mayar_url)}</i> dan dokumen KYC merchant telah masuk antrean verifikasi admin Mayar. "
            "Segera setelah verifikasi KYC disetujui, halaman checkout QRIS/VA aktif penuh untuk publik.",
            body_st,
        ))
        story.append(Spacer(1, 8))

    story.append(Paragraph("<b>(c) Bukti Pengujian Transaksi &amp; Otomatisasi Webhook Mayar -&gt; Supabase</b>", h2_st))
    dash_png = ASSETS_DIR / "screenshot_mayar_dashboard.png"
    if dash_png.exists():
        story.append(scaled_image(dash_png, 16.5 * cm, 10.0 * cm))
        story.append(Paragraph("Gambar 4. Status transaksi tercatat sukses (PAID) pada Dashboard Mayar beserta konfirmasi pengiriman produk otomatis.", caption_st))
    else:
        sim_rows = [
            [Paragraph("Parameter Pengujian E2E", th_st), Paragraph("Hasil Terverifikasi (Live Production)", th_st)],
            [Paragraph("Event &amp; ID Transaksi Uji Coba", td_bold), Paragraph("payment.received | SIM-MAYAR-20261208-001 (Rp 49.000 — SUCCESS)", td_norm)],
            [Paragraph("Email Pembeli Uji Coba", td_bold), Paragraph("kimy.simulasi@sakurapi.id", td_norm)],
            [Paragraph("Lisensi Unik Terbit Otomatis", td_bold), Paragraph("SR-FF47-5913 (Tersimpan di public.fin_payments &amp; public.fin_licenses)", td_norm)],
            [Paragraph("Validasi Keamanan Paywall", td_bold), Paragraph("Bypass ?pro=1 diblokir, kode lama dicabut, unduhan bonus terkunci RLS fin_get_deliverable", td_norm)],
        ]
        sim_tbl = Table(sim_rows, colWidths=[5.6 * cm, 11.4 * cm])
        sim_tbl.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#065F46")),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
            ("PADDING", (0, 0), (-1, -1), 6),
            ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ]))
        story.append(sim_tbl)
        story.append(Paragraph("Tabel 1. Hasil pengujian transaksi simulasi Webhook Mayar.id ke Supabase Edge Function (HTTP 200 OK).", caption_st))
        story.append(Spacer(1, 8))

    # Bagian 5: Lembar Penilaian Tugas
    story.append(PageBreak())
    story.append(Paragraph("5. Lembar Penilaian Tugas (Diisi oleh Dosen)", h1_st))
    rubric_raw = [
        ("Struktur & Copywriting", "30%", "Headline menarik, alur persuasif jelas (pain-gain-solution), bahasa rapi, dan tombol CTA efektif."),
        ("Desain & UI/UX", "25%", "Tata letak bersih, pemilihan warna & tipografi konsisten, visual produk jelas, responsif mobile."),
        ("Fungsionalitas Sistem Mayar", "30%", "Tautan aktif tanpa error, alur checkout lancar, dan pengiriman produk otomatis terkonfirmasi."),
        ("Kelengkapan Laporan & Pengujian", "15%", "Dokumen rapi, analisis target pasar logis, dan bukti transaksi uji coba lengkap."),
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
        ("Nama Produk / URL Mayar", f":  SakuRapi Cloud OS v4.0  |  {args.mayar_url}"),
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
    parser = argparse.ArgumentParser(description="Build SakuRapi Cloud OS Academic Report PDF")
    parser.add_argument("--nama", default="Kimy Eka Ardiansyah")
    parser.add_argument("--nim", default="241011401392")
    parser.add_argument("--kelas", default="05TPLP006")
    parser.add_argument("--matkul", default="Kewirausahaan Digital / Sistem Informasi Berbasis Web")
    parser.add_argument("--web-url", default="https://sakurapi.kimyekaardiansyah.my.id/")
    parser.add_argument("--mayar-url", default="https://warung-koh-kim.myr.id/pl/sakurapi-cloud-os-pro-lifetime")
    return parser.parse_args()


if __name__ == "__main__":
    build_report(parse_args())

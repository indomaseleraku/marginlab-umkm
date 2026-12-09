import base64
import json
import os
import sys
import urllib.request
import zipfile
from pathlib import Path
from xml.sax.saxutils import escape as xml_escape
from openpyxl import Workbook
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import cm
from reportlab.platypus import PageBreak, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")

SCRIPTS_DIR = Path(__file__).resolve().parent
if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))

from personal_excel_builder import build_personal_workbook

ROOT = SCRIPTS_DIR.parent
OUT_DIR = ROOT / "product-deliverables"
OUT_DIR.mkdir(parents=True, exist_ok=True)


def esc(text: str) -> str:
    return xml_escape(str(text))


def make_wrapped_table(
    rows: list[list[str]],
    col_widths: list[float],
    header_bg: str = "#0F172A",
    font_size: float = 8.9,
    pad: int = 7,
    center_cols: tuple[int, ...] = (),
) -> Table:
    th_l = ParagraphStyle("THL", fontName="Helvetica-Bold", fontSize=font_size, leading=font_size + 3.2, textColor=colors.white)
    th_c = ParagraphStyle("THC", parent=th_l, alignment=1)
    td_l = ParagraphStyle("TDL", fontName="Helvetica", fontSize=font_size, leading=font_size + 3.4, textColor=colors.HexColor("#1E293B"))
    td_c = ParagraphStyle("TDC", parent=td_l, alignment=1)

    wrapped = []
    for r_i, row in enumerate(rows):
        wrapped.append([
            Paragraph(esc(v), (th_c if c_i in center_cols else th_l) if r_i == 0 else (td_c if c_i in center_cols else td_l))
            for c_i, v in enumerate(row)
        ])

    t = Table(wrapped, colWidths=col_widths, repeatRows=1)
    t.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor(header_bg)),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
        ("TOPPADDING", (0, 0), (-1, -1), pad),
        ("BOTTOMPADDING", (0, 0), (-1, -1), pad),
        ("LEFTPADDING", (0, 0), (-1, -1), 7),
        ("RIGHTPADDING", (0, 0), (-1, -1), 7),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#F8FAFC")]),
    ]))
    return t


def make_callout(html_text: str, style: ParagraphStyle, bg: str, border: str) -> Table:
    t = Table([[Paragraph(html_text, style)]], colWidths=[17.0 * cm])
    t.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor(bg)),
        ("BOX", (0, 0), (-1, -1), 0.9, colors.HexColor(border)),
        ("TOPPADDING", (0, 0), (-1, -1), 9),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 9),
        ("LEFTPADDING", (0, 0), (-1, -1), 11),
        ("RIGHTPADDING", (0, 0), (-1, -1), 11),
    ]))
    return t


CHAPTERS = [
    (
        "BAB 01",
        "Anatomi 'Gaji Numpang Lewat': 5 Bocor Halus Tanggal Tua",
        "Mayoritas pekerja, freelancer, dan pasangan muda di Indonesia tidak bangkrut karena membeli mobil mewah, melainkan karena ribuan transaksi mikro tanpa batas harian: kopi Rp 25.000, ongkir pesan-antar makanan, langganan streaming auto-debit, serta cicilan PayLater nominal kecil yang menumpuk di awal bulan.",
        "Rumus Anti-Boncos: Safe-to-Spend Harian = (Sisa Plafon Gaji - Tagihan Belum Lunas - Cadangan Aman) / Sisa Hari Menuju Gajian.",
        [
            ["Sumber Bocor Halus", "Rata-Rata per Hari", "Total Menguap / Tahun", "Solusi di SakuRapi Cloud OS"],
            ["Kopi & Jajan Sore + Ongkir", "Rp 38.000 / hari", "Rp 13.870.000 / thn", "Amplop Makan & Alert Kuning 75%"],
            ["Checkout Impulsif Malam Hari", "Rp 25.000 / hari", "Rp 9.125.000 / thn", "Aturan Tunda 48 Jam + Radar Harian"],
            ["Bunga & Biaya Admin PayLater", "Rp 12.000 / hari", "Rp 4.380.000 / thn", "Meteran DSR OJK <= 30% di Tab 04"],
            ["Langganan Digital Tak Terpakai", "Rp 6.500 / hari", "Rp 2.372.500 / thn", "Audit Tagihan Rutin Bulanan"],
        ],
    ),
    (
        "BAB 02",
        "Metode Amplop Gaji 50 / 30 / 20 & Siklus Gajian Tanggal 25",
        "Kesalahan terbesar pencatatan manual di Excel adalah mengikuti tanggal 1-30 padahal gaji masuk setiap tanggal 25. Di SakuRapi Cloud OS, begitu gaji masuk pada tanggal 25, lakukan pemisahan 3 rekening di jam pertama sebelum sempat terpakai belanja harian.",
        "Arsitektur 3 Rekening Gajian: Rekening 1 Payroll & Tagihan (50%) -> E-Wallet Jajan Terbatas (30%) -> Rekening Tabungan Terpisah (20%).",
        [
            ["Pos Alokasi Gaji", "Porsi Ideal", "Contoh Gaji Rp 8,5 Juta", "Aturan Disiplin Eksekusi"],
            ["Kebutuhan Pokok Wajib", "50% Gaji", "Rp 4.250.000", "Kos/KPR, makan utama, transport, listrik, WiFi"],
            ["Gaya Hidup & Hiburan", "30% Gaji", "Rp 2.550.000", "Top-up ke dompet QRIS mingguan agar terkendali"],
            ["Tabungan & Pelunasan Utang", "20% Gaji", "Rp 1.700.000", "Pindahkan otomatis di Hari ke-1 gajian masuk"],
        ],
    ),
    (
        "BAB 03",
        "Strategi Memutus Jerat PayLater & Membangun Dana Darurat 6x",
        "Standar kesehatan finansial OJK menetapkan total seluruh cicilan utang (KPR, kendaraan, kartu kredit, dan PayLater) wajib berada di bawah 30% penghasilan bulanan. Jika rasio DSR Anda di SakuRapi menyala kuning/merah (>30%), hentikan utang konsumtif dan gunakan metode Debt Snowball.",
        "Urutan Prioritas: 1) Dana Darurat Mini Rp 3-5 Juta -> 2) Lunasi PayLater Berbunga Tinggi -> 3) Genapkan Dana Darurat 6x Pengeluaran.",
        [
            ["Profil Risiko Pekerjaan", "Target Dana Darurat", "Instrumen Penyimpanan Aman", "Likuiditas Pencairan"],
            ["Lajang / Karyawan Tetap", "4x - 6x Pengeluaran Bulanan", "Tabungan Bunga Harian / Deposito", "Cair instan 24/7 tanpa penalti"],
            ["Freelancer / Komisi Variabel", "8x - 12x Pengeluaran Bulanan", "50% Bank Digital + 50% RDPU", "Cair T+0 s.d. T+1 hari kerja"],
            ["Menikah dengan Tanggungan", "9x - 12x Pengeluaran Bulanan", " Rekening Terpisah + Reksa Dana Pasar Uang", "Aman dari kartu ATM belanja harian"],
        ],
    ),
    (
        "BAB 04",
        "Ritual 3 Detik dengan SakuRapi Cloud OS & Audit Akhir Bulan",
        "Konsistensi mengalahkan kesempurnaan. Anda tidak perlu mencatat sampai selisih Rp 100 perak—cukup install PWA SakuRapi ke layar utama HP, ketik singkat di bar Quick-Parse setiap selesai scan QRIS, dan lakukan evaluasi 10 menit setiap malam gajian.",
        "Contoh Quick-Parse SakuRapi: 'Kopi 22rb qris' | 'Bensin 55k bca' | 'Gaji Desember +8.5jt bca'",
        [
            ["Waktu Eksekusi", "Tindakan di SakuRapi Cloud OS", "Target Hasil"],
            ["Setiap Selesai Bayar QRIS (3 Detik)", "Ketik singkat di bar Quick-Parse HP", "Saldo dompet & jatah harian selalu akurat"],
            ["Hari Gajian Masuk (10 Menit)", "Klik 'Bagi Otomatis 50/30/20' & bayar tagihan rutin", "Tabungan 20% aman di awal siklus"],
            ["Minggu ke-3 / Tanggal Tua", "Cek Grafik Burn-Rate & amplop berstatus WASPADA", "Nol defisit & nol gesek PayLater darurat"],
        ],
    ),
]


def draw_chrome(canvas, doc) -> None:
    canvas.saveState()
    w, h = A4
    if doc.page > 1:
        canvas.setStrokeColor(colors.HexColor("#CBD5E1"))
        canvas.setLineWidth(0.5)
        canvas.line(2.0 * cm, h - 1.5 * cm, w - 2.0 * cm, h - 1.5 * cm)
        canvas.setFont("Helvetica-Bold", 8)
        canvas.setFillColor(colors.HexColor("#0F172A"))
        canvas.drawString(2.0 * cm, h - 1.3 * cm, "SAKURAPI ID v4.0 — PLAYBOOK ANTI-BONCOS GAJI & KEUANGAN PRIBADI")
        canvas.setFont("Helvetica", 8)
        canvas.setFillColor(colors.HexColor("#64748B"))
        canvas.line(2.0 * cm, 1.45 * cm, w - 2.0 * cm, 1.45 * cm)
        canvas.drawString(2.0 * cm, 1.05 * cm, "Panduan Resmi Pendamping SakuRapi Cloud OS (PWA & Cloud Sync)")
        canvas.drawRightString(w - 2.0 * cm, 1.05 * cm, f"Halaman {doc.page}")
    canvas.restoreState()


def build_playbook(pdf_path: Path) -> None:
    doc = SimpleDocTemplate(str(pdf_path), pagesize=A4, leftMargin=2.0 * cm, rightMargin=2.0 * cm, topMargin=2.1 * cm, bottomMargin=2.0 * cm)
    styles = getSampleStyleSheet()
    tag = ParagraphStyle("Tag", parent=styles["Normal"], fontName="Helvetica-Bold", fontSize=10, textColor=colors.HexColor("#10B981"), spaceAfter=8)
    title = ParagraphStyle("Tit", parent=styles["Title"], fontName="Helvetica-Bold", fontSize=24, leading=30, textColor=colors.HexColor("#0F172A"), alignment=0, spaceAfter=12)
    h1 = ParagraphStyle("H1", parent=styles["Heading1"], fontName="Helvetica-Bold", fontSize=15.5, leading=20, textColor=colors.HexColor("#0F172A"), spaceAfter=8)
    body = ParagraphStyle("Bd", parent=styles["BodyText"], fontName="Helvetica", fontSize=10, leading=15.5, textColor=colors.HexColor("#1E293B"), spaceAfter=8)
    f_st = ParagraphStyle("FB", parent=body, fontName="Helvetica-Bold", fontSize=9.4, textColor=colors.HexColor("#064E3B"), spaceAfter=0)

    story = [
        Spacer(1, 2.0 * cm),
        Paragraph("SAKURAPI CLOUD OS v4.0 • PERSONAL FINANCE EDITION", tag),
        Paragraph("Playbook Anti-Boncos Gaji, Metode 50/30/20 &amp; Arsitektur Dana Darurat", title),
        Paragraph("Panduan taktis menghentikan kebocoran halus tanggal tua, memutus ketergantungan PayLater, dan menumbuhkan tabungan bersih bersama aplikasi SakuRapi Cloud OS.", body),
        Spacer(1, 0.5 * cm),
        make_callout(
            "<b>Ekosistem Lisensi Pro Lifetime Anda:</b><br/>"
            "• Aplikasi Utama: SakuRapi Cloud OS + Installable PWA (Sinkronisasi Database Cloud HP &amp; Laptop)<br/>"
            "• Bonus 1: Workbook 6-Sheet Rekap Net-Worth, Debt Snowball &amp; Proyeksi 12 Bulan (.xlsx)<br/>"
            "• Bonus 2: E-Book Playbook Anti-Boncos Gaji &amp; Lembar Cetak Evaluasi Bulanan (.pdf)",
            body, "#F8FAFC", "#0F172A",
        ),
        PageBreak(),
    ]

    for num, ch_title, intro, formula, tbl_rows in CHAPTERS:
        story.append(Paragraph(esc(num), tag))
        story.append(Paragraph(esc(ch_title), h1))
        story.append(Paragraph(esc(intro), body))
        story.append(Spacer(1, 0.2 * cm))
        story.append(make_callout(esc(formula), f_st, "#ECFDF5", "#10B981"))
        story.append(Spacer(1, 0.45 * cm))
        ncols = len(tbl_rows[0])
        widths = [4.6 * cm, 3.6 * cm, 3.8 * cm, 5.0 * cm] if ncols == 4 else [4.8 * cm, 6.6 * cm, 5.6 * cm]
        story.append(make_wrapped_table(tbl_rows, widths))
        story.append(PageBreak())

    doc.build(story, onFirstPage=draw_chrome, onLaterPages=draw_chrome)


def build_printable_worksheet(pdf_path: Path) -> None:
    doc = SimpleDocTemplate(str(pdf_path), pagesize=A4, leftMargin=1.8 * cm, rightMargin=1.8 * cm, topMargin=1.8 * cm, bottomMargin=1.8 * cm)
    styles = getSampleStyleSheet()
    h1 = ParagraphStyle("WH1", parent=styles["Heading1"], fontName="Helvetica-Bold", fontSize=14, textColor=colors.HexColor("#0F172A"), spaceAfter=6)
    body = ParagraphStyle("WB", parent=styles["BodyText"], fontName="Helvetica", fontSize=9.4, leading=14, spaceAfter=8)

    t = make_wrapped_table([
        ["Checklist Ritual Hari Gajian Masuk", "Target Angka (Rp)", "Realisasi", "Status"],
        ["1. Sisihkan 20% Tabungan / Dana Darurat di Awal", "Rp", "Rp", "[   ]"],
        ["2. Bayar Kos/KPR, Listrik, WiFi & Tagihan Wajib", "Rp", "Rp", "[   ]"],
        ["3. Lunasi Tagihan Kartu Kredit / PayLater (DSR <=30%)", "Rp", "Rp", "[   ]"],
        ["4. Isi Plafon Dompet QRIS Harian Sesuai Safe-to-Spend", "Rp", "Rp", "[   ]"],
        ["5. Sinkronkan Saldo 4 Dompet di SakuRapi Cloud OS", "Rp", "Rp", "[   ]"],
    ], [7.6 * cm, 3.4 * cm, 3.4 * cm, 2.8 * cm], pad=9, center_cols=(3,))
    doc.build([
        Paragraph("LEMBAR CETAK EVALUASI HARI GAJIAN — SAKURAPI CLOUD OS", h1),
        Paragraph("Bulan / Siklus Gajian: ........................................    Target Tabungan: Rp ........................................", body),
        t,
    ])


def upload_deliverables_to_supabase(files: list[tuple[str, Path, str]]) -> None:
    token = os.environ.get("SUPABASE_ACCESS_TOKEN")
    if not token:
        print("[WARN] SUPABASE_ACCESS_TOKEN not set; skipping Supabase fin_deliverables sync.")
        return

    statements = []
    for slug, path_obj, mime in files:
        b64 = base64.b64encode(path_obj.read_bytes()).decode("ascii")
        fn_sql = path_obj.name.replace("'", "''")
        mime_sql = mime.replace("'", "''")
        slug_sql = slug.replace("'", "''")
        statements.append(
            f"INSERT INTO public.fin_deliverables (slug, filename, mime_type, content_b64, updated_at) "
            f"VALUES ('{slug_sql}', '{fn_sql}', '{mime_sql}', '{b64}', timezone('utc'::text, now())) "
            f"ON CONFLICT (slug) DO UPDATE SET filename = EXCLUDED.filename, mime_type = EXCLUDED.mime_type, "
            f"content_b64 = EXCLUDED.content_b64, updated_at = timezone('utc'::text, now());"
        )

    req = urllib.request.Request(
        "https://api.supabase.com/v1/projects/qrrdfbdzcozjdaysfimi/database/query",
        data=json.dumps({"query": "\n".join(statements)}).encode("utf-8"),
        headers={
            "Authorization": f"Bearer {token}",
            "Content-Type": "application/json",
            "User-Agent": "Antigravity/1.0",
        },
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=25) as resp:
        resp.read()
    print(f"[OK] Synced {len(files)} protected deliverables to Supabase public.fin_deliverables")


def main() -> None:
    xlsx_path = OUT_DIR / "SakuRapi-Workbook-Tahunan-12Bulan.xlsx"
    pdf_path = OUT_DIR / "SakuRapi-Playbook-Anti-Boncos-Gaji.pdf"
    sop_path = OUT_DIR / "SakuRapi-Checklist-Hari-Gajian.pdf"
    txt_path = OUT_DIR / "CARA_AKSES_SAKURAPI_PRO.txt"
    zip_path = OUT_DIR / "SakuRapi-Bonus-Kit-v4.zip"

    wb = Workbook()
    build_personal_workbook(wb)
    wb.save(xlsx_path)

    build_playbook(pdf_path)
    build_printable_worksheet(sop_path)

    txt_path.write_text(
        "SAKURAPI CLOUD OS v4.0 — APLIKASI PENGELUARAN BULANAN & BUDGETING GAJI\n"
        "======================================================================\n"
        "1. Portal Member & Aktivasi Cloud Pro: https://sakurapi.kimyekaardiansyah.my.id/akses-produk.html\n"
        "   Masuk menggunakan email yang Anda pakai saat checkout Mayar.id untuk mengaktifkan\n"
        "   Lisensi Pro Seumur Hidup (SR-XXXX-XXXX) secara otomatis.\n"
        "2. Aplikasi Web + Installable PWA: https://sakurapi.kimyekaardiansyah.my.id/app-suite.html\n"
        "3. Bonus Workbook 6-Sheet Net-Worth & Anggaran 12 Bulan (.xlsx)\n"
        "4. Bonus Playbook Anti-Boncos Gaji & Lembar Evaluasi Gajian (.pdf)\n",
        encoding="utf-8",
    )

    with zipfile.ZipFile(zip_path, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        zf.write(xlsx_path, arcname=xlsx_path.name)
        zf.write(pdf_path, arcname=pdf_path.name)
        zf.write(sop_path, arcname=sop_path.name)
        zf.write(txt_path, arcname=txt_path.name)

    upload_deliverables_to_supabase([
        ("starter-zip", zip_path, "application/zip"),
        ("workbook-xlsx", xlsx_path, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"),
        ("playbook-pdf", pdf_path, "application/pdf"),
    ])

    print(f"[OK] Built Personal Finance Bonus Kit -> XLSX: {xlsx_path.stat().st_size} B | PDF: {pdf_path.stat().st_size} B | ZIP: {zip_path.stat().st_size} B")


if __name__ == "__main__":
    main()

import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
from reportlab.lib.pagesizes import landscape, A4
from reportlab.pdfgen import canvas as rl_canvas

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")

ROOT = Path(__file__).resolve().parent.parent
REPORT_DIR = ROOT / "report"
REPORT_DIR.mkdir(parents=True, exist_ok=True)

LEAN_BLOCKS = {
    "problem": {
        "num": "1",
        "title": "PROBLEM",
        "items": [
            "- Gaji habis sebelum tanggal tua akibat bocor halus (kopi, ongkir, belanja impulsif) tanpa batas jajan harian.",
            "- Tanggal gajian tgl 25/28 tidak cocok dengan aplikasi/Excel kalender tgl 1-30.",
            "- Tagihan PayLater & cicilan menumpuk melewati batas sehat 20-30% gaji.",
        ],
        "sub_title": "EXISTING ALTERNATIVES",
        "sub_items": [
            "- File Excel manual (ribet dibuka di HP).",
            "- Catatan Notes/WA tanpa analitik.",
            "- Aplikasi budgeting asing Rp 75-150 rb/bln.",
        ],
    },
    "solution": {
        "num": "4",
        "title": "SOLUTION",
        "items": [
            "- SakuRapi Pro (Web App Modern Fintech Studio + Installable PWA HP/Laptop) dengan Cloud Sync.",
            "- Catat Cepat 1 baris Bahasa Indonesia ('kopi 28rb qris') + Batas Aman Harian sesuai siklus gajian.",
            "- Amplop 50/30/20 + Bagi Otomatis, Penjaga Tagihan & DSR PayLater, serta Bonus Workbook 12 Bulan (.xlsx).",
        ],
    },
    "key_metrics": {
        "num": "8",
        "title": "KEY METRICS",
        "items": [
            "- Landing Page & Simulator Conversion Rate (target 4%-8%).",
            "- Checkout Completion Rate di Lynk.id (QRIS, E-Wallet, VA).",
            "- Webhook Auto-Activation Rate (< 2 detik via lynk-webhook).",
            "- Jumlah Pelanggan Pro Aktif & Retensi Perpanjangan Bulanan.",
        ],
    },
    "uvp": {
        "num": "3",
        "title": "UNIQUE VALUE PROPOSITION",
        "items": [
            "Tahu batas jajan hari ini sebelum saldo kaget di akhir bulan — catat secepat chat, sinkron HP & laptop, cukup Rp 9.900/bulan.",
        ],
        "sub_title": "HIGH-LEVEL CONCEPT",
        "sub_items": [
            "Radar Arus Kas Harian & Pengatur Gaji Bulanan berbasis Cloud + PWA Terjangkau.",
        ],
    },
    "unfair": {
        "num": "9",
        "title": "UNFAIR ADVANTAGE",
        "items": [
            "- Parser Bahasa Indonesia lokal (rb/jt/k, QRIS, GoPay, BCA, SPayLater) yang tidak dimiliki app luar negeri.",
            "- Live Interactive 2.5D Preview & Simulator Kesehatan Gaji di web sebelum berlangganan.",
            "- Otomatisasi 24/7: Webhook Lynk.id -> Supabase menerbitkan lisensi SR-XXXX + aktivasi OTP email otomatis.",
        ],
    },
    "channels": {
        "num": "5",
        "title": "CHANNELS",
        "items": [
            "- Konten edukasi 'bedah gaji & anti-boncos' (TikTok, IG Reels, Threads).",
            "- Custom Landing Page & Simulator Gaji (sakurapi.kimyekaardiansyah.my.id).",
            "- Checkout Lynk.id (QRIS, VA, E-Wallet) & Portal Klaim OTP otomatis.",
        ],
    },
    "segments": {
        "num": "2",
        "title": "CUSTOMER SEGMENTS",
        "items": [
            "- Karyawan kantoran perkotaan, fresh graduate anak kos, & freelancer Indonesia (gaji Rp 4-15 jt/bln).",
            "- Pasangan muda yang ingin menyatukan kontrol tagihan rutin & dana darurat.",
        ],
        "sub_title": "EARLY ADOPTERS",
        "sub_items": [
            "- Pekerja muda pengguna QRIS/PayLater yang butuh kontrol harian ringan tanpa harga mahal.",
        ],
    },
    "cost": {
        "num": "7",
        "title": "COST STRUCTURE",
        "items": [
            "- Fixed Cost efisien: GitHub Pages + Cloudflare DNS Rp 0, Supabase Cloud Free/Pro, domain custom ~Rp 55-165 rb/thn.",
            "- Variable Cost: Biaya transaksi platform Lynk.id (~1%-2% hanya saat transaksi berbayar sukses).",
            "- Akuisisi: Konten organik edukatif + kode voucher promo uji coba (SAKURAPI100).",
        ],
    },
    "revenue": {
        "num": "6",
        "title": "REVENUE STREAMS",
        "items": [
            "- Langganan SakuRapi Pro Bulanan: Rp 9.900/bulan (Price Anchoring dari harga normal Rp 19.000/bulan, hemat 48%).",
            "- Gross Margin produk digital ~97%-98% (biaya replikasi marjinal mendekati nol).",
            "- Potensi Upsell: Paket Tahunan Hemat & Family Multi-Account Sync.",
        ],
    },
}


def load_font(bold: bool, size: int) -> ImageFont.FreeTypeFont:
    candidates = (
        ["C:/Windows/Fonts/segoeuib.ttf", "C:/Windows/Fonts/arialbd.ttf"]
        if bold
        else ["C:/Windows/Fonts/segoeui.ttf", "C:/Windows/Fonts/arial.ttf"]
    )
    for path in candidates:
        if Path(path).exists():
            return ImageFont.truetype(path, size=size)
    return ImageFont.load_default()


def wrap_lines(draw: ImageDraw.ImageDraw, text: str, font: ImageFont.FreeTypeFont, max_w: int) -> list[str]:
    words = text.split()
    lines, cur = [], ""
    for w in words:
        test = f"{cur} {w}".strip()
        if draw.textlength(test, font=font) <= max_w:
            cur = test
        else:
            if cur:
                lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    return lines


def draw_png_box(draw: ImageDraw.ImageDraw, rect: tuple[int, int, int, int], block: dict, fonts: dict) -> None:
    x0, y0, x1, y1 = rect
    draw.rectangle(rect, fill="#FFFFFF", outline="#CBD5E1", width=3)
    draw.rectangle((x0, y0, x1, y0 + 54), fill="#ECFDF5", outline="#CBD5E1", width=2)
    draw.rectangle((x0 + 14, y0 + 11, x0 + 48, y0 + 43), fill="#065F46")
    draw.text((x0 + 25, y0 + 13), block["num"], fill="#FFFFFF", font=fonts["badge"])
    draw.text((x0 + 60, y0 + 14), block["title"], fill="#065F46", font=fonts["h"])

    pad_x = 20
    max_w = (x1 - x0) - (pad_x * 2)
    y = y0 + 68
    for item in block["items"]:
        for line in wrap_lines(draw, item, fonts["body"], max_w):
            if y > y1 - 30:
                break
            draw.text((x0 + pad_x, y), line, fill="#0F172A", font=fonts["body"])
            y += 28
        y += 9

    if "sub_title" in block:
        sub_y = max(y + 10, y1 - 210)
        draw.line((x0 + pad_x, sub_y, x1 - pad_x, sub_y), fill="#E2E8F0", width=2)
        sub_y += 12
        draw.text((x0 + pad_x, sub_y), block["sub_title"], fill="#065F46", font=fonts["sub_h"])
        sub_y += 30
        for item in block["sub_items"]:
            for line in wrap_lines(draw, item, fonts["sub_body"], max_w):
                if sub_y > y1 - 24:
                    break
                draw.text((x0 + pad_x, sub_y), line, fill="#475569", font=fonts["sub_body"])
                sub_y += 26
            sub_y += 6


def build_png(png_path: Path) -> None:
    W, H = 2400, 1697
    img = Image.new("RGB", (W, H), "#F8FAFC")
    draw = ImageDraw.Draw(img)
    fonts = {
        "title": load_font(True, 44),
        "subtitle": load_font(False, 23),
        "badge": load_font(True, 22),
        "h": load_font(True, 21),
        "body": load_font(False, 21),
        "sub_h": load_font(True, 18),
        "sub_body": load_font(False, 19),
    }

    draw.rectangle((0, 0, W, 148), fill="#0F172A")
    draw.text((54, 28), "LEAN CANVAS — SAKURAPI PRO (v5.0)", fill="#FFFFFF", font=fonts["title"])
    draw.text((54, 92), "Aplikasi Pengeluaran Bulanan, Batas Aman Harian & Cloud Sync PWA  |  Monetisasi Otomatis via Lynk.id", fill="#A7F3D0", font=fonts["subtitle"])
    draw.rectangle((W - 520, 36, W - 54, 112), fill="#10B981")
    draw.text((W - 492, 56), "SAKURAPI PRO: Rp 9.900/bln (Normal Rp 19.000)", fill="#052E16", font=fonts["sub_h"])

    m = 48
    top_y = 180
    mid_y = 700
    bot_y = 1220
    end_y = H - 48
    col_w = (W - 2 * m) // 5

    x = [m + i * col_w for i in range(6)]
    half_x = m + (W - 2 * m) // 2

    draw_png_box(draw, (x[0], top_y, x[1], bot_y), LEAN_BLOCKS["problem"], fonts)
    draw_png_box(draw, (x[1], top_y, x[2], mid_y), LEAN_BLOCKS["solution"], fonts)
    draw_png_box(draw, (x[1], mid_y, x[2], bot_y), LEAN_BLOCKS["key_metrics"], fonts)
    draw_png_box(draw, (x[2], top_y, x[3], bot_y), LEAN_BLOCKS["uvp"], fonts)
    draw_png_box(draw, (x[3], top_y, x[4], mid_y), LEAN_BLOCKS["unfair"], fonts)
    draw_png_box(draw, (x[3], mid_y, x[4], bot_y), LEAN_BLOCKS["channels"], fonts)
    draw_png_box(draw, (x[4], top_y, x[5], bot_y), LEAN_BLOCKS["segments"], fonts)
    draw_png_box(draw, (m, bot_y, half_x, end_y), LEAN_BLOCKS["cost"], fonts)
    draw_png_box(draw, (half_x, bot_y, x[5], end_y), LEAN_BLOCKS["revenue"], fonts)

    img.save(png_path, format="PNG", dpi=(300, 300))


def build_pdf(pdf_path: Path, png_path: Path) -> None:
    page_w, page_h = landscape(A4)
    c = rl_canvas.Canvas(str(pdf_path), pagesize=(page_w, page_h))
    c.setTitle("Lean Canvas — SakuRapi Pro v5.0")
    c.setAuthor("Kimy Eka Ardiansyah")
    c.drawImage(str(png_path), 0, 0, width=page_w, height=page_h, preserveAspectRatio=True, anchor="c")
    c.showPage()
    c.save()


def build_markdown(md_path: Path) -> None:
    lines = [
        "# Lean Canvas — SakuRapi Pro v5.0 (Aplikasi Pengeluaran Bulanan & Cloud Sync)",
        "",
        "Model bisnis 9 blok (Ash Maurya) untuk produk digital **SakuRapi Pro** yang dimonetisasi menggunakan **Lynk.id** + **Supabase Cloud**.",
        "",
        "| No | Blok Lean Canvas | Ringkasan Strategis |",
        "| :---: | :--- | :--- |",
    ]
    order = ["problem", "segments", "uvp", "solution", "channels", "revenue", "cost", "key_metrics", "unfair"]
    for key in order:
        b = LEAN_BLOCKS[key]
        text = " ".join(i.lstrip("- ").strip() for i in b["items"])
        if "sub_items" in b:
            sub = " ".join(i.lstrip("- ").strip() for i in b["sub_items"])
            text += f" **{b['sub_title']}:** {sub}"
        lines.append(f"| {b['num']} | **{b['title']}** | {text} |")

    lines.extend([
        "",
        "## Unit Economics Singkat (Monetisasi Lynk.id)",
        "",
        "- **Harga Anchor (Normal):** Rp 19.000/bulan",
        "- **Harga Promo Langganan Pro:** Rp 9.900/bulan (hemat 48%, aktif otomatis via Webhook Lynk.id)",
        "- **Biaya Variabel Payment Gateway (~1%-2%):** ~Rp 100 - Rp 198 per transaksi berbayar",
        "- **Gross Margin Produk Digital:** ~97%-98% per langganan aktif",
        "- **Aset Visual:** [Lean_Canvas_SakuRapi.png](Lean_Canvas_SakuRapi.png) | [Lean_Canvas_SakuRapi.pdf](Lean_Canvas_SakuRapi.pdf)",
    ])
    md_path.write_text("\n".join(lines) + "\n", encoding="utf-8")


def main() -> None:
    png_path = REPORT_DIR / "Lean_Canvas_SakuRapi.png"
    pdf_path = REPORT_DIR / "Lean_Canvas_SakuRapi.pdf"
    md_path = REPORT_DIR / "LEAN_CANVAS.md"

    build_png(png_path)
    build_pdf(pdf_path, png_path)
    build_markdown(md_path)
    print(f"[OK] Generated {png_path.name}, {pdf_path.name}, and {md_path.name}")


if __name__ == "__main__":
    main()

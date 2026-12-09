import sys
from openpyxl import Workbook
from openpyxl.chart import LineChart, Reference
from openpyxl.formatting.rule import CellIsRule
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")

NAVY = PatternFill("solid", fgColor="0F172A")
SLATE = PatternFill("solid", fgColor="1E293B")
EMERALD_SOFT = PatternFill("solid", fgColor="D1FAE5")
AMBER_SOFT = PatternFill("solid", fgColor="FEF3C7")
RED_SOFT = PatternFill("solid", fgColor="FEE2E2")
ZEBRA = PatternFill("solid", fgColor="F8FAFC")

F_TITLE = Font(name="Calibri", size=14, bold=True, color="0F172A")
F_SUB = Font(name="Calibri", size=10, italic=True, color="475569")
F_TH = Font(name="Calibri", size=10, bold=True, color="FFFFFF")
F_BOLD = Font(name="Calibri", size=10, bold=True, color="0F172A")
F_NORM = Font(name="Calibri", size=10, color="1E293B")
F_GREEN = Font(name="Calibri", size=10, bold=True, color="065F46")
F_RED = Font(name="Calibri", size=10, bold=True, color="991B1B")

THIN = Side(style="thin", color="CBD5E1")
BORD = Border(left=THIN, right=THIN, top=THIN, bottom=THIN)


def style_head(ws, row_idx: int, c1: int, c2: int, fill=NAVY) -> None:
    for c in range(c1, c2 + 1):
        cell = ws.cell(row=row_idx, column=c)
        cell.fill = fill
        cell.font = F_TH
        cell.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
        cell.border = BORD
    ws.row_dimensions[row_idx].height = 25


def set_widths(ws, widths: dict[str, int]) -> None:
    for k, w in widths.items():
        ws.column_dimensions[k].width = w


def build_personal_workbook(wb: Workbook) -> None:
    # SHEET 00: DASHBOARD GAJI & SKOR KESEHATAN KEUANGAN PRIBADI
    ws0 = wb.active
    ws0.title = "00_DASHBOARD_GAJI"
    ws0["A1"] = "SAKURAPI ID v4.0 — WORKBOOK TAHUNAN ANGGARAN GAJI, DANA DARURAT & NET WORTH"
    ws0["A1"].font = F_TITLE
    ws0["A2"] = "Workbook pendamping SakuRapi Cloud OS. Ubah sel kuning untuk simulasi otomatis seluruh 6 sheet."
    ws0["A2"].font = F_SUB

    ws0["A4"], ws0["B4"] = "PROFIL PENGHASILAN BULANAN", "NILAI"
    style_head(ws0, 4, 1, 2, SLATE)
    params = [
        ("Gaji Bersih Bulanan (Take-Home Pay)", 8500000, "#,##0"),
        ("Penghasilan Tambahan / Freelance", 1000000, "#,##0"),
        ("Target Porsi Kebutuhan Pokok (50%)", 0.50, "0.0%"),
        ("Target Porsi Gaya Hidup & Hiburan (30%)", 0.30, "0.0%"),
        ("Target Porsi Tabungan & Investasi (20%)", 0.20, "0.0%"),
        ("Sisa Hari ke Gajian Berikutnya", 16, "#,##0"),
    ]
    for r, (lbl, val, fmt) in enumerate(params, start=5):
        ws0.cell(row=r, column=1, value=lbl).border = BORD
        c = ws0.cell(row=r, column=2, value=val)
        c.number_format = fmt
        c.font = F_BOLD
        c.fill = AMBER_SOFT
        c.border = BORD

    ws0["D4"], ws0["E4"], ws0["F4"] = "DIAGNOSA KESEHATAN FINANSIAL OTOMATIS", "AKTUAL", "STATUS"
    style_head(ws0, 4, 4, 6, NAVY)
    kpis = [
        ("Total Pemasukan Bulanan (Rp)", "=B5+B6", "#,##0", '=IF(E5>0,"AKTIF","CEK")'),
        ("Total Anggaran Amplop Bulanan (Rp)", "='01_AMPLOP_BUDGET'!C12", "#,##0", '=IF(E6<=E5,"AMAN","OVER")'),
        ("Realisasi Pengeluaran Bulanan (Rp)", "='01_AMPLOP_BUDGET'!D12", "#,##0", '=IF(E7<=E6,"AMAN","BOCOR")'),
        ("Rasio Cicilan Utang / DSR (Batas OJK <=30%)", "='02_CICILAN_PAYLATER'!C9/E5", "0.0%", '=IF(E8<=0.30,"SEHAT","BAHAYA")'),
        ("Progres Dana Darurat Ideal (6x Pengeluaran)", "='03_DANA_DARURAT_IMPIAN'!D5/'03_DANA_DARURAT_IMPIAN'!C5", "0.0%", '=IF(E9>=0.50,"SEHAT","BANGUN")'),
        ("Kekayaan Bersih / Net Worth Saat Ini (Rp)", "='05_NERACA_NET_WORTH'!B13", "#,##0", '=IF(E10>0,"POSITIF","DEFISIT")'),
    ]
    for r, (lbl, fml, fmt, st_f) in enumerate(kpis, start=5):
        ws0.cell(row=r, column=4, value=lbl).border = BORD
        ce = ws0.cell(row=r, column=5, value=fml)
        ce.number_format = fmt
        ce.font = F_BOLD
        ce.border = BORD
        cf = ws0.cell(row=r, column=6, value=st_f)
        cf.font = F_GREEN
        cf.fill = EMERALD_SOFT
        cf.border = BORD
    set_widths(ws0, {"A": 40, "B": 20, "C": 4, "D": 42, "E": 20, "F": 14})

    # SHEET 01: AMPLOP BUDGET 50/30/20
    ws1 = wb.create_sheet("01_AMPLOP_BUDGET")
    ws1["A1"] = "AMPLOP ANGGARAN BULANAN & DETEKTOR OVERBUDGET KATEGORI"
    ws1["A1"].font = F_TITLE
    for c, h in enumerate(["Kategori Pengeluaran", "Kelompok 50/30/20", "Limit Anggaran (Rp)", "Terpakai (Rp)", "Sisa Anggaran (Rp)", "% Terpakai", "Jatah Aman / Hari", "Status"], start=1):
        ws1.cell(row=4, column=c, value=h)
    style_head(ws1, 4, 1, 8, NAVY)
    envs = [
        ("Kos / KPR, Listrik & WiFi", "Kebutuhan (50%)", 1850000, 1650000),
        ("Makan & Minum Harian", "Kebutuhan (50%)", 1800000, 1320000),
        ("Transportasi, BBM & Parkir", "Kebutuhan (50%)", 750000, 540000),
        ("Kesehatan, Ortu & Sosial", "Kebutuhan (50%)", 650000, 500000),
        ("Ngopi, Kuliner & Hiburan", "Gaya Hidup (30%)", 950000, 720000),
        ("Belanja Marketplace & Langganan", "Gaya Hidup (30%)", 850000, 610000),
        ("Cicilan & PayLater Bulanan", "Kewajiban", "='02_CICILAN_PAYLATER'!C9", "='02_CICILAN_PAYLATER'!C9"),
    ]
    for r, (cat, grp, lim, sp) in enumerate(envs, start=5):
        vals = [cat, grp, lim, sp, f"=C{r}-D{r}", f"=D{r}/MAX(1,C{r})", f"=MAX(0,E{r}/'00_DASHBOARD_GAJI'!$B$10)", f'=IF(F{r}>1,"OVERBUDGET",IF(F{r}>=0.8,"WASPADA","AMAN"))']
        for c, v in enumerate(vals, start=1):
            cell = ws1.cell(row=r, column=c, value=v)
            cell.border = BORD
            if c in (3, 4, 5, 7):
                cell.number_format = "#,##0"
            elif c == 6:
                cell.number_format = "0.0%"
    ws1.cell(row=12, column=1, value="TOTAL ANGGARAN & PENGELUARAN").font = F_BOLD
    ws1.cell(row=12, column=3, value="=SUM(C5:C11)").number_format = "#,##0"
    ws1.cell(row=12, column=4, value="=SUM(D5:D11)").number_format = "#,##0"
    ws1.cell(row=12, column=5, value="=C12-D12").number_format = "#,##0"
    for c in range(1, 9):
        ws1.cell(row=12, column=c).fill = EMERALD_SOFT
        ws1.cell(row=12, column=c).border = BORD
        ws1.cell(row=12, column=c).font = F_BOLD
    ws1.conditional_formatting.add("H5:H11", CellIsRule(operator="equal", formula=['"OVERBUDGET"'], fill=RED_SOFT, font=F_RED))
    ws1.conditional_formatting.add("H5:H11", CellIsRule(operator="equal", formula=['"AMAN"'], fill=EMERALD_SOFT, font=F_GREEN))
    set_widths(ws1, {"A": 32, "B": 18, "C": 19, "D": 16, "E": 18, "F": 12, "G": 18, "H": 14})

    # SHEET 02: PELUNASAN CICILAN & PAYLATER SNOWBALL
    ws2 = wb.create_sheet("02_CICILAN_PAYLATER")
    ws2["A1"] = "TRACKER PELUNASAN CICILAN, PAYLATER & DEBT-SERVICE RATIO (STANDAR OJK <=30%)"
    ws2["A1"].font = F_TITLE
    for c, h in enumerate(["Nama Kewajiban / PayLater", "Sisa Pokok Utang", "Cicilan / Bulan", "Bunga Efektif", "Estimasi Lunas (Bln)", "Prioritas Pelunasan"], start=1):
        ws2.cell(row=4, column=c, value=h)
    style_head(ws2, 4, 1, 6, NAVY)
    debts = [
        ("SPayLater / PayLater Belanja", 1950000, 650000, 0.0295),
        ("Cicilan Kartu Kredit 0% Gadget", 3600000, 600000, 0.0),
        ("Pinjaman Koperasi / Kendaraan", 0, 0, 0.01),
        ("Lainnya (Isi jika ada)", 0, 0, 0.0),
    ]
    for r, (nm, tot, mo, rate) in enumerate(debts, start=5):
        row_v = [nm, tot, mo, rate, f"=IF(C{r}>0,ROUNDUP(B{r}/C{r},0),0)", f'=IF(D{r}>=0.02,"PRIORITAS 1 (BUNGA TINGGI)",IF(B{r}>0,"NORMAL","LUNAS"))']
        for c, v in enumerate(row_v, start=1):
            cell = ws2.cell(row=r, column=c, value=v)
            cell.border = BORD
            if c in (2, 3):
                cell.number_format = "#,##0"
            elif c == 4:
                cell.number_format = "0.00%"
    ws2.cell(row=9, column=1, value="TOTAL KEWAJIBAN UTANG").font = F_BOLD
    ws2.cell(row=9, column=2, value="=SUM(B5:B8)").number_format = "#,##0"
    ws2.cell(row=9, column=3, value="=SUM(C5:C8)").number_format = "#,##0"
    for c in range(1, 7):
        ws2.cell(row=9, column=c).fill = AMBER_SOFT
        ws2.cell(row=9, column=c).border = BORD
        ws2.cell(row=9, column=c).font = F_BOLD
    set_widths(ws2, {"A": 32, "B": 18, "C": 18, "D": 14, "E": 20, "F": 28})

    # SHEET 03: DANA DARURAT & SINKING FUNDS
    ws3 = wb.create_sheet("03_DANA_DARURAT_IMPIAN")
    ws3["A1"] = "PERENCANA DANA DARURAT & TARGET TABUNGAN IMPIAN (SINKING FUNDS)"
    ws3["A1"].font = F_TITLE
    for c, h in enumerate(["Nama Target Finansial", "Prioritas", "Target Nominal (Rp)", "Terkumpul Saat Ini", "Kekurangan (Rp)", "Setoran / Bln", "Estimasi Tercapai (Bln)"], start=1):
        ws3.cell(row=4, column=c, value=h)
    style_head(ws3, 4, 1, 7, NAVY)
    goals = [
        ("Dana Darurat Ideal (6x Pengeluaran)", "Wajib #1", "='01_AMPLOP_BUDGET'!D12*6", 15500000, 1200000),
        ("Dana Liburan / Mudik Tahunan", "Menengah", 6000000, 2500000, 500000),
        ("Penggantian Laptop / HP Tanpa Utang", "Menengah", 12000000, 4500000, 750000),
        ("DP Rumah / Investasi Jangka Panjang", "Jangka Panjang", 50000000, 14000000, 1000000),
    ]
    for r, (nm, pr, tgt, cur, plan) in enumerate(goals, start=5):
        vals = [nm, pr, tgt, cur, f"=MAX(0,C{r}-D{r})", plan, f"=IF(F{r}>0,ROUNDUP(E{r}/F{r},1),0)"]
        for c, v in enumerate(vals, start=1):
            cell = ws3.cell(row=r, column=c, value=v)
            cell.border = BORD
            if c in (3, 4, 5, 6):
                cell.number_format = "#,##0"
            elif c == 7:
                cell.number_format = "0.0"
    set_widths(ws3, {"A": 34, "B": 15, "C": 20, "D": 20, "E": 18, "F": 16, "G": 22})

    # SHEET 04: PROYEKSI ARUS KAS & AKUMULASI TABUNGAN 12 BULAN + LINECHART
    ws4 = wb.create_sheet("04_PROYEKSI_12_BULAN")
    ws4["A1"] = "PROYEKSI ARUS KAS PRIBADI & PERTUMBUHAN TABUNGAN 12 BULAN"
    ws4["A1"].font = F_TITLE
    months = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Ags", "Sep", "Okt", "Nov", "Des", "TOTAL 12 BLN"]
    ws4.cell(row=4, column=1, value="POS ARUS KAS BULANAN")
    for idx, m in enumerate(months, start=2):
        ws4.cell(row=4, column=idx, value=m)
    style_head(ws4, 4, 1, 14, NAVY)

    rows_meta = [
        (5, "Pemasukan Gaji & Freelance", True),
        (6, "Pengeluaran Kebutuhan & Gaya Hidup", False),
        (7, "Pembayaran Cicilan / PayLater", False),
        (8, "Surplus Tabungan Bersih Bulanan", True),
        (9, "Akumulasi Tabungan Baru Tahun Ini", True),
    ]
    for r_i, lbl, bld in rows_meta:
        cell = ws4.cell(row=r_i, column=1, value=lbl)
        cell.font = F_BOLD if bld else F_NORM
        cell.border = BORD

    for idx in range(2, 14):
        col = get_column_letter(idx)
        prev = get_column_letter(idx - 1)
        bonus = "+4500000" if idx == 4 else ""  # THR / Bonus Tahunan simulasi di bulan ke-3
        ws4[f"{col}5"] = f"='00_DASHBOARD_GAJI'!$E$5{bonus}"
        ws4[f"{col}6"] = "='01_AMPLOP_BUDGET'!$D$12-'02_CICILAN_PAYLATER'!$C$9"
        ws4[f"{col}7"] = f"=IF({idx - 1}<=4,'02_CICILAN_PAYLATER'!$C$9,0)"
        ws4[f"{col}8"] = f"={col}5-{col}6-{col}7"
        ws4[f"{col}9"] = f"={col}8" if idx == 2 else f"={prev}9+{col}8"

    for r_i, _, bld in rows_meta:
        ws4[f"N{r_i}"] = "=M9" if r_i == 9 else f"=SUM(B{r_i}:M{r_i})"
        for c_i in range(2, 15):
            cell = ws4.cell(row=r_i, column=c_i)
            cell.number_format = "#,##0"
            cell.border = BORD
            cell.font = F_BOLD if (bld or c_i == 14) else F_NORM
            if r_i == 9:
                cell.fill = EMERALD_SOFT
                cell.font = F_GREEN

    chart = LineChart()
    chart.title = "Pertumbuhan Akumulasi Tabungan Bersih 12 Bulan"
    chart.y_axis.title = "Rupiah (Rp)"
    chart.x_axis.title = "Bulan"
    chart.add_data(Reference(ws4, min_col=1, max_col=13, min_row=8, max_row=9), from_rows=True, titles_from_data=True)
    chart.set_categories(Reference(ws4, min_col=2, max_col=13, min_row=4, max_row=4))
    chart.width, chart.height = 23, 11
    ws4.add_chart(chart, "A12")
    w4 = {"A": 34, "N": 17}
    for i in range(2, 14):
        w4[get_column_letter(i)] = 13
    set_widths(ws4, w4)

    # SHEET 05: NERACA KEKAYAAN BERSIH (NET WORTH)
    ws5 = wb.create_sheet("05_NERACA_NET_WORTH")
    ws5["A1"] = "NERACA KEKAYAAN BERSIH PRIBADI (PERSONAL NET WORTH STATEMENT)"
    ws5["A1"].font = F_TITLE
    ws5["A4"], ws5["B4"] = "KOMPONEN ASET & KEWAJIBAN", "NILAI SAAT INI (Rp)"
    style_head(ws5, 4, 1, 2, NAVY)
    nw_rows = [
        ("Saldo Rekening Bank & E-Wallet Operasional", 7650000),
        ("Tabungan Dana Darurat (SeaBank / Deposito)", "='03_DANA_DARURAT_IMPIAN'!D5"),
        ("Reksa Dana, SBN, Emas & Saham", 18500000),
        ("Nilai Aset Produktif (Laptop / Kendaraan)", 16000000),
        ("TOTAL ASET PRIBADI", "=SUM(B5:B8)"),
        ("Sisa Utang PayLater & Kartu Kredit", "='02_CICILAN_PAYLATER'!B9"),
        ("Sisa Cicilan Lainnya", 0),
        ("TOTAL KEWAJIBAN / UTANG", "=SUM(B10:B11)"),
        ("KEKAYAAN BERSIH (NET WORTH = ASET - UTANG)", "=B9-B12"),
    ]
    for r, (lbl, val) in enumerate(nw_rows, start=5):
        c1 = ws5.cell(row=r, column=1, value=lbl)
        c2 = ws5.cell(row=r, column=2, value=val)
        c1.border = c2.border = BORD
        c2.number_format = "#,##0"
        if r in (9, 12, 13):
            c1.font = c2.font = F_GREEN if r == 13 else F_BOLD
            c1.fill = c2.fill = EMERALD_SOFT if r == 13 else ZEBRA
    set_widths(ws5, {"A": 44, "B": 22})

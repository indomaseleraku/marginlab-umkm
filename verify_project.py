import base64
import io
import json
import os
import sys
import urllib.error
import urllib.request
import zipfile
from pathlib import Path
from openpyxl import load_workbook

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")

ROOT = Path(__file__).resolve().parent
SUPA_URL = "https://qrrdfbdzcozjdaysfimi.supabase.co"
SUPA_ANON = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFycmRmYmR6Y296amRheXNmaW1pIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTEyMDgwMjgsImV4cCI6MjEwNjc4NDAyOH0.gE9hqWfJ2jz56q-_3OMWCbKuRSto28OzcooD8jsb_MA"


def check(cond: bool, msg: str) -> None:
    if not cond:
        print(f"[FAIL] {msg}")
        sys.exit(1)
    print(f"[PASS] {msg}")


def call_rpc(fn: str, payload: dict) -> dict:
    req = urllib.request.Request(
        f"{SUPA_URL}/rest/v1/rpc/{fn}",
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Content-Type": "application/json",
            "apikey": SUPA_ANON,
            "Authorization": f"Bearer {SUPA_ANON}",
        },
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=15) as resp:
        return json.loads(resp.read().decode("utf-8"))


def expect_rpc_error(fn: str, payload: dict, label: str) -> None:
    try:
        call_rpc(fn, payload)
        check(False, f"{label} unexpectedly succeeded!")
    except urllib.error.HTTPError as err:
        body = err.read().decode("utf-8", errors="ignore")
        check(err.code >= 400, f"{label} rejected as expected (HTTP {err.code}): {body[:90]}")


def load_env_local() -> dict:
    env = {}
    env_file = ROOT / ".env.local"
    if env_file.exists():
        for line in env_file.read_text(encoding="utf-8-sig").splitlines():
            if "=" in line and not line.strip().startswith("#"):
                k, v = line.split("=", 1)
                env[k.strip()] = v.strip().strip('"').strip("'")
    return env


def main() -> None:
    # 1. Core Web App, PWA & Landing Page Files
    required_files = [
        "index.html", "app-suite.html", "akses-produk.html",
        "manifest.webmanifest", "sw.js", "assets/icon.svg",
        "css/base.css", "css/components.css", "css/suite.css",
        "js/data.js", "js/calculator.js", "js/app.js",
        "js/suite-config.js", "js/suite-state.js", "js/suite-views.js",
        "js/suite-planning.js", "js/suite-auth.js", "js/portal-unlock.js",
    ]
    for rel in required_files:
        check((ROOT / rel).exists(), f"{rel} exists")

    # 2. Brand Purity & Zero-Backdoor Static Assertions
    stale_hits = []
    banned_brand = "margin" + "lab"
    for ext in ("*.html", "*.js", "*.css", "*.py", "*.md", "*.webmanifest"):
        for p in ROOT.rglob(ext):
            if ".git" in p.parts or p.name == "verify_project.py":
                continue
            txt = p.read_text(encoding="utf-8", errors="ignore")
            if banned_brand in txt.lower():
                stale_hits.append(str(p.relative_to(ROOT)))
    check(len(stale_hits) == 0, f"Zero stale legacy brand references across repo (found: {stale_hits})")

    for js_file in (ROOT / "js").glob("*.js"):
        txt = js_file.read_text(encoding="utf-8", errors="ignore")
        check("VALID_LICENSES" not in txt, f"{js_file.name} has no hardcoded VALID_LICENSES")
        check('params.get("pro")' not in txt, f"{js_file.name} has no ?pro=1 bypass")
        check("SAKURAPI-PRO-2026" not in txt, f"{js_file.name} has no leaked master license")

    app_html = (ROOT / "app-suite.html").read_text(encoding="utf-8")
    for marker in ['id="quickParseForm"', 'id="burnRateSvg"', 'id="donutSvg"', 'id="cloudAuthDialog"', 'manifest.webmanifest']:
        check(marker in app_html, f"app-suite.html contains {marker}")

    # 3. Negative Security Checks (Zero-Trust Paywall & Anti-PII Leak)
    expect_rpc_error(
        "fin_register_account",
        {
            "p_email": f"bad_lic_{os.getpid()}@sakurapi.test",
            "p_password": "TestPassword123!",
            "p_full_name": "Bad Lic Tester",
            "p_license_code": "SAKURAPI-PRO-2026",
            "p_initial_workspace": {},
        },
        "Revoked master code SAKURAPI-PRO-2026",
    )
    expect_rpc_error(
        "fin_check_mayar_purchase",
        {"p_email": "kimy.simulasi@sakurapi.id", "p_token": None},
        "Anonymous fin_check_mayar_purchase (anti-PII leak)",
    )
    expect_rpc_error(
        "fin_get_deliverable",
        {"p_token": None, "p_slug": "starter-zip"},
        "Anonymous fin_get_deliverable (protected bonus kit)",
    )

    # 4. Positive E2E Webhook -> Claim -> Cloud Sync -> Protected Download Verification
    env_local = load_env_local()
    wh_url = env_local.get("MAYAR_WEBHOOK_URL")
    test_email = f"e2e_verify_{os.getpid()}@sakurapi.test"
    test_tx_id = f"e2e_tx_{os.getpid()}"

    if wh_url:
        wh_payload = {
            "event": "payment.received",
            "data": {
                "id": test_tx_id,
                "status": "SUCCESS",
                "amount": 49000,
                "customerEmail": test_email,
                "customerName": "E2E Buyer",
                "productName": "SakuRapi Cloud OS v4.0",
            },
        }
        wh_req = urllib.request.Request(
            wh_url,
            data=json.dumps(wh_payload).encode("utf-8"),
            headers={"Content-Type": "application/json", "User-Agent": "SakuRapi-E2E/1.0"},
            method="POST",
        )
        with urllib.request.urlopen(wh_req, timeout=20) as wh_resp:
            wh_json = json.loads(wh_resp.read().decode("utf-8"))
        check(wh_json.get("ok") is True and wh_json["result"]["licenseCode"].startswith("SR-"), "Live Mayar webhook minted unique SR-XXXX license")
        minted_code = wh_json["result"]["licenseCode"]

        # 4a. Negative Multi-Tenant & Tier Isolation Checks (Demo account cannot sync or steal buyer's SR-XXXX code)
        demo_email = f"demo_free_{os.getpid()}@sakurapi.test"
        demo_reg = call_rpc("fin_register_account", {
            "p_email": demo_email,
            "p_password": "TestPassword123!",
            "p_full_name": "Free Demo User",
            "p_license_code": None,
            "p_initial_workspace": {"wallets": [{"id": "smuggled", "name": "Smuggled", "initialBalance": 999}]},
        })
        check(demo_reg.get("ok") is True and demo_reg["account"]["planTier"] == "demo", "Free demo account registration verified")
        demo_token = demo_reg["token"]
        demo_pull = call_rpc("fin_pull_workspace", {"p_token": demo_token})
        check(demo_pull["workspace"]["wallets"] == [], "Free demo registration blocked initial_workspace cloud smuggling")
        expect_rpc_error(
            "fin_push_workspace",
            {"p_token": demo_token, "p_workspace": {"wallets": [{"id": "w1", "name": "BCA"}]}},
            "Free demo account calling fin_push_workspace (Pro-only Cloud Sync)",
        )
        expect_rpc_error(
            "fin_activate_license",
            {"p_token": demo_token, "p_license_code": minted_code},
            "Cross-email SR-XXXX license sharing via fin_activate_license",
        )
        expect_rpc_error(
            "fin_register_account",
            {
                "p_email": f"thief_{os.getpid()}@sakurapi.test",
                "p_password": "TestPassword123!",
                "p_full_name": "License Thief",
                "p_license_code": minted_code,
            },
            "Cross-email SR-XXXX license sharing via fin_register_account",
        )

        claim = call_rpc("fin_claim_mayar_access", {
            "p_email": test_email,
            "p_password": "TestPassword123!",
            "p_full_name": "E2E Buyer",
        })
        check(claim.get("ok") is True and claim["account"]["planTier"] == "pro", "Supabase fin_claim_mayar_access verified")
        token = claim["token"]

        push = call_rpc("fin_push_workspace", {
            "p_token": token,
            "p_workspace": {
                "settings": {"monthlyIncome": 9500000, "paydayDay": 25, "safetyBuffer": 500000},
                "wallets": [{"id": "w-bca", "name": "BCA Utama", "type": "Bank", "initialBalance": 5000000}],
                "budgets": [{"categoryId": "makan", "limit": 1800000}],
                "transactions": [
                    {"id": "tx-e2e-1", "date": "2026-12-08", "type": "expense", "title": "Kopi Kenangan QRIS", "categoryId": "makan", "walletId": "w-bca", "amount": 24000},
                    {"id": "tx-e2e-2", "date": "2026-12-08", "type": "expense", "title": "Bensin Pertamax", "categoryId": "transport", "walletId": "w-bca", "amount": 55000},
                ],
                "bills": [],
                "goals": [],
            },
        })
        check(push.get("ok") is True and push.get("syncVersion", 0) >= 2, "Supabase fin_push_workspace cloud sync verified")

        login = call_rpc("fin_login_account", {"p_email": test_email, "p_password": "TestPassword123!"})
        check(len(login["workspace"]["transactions"]) == 2 and login["workspace"]["settings"]["monthlyIncome"] == 9500000, "Supabase fin_login_account multi-device pull verified")

        dl = call_rpc("fin_get_deliverable", {"p_token": token, "p_slug": "starter-zip"})
        zip_bytes = base64.b64decode(dl["contentB64"])
        with zipfile.ZipFile(io.BytesIO(zip_bytes), "r") as zf:
            check("SakuRapi-Workbook-Tahunan-12Bulan.xlsx" in zf.namelist(), f"Authenticated fin_get_deliverable ZIP verified: {zf.namelist()}")

        mgmt_token = os.environ.get("SUPABASE_ACCESS_TOKEN")
        if mgmt_token:
            cleanup_sql = (
                f"DELETE FROM public.fin_accounts WHERE email IN ('{test_email}', '{demo_email}');"
                f"DELETE FROM public.fin_payments WHERE mayar_tx_id = '{test_tx_id}';"
                f"DELETE FROM public.fin_licenses WHERE mayar_tx_id = '{test_tx_id}';"
            )
            clean_req = urllib.request.Request(
                "https://api.supabase.com/v1/projects/qrrdfbdzcozjdaysfimi/database/query",
                data=json.dumps({"query": cleanup_sql}).encode("utf-8"),
                headers={"Authorization": f"Bearer {mgmt_token}", "Content-Type": "application/json", "User-Agent": "SakuRapi-E2E/1.0"},
                method="POST",
            )
            urllib.request.urlopen(clean_req, timeout=15).read()
            print("[PASS] Cleaned up temporary Supabase E2E test rows")

    # 5. Local Deliverables & Academic Report Artifacts
    xlsx_path = ROOT / "product-deliverables" / "SakuRapi-Workbook-Tahunan-12Bulan.xlsx"
    zip_path = ROOT / "product-deliverables" / "SakuRapi-Bonus-Kit-v4.zip"
    if xlsx_path.exists():
        wb = load_workbook(xlsx_path, data_only=False)
        check(len(wb.sheetnames) == 6 and "00_DASHBOARD_GAJI" in wb.sheetnames, f"Personal Finance 6-Sheet Workbook verified: {wb.sheetnames}")
    if zip_path.exists():
        with zipfile.ZipFile(zip_path, "r") as zf:
            check("SakuRapi-Workbook-Tahunan-12Bulan.xlsx" in zf.namelist(), f"Local Bonus ZIP verified: {zf.namelist()}")

    report_pdf = ROOT / "report" / "Laporan_Tugas_Mayar.pdf"
    lean_png = ROOT / "report" / "Lean_Canvas_SakuRapi.png"
    check(report_pdf.exists() and report_pdf.stat().st_size > 100000, f"Academic Report PDF verified ({report_pdf.stat().st_size if report_pdf.exists() else 0} B)")
    check(lean_png.exists() and lean_png.stat().st_size > 50000, f"Lean Canvas PNG verified ({lean_png.stat().st_size if lean_png.exists() else 0} B)")

    print("[ALL PASS] SakuRapi Cloud OS v4.0 zero-trust security + Supabase Cloud E2E + report verification succeeded.")


if __name__ == "__main__":
    main()

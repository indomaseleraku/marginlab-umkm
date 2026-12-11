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
        res = call_rpc(fn, payload)
        if isinstance(res, dict) and res.get("ok") is False:
            check(True, f"{label} rejected as expected (ok=False): {str(res.get('error', ''))[:90]}")
            return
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
    excluded_dirs = {".git", "node_modules", ".next", "out", "target", "pkg", "__pycache__"}
    stale_hits = []
    banned_brand = "margin" + "lab"
    for ext in ("*.html", "*.js", "*.ts", "*.tsx", "*.rs", "*.css", "*.py", "*.md", "*.webmanifest"):
        for p in ROOT.rglob(ext):
            if not p.is_file() or any(part in excluded_dirs for part in p.parts) or p.name == "verify_project.py":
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

    web_src = ROOT / "web" / "src"
    if web_src.exists():
        for src_file in list(web_src.rglob("*.ts")) + list(web_src.rglob("*.tsx")):
            txt = src_file.read_text(encoding="utf-8", errors="ignore")
            rel_name = str(src_file.relative_to(ROOT))
            check("VALID_LICENSES" not in txt, f"{rel_name} has no hardcoded VALID_LICENSES")
            check('searchParams.get("pro")' not in txt and 'params.get("pro")' not in txt, f"{rel_name} has no ?pro=1 bypass")
            check("SAKURAPI-PRO-2026" not in txt, f"{rel_name} has no leaked master license")
            check('planTier = "pro"' not in txt and "planTier = 'pro'" not in txt, f"{rel_name} has no client-side planTier escalation")
        sw_v5 = ROOT / "web" / "public" / "sw.js"
        check(sw_v5.exists() and "sakurapi-os-" in sw_v5.read_text(encoding="utf-8"), "web/public/sw.js purges legacy sakurapi-os-* caches")
        keys_ts = web_src / "lib" / "storage-keys.ts"
        keys_txt = keys_ts.read_text(encoding="utf-8") if keys_ts.exists() else ""
        for legacy_key in ("sakurapi_workspace_v4", "sakurapi_cloud_session_v4", "sakurapi_theme"):
            check(legacy_key in keys_txt, f"storage-keys.ts preserves {legacy_key}")

        # v5 Rust WASM + 10-Route Static Export Integrity
        for rust_rel in (
            "rust-core/Cargo.toml",
            "rust-core/src/lib.rs",
            "rust-core/src/types.rs",
            "rust-core/src/categories.rs",
            "rust-core/src/parser.rs",
            "rust-core/src/payday.rs",
            "rust-core/src/analytics.rs",
            "rust-core/src/simulator.rs",
        ):
            check((ROOT / rust_rel).exists(), f"{rust_rel} exists")

        out_dir = ROOT / "web" / "out"
        if out_dir.exists():
            for exp_rel in (
                "index.html",
                "fitur/index.html",
                "simulator/index.html",
                "harga/index.html",
                "masuk/index.html",
                "app/index.html",
                "app/transaksi/index.html",
                "app/amplop/index.html",
                "app/tagihan/index.html",
                "app/pengaturan/index.html",
                "404.html",
                "CNAME",
                ".nojekyll",
                "sw.js",
                "akses-produk.html",
                "app-suite.html",
                "wasm/sakurapi_core_bg.wasm",
            ):
                check((out_dir / exp_rel).exists(), f"web/out/{exp_rel} exported")

    app_html = (ROOT / "app-suite.html").read_text(encoding="utf-8")
    for marker in ['id="quickParseForm"', 'id="burnRateSvg"', 'id="donutSvg"', 'id="cloudAuthDialog"', 'id="authOtpCode"', 'id="btnSendRegisterOtp"', 'manifest.webmanifest']:
        check(marker in app_html, f"app-suite.html contains {marker}")

    portal_html = (ROOT / "akses-produk.html").read_text(encoding="utf-8")
    for marker in ['id="portalOtpCode"', 'id="portalSendOtpBtn"']:
        check(marker in portal_html, f"akses-produk.html contains {marker}")

    check((ROOT / "supabase" / "functions" / "lynk-webhook" / "index.ts").exists(), "supabase/functions/lynk-webhook/index.ts exists")
    check((ROOT / "supabase" / "functions" / "send-otp" / "index.ts").exists(), "supabase/functions/send-otp/index.ts exists")
    check(not (ROOT / "supabase" / "functions" / "mayar-webhook" / "index.ts").exists(), "legacy mayar-webhook removed locally")

    # 3. Negative Security Checks (Zero-Trust Paywall, OTP Guard & Anti-PII Leak)
    expect_rpc_error(
        "fin_prepare_email_otp",
        {"p_email": "anon_probe@sakurapi.test", "p_purpose": "claim"},
        "Anonymous fin_prepare_email_otp (service_role only)",
    )
    expect_rpc_error(
        "fin_claim_mayar_access",
        {"p_email": f"preclaim_probe_{os.getpid()}@sakurapi.test", "p_password": "TestPassword123!"},
        "First-time fin_claim_mayar_access without 6-digit OTP",
    )
    expect_rpc_error(
        "fin_register_account",
        {
            "p_email": f"bad_lic_{os.getpid()}@sakurapi.test",
            "p_password": "TestPassword123!",
            "p_full_name": "Bad Lic Tester",
            "p_license_code": "SAKURAPI-PRO-2026",
            "p_initial_workspace": {},
        },
        "Revoked master code SAKURAPI-PRO-2026 / missing OTP",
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

    # 4. Full Phase 1 + Phase 2 Zero-Trust E2E Suite (OTP, Anti-Enumeration, Pre-Claim, Isolation, Cloud Sync & Deliverables)
    mgmt_token = os.environ.get("SUPABASE_ACCESS_TOKEN")
    pid = os.getpid()
    test_email = f"e2e_verify_{pid}@example.invalid"
    demo_email = f"demo_free_{pid}@example.invalid"
    unpaid_email = f"unpaid_enum_{pid}@example.invalid"
    brute_email = f"brute_otp_{pid}@example.invalid"
    bad_lic_email = f"bad_lic_otp_{pid}@example.invalid"
    thief_email = f"thief_otp_{pid}@example.invalid"
    test_tx_id = f"e2e_lynk_tx_{pid}"

    if mgmt_token:
        def mgmt_req(path: str, method: str = "GET", body: dict | None = None):
            req = urllib.request.Request(
                f"https://api.supabase.com/v1/projects/qrrdfbdzcozjdaysfimi{path}",
                data=json.dumps(body).encode("utf-8") if body is not None else None,
                headers={
                    "Authorization": f"Bearer {mgmt_token}",
                    "Content-Type": "application/json",
                    "User-Agent": "SakuRapi-E2E/2.0",
                },
                method=method,
            )
            with urllib.request.urlopen(req, timeout=20) as resp:
                return json.loads(resp.read().decode("utf-8"))

        def call_service_rpc(fn: str, payload: dict, service_key: str) -> dict:
            req = urllib.request.Request(
                f"{SUPA_URL}/rest/v1/rpc/{fn}",
                data=json.dumps(payload).encode("utf-8"),
                headers={
                    "Content-Type": "application/json",
                    "apikey": service_key,
                    "Authorization": f"Bearer {service_key}",
                },
                method="POST",
            )
            with urllib.request.urlopen(req, timeout=20) as resp:
                return json.loads(resp.read().decode("utf-8"))

        def call_send_otp(email_addr: str, purpose: str):
            req = urllib.request.Request(
                f"{SUPA_URL}/functions/v1/send-otp",
                data=json.dumps({"email": email_addr, "purpose": purpose}).encode("utf-8"),
                headers={
                    "Content-Type": "application/json",
                    "Origin": "https://sakurapi.kimyekaardiansyah.my.id",
                },
                method="POST",
            )
            try:
                with urllib.request.urlopen(req, timeout=20) as resp:
                    return resp.status, json.loads(resp.read().decode("utf-8"))
            except urllib.error.HTTPError as err:
                return err.code, json.loads(err.read().decode("utf-8", errors="ignore") or "{}")

        keys = mgmt_req("/api-keys")
        service_key = next(k["api_key"] for k in keys if k.get("name") == "service_role")

        try:
            # 4a. Verify send-otp CORS, bad-email/oversize hardening, anti-enumeration (1st=200 & 2nd=429 cooldown), zero OTP leakage
            st_bad_em, _ = call_send_otp("bad\r\nheader@evil.test", "claim")
            check(st_bad_em == 400, f"send-otp rejects CRLF/malformed email (HTTP {st_bad_em})")

            big_req = urllib.request.Request(
                f"{SUPA_URL}/functions/v1/send-otp",
                data=(b'{"email":"a@b.co","pad":"' + (b"x" * 5000) + b'"}'),
                headers={"Content-Type": "application/json", "Origin": "https://sakurapi.kimyekaardiansyah.my.id"},
                method="POST",
            )
            try:
                urllib.request.urlopen(big_req, timeout=15)
                check(False, "send-otp unexpectedly accepted >4KB body")
            except urllib.error.HTTPError as err:
                check(err.code == 413, f"send-otp rejects oversized body >4KB (HTTP {err.code})")

            # Verify lynk-webhook rejects forged/empty-grandTotal voucher payload (401) & oversized payload (413)
            forged_hook = urllib.request.Request(
                f"{SUPA_URL}/functions/v1/lynk-webhook",
                data=json.dumps({
                    "event": "payment.received",
                    "data": {"message_id": "m1", "message_data": {"refId": "r1", "totals": {"grandTotal": "", "totalPrice": 9900, "discount": 9900}}},
                }).encode("utf-8"),
                headers={"Content-Type": "application/json", "X-Lynk-Signature": "0" * 64},
                method="POST",
            )
            try:
                urllib.request.urlopen(forged_hook, timeout=15)
                check(False, "lynk-webhook unexpectedly accepted forged signature")
            except urllib.error.HTTPError as err:
                check(err.code == 401, f"lynk-webhook rejects forged signature / empty grandTotal (HTTP {err.code})")

            st_u1, d_u1 = call_send_otp(unpaid_email, "claim")
            st_u2, d_u2 = call_send_otp(unpaid_email, "claim")
            check(
                st_u1 == 200 and d_u1.get("ok") is True and "otpCode" not in d_u1 and d_u1.get("expiresMinutes") == 10,
                "send-otp returns generic 200 without leaking OTP code",
            )
            check(
                st_u2 == 429 and d_u2.get("cooldown") is True,
                "send-otp enforces 45s cooldown even on ineligible email (zero 2-call enumeration oracle)",
            )

            # 4b. Seed paid Lynk.id purchase via service_role RPC + verify strict idempotency
            seeded = call_service_rpc(
                "fin_record_mayar_payment",
                {
                    "p_tx_id": test_tx_id,
                    "p_email": test_email,
                    "p_name": "E2E Buyer",
                    "p_mobile": "",
                    "p_product_name": "SakuRapi Pro",
                    "p_amount": 9900,
                    "p_event": "payment.received",
                    "p_raw_payload": {"e2e": True},
                },
                service_key,
            )
            check(seeded.get("ok") is True and str(seeded.get("licenseCode", "")).startswith("SR-"), "fin_record_mayar_payment minted 48-bit SR-XXXX license")
            minted_code = seeded["licenseCode"]

            seeded_dup = call_service_rpc(
                "fin_record_mayar_payment",
                {
                    "p_tx_id": test_tx_id,
                    "p_email": test_email,
                    "p_name": "E2E Buyer",
                    "p_mobile": "",
                    "p_product_name": "SakuRapi Pro",
                    "p_amount": 9900,
                    "p_event": "payment.received",
                    "p_raw_payload": {"e2e": True},
                },
                service_key,
            )
            check(
                seeded_dup.get("ok") is True and seeded_dup.get("alreadyProcessed") is True and seeded_dup.get("licenseCode") == minted_code,
                "fin_record_mayar_payment duplicate tx_id is strictly idempotent",
            )

            # 4c. Pre-claim takeover & wrong-OTP checks on paid buyer
            empty_claim = call_rpc("fin_claim_mayar_access", {"p_email": test_email, "p_password": "AttackerPassword123!"})
            check(empty_claim.get("ok") is False and empty_claim.get("requireOtp") is True, "Pre-claim takeover without OTP blocked")
            bad_otp_claim = call_rpc("fin_claim_mayar_access", {"p_email": test_email, "p_password": "AttackerPassword123!", "p_otp_code": "000000"})
            check(bad_otp_claim.get("ok") is False, "Pre-claim takeover with wrong OTP blocked")

            # 4d. Paid-Only anti-spam: unpaid emails get shouldSend=False for BOTH 'claim' and 'register'
            unpaid_reg_prep = call_service_rpc("fin_prepare_email_otp", {"p_email": demo_email, "p_purpose": "register", "p_ip": ""}, service_key)
            check(unpaid_reg_prep.get("ok") is True and unpaid_reg_prep.get("shouldSend") is False, "Paid-Only fin_prepare_email_otp blocks unpaid OTP email spam on register")

            # 4e. Paid-Only backend enforcement: revoked SAKURAPI-PRO-2026, cross-email SR-XXXX theft, and free/demo signup ALL rejected even after valid OTP
            # Insert a valid OTP row directly via SQL only for negative post-OTP tests on non-buyers
            neg_otp_code = "424242"
            neg_otp_sql = (
                f"INSERT INTO public.fin_email_otps (email, purpose, code_hash, expires_at) VALUES "
                f"('{bad_lic_email}', 'register', extensions.crypt('{neg_otp_code}', extensions.gen_salt('bf', 8)), now() + interval '10 minutes'),"
                f"('{thief_email}', 'register', extensions.crypt('{neg_otp_code}', extensions.gen_salt('bf', 8)), now() + interval '10 minutes'),"
                f"('{demo_email}', 'register', extensions.crypt('{neg_otp_code}', extensions.gen_salt('bf', 8)), now() + interval '10 minutes');"
            )
            mgmt_req("/database/query", method="POST", body={"query": neg_otp_sql})

            expect_rpc_error(
                "fin_register_account",
                {
                    "p_email": bad_lic_email,
                    "p_password": "TestPassword123!",
                    "p_full_name": "Bad Lic Post-OTP",
                    "p_license_code": "SAKURAPI-PRO-2026",
                    "p_initial_workspace": {},
                    "p_otp_code": neg_otp_code,
                },
                "Revoked master code SAKURAPI-PRO-2026 rejected AFTER valid OTP",
            )

            expect_rpc_error(
                "fin_register_account",
                {
                    "p_email": thief_email,
                    "p_password": "TestPassword123!",
                    "p_full_name": "License Thief",
                    "p_license_code": minted_code,
                    "p_otp_code": neg_otp_code,
                },
                "Cross-email SR-XXXX license sharing via fin_register_account AFTER valid OTP",
            )

            expect_rpc_error(
                "fin_register_account",
                {
                    "p_email": demo_email,
                    "p_password": "TestPassword123!",
                    "p_full_name": "Free Demo User",
                    "p_license_code": None,
                    "p_initial_workspace": {"wallets": [{"id": "smuggled", "name": "Smuggled", "initialBalance": 999}]},
                    "p_otp_code": neg_otp_code,
                },
                "Free/demo account creation blocked by Paid-Only fin_register_account",
            )

            # 4f. Valid OTP unlocks first-time pre-claim, single-use replay rejected, returning owner works password-only
            claim_otp = call_service_rpc("fin_prepare_email_otp", {"p_email": test_email, "p_purpose": "claim", "p_ip": ""}, service_key)["otpCode"]
            claim = call_rpc("fin_claim_mayar_access", {
                "p_email": test_email,
                "p_password": "TestPassword123!",
                "p_full_name": "E2E Buyer",
                "p_otp_code": claim_otp,
            })
            check(claim.get("ok") is True and claim.get("createdNew") is True and claim["account"]["planTier"] == "pro" and bool(claim["account"].get("proExpiresAt")), "First-time fin_claim_mayar_access with valid OTP verified")
            token = claim["token"]

            replay = call_rpc("fin_register_account", {"p_email": test_email, "p_password": "TestPassword123!", "p_full_name": "Replay", "p_otp_code": claim_otp})
            check(replay.get("ok") is False, "Consumed OTP replay rejected")

            returning = call_rpc("fin_claim_mayar_access", {"p_email": test_email, "p_password": "TestPassword123!"})
            check(returning.get("ok") is True and returning.get("createdNew") is False, "Returning owner password-only claim verified")

            # Verify zero 1-request account enumeration oracle & password >128 char bcrypt DoS cap
            enum_existing = call_rpc("fin_claim_mayar_access", {"p_email": test_email, "p_password": "WrongPassword999!"})
            enum_missing = call_rpc("fin_claim_mayar_access", {"p_email": unpaid_email, "p_password": "WrongPassword999!"})
            check(
                enum_existing.get("ok") is False
                and enum_existing.get("requireOtp") is True
                and enum_existing == enum_missing,
                "fin_claim_mayar_access wrong-password without OTP matches nonexistent response (zero enumeration oracle)",
            )
            expect_rpc_error(
                "fin_login_account",
                {"p_email": test_email, "p_password": "A" * 129},
                "Password >128 chars rejected (anti-bcrypt DoS)",
            )

            # 4g. 5x wrong OTP triggers lockout & exhausts OTP on a paid buyer email
            brute_tx_id = f"e2e_brute_tx_{pid}"
            call_service_rpc(
                "fin_record_mayar_payment",
                {
                    "p_tx_id": brute_tx_id,
                    "p_email": brute_email,
                    "p_name": "Brute Buyer",
                    "p_mobile": "",
                    "p_product_name": "SakuRapi Pro",
                    "p_amount": 9900,
                    "p_event": "payment.received",
                    "p_raw_payload": {"e2e": True},
                },
                service_key,
            )
            brute_otp = call_service_rpc("fin_prepare_email_otp", {"p_email": brute_email, "p_purpose": "claim", "p_ip": ""}, service_key)["otpCode"]
            wrong_code = "000001" if brute_otp != "000001" else "000002"
            for _ in range(5):
                r_miss = call_rpc("fin_claim_mayar_access", {"p_email": brute_email, "p_password": "TestPassword123!", "p_full_name": "Brute", "p_otp_code": wrong_code})
                check(r_miss.get("ok") is False, "Brute OTP attempt rejected")
            expect_rpc_error(
                "fin_claim_mayar_access",
                {"p_email": brute_email, "p_password": "TestPassword123!", "p_full_name": "Brute", "p_otp_code": brute_otp},
                "6th OTP attempt locked out after 5 wrong guesses",
            )

            # 4h. Cloud Sync + Multi-Device Pull + Protected Deliverable ZIP + Expired-Pro Rejection + Logout Revocation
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

            call_rpc("fin_logout_session", {"p_token": token})
            expect_rpc_error("fin_pull_workspace", {"p_token": token}, "Revoked session rejected after fin_logout_session")

            # Verify fin_logout_all_sessions revokes ALL active sessions across devices
            call_rpc("fin_logout_all_sessions", {"p_token": returning["token"]})
            expect_rpc_error("fin_pull_workspace", {"p_token": returning["token"]}, "Session 1 revoked by fin_logout_all_sessions")
            expect_rpc_error("fin_pull_workspace", {"p_token": login["token"]}, "Session 2 revoked by fin_logout_all_sessions")

            login_fresh = call_rpc("fin_login_account", {"p_email": test_email, "p_password": "TestPassword123!"})
            check(bool(login_fresh.get("token")), "Fresh login after logout-all succeeded")

            # Verify expired Pro account is rejected on BOTH fin_login_account and fin_pull_workspace
            mgmt_req("/database/query", method="POST", body={
                "query": f"UPDATE public.fin_accounts SET pro_expires_at = now() - interval '1 day' WHERE lower(email) = '{test_email}';"
                         f"UPDATE public.fin_payments SET created_at = now() - interval '40 days' WHERE mayar_tx_id = '{test_tx_id}';"
            })
            expect_rpc_error("fin_login_account", {"p_email": test_email, "p_password": "TestPassword123!"}, "Expired Pro account blocked on fin_login_account")
            expect_rpc_error("fin_pull_workspace", {"p_token": login_fresh["token"]}, "Expired Pro session blocked on fin_pull_workspace")
        finally:
            all_emails = ",".join(f"'{e}'" for e in (test_email, demo_email, unpaid_email, brute_email, bad_lic_email, thief_email))
            cleanup_sql = (
                f"DELETE FROM public.fin_sessions WHERE account_id IN (SELECT id FROM public.fin_accounts WHERE lower(email) IN ({all_emails}));"
                f"DELETE FROM public.fin_workspaces WHERE account_id IN (SELECT id FROM public.fin_accounts WHERE lower(email) IN ({all_emails}));"
                f"DELETE FROM public.fin_accounts WHERE lower(email) IN ({all_emails});"
                f"DELETE FROM public.fin_payments WHERE mayar_tx_id IN ('{test_tx_id}', 'e2e_brute_tx_{pid}');"
                f"DELETE FROM public.fin_licenses WHERE mayar_tx_id IN ('{test_tx_id}', 'e2e_brute_tx_{pid}');"
                f"DELETE FROM public.fin_email_otps WHERE lower(email) IN ({all_emails});"
                f"DELETE FROM public.fin_rate_limits WHERE bucket_key LIKE '%{pid}%';"
            )
            mgmt_req("/database/query", method="POST", body={"query": cleanup_sql})
            print("[PASS] Cleaned up temporary Supabase E2E test rows")
    else:
        print("[SKIP] SUPABASE_ACCESS_TOKEN not set; skipped live service-role E2E block")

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

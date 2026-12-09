import functools
import http.server
import socketserver
import subprocess
import sys
import threading
import time
from pathlib import Path
from PIL import Image

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")

ROOT = Path(__file__).resolve().parent.parent
ASSETS_DIR = ROOT / "report" / "assets"
ASSETS_DIR.mkdir(parents=True, exist_ok=True)

BROWSER_CANDIDATES = [
    Path(r"C:\Program Files\Google\Chrome\Application\chrome.exe"),
    Path(r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"),
]


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format_str, *args):
        return


def find_browser() -> Path:
    for p in BROWSER_CANDIDATES:
        if p.exists():
            return p
    raise FileNotFoundError("Chrome/Edge browser executable not found.")


def capture(browser: Path, url: str, out_file: Path, width: int, height: int, mobile: bool = False) -> None:
    cmd = [
        str(browser),
        "--headless=new",
        "--disable-gpu",
        "--hide-scrollbars",
        "--no-sandbox",
        "--force-device-scale-factor=1",
        f"--window-size={width},{height}",
        "--virtual-time-budget=3500",
        f"--screenshot={out_file}",
        url,
    ]
    if mobile:
        cmd.insert(6, "--user-agent=Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1")
    res = subprocess.run(cmd, capture_output=True, text=True, timeout=45)
    if res.returncode != 0 or not out_file.exists():
        cmd[1] = "--headless"
        res2 = subprocess.run(cmd, capture_output=True, text=True, timeout=45)
        if res2.returncode != 0 or not out_file.exists():
            raise RuntimeError(f"Failed to capture {out_file.name}: {res2.stderr or res.stderr}")


def main() -> None:
    browser = find_browser()
    handler = functools.partial(QuietHandler, directory=str(ROOT))
    httpd = socketserver.TCPServer(("127.0.0.1", 0), handler)
    port = httpd.server_address[1]
    thread = threading.Thread(target=httpd.serve_forever, daemon=True)
    thread.start()
    time.sleep(0.3)

    try:
        url = f"http://127.0.0.1:{port}/index.html"
        webapp_url = f"http://127.0.0.1:{port}/app-suite.html"
        portal_url = f"http://127.0.0.1:{port}/akses-produk.html"
        desktop_out = ASSETS_DIR / "screenshot_desktop.png"
        mobile_out = ASSETS_DIR / "screenshot_mobile.png"
        webapp_out = ASSETS_DIR / "screenshot_webapp.png"
        portal_out = ASSETS_DIR / "screenshot_portal_gate.png"

        capture(browser, url, desktop_out, 1440, 2600, mobile=False)
        capture(browser, url, mobile_out, 520, 2900, mobile=True)
        capture(browser, webapp_url, webapp_out, 1440, 1400, mobile=False)
        capture(browser, portal_url, portal_out, 1280, 1020, mobile=False)

        for p in (desktop_out, mobile_out, webapp_out, portal_out):
            with Image.open(p) as im:
                print(f"[OK] Captured {p.name}: {im.size[0]}x{im.size[1]} px ({p.stat().st_size} bytes)")
    finally:
        httpd.shutdown()
        httpd.server_close()


if __name__ == "__main__":
    main()

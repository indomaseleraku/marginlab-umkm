# SakuRapi v5.0 — Checkpoint Progres Eksekusi

Target: Rombak total SakuRapi Cloud OS (**Hybrid Rust WASM Engine + Next.js 16 Static Export**) di `C:\project\sakurapi`, deploy Rp 0 ke GitHub Pages (`https://sakurapi.kimyekaardiansyah.my.id`), terintegrasi Supabase Cloud (`qrrdfbdzcozjdaysfimi`), Resend 6-digit Email OTP, Cloudflare Security Headers, dan Lynk.id (`Rp 9.900/bulan`).

## Tahap 0 — Mockup Gate & Blueprint
- [x] Buat `TASKS.md` di root proyek
- [x] Buat `DESIGN.md` (token Light/Dark, tipografi, aturan animasi & anggaran 3D)
- [x] Render & verifikasi 3 opsi visual kontras (A: Crisp Metallic 3D, B: Frost Glass Prism 3D, C: Editorial Architectural 3D) — Website Hero + App Desktop + App Mobile
- [x] Persetujuan user memilih 1 opsi visual (**Opsi B — Frost Glass Prism 3D**)

## Tahap 1 — Toolchain & Mesin Rust WASM (`rust-core/`)
- [x] Pasang `rustup`, target `wasm32-unknown-unknown`, dan `wasm-pack`
- [x] Konfigurasi `C:\project\.cargo\config.toml` (`target-dir = "C:/project/.cargo-target/sakurapi"`)
- [x] Implementasi `types.rs`, `parser.rs`, `payday.rs`, `analytics.rs`, `simulator.rs`, `lib.rs` (tanggal lokal browser, aritmetika `i64`)
- [x] `cargo test` 19/19 unit test lulus 100% + uji paritas 20 kalimat contoh
- [x] Build `wasm-pack build --target web --release` (`68,7 KB gzip <= 150 KB`)

## Tahap 2 — Fondasi Web Next.js 16 & Service Worker v5 (`web/`)
- [x] Setup `web/` (Next.js 16.5.1, React 19, TypeScript strict, Tailwind v4, `motion`, `lucide-react`, `three`, `@react-three/fiber`)
- [x] Implementasi `storage-keys.ts` (3 key v4 utuh), `local-date.ts`, `format.ts`, `rust-engine.ts`, `supabase-rpc.ts`, `workspace-store.tsx`, `theme.tsx`
- [x] Implementasi `web/public/sw.js` (purge `sakurapi-os-*` + `skipWaiting` + `clients.claim`), `CNAME`, `.nojekyll`, `manifest.webmanifest`, `icon.svg`, jembatan `akses-produk.html` & `app-suite.html`
- [x] Verifikasi `tsc --noEmit` & `next build` awal lulus

## Tahap 3 — Benchmark Gate (Hero 3D + Dashboard `/app`)
- [x] Website: `SiteNavbar` + `MobileNavDrawer` (pindah rute asli) + Hero `/` dengan 3D (WebGL desktop `requestIdleCallback`, fallback CSS 3D di HP/reduced-motion)
- [x] Aplikasi: `AppShell` (`AppSidebar` desktop + `MobileBottomNav` 5 tab + `QuickAddSheet`) + `/app` Ringkasan (Kartu 3D Tilt + Quick-Input Rust WASM + 4 KPI + grafik tren 14 hari SVG)
- [x] Verifikasi live `1280px` & `390px` (nol error console, nol overflow) + kirim screenshot ke user untuk persetujuan lanjut

## Tahap 4 — Aplikasi Lengkap (`/app/*`)
- [x] `/app/transaksi` (Quick-Parse Rust + form manual masuk/keluar/transfer + filter + hapus + CSV)
- [x] `/app/amplop` (50/30/20 aktual vs target + progress spring + edit limit)
- [x] `/app/tagihan` (Tagihan/PayLater + meter DSR + Tandai Lunas otomatis + Target Tabungan)
- [x] `/app/pengaturan` (Siklus gajian, dompet CRUD, Cloud Sync Pro, lisensi, backup/restore JSON, cetak rapor, unduh bonus `fin_get_deliverable`, tema)

## Tahap 5 — Website Multi-Halaman Lengkap (`/`)
- [x] `/fitur` (Bedah modul + Sandbox Live Rust Parser)
- [x] `/simulator` (Kalkulator Audit Gaji Rust WASM + 3D Prism Score Ring + Terapkan ke Aplikasi)
- [x] `/harga` (Single-plan Cloud Pro `Rp 9.900/bln` + Dashboard Tour scroll + checkout Lynk.id tervalidasi `isTrustedCheckoutUrl` + FAQ)
- [x] `/masuk` (Tab Masuk / Daftar / Klaim Lynk.id `fin_claim_mayar_access` + 6-digit Email OTP Resend + unduh bonus) + `not-found.tsx`

## Tahap 6 — Hardening Keamanan (Fase 1-3) & Deploy Live v5.0
- [x] Fase 1-3 Security Hardening (`lynk-webhook` v9 + 100% Voucher support, `send-otp` v3 Resend DKIM/SPF/DMARC, Cloudflare Proxy + 8 Security Headers termasuk `'wasm-unsafe-eval'`).
- [x] Jalankan `tsc`, `next build`, `verify_project.py`, `guardrail.mjs` (`95 berkas, 0 pelanggaran`), dan `code-critic` (`PASS`).
- [x] Deploy `web/out/` ke branch `gh-pages` + purge cache Cloudflare + verifikasi browser live `1280px` & `390px`.

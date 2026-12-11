# SakuRapi v5.0 — Design System & Motion Specification

Arah identitas visual: **Neo-Fintech Crisp Light-First** (terinspirasi presisi Mercury, Wise, dan Bibit Pro) dipadukan dengan **Obsidian Pro Dark Mode**, animasi pegas (`motion`), dan elemen **3D interaktif 60fps**.

---

## 1. Zona Atmosfer & Token Warna

Semua pasangan teks/latar wajib lulus kontras **WCAG AA >= 4.5:1** (`>= 3:1` untuk teks besar/ikon UI).

### Light Mode (Default)
| Peran | Token CSS | Hex / Value |
|---|---|---|
| Canvas Utama | `--bg-canvas` | `#F8FAFC` |
| Permukaan Kartu | `--bg-surface` | `#FFFFFF` |
| Permukaan Sekunder | `--bg-subtle` | `#F1F5F9` |
| Border Presisi | `--border-default` | `#E2E8F0` |
| Border Hover | `--border-strong` | `#CBD5E1` |
| Teks Utama | `--ink-primary` | `#0F172A` |
| Teks Sekunder | `--ink-secondary` | `#475569` |
| Teks Redup | `--ink-muted` | `#64748B` |
| Aksen Primer (Emerald) | `--accent` | `#059669` |
| Aksen Hover | `--accent-hover` | `#047857` |
| Aksen Soft Tint | `--accent-soft` | `#ECFDF5` |
| Semantic Warning | `--warn` / `--warn-soft` | `#B45309` / `#FFFBEB` |
| Semantic Danger | `--danger` / `--danger-soft` | `#BE123C` / `#FFF1F2` |
| Semantic Info | `--info` / `--info-soft` | `#0369A1` / `#F0F9FF` |

### Dark Mode (Obsidian Pro)
| Peran | Token CSS | Hex / Value |
|---|---|---|
| Canvas Utama | `--bg-canvas` | `#09090B` |
| Permukaan Kartu | `--bg-surface` | `#111114` |
| Permukaan Sekunder | `--bg-subtle` | `#18181B` |
| Border Hairline | `--border-default` | `rgba(255, 255, 255, 0.08)` |
| Border Hover | `--border-strong` | `rgba(255, 255, 255, 0.16)` |
| Teks Utama | `--ink-primary` | `#F8FAFC` |
| Teks Sekunder | `--ink-secondary` | `#A1A1AA` |
| Teks Redup | `--ink-muted` | `#71717A` |
| Aksen Primer (Mint) | `--accent` | `#10B981` |
| Aksen Hover | `--accent-hover` | `#34D399` |
| Aksen Soft Tint | `--accent-soft` | `rgba(16, 185, 129, 0.12)` |
| Semantic Warning | `--warn` | `#FBBF24` |
| Semantic Danger | `--danger` | `#FB7185` |
| Semantic Info | `--info` | `#38BDF8` |

---

## 2. Tipografi & Ikonografi

- **Sans UI & Display:** `Plus Jakarta Sans` (`next/font/google`, bobot `400, 500, 600, 700, 800`), letter-spacing ketat `-0.025em` pada heading display.
- **Angka & Kode:** `JetBrains Mono` (`next/font/google`, bobot `500, 600, 700`) dengan wajib `font-variant-numeric: tabular-nums` pada seluruh nominal Rupiah, persentase, rasio utang (DSR), dan penghitung hari siklus gajian.
- **Ikonografi:** 100% vektor tajam `lucide-react` (stroke `1.75px`) + logo mark SVG kustom SakuRapi. **Zero emoji** di seluruh kode maupun UI.

---

## 3. Koreografi Animasi (`60fps`, GPU-Composited Only)

Hanya menganimasikan properti `transform` dan `opacity` (tanpa layout thrashing `width`/`height`/`top`/`left`):
- **Spring Indikator Aktif (Navbar / Sidebar / Tab / Bottom Bar):** `type: "spring", stiffness: 380, damping: 30`, menggunakan `layoutId`.
- **Angka Dinamis (`AnimatedRupiah`):** interpolasi spring untuk pembaruan Safe-to-Spend & hasil simulator tanpa berkedip.
- **Interaksi Mikro:** tombol/kartu interaktif `whileHover={{ y: -2 }}` & `whileTap={{ scale: 0.98 }}`.
- **List Transaksi & Drawer Mobile:** `AnimatePresence` dengan stagger `0.04s` pada item drawer & slide keluar/masuk halus.
- **Aksesibilitas Gerak:** Seluruh gerak non-esensial & rotasi 3D otomatis dimatikan ketika `prefers-reduced-motion: reduce`.

---

## 4. Anggaran Performa & Arsitektur 3D

| Permukaan | Implementasi | Batas Ketat |
|---|---|---|
| Hero Website `/` (Desktop >= 1024px, WebGL aktif) | `three` + `@react-three/fiber` (tanpa `drei`) — kartu 3D emerald ber-bevel + cincin orbit Safe-to-Spend responsif pointer | Dimuat dinamis (`ssr: false`) via `requestIdleCallback`; chunk 3D `<= 250 KB` gzip; `dpr={[1, 1.5]}`; berhenti merender saat offscreen (`IntersectionObserver`) atau tab tidak aktif |
| Hero Website `/` (Mobile `< 1024px` / no-WebGL / reduced-motion) | Kartu 3D CSS (`perspective: 1100px`) dengan tampilan identik | `0 KB` JS WebGL dimuat |
| Dashboard `/app` (Kartu Safe-to-Spend) | Tilt 3D CSS + kilau spekular berbasis `useMotionValue`/`useSpring` | Hanya `transform`/`opacity`; ringan untuk pemakaian keuangan harian |
| Bundle Dasar & WASM | Next.js initial JS `<= 200 KB` gzip per rute; `sakurapi_core_bg.wasm <= 150 KB` gzip | CLS `< 0.1`, zero horizontal overflow pada `390px` |

---

## 5. Kontrak Arah Visual Terpilih (Mockup Gate)

- **Terpilih:** **Opsi B — Frost Glass Prism 3D** *(ala Revolut Ultra / Wise Next)*.
- **Karakter Permukaan (Light Default):**
  - Canvas: `#F3F7FC` dengan aksen *radial light pool* emerald-teal sangat halus pada Hero (`rgba(20, 184, 166, 0.18)` & `rgba(16, 185, 129, 0.14)`).
  - Kartu utama: `#FFFFFF` radius `18px–22px`, border `1px solid rgba(148, 163, 184, 0.30)`.
  - Kartu Prism Glass (Hero & Dashboard Safe-to-Spend): *frosted glass* berlapis (`backdrop-filter: blur(18px)`), tepian kaca putih tajam (`rgba(255,255,255,0.92)`), gradien prism emerald-teal (`#059669 -> #0D9488`), dan tombol CTA *pill* (`rounded-full`).
- **Karakter Permukaan (Dark Mode Obsidian):**
  - Canvas `#09090B`, permukaan `#111114`, kartu Prism Glass gelap (`rgba(17, 24, 39, 0.72)` + border `rgba(45, 212, 191, 0.24)` + gradien mint-teal `#10B981 -> #14B8A6`).
- **Porsi 3D:**
  - Hero `/`: **WebGL 3D Prism Vault** (Three.js + R3F tanpa `drei`) dengan kartu kaca/emerald ber-bevel, lempeng prism belakang, dan cincin orbit berputar responsif pointer/drag (`requestIdleCallback`, chunk `<= 250 KB` gzip, fallback 3D CSS di HP/reduced-motion).
  - `/simulator`: **3D Prism Score Ring** yang sudut & warnanya bereaksi saat slider gaji digeser (menggunakan ulang modul Three.js yang sama, `0 KB` library tambahan).
  - `/app`: **Kartu Prism Glass 3D Tilt** (CSS 3D + `useMotionValue`/`useSpring` spekular) supaya angka Rupiah tetap ultra-tajam `60fps`.

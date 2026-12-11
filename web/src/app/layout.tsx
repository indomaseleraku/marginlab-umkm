import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { ThemeProvider } from "@/lib/theme";
import { WorkspaceProvider } from "@/lib/workspace-store";
import { MotionRoot } from "@/components/motion/motion-root";
import { ToastRegion } from "@/components/ui/toast-region";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-jakarta",
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-jetbrains",
  display: "swap",
});

export const metadata: Metadata = {
  title: "SakuRapi — Pengatur Pengeluaran Bulanan & Batas Jajan Harian",
  description:
    "Tahu batas jajan aman hari ini sampai tanggal gajian. Catat pengeluaran secepat chat, atur amplop 50/30/20, dan sinkron otomatis di HP & laptop.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "SakuRapi",
    statusBarStyle: "default",
  },
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F3F7FC" },
    { media: "(prefers-color-scheme: dark)", color: "#09090B" },
  ],
  width: "device-width",
  initialScale: 1,
};

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem("sakurapi_theme");var m=t==="dark"?"dark":"light";document.documentElement.dataset.theme=m;if(m==="dark")document.documentElement.classList.add("dark");}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" data-theme="light" suppressHydrationWarning className={`${jakarta.variable} ${jetbrains.variable}`}>
      <head>
        <meta name="color-scheme" content="light" />
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="font-sans antialiased min-h-screen">
        <MotionRoot>
          <ThemeProvider>
            <WorkspaceProvider>
              {children}
              <ToastRegion />
            </WorkspaceProvider>
          </ThemeProvider>
        </MotionRoot>
      </body>
    </html>
  );
}

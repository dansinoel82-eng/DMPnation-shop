import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Instrument_Sans } from "next/font/google";
import BottomNav from "@/components/BottomNav";
import RegisterSW from "@/components/RegisterSW";
import "./globals.css";

const head = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-head" });
const body = Instrument_Sans({ subsets: ["latin"], variable: "--font-body" });

export const metadata: Metadata = { title: "DMPnation Shop", manifest: "/manifest.json",
  icons: { icon: "/icons/icon-192.png", apple: "/icons/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "DMPnation", statusBarStyle: "default" } };
export const viewport: Viewport = { themeColor: "#1E6FD9", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={`${head.variable} ${body.variable}`}>
      <body>{children}<BottomNav /><RegisterSW /></body>
    </html>
  );
}

import type { Metadata } from "next";
import { Funnel_Display, Funnel_Sans, Noto_Nastaliq_Urdu } from "next/font/google";
import "./globals.css";

const display = Funnel_Display({ subsets: ["latin"], weight: ["500", "700", "800"], variable: "--font-funnel-display", display: "swap" });
const sans = Funnel_Sans({ subsets: ["latin"], variable: "--font-funnel-sans", display: "swap" });
const nastaliq = Noto_Nastaliq_Urdu({ subsets: ["arabic"], weight: ["600"], variable: "--font-nastaliq", display: "swap" });

export const metadata: Metadata = {
  title: "Raabta · ShifaCare Family Clinic",
  description: "Raabta books, moves and cancels ShifaCare appointments from a plain chat, in English or Roman Urdu. Nothing changes until you confirm.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable} ${nastaliq.variable}`}>
      <body className="min-h-screen bg-ground text-ink antialiased">{children}</body>
    </html>
  );
}

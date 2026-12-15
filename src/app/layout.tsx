import type { Metadata } from "next";
import { Bricolage_Grotesque, Noto_Nastaliq_Urdu } from "next/font/google";
import "./globals.css";

const bricolage = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-bricolage", display: "swap" });
const nastaliq = Noto_Nastaliq_Urdu({ subsets: ["arabic"], weight: ["600"], variable: "--font-nastaliq", display: "swap" });

export const metadata: Metadata = {
  title: "Raabta · ShifaCare Family Clinic",
  description: "Raabta, the AI appointment assistant for ShifaCare Family Clinic",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${bricolage.variable} ${nastaliq.variable}`}>
      <body className="min-h-screen bg-water text-ink antialiased">{children}</body>
    </html>
  );
}

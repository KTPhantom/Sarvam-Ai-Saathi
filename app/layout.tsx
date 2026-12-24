import type { Metadata, Viewport } from "next";
import { Anek_Devanagari } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

const anek = Anek_Devanagari({
  subsets: ["latin", "devanagari"],
  axes: ["wdth"],
  variable: "--font-anek",
});

export const metadata: Metadata = {
  title: "Saathi",
  description: "A study partner that keeps you company, then asks you to explain what you learned",
};

export const viewport: Viewport = { themeColor: "#14302a" };

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={anek.variable}>
      <body>{children}</body>
    </html>
  );
}

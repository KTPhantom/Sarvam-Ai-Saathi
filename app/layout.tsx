import type { Metadata, Viewport } from "next";
import { Anek_Devanagari, Modak } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

const anek = Anek_Devanagari({
  subsets: ["latin", "devanagari"],
  axes: ["wdth"],
  variable: "--font-anek",
});

// Fat, hand-painted letters, like shop signs and matchbox labels.
const modak = Modak({ subsets: ["latin", "devanagari"], weight: "400", variable: "--font-modak" });

export const metadata: Metadata = {
  title: "Saathi",
  description: "Don't be a parrot. Teach one. A voice study partner in Hinglish, Hindi and English.",
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#ffb21e" };

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${anek.variable} ${modak.variable}`}>
      <body>{children}</body>
    </html>
  );
}

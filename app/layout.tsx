import type { Metadata, Viewport } from "next";
import {
  Anek_Bangla,
  Anek_Devanagari,
  Anek_Gujarati,
  Anek_Gurmukhi,
  Anek_Kannada,
  Anek_Malayalam,
  Anek_Odia,
  Anek_Tamil,
  Anek_Telugu,
  Modak,
} from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

const anek = Anek_Devanagari({
  subsets: ["latin", "devanagari"],
  axes: ["wdth"],
  variable: "--font-anek",
});

// The same family in the other scripts. A browser downloads one only when its letters are on screen.
const bangla = Anek_Bangla({ subsets: ["bengali"], preload: false, variable: "--font-bangla" });
const gujarati = Anek_Gujarati({ subsets: ["gujarati"], preload: false, variable: "--font-gujarati" });
const gurmukhi = Anek_Gurmukhi({ subsets: ["gurmukhi"], preload: false, variable: "--font-gurmukhi" });
const kannada = Anek_Kannada({ subsets: ["kannada"], preload: false, variable: "--font-kannada" });
const malayalam = Anek_Malayalam({ subsets: ["malayalam"], preload: false, variable: "--font-malayalam" });
const odia = Anek_Odia({ subsets: ["oriya"], preload: false, variable: "--font-odia" });
const tamil = Anek_Tamil({ subsets: ["tamil"], preload: false, variable: "--font-tamil" });
const telugu = Anek_Telugu({ subsets: ["telugu"], preload: false, variable: "--font-telugu" });

// Fat, hand-painted letters, like shop signs and matchbox labels.
const modak = Modak({ subsets: ["latin", "devanagari"], weight: "400", variable: "--font-modak" });

const fonts = [anek, modak, bangla, gujarati, gurmukhi, kannada, malayalam, odia, tamil, telugu];

export const metadata: Metadata = {
  title: "Saathi",
  description: "Don't be a parrot. Teach one. A voice study partner in 10 Indian languages and English.",
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#ffb21e" };

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={fonts.map((f) => f.variable).join(" ")}>
      <body>{children}</body>
    </html>
  );
}

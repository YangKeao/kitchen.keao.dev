import type { Metadata } from "next";
import { Cormorant_Garamond, Manrope, Noto_Serif_SC } from "next/font/google";

import "./globals.css";

const displayFont = Cormorant_Garamond({
  subsets: ["latin"],
  variable: "--font-display",
  weight: ["400", "500", "600", "700"],
});

const bodyFont = Noto_Serif_SC({
  variable: "--font-body",
  weight: ["400", "500", "600", "700"],
  preload: false,
});

const sansFont = Manrope({
  subsets: ["latin"],
  variable: "--font-sans",
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Keao's Kitchen",
  description: "A Mealie-powered menu of favorite dishes grouped by tag.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className={`${displayFont.variable} ${bodyFont.variable} ${sansFont.variable}`}>
        {children}
      </body>
    </html>
  );
}

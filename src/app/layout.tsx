// src/app/layout.tsx
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "LucentStone – Fine Diamonds & Gemstones",
    template: "%s | LucentStone",
  },
  description:
    "Certified diamonds, sapphires, rubies, emeralds and rare gemstones. GIA certified.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

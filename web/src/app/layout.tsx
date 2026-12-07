import type { Metadata } from "next";
import { GeistMono } from "geist/font/mono";
import { GeistPixelLine } from "geist/font/pixel/line";
import "./globals.css";

const title = "Leash: spending limits for AI agents on Gno.land";
const description =
  "Your funds stay in a vault realm on Gno.land. Each agent gets its own allowance per period, and the realm refuses any payment over it.";

export const metadata: Metadata = {
  title,
  description,
  openGraph: { title, description, type: "website", siteName: "Leash" },
  twitter: { card: "summary", title, description },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${GeistMono.variable} ${GeistPixelLine.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-paper font-mono text-ink">{children}</body>
    </html>
  );
}

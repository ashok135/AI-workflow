import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "DeepMinute Studio — NilaTrack",
  description:
    "DeepMinute Studio (NilaTrack) — interactive office and workflow command center for Boss, Nila (Oracle), Personal Assistant (VM1), Video Editor (VM2), YouTube Manager (VM3), and n8n Manager (VM4).",
  verification: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
    ? { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION }
    : undefined,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased font-sans">{children}</body>
    </html>
  );
}

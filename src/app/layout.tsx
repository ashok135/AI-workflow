import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "NilaTrack — Live 3D Agentic Workforce",
  description:
    "Real-time 3D isometric command center for Boss, Nila (Oracle), Personal Assistant (VM1), Video Editor (VM2), YouTube Manager (VM3), and n8n Manager (VM4).",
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

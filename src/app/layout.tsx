import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "NilaTrack — Live 3D Agentic Workforce",
  description: "Real-time 3D isometric command center for Boss, Nila (VM1), Video Editor (VM2), and YouTube Manager (VM3).",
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

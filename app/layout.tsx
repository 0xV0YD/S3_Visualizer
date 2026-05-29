import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "S3 CSV Visualizer",
  description: "Live S3 bucket and CSV visualizer"
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}

import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "Math Drill Generator",
  description: "Generate mental math practice sheets for lightning-fast arithmetic",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} h-dvh overflow-hidden antialiased`}>
      <body className="h-dvh overflow-hidden bg-gray-100">{children}</body>
    </html>
  );
}

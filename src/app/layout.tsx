import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import MouseGlow from "@/components/MouseGlow";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "BriefReady",
  description: "Catch missing project details before saying yes",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        <MouseGlow />
        {children}
      </body>
    </html>
  );
}
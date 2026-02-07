import type { Metadata } from "next";
import localFont from "next/font/local"; // ✅ Import localFont
import "./globals.css";

// 1. Configure your custom "Agency FB" font
const agencyFB = localFont({
  src: "../public/fonts/AgencyFB-Bold.ttf", // Ensure this file exists in this folder!
  variable: "--font-agency", // This variable links to Tailwind
  display: "swap",
});

export const metadata: Metadata = {
  title: "CTX | Trade the Game",
  description: "The world's first NBA player stock exchange. Trade the game, own the moment.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      {/* 2. Apply the custom font variable globally */}
      <body className={`${agencyFB.variable} font-agency antialiased bg-black text-white`}>
        {children}
      </body>
    </html>
  );
}
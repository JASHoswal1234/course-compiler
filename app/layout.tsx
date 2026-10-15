import type { Metadata } from "next";
import { Inter, Caveat } from "next/font/google";
import "./globals.css";

const inter = Inter({ 
  subsets: ["latin"],
  variable: "--font-inter"
});

const caveat = Caveat({ 
  subsets: ["latin"],
  variable: "--font-caveat",
  weight: ["400", "700"]
});

export const metadata: Metadata = {
  title: "Syllo",
  description: "Transform syllabi into structured, interactive learning systems",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${inter.variable} ${caveat.variable} font-sans`}>
        {children}
      </body>
    </html>
  );
}

import type { Metadata } from "next";
import { Caveat, Fredoka, IBM_Plex_Sans_Thai, Mali } from "next/font/google";
import "./globals.css";

const ibmPlexThai = IBM_Plex_Sans_Thai({
  subsets: ["thai", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-thai",
  display: "swap",
});

const mali = Mali({
  subsets: ["thai", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-mali",
  display: "swap",
});

const fredoka = Fredoka({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-fredoka",
  display: "swap",
});

const caveat = Caveat({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-caveat",
  display: "swap",
});

export const metadata: Metadata = {
  title: "TUNE! ประมาณนี้แหละ! — เกมเดาใจบนเส้นสเปกตรัม",
  description:
    "TUNE! ประมาณนี้แหละ! — เกมปาร์ตี้เดาใจบนเส้นสเปกตรัมสไตล์กระดาษเครื่องเขียน เล่นได้ทั้งเครื่องเดียวกันและออนไลน์ พร้อมคลังหัวข้อไทย-อังกฤษและหน้าปัดเข็มหมุนสุดฟิน",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="th"
      className={`${ibmPlexThai.variable} ${mali.variable} ${fredoka.variable} ${caveat.variable}`}
    >
      <body className="antialiased selection:bg-[#F6E09F]/60">
        {children}
      </body>
    </html>
  );
}

import type { Metadata } from "next";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

export const metadata: Metadata = {
  title: "HMPS BKPI — Universitas Islam Bakti Negara (IBN) Tegal",
  description:
    "Website resmi Himpunan Mahasiswa Program Studi Bimbingan dan Konseling Pendidikan Islam Universitas IBN Tegal. Layanan Konseling Sebaya, Angket Kesehatan Mental, dan Informasi Organisasi.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className="min-h-screen flex flex-col bg-white text-slate-900 antialiased selection:bg-emerald-100 selection:text-emerald-900">
        <Navbar />
        <main className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  );
}

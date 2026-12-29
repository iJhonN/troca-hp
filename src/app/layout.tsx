import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#170f15",
};

export const metadata: Metadata = {
  title: "Mural de Trocas — Coleção de 44 Cartas",
  description:
    "Organize sua coleção de 44 cartas, marque repetidas e encontre colecionadores para trocar pela DM do TikTok.",
  icons: {
    apple: "/icone_300x300.png",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="pt-BR"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-background text-foreground">
        <SiteHeader />
        <main className="mx-auto w-full max-w-2xl flex-1 px-0 pt-4 pb-8 sm:px-4">
          {children}
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}

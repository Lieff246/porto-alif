import type { Metadata } from "next";
import { Plus_Jakarta_Sans, IBM_Plex_Mono } from "next/font/google";
import SmoothScroll from "@/components/SmoothScroll";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Alif Apriansyah | Informatics Student & Software Builder",
  description:
    "Portfolio digital Alif Apriansyah: Fullstack Web, WebGIS Spasial, Go Backend, dan IoT Computer Vision dari Universitas Tadulako, Palu.",
  keywords: [
    "Alif Apriansyah",
    "Universitas Tadulako",
    "Informatika Untad",
    "Portfolio Developer",
    "Fullstack",
    "WebGIS",
    "Laravel",
    "Go",
    "Palu"
  ],
  authors: [{ name: "Alif Apriansyah" }],
  openGraph: {
    title: "Alif Apriansyah | Informatics Student & Software Builder",
    description:
      "Portfolio digital Alif Apriansyah: Fullstack Web, WebGIS, Go Backend, dan IoT Computer Vision dari Palu, Indonesia.",
    type: "website",
    locale: "id_ID",
  },
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
    shortcut: "/icon.svg",
    apple: "/icon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      suppressHydrationWarning
      className={`${plusJakarta.variable} ${ibmPlexMono.variable} h-full antialiased`}
    >
      <body
        suppressHydrationWarning
        className="min-h-full flex flex-col bg-white text-zinc-950 font-sans selection:bg-zinc-200 selection:text-black overflow-x-clip"
      >
        <SmoothScroll>
          {children}
        </SmoothScroll>
      </body>
    </html>
  );
}

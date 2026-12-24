import type { Metadata, Viewport } from "next";
import {
  Plus_Jakarta_Sans,
  Noto_Sans_Bengali,
  JetBrains_Mono,
} from "next/font/google";
import "./globals.css";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const bengali = Noto_Sans_Bengali({
  variable: "--font-bengali",
  subsets: ["bengali"],
  weight: ["400", "500", "600", "700"],
});

const mono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

export const metadata: Metadata = {
  title: "RouteBongo — Kolkata, One Route at a Time.",
  description:
    "Navigate Kolkata buses without knowing Bengali. Real interactive route map, stop aliases, visual bus cues, Metro walking distances, conductor Bengali cards, and community sightings.",
  manifest: "/manifest.json",
  icons: {
    icon: "/routebongo-logo.png",
    apple: "/routebongo-logo.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#111827",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${jakarta.variable} ${bengali.variable} ${mono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#faf8f4] text-zinc-900 font-sans">
        <Header />
        <main className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  );
}

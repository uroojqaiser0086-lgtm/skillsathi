import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Figtree } from "next/font/google";
import "./globals.css";
import { AppProvider } from "@/components/AppProvider";
import { DemoBanner } from "@/components/DemoBanner";

const bricolage = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-bricolage", weight: ["600", "700", "800"] });
const figtree = Figtree({ subsets: ["latin"], variable: "--font-figtree" });

export const metadata: Metadata = {
  title: "SkillSathi: practical digital skills",
  description: "Short lessons, practical exercises and clear feedback for university students and fresh graduates in Pakistan.",
  icons: { icon: "/icon.svg" },
};

export const viewport: Viewport = { themeColor: "#0a8458", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${bricolage.variable} ${figtree.variable}`}>
      <body className="min-h-screen antialiased">
        <AppProvider>
          <DemoBanner />
          {children}
        </AppProvider>
      </body>
    </html>
  );
}

import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Figtree, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { AppProvider } from "@/components/AppProvider";
import { DemoBanner } from "@/components/DemoBanner";
import { APPEARANCE_BOOT } from "@/lib/themes";
import { Loader, MOTION_BOOT, MotionProvider } from "@/components/ds/motion";
import { SathiMark } from "@/components/Logo";

const bricolage = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-bricolage", weight: ["600", "700", "800"] });
const figtree = Figtree({ subsets: ["latin"], variable: "--font-figtree", weight: ["400", "500", "600", "700"] });
const jetbrains = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains", weight: ["500", "600", "700"] });

export const metadata: Metadata = {
  title: "SkillSathi: practical digital skills",
  description: "Short lessons, practical exercises and clear feedback for university students and fresh graduates in Pakistan.",
  icons: { icon: "/icon.svg" },
};

export const viewport: Viewport = { themeColor: [{ media: "(prefers-color-scheme: light)", color: "#FFEDB8" }, { media: "(prefers-color-scheme: dark)", color: "#0f1a1b" }], width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="original" className={`${bricolage.variable} ${figtree.variable} ${jetbrains.variable}`} suppressHydrationWarning>
      <head>
        {/* Paint the saved theme and light/dark mode before first render: no bright flash. */}
        <script dangerouslySetInnerHTML={{ __html: APPEARANCE_BOOT }} />
        <script dangerouslySetInnerHTML={{ __html: MOTION_BOOT }} />
      </head>
      <body className="min-h-screen antialiased">
        <a href="#main" className="sr-only z-[210] rounded-lg bg-jade-700 px-4 py-2 font-semibold text-white focus:not-sr-only focus:fixed focus:left-3 focus:top-3">Skip to main content / Seedha content par jayein</a>
        <Loader mark={<SathiMark className="h-full w-full" />} />
        <AppProvider>
          <MotionProvider>
            <DemoBanner />
            {children}
          </MotionProvider>
        </AppProvider>
      </body>
    </html>
  );
}

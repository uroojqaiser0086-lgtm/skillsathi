"use client";
// Signed-in layout for the main app pages: the global top navigation, then the page.
// (The labs use the same GlobalNav inside their own shells.)
import type { ReactNode } from "react";
import { Footer } from "./Footer";
import { GlobalNav } from "./nav/GlobalNav";
import { SathiPanel } from "./sathi/SathiPanel";
import { BackToJourney } from "./journey/BackToJourney";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <GlobalNav />
      <main id="main" tabIndex={-1} className="relative z-[1] mx-auto w-full max-w-[1400px] flex-1 px-4 pb-16 pt-6 sm:px-6 lg:px-8"><BackToJourney />{children}</main>
      <Footer />
      <SathiPanel />
    </div>
  );
}

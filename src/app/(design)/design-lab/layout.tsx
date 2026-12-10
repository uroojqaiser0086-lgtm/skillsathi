import type { Metadata } from "next";
import { Inter, Lobster, Montserrat, Playfair_Display, Poppins } from "next/font/google";
import { RequireAuth } from "@/components/RequireAuth";
import { DesignShell } from "@/components/design/DesignShell";

export const metadata: Metadata = { title: "Design Studio · SkillSathi" };

// Design fonts are self-hosted by Next.js (no requests to Google from the browser).
const poppins = Poppins({ subsets: ["latin"], weight: ["400", "600", "800"], variable: "--f-poppins", display: "swap" });
const inter = Inter({ subsets: ["latin"], weight: ["400", "600", "800"], variable: "--f-inter", display: "swap" });
const montserrat = Montserrat({ subsets: ["latin"], weight: ["400", "600", "800"], variable: "--f-montserrat", display: "swap" });
const playfair = Playfair_Display({ subsets: ["latin"], weight: ["400", "600", "800"], variable: "--f-playfair", display: "swap" });
const lobster = Lobster({ subsets: ["latin"], weight: ["400"], variable: "--f-lobster", display: "swap" });

export default function DesignLayout({ children }: { children: React.ReactNode }) {
  return (
    <RequireAuth>
      <DesignShell fontVars={[poppins, inter, montserrat, playfair, lobster].map((f) => f.variable).join(" ")}>{children}</DesignShell>
    </RequireAuth>
  );
}

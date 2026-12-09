import type { Metadata } from "next";
import { RequireAuth } from "@/components/RequireAuth";
import { FreelanceProvider } from "@/components/freelance/FreelanceProvider";
import { FreelanceShell } from "@/components/freelance/FreelanceShell";

export const metadata: Metadata = { title: "Freelancing Lab · SkillSathi" };

// The Freelancing Lab has its own full-width workspace (no SkillSathi sidebar), like the
// freelancing platforms it simulates.
export default function FreelanceLayout({ children }: { children: React.ReactNode }) {
  return (
    <RequireAuth>
      <FreelanceProvider>
        <FreelanceShell>{children}</FreelanceShell>
      </FreelanceProvider>
    </RequireAuth>
  );
}

import type { Metadata } from "next";
import { RequireAuth } from "@/components/RequireAuth";
import { ExcelShell } from "@/components/excel/ExcelShell";

export const metadata: Metadata = { title: "Excel Analytics Lab · SkillSathi" };

export default function ExcelLabLayout({ children }: { children: React.ReactNode }) {
  return (
    <RequireAuth>
      <ExcelShell>{children}</ExcelShell>
    </RequireAuth>
  );
}

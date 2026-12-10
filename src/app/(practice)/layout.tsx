import { RequireAuth } from "@/components/RequireAuth";
import { PracticeShell } from "@/components/activity/PracticeShell";

export default function PracticeLayout({ children }: { children: React.ReactNode }) {
  return (
    <RequireAuth>
      <PracticeShell>{children}</PracticeShell>
    </RequireAuth>
  );
}

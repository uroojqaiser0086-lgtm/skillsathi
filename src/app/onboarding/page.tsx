import { Suspense } from "react";
import { Onboarding } from "@/components/Onboarding";
import { RequireAuth } from "@/components/RequireAuth";

export const metadata = { title: "Get started · SkillSathi" };

export default function Page() {
  return (
    <RequireAuth onboarding>
      <Suspense>
        <Onboarding />
      </Suspense>
    </RequireAuth>
  );
}

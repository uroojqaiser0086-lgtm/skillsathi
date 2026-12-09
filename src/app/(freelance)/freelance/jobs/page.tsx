import { Suspense } from "react";
import { JobBoard } from "@/components/freelance/jobs/JobBoard";
import { PageLoading } from "@/components/freelance/ui";

export default function Page() {
  return (
    <Suspense fallback={<PageLoading />}>
      <JobBoard />
    </Suspense>
  );
}

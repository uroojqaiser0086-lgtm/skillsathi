"use client";
import { useParams } from "next/navigation";
import { JobDetail } from "@/components/freelance/jobs/JobDetail";

export default function Page() {
  const { slug } = useParams<{ slug: string }>();
  return <JobDetail slug={slug} />;
}

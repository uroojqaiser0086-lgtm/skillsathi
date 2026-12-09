"use client";
import { useParams } from "next/navigation";
import { GigWizard } from "@/components/freelance/gigs/GigWizard";

export default function Page() {
  const { id } = useParams<{ id: string }>();
  return <GigWizard key={id} id={id} />;
}

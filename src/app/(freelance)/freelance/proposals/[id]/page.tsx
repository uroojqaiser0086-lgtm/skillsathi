"use client";
import { useParams } from "next/navigation";
import { ProposalDetail } from "@/components/freelance/proposals/Proposals";

export default function Page() {
  const { id } = useParams<{ id: string }>();
  return <ProposalDetail id={id} />;
}

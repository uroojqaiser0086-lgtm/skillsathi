"use client";
import { useParams } from "next/navigation";
import { ContractWorkspace } from "@/components/freelance/contracts/ContractWorkspace";

export default function Page() {
  const { id } = useParams<{ id: string }>();
  return <ContractWorkspace id={id} />;
}

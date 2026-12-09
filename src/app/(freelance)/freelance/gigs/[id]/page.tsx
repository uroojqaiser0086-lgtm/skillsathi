"use client";
import { useParams } from "next/navigation";
import { GigDetailPage } from "@/components/freelance/gigs/GigsList";

export default function Page() {
  const { id } = useParams<{ id: string }>();
  return <GigDetailPage id={id} />;
}

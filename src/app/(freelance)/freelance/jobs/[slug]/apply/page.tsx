"use client";
import { useParams } from "next/navigation";
import { ApplyForm } from "@/components/freelance/proposals/ApplyForm";

export default function Page() {
  const { slug } = useParams<{ slug: string }>();
  return <ApplyForm key={slug} slug={slug} />;
}

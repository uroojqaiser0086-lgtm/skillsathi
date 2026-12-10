"use client";
import { useParams } from "next/navigation";
import { DesignWorkspace } from "@/components/design/DesignWorkspace";

export default function Page() {
  const { id } = useParams<{ id: string }>();
  return <DesignWorkspace id={id} />;
}

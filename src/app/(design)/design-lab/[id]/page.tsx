"use client";
import { useParams } from "next/navigation";
import { ConceptDrawer } from "@/components/learn/ConceptDrawer";
import { DesignWorkspace } from "@/components/design/DesignWorkspace";

export default function Page() {
  const { id } = useParams<{ id: string }>();
  return (
    <>
      <DesignWorkspace id={id} />
      <ConceptDrawer exerciseId={id} />
    </>
  );
}

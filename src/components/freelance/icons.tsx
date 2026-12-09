import { Clapperboard, Code2, Headset, Megaphone, Palette, PenLine, Table2, type LucideIcon } from "lucide-react";

const MAP: Record<string, LucideIcon> = { palette: Palette, megaphone: Megaphone, pen: PenLine, table: Table2, headset: Headset, clapperboard: Clapperboard, code: Code2 };

export function CategoryIcon({ id, className }: { id: string; className?: string }) {
  const I = MAP[id] ?? Palette;
  return <I className={className} aria-hidden />;
}

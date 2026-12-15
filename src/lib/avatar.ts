// Avatar items for the admin console (Customisation → Avatar items): every option except "none".
import { AVATAR_PARTS } from "@/components/brand/Avatar";

export const AVATAR_ITEMS = AVATAR_PARTS.flatMap((part) =>
  part.options.filter((o) => o.id !== "none").map((o) => ({ id: `${String(part.key)}:${o.id}`, name: o.label.en, kind: part.label.en, unlock: o.unlock?.label.en })),
);

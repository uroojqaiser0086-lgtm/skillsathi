// A readable title and a link for any lab exercise id, including daily and weekly ones.
import type { Bi } from "@content/types";
import { catItem, LAB_META, type Lab } from "@/lib/portfolio/catalog";

export function labItemInfo(id: string, lab: string): { title: Bi; href: string; labLabel: Bi } {
  const labLabel = LAB_META[lab as Lab]?.label ?? { en: lab, ur: lab };
  const c = catItem(id);
  if (c) return { title: c.title, href: c.href, labLabel };
  if (/^wk-\d+$/.test(id)) return { title: { en: "Weekly challenge", ur: "Hafta war challenge" }, href: "/weekly", labLabel };
  if (/^ds-daily-\d+$/.test(id)) return { title: { en: "Daily design brief", ur: "Aaj ka design brief" }, href: "/design-lab/daily", labLabel };
  if (/^xl-daily-\d+$/.test(id)) return { title: { en: "Daily Excel task", ur: "Aaj ka Excel kaam" }, href: "/excel-lab/daily", labLabel };
  if (/^mk-daily-\d+$/.test(id)) return { title: { en: "Daily marketing drill", ur: "Aaj ki marketing mashq" }, href: "/daily/marketing", labLabel };
  if (/^fl-daily-\d+$/.test(id)) return { title: { en: "Daily freelancing drill", ur: "Aaj ki freelancing mashq" }, href: "/daily/freelance", labLabel };
  return { title: { en: id, ur: id }, href: LAB_META[lab as Lab]?.base ?? "/dashboard", labLabel };
}

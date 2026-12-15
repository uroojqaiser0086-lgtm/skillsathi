// Every practice-lab exercise (Excel, Design Studio, Marketing, Freelancing, cross-course), for the
// admin console's Simulations section.
import { EXCEL_EXERCISES } from "@content/excel-lab";
import { DESIGN_EXERCISES } from "@content/design-lab";
import { ACTIVITIES } from "@content/activities";

type Bi = { en: string; ur: string };
export type Row = { id: string; lab: string; title: Bi; level: string; passMark: number; kind: string; href: string };
export function labCatalog(): Row[] {
  return [
    ...EXCEL_EXERCISES.map((e) => ({ id: e.id, lab: "excel", title: e.title, level: e.level, passMark: e.passMark, kind: e.kind, href: `/excel-lab/${e.id}` })),
    ...DESIGN_EXERCISES.map((e) => ({ id: e.id, lab: "canva", title: e.title, level: e.level, passMark: e.passMark, kind: e.kind, href: `/design-lab/${e.id}` })),
    ...ACTIVITIES.map((a) => ({ id: a.id, lab: a.lab, title: a.title, level: a.level, passMark: a.passMark, kind: a.kind, href: a.lab === "marketing" ? `/marketing-studio/${a.id}` : a.lab === "freelance" ? `/freelance-practice/${a.id}` : `/projects/${a.id}` })),
  ];
}

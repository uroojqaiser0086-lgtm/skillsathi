"use client";
// Lab header strip used by every lab shell (redesign): the course icon tile, the lab name, the
// official platform logos, an optional Simulation badge, a small Sathi in the course outfit and
// the lab's own section links as tabs. Same links as before; presentation only.
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useApp } from "../AppProvider";
import { LangToggle } from "../LangToggle";
import { CourseTile, PlatformBadges, SimBadge } from "./bits";
import type { CourseId } from "./course";
import { Ic, type IconName } from "./Icon";
import { SathiMascot } from "../sathi/SathiMascot";

export type LabLink = { href: string; label: ReactNode; icon?: IconName; exact?: boolean; testId?: string };

export function LabBar({ course, title, titleHref, titleTestId, sim, links, extra }: { course: CourseId; title: ReactNode; titleHref: string; titleTestId?: string; sim?: boolean; links: LabLink[]; extra?: ReactNode }) {
  const { p } = useApp();
  const path = usePathname() ?? "";
  const on = (l: LabLink) => (l.exact ? path === l.href : path === l.href || path.startsWith(l.href + "/"));
  return (
    <div className="border-b border-[rgb(122_85_8/.12)] bg-white/80 backdrop-blur dark:bg-[#132223]/90" data-course={course}>
      <div className="mx-auto flex max-w-[1600px] flex-wrap items-center gap-x-4 gap-y-1 px-3 pt-2 sm:px-5">
        <Link href={titleHref} className="flex min-h-[44px] shrink-0 items-center gap-2.5" data-testid={titleTestId}>
          <CourseTile id={course} size={34} />
          <span className="font-display text-[1.05rem] font-bold">{title}</span>
        </Link>
        <span className="hidden sm:inline-flex"><PlatformBadges id={course} /></span>
        {sim && <SimBadge>{p({ en: "Simulation", ur: "Simulation" })}</SimBadge>}
        <div className="ml-auto flex items-center gap-2">
          {extra}
          <span className="md:hidden"><LangToggle compact /></span>
          <span className="-my-5 hidden h-[96px] w-[96px] shrink-0 lg:block"><SathiMascot course={course} size={96} greet /></span>
        </div>
      </div>
      <nav className="ss-tabs mx-auto max-w-[1600px] !border-b-0 px-1.5 sm:px-3.5" aria-label={p({ en: "Lab sections", ur: "Lab ke hissay" })}>
        {links.map((l) => (
          <Link key={l.href} href={l.href} aria-current={on(l) ? "page" : undefined} className="focus-ring" data-testid={l.testId}>
            {l.icon && <Ic name={l.icon} />} {l.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}

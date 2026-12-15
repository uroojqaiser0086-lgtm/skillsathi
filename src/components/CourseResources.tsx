"use client";
// Admin-chosen reference links for a course (Admin console → Learning Tools → Recommended resources).
import { ExternalLink } from "lucide-react";
import { featureOn } from "@/lib/adminConfig";
import { useApp } from "./AppProvider";

export function CourseResources({ slug }: { slug: string }) {
  const { p, appSettings } = useApp();
  const links = appSettings.courseResources[slug] ?? [];
  if (!links.length || !featureOn(appSettings.features, "course_resources")) return null;
  return (
    <section className="card mt-6 p-5" data-testid="course-resources">
      <h2 className="text-lg font-extrabold">{p({ en: "Recommended resources", ur: "Mufeed resources" })}</h2>
      <ul className="mt-2 space-y-1.5">
        {links.map((l) => (
          <li key={l.url}>
            <a href={l.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 font-semibold text-jade-700 hover:underline">
              {l.title} <ExternalLink className="h-3.5 w-3.5" aria-hidden />
              <span className="sr-only">{p({ en: "(opens in a new tab)", ur: "(naye tab mein khulta hai)" })}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

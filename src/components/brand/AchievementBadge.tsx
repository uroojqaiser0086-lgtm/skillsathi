// Illustrated badge for each achievement: a medal whose emblem matches what was achieved.
// Earned badges are in colour; locked ones are greyed out with a lock.
type Kind = "excel" | "canva" | "marketing" | "cross" | "freelance" | "star" | "trophy" | "calendar" | "rocket";
const KIND: Record<string, Kind> = { "cap-excel": "excel", "cap-canva": "canva", "cap-marketing": "marketing", "cap-cross": "cross", "fl-ready": "freelance", "fl-five": "star", challenger: "trophy", "weekly-3": "calendar", "advanced-capstone": "rocket" };
const COLOR: Record<Kind, string> = { excel: "#1f7a4d", canva: "#7c3aed", marketing: "#db2777", cross: "#0e7490", freelance: "#b45309", star: "#d97706", trophy: "#ca8a04", calendar: "#2563eb", rocket: "#dc2626" };

function Emblem({ k }: { k: Kind }) {
  const s = { fill: "none", stroke: "#fff", strokeWidth: 3, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  switch (k) {
    case "excel": return <><rect x="22" y="22" width="20" height="20" rx="2" {...s} /><path d="M22 29h20M22 36h20M29 22v20" {...s} /></>;
    case "canva": return <><circle cx="32" cy="32" r="10" {...s} /><circle cx="28" cy="29" r="1.8" fill="#fff" /><circle cx="35" cy="28" r="1.8" fill="#fff" /><circle cx="36" cy="35" r="1.8" fill="#fff" /></>;
    case "marketing": return <path d="M22 35v-6l16-7v20l-16-7M26 36l2 7" {...s} />;
    case "cross": return <path d="M22 40V27l10-6 10 6v13H22zM29 40v-7h6v7" {...s} />;
    case "freelance": return <><rect x="21" y="27" width="22" height="15" rx="2" {...s} /><path d="M28 27v-4h8v4" {...s} /></>;
    case "star": return <path d="M32 20l3.5 7.5 8 1-6 5.5 1.6 8L32 38l-7.1 4 1.6-8-6-5.5 8-1z" fill="#fff" />;
    case "trophy": return <path d="M25 22h14v6a7 7 0 0 1-14 0zM25 25h-4a4 4 0 0 0 4 5M39 25h4a4 4 0 0 1-4 5M32 35v5M27 42h10" {...s} />;
    case "calendar": return <><rect x="22" y="24" width="20" height="18" rx="2" {...s} /><path d="M22 30h20M27 21v5M37 21v5M27 36l3 3 6-6" {...s} /></>;
    case "rocket": return <path d="M32 20c6 4 7 12 4 18h-8c-3-6-2-14 4-18zM28 38l-4 5M36 38l4 5M32 27v.01" {...s} />;
  }
}

export function AchievementBadge({ id, earned, size = 48 }: { id: string; earned: boolean; size?: number }) {
  const k = KIND[id] ?? "trophy";
  const c = earned ? COLOR[k] : "#9ca3af";
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden className={`shrink-0 ${earned ? "" : "opacity-70"}`}>
      <path d="M22 4l10 12 10-12h8L38 22H26L14 4z" fill={earned ? "#f2b632" : "#d1d5db"} />
      <circle cx="32" cy="34" r="22" fill={c} />
      <circle cx="32" cy="34" r="18" fill="none" stroke="#fff" strokeOpacity="0.35" strokeWidth="2" />
      <g transform="translate(0 2)"><Emblem k={k} /></g>
      {!earned && <g transform="translate(44 44)"><circle r="9" fill="#4b5563" /><rect x="-4" y="-1" width="8" height="6" rx="1" fill="#fff" /><path d="M-2.5 -1v-2a2.5 2.5 0 0 1 5 0v2" fill="none" stroke="#fff" strokeWidth="1.6" /></g>}
    </svg>
  );
}

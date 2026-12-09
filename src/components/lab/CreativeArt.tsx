// Sample ad images for the fictional businesses, drawn in code (no stock photos, no real brands).
import type { Creative } from "@content/lab";

export function CreativeArt({ creative, brand, className = "" }: { creative: Creative; brand: string; className?: string }) {
  const [bg, fg] = creative.palette;
  const vertical = creative.shape === "vertical";
  const w = 300;
  const h = vertical ? 533 : 300;
  const id = `g-${creative.id}`;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className={className} role="img" aria-label={`${creative.title.en}: ${creative.overlay}`}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={bg} />
          <stop offset="100%" stopColor={fg} stopOpacity="0.35" />
        </linearGradient>
      </defs>
      <rect width={w} height={h} fill={`url(#${id})`} />
      <circle cx={w * 0.78} cy={h * 0.2} r={w * 0.28} fill={fg} opacity="0.12" />
      <circle cx={w * 0.12} cy={h * 0.85} r={w * 0.22} fill={fg} opacity="0.1" />
      <text x={w / 2} y={h * (vertical ? 0.42 : 0.47)} textAnchor="middle" fontSize={vertical ? 120 : 96} dominantBaseline="middle">
        {creative.icon}
      </text>
      <rect x="14" y={h - (vertical ? 150 : 96)} width={w - 28} height={vertical ? 120 : 76} rx="12" fill="white" opacity="0.9" />
      <text x={w / 2} y={h - (vertical ? 108 : 64)} textAnchor="middle" fontSize="22" fontWeight="800" fill={fg} fontFamily="system-ui, sans-serif">
        {creative.overlay.length > 24 ? creative.overlay.slice(0, 23) + "…" : creative.overlay}
      </text>
      <text x={w / 2} y={h - (vertical ? 76 : 36)} textAnchor="middle" fontSize="14" fontWeight="600" fill="#374151" fontFamily="system-ui, sans-serif">
        {creative.sub}
      </text>
      <text x="16" y="26" fontSize="12" fontWeight="700" fill={fg} fontFamily="system-ui, sans-serif">
        {brand}
      </text>
      {creative.format === "video" && (
        <g transform={`translate(${w - 44}, 12)`}>
          <rect width="32" height="22" rx="6" fill="#111827" opacity="0.75" />
          <path d="M12 6 L22 11 L12 16 Z" fill="white" />
        </g>
      )}
      {creative.format === "carousel" && (
        <g transform={`translate(${w - 52}, 12)`}>
          <rect width="40" height="22" rx="6" fill="#111827" opacity="0.75" />
          <text x="20" y="15" textAnchor="middle" fontSize="11" fill="white" fontFamily="system-ui, sans-serif">
            1/3
          </text>
        </g>
      )}
    </svg>
  );
}

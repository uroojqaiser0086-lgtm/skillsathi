"use client";
// Draws a design page as SVG (the editor canvas and thumbnails). Text uses the same wrapping
// as the checks, so what learners see matches what is checked.
import { Fragment } from "react";
import { memo } from "react";
import { getGraphic } from "@content/design-lab/graphics";
import { FONTS, wrapText, type El, type Page } from "@/lib/design/model";
import { SCENES, type Prim } from "@/lib/design/scenes";

function Scene({ id, w, h, clip }: { id: string; w: number; h: number; clip: string }) {
  const s = SCENES[id] ?? SCENES.nature;
  const sx = w / 100;
  const sy = h / 100;
  return (
    <g clipPath={`url(#${clip})`}>
      {s.prims.map((p: Prim, i) => {
        if (p.k === "grad")
          return (
            <g key={i}>
              <defs>
                <linearGradient id={`${clip}-g${i}`} x1="0" y1="0" x2={p.vertical ? "0" : "1"} y2={p.vertical ? "1" : "1"}>
                  <stop offset="0" stopColor={p.from} />
                  <stop offset="1" stopColor={p.to} />
                </linearGradient>
              </defs>
              <rect width={w} height={h} fill={`url(#${clip}-g${i})`} />
            </g>
          );
        if (p.k === "rect") return <rect key={i} x={p.x * sx} y={p.y * sy} width={p.w * sx} height={p.h * sy} fill={p.c} opacity={p.o} />;
        if (p.k === "circle") return <ellipse key={i} cx={p.x * sx} cy={p.y * sy} rx={p.r * Math.min(sx, sy) * 1.0} ry={p.r * Math.min(sx, sy)} fill={p.c} opacity={p.o} />;
        return <polygon key={i} points={p.pts.map((v, j) => (j % 2 ? v * sy : v * sx)).join(" ")} fill={p.c} opacity={p.o} />;
      })}
    </g>
  );
}

export const ElementView = memo(function ElementView({ e }: { e: El }) {
  if (e.hidden) return null;
  const cx = e.x + e.w / 2;
  const cy = e.y + e.h / 2;
  const tf = e.rot ? `rotate(${e.rot} ${cx} ${cy})` : undefined;
  const common = { opacity: e.opacity, transform: tf };
  const stroke = e.stroke && (e.strokeW ?? 0) > 0 ? { stroke: e.stroke, strokeWidth: e.strokeW } : {};
  switch (e.type) {
    case "rect":
      return <rect x={e.x} y={e.y} width={e.w} height={e.h} rx={Math.min(e.radius ?? 0, e.w / 2, e.h / 2)} fill={e.fill} {...stroke} {...common} />;
    case "ellipse":
      return <ellipse cx={cx} cy={cy} rx={e.w / 2} ry={e.h / 2} fill={e.fill} {...stroke} {...common} />;
    case "triangle":
      return <polygon points={`${cx},${e.y} ${e.x + e.w},${e.y + e.h} ${e.x},${e.y + e.h}`} fill={e.fill} {...stroke} {...common} />;
    case "line":
      return <rect x={e.x} y={e.y} width={e.w} height={Math.max(1, e.h)} fill={e.fill} {...common} />;
    case "graphic":
      return (
        <g {...common}>
          <svg x={e.x} y={e.y} width={e.w} height={e.h} viewBox="0 0 24 24" preserveAspectRatio="none" overflow="visible">
            <path d={getGraphic(e.graphic ?? "star").d} fill={e.fill} />
          </svg>
        </g>
      );
    case "image": {
      const clip = `clip-${e.id}`;
      return (
        <g {...common}>
          <defs>
            <clipPath id={clip}>
              <rect x={0} y={0} width={e.w} height={e.h} rx={e.radius ?? 0} />
            </clipPath>
          </defs>
          <g transform={`translate(${e.x} ${e.y})`}>
            {e.src?.startsWith("sample:") ? (
              <Scene id={e.src.slice(7)} w={e.w} h={e.h} clip={clip} />
            ) : e.src?.startsWith("data:") ? (
              <image href={e.src} width={e.w} height={e.h} preserveAspectRatio="xMidYMid slice" clipPath={`url(#${clip})`} />
            ) : (
              <g clipPath={`url(#${clip})`}>
                <rect width={e.w} height={e.h} fill="#cbd5e1" />
                <text x={e.w / 2} y={e.h / 2} textAnchor="middle" fontSize={Math.max(12, e.w / 14)} fill="#475569">Image</text>
              </g>
            )}
          </g>
        </g>
      );
    }
    case "text": {
      const lines = wrapText(e);
      const size = e.size ?? 32;
      const lh = size * (e.lineH ?? 1.2);
      const ax = e.align === "center" ? e.x + e.w / 2 : e.align === "right" ? e.x + e.w : e.x;
      const anchor = e.align === "center" ? "middle" : e.align === "right" ? "end" : "start";
      return (
        <text {...common} fontFamily={FONTS[e.font ?? "inter"].css} fontSize={size} fontWeight={e.weight ?? 400} fontStyle={e.italic ? "italic" : undefined} fill={e.color} letterSpacing={e.spacing ?? 0} textAnchor={anchor} style={{ whiteSpace: "pre" }} aria-label={(e.text ?? "").replace(/\s+/g, " ").trim() || undefined}>
          {lines.map((l, i) => (
            <Fragment key={i}>
              {/* a space between wrapped lines, so copied and screen-read text keeps its words apart */}
              {i > 0 ? " " : null}
              <tspan x={ax} y={e.y + lh * i + size * 0.92 + (lh - size) / 2}>
                {l || " "}
              </tspan>
            </Fragment>
          ))}
        </text>
      );
    }
  }
});

export function PageView({ page, className, width }: { page: Page; className?: string; width?: number }) {
  return (
    <svg viewBox={`0 0 ${page.w} ${page.h}`} width={width} className={className} role="img" aria-label={page.name}>
      <rect width={page.w} height={page.h} fill={page.bg} />
      {page.els.map((e) => <ElementView key={e.id} e={e} />)}
    </svg>
  );
}

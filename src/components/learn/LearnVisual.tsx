"use client";
// Draws a lesson's visual: spreadsheets, formulas, pivots, charts, design mocks, chats, metrics,
// funnels, palettes, before/after tables, profile cards and calendars. Everything is SVG/HTML,
// no stock images, so it works offline and in dark mode.
import type { Mock, ProfileCard, Visual } from "@content/learn/types";
import type { Bi } from "@/lib/types";
import { useApp } from "../AppProvider";

const colName = (i: number) => String.fromCharCode(65 + i);

function Grid({ cols, rows, highlight = [], colHighlight = [], letters = true }: { cols: string[]; rows: (string | number)[][]; highlight?: { r: number; c: number }[]; colHighlight?: number[]; letters?: boolean }) {
  const hit = (r: number, c: number) => highlight.some((h) => h.r === r && h.c === c);
  return (
    <div className="overflow-x-auto rounded-xl border border-line bg-white">
      <table className="min-w-full border-collapse text-sm tabular-nums">
        {letters && (
          <thead>
            <tr className="bg-sand text-[11px] text-muted">
              <th className="w-8 border-b border-r border-line" aria-hidden />
              {cols.map((_, i) => <th key={i} className="border-b border-r border-line px-2 py-0.5 font-semibold">{colName(i)}</th>)}
            </tr>
          </thead>
        )}
        <tbody>
          <tr>
            {letters && <td className="border-b border-r border-line bg-sand px-2 text-center text-[11px] text-muted">1</td>}
            {cols.map((c, i) => <th key={i} scope="col" className={`border-b border-r border-line px-2 py-1 text-left font-bold ${colHighlight.includes(i) ? "bg-gold-100" : "bg-jade-50"}`}>{c}</th>)}
          </tr>
          {rows.map((r, ri) => (
            <tr key={ri}>
              {letters && <td className="border-b border-r border-line bg-sand px-2 text-center text-[11px] text-muted">{ri + 2}</td>}
              {r.map((v, ci) => (
                <td key={ci} className={`border-b border-r border-line px-2 py-1 ${typeof v === "number" ? "text-right" : ""} ${hit(ri, ci) ? "bg-gold-200 font-bold ring-2 ring-inset ring-gold-400" : colHighlight.includes(ci) ? "bg-gold-50" : ""}`}>
                  {typeof v === "number" ? v.toLocaleString("en-US") : v}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const FONT = { sans: "Inter, system-ui, sans-serif", serif: "Georgia, serif", script: "'Brush Script MT', cursive" };

export function MockSvg({ m }: { m: Mock }) {
  const t = (x: Mock["headline"], y: number) => {
    const anchor = x.align === "left" ? "start" : "middle";
    const px = x.x ?? (x.align === "left" ? 20 : 120);
    return <text x={px} y={y} textAnchor={anchor} fontSize={x.size} fontWeight={700} fill={x.color} fontFamily={FONT[x.font ?? "sans"]}>{x.text}</text>;
  };
  const logo = m.logo && ({ tl: [26, 26], tr: [214, 26], bl: [26, 214], br: [214, 214], center: [120, 40], odd: [150, 70] } as const)[m.logo.pos];
  return (
    <svg viewBox="0 0 240 240" className="h-auto w-full rounded-xl" role="img" aria-label={m.headline.text}>
      <rect width="240" height="240" fill={m.bg} />
      {m.shapes?.map((s, i) => <rect key={i} x={s.x} y={s.y} width={s.w} height={s.h} rx={s.r ?? 0} fill={s.color} />)}
      {m.crowded && (
        <g opacity="0.85">
          <circle cx="40" cy="60" r="14" fill="#f06292" /><circle cx="200" cy="80" r="10" fill="#4fc3f7" />
          <polygon points="180,150 192,170 168,170" fill="#ffd54f" /><rect x="20" y="150" width="30" height="16" rx="4" fill="#81c784" />
        </g>
      )}
      {logo && <circle cx={logo[0]} cy={logo[1]} r="11" fill={m.logo!.color} />}
      {t(m.headline, 100)}
      {m.sub && t(m.sub, 126)}
      {m.body && Array.from({ length: m.body.lines }).map((_, i) => <rect key={i} x="50" y={140 + i * 9} width="140" height="4" rx="2" fill={m.body!.color} />)}
      {m.cta && (
        <g>
          <rect x={m.cta.x ?? 50} y="168" width="140" height="30" rx="15" fill={m.cta.bg} />
          <text x={(m.cta.x ?? 50) + 70} y="188" textAnchor="middle" fontSize="12" fontWeight={700} fill={m.cta.color} fontFamily={FONT.sans}>{m.cta.text}</text>
        </g>
      )}
    </svg>
  );
}

function Chart({ type, labels, values, title }: { type: string; labels: string[]; values: number[]; title: string }) {
  const max = Math.max(...values, 1);
  const W = 320, H = 180, pad = 28;
  if (type === "pie") {
    const total = values.reduce((a, b) => a + b, 0) || 1;
    const palette = ["#176B68", "#E7B75D", "#8b7fd6", "#e0663f", "#5aa1c8", "#9bbf8a"];
    let a0 = -Math.PI / 2;
    return (
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={title}>
        {values.map((v, i) => {
          const a1 = a0 + (v / total) * Math.PI * 2;
          const large = a1 - a0 > Math.PI ? 1 : 0;
          const d = `M90,90 L${90 + 70 * Math.cos(a0)},${90 + 70 * Math.sin(a0)} A70,70 0 ${large} 1 ${90 + 70 * Math.cos(a1)},${90 + 70 * Math.sin(a1)} Z`;
          a0 = a1;
          return <path key={i} d={d} fill={palette[i % palette.length]} stroke="#fff" strokeWidth="2" />;
        })}
        {labels.map((l, i) => (
          <g key={l} transform={`translate(190 ${30 + i * 20})`}>
            <rect width="10" height="10" rx="2" fill={palette[i % palette.length]} />
            <text x="16" y="9" fontSize="11" fill="currentColor">{l} ({Math.round((values[i] / total) * 100)}%)</text>
          </g>
        ))}
      </svg>
    );
  }
  const bw = (W - pad * 2) / values.length;
  const y = (v: number) => H - pad - (v / max) * (H - pad * 2);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={title}>
      <line x1={pad} y1={H - pad} x2={W - pad} y2={H - pad} stroke="#cbd5e1" />
      {type === "line" ? (
        <>
          <polyline fill="none" stroke="#176B68" strokeWidth="3" points={values.map((v, i) => `${pad + bw * i + bw / 2},${y(v)}`).join(" ")} />
          {values.map((v, i) => <circle key={i} cx={pad + bw * i + bw / 2} cy={y(v)} r="4" fill="#E7B75D" />)}
        </>
      ) : (
        values.map((v, i) => <rect key={i} x={pad + bw * i + 6} y={y(v)} width={bw - 12} height={H - pad - y(v)} rx="4" fill={i === values.indexOf(max) ? "#E7B75D" : "#176B68"} />)
      )}
      {labels.map((l, i) => <text key={i} x={pad + bw * i + bw / 2} y={H - 10} textAnchor="middle" fontSize="10" fill="currentColor">{l}</text>)}
    </svg>
  );
}

function Profile({ c, tone }: { c: ProfileCard; tone: "good" | "bad" }) {
  const { p } = useApp();
  return (
    <div className={`rounded-xl border-2 p-3 text-sm ${tone === "good" ? "border-jade-300 bg-jade-50/60" : "border-rose-200 bg-rose-50/60"}`}>
      <p className={`text-xs font-bold uppercase ${tone === "good" ? "text-jade-700" : "text-rose-700"}`}>{p(c.label)}</p>
      <p className="mt-1 font-bold">{c.title}</p>
      <p className="mt-1 text-muted">{c.overview}</p>
      <div className="mt-2 flex flex-wrap gap-1">{c.skills.map((s) => <span key={s} className="rounded bg-white px-1.5 py-0.5 text-xs ring-1 ring-line">{s}</span>)}</div>
      <p className="mt-2 text-xs font-bold">{c.rate}</p>
    </div>
  );
}

export function LearnVisual({ v }: { v: Visual }) {
  const { p } = useApp();
  const caption = (c?: Bi) => c && <figcaption className="mt-2 text-sm text-muted">{p(c)}</figcaption>;
  let body: React.ReactNode = null;
  switch (v.k) {
    case "sheet":
      body = (
        <>
          {v.formula && <div className="mb-2 flex items-center gap-2 rounded-lg border border-line bg-white px-2 py-1 font-mono text-sm"><span className="font-bold italic text-muted">fx</span>{v.formula}</div>}
          <Grid cols={v.cols} rows={v.rows} highlight={v.highlight} colHighlight={v.colHighlight} />
        </>
      );
      break;
    case "formula":
      body = (
        <div className="flex flex-wrap items-end gap-1 rounded-xl bg-white p-4 font-mono text-lg ring-1 ring-line">
          {v.parts.map((x, i) => (
            <span key={i} className="flex flex-col items-center">
              <span className={`rounded px-1 ${x.tone === "fn" ? "bg-jade-100 text-jade-800" : x.tone === "range" ? "bg-iris-100 text-iris-800" : x.tone === "crit" ? "bg-gold-100 text-gold-800" : ""}`}>{x.text}</span>
              {x.label.en && <span className="mt-1 max-w-[9rem] text-center font-sans text-[11px] leading-tight text-muted">{p(x.label)}</span>}
            </span>
          ))}
        </div>
      );
      break;
    case "pivot":
      body = (
        <div className="grid items-start gap-3 md:grid-cols-[1fr_auto_1fr]">
          <Grid cols={v.source.cols} rows={v.source.rows} letters={false} />
          <div className="rounded-xl bg-sand p-3 text-xs">
            <p><b>Rows:</b> {v.fields.rows}</p>
            {v.fields.columns && <p><b>Columns:</b> {v.fields.columns}</p>}
            <p><b>Values:</b> {v.fields.agg} of {v.fields.values}</p>
          </div>
          <Grid cols={v.result.cols} rows={v.result.rows} letters={false} />
        </div>
      );
      break;
    case "chart":
      body = <div className="rounded-xl bg-white p-3 text-ink ring-1 ring-line"><p className="mb-1 text-sm font-bold">{p(v.title)}</p><Chart type={v.type} labels={v.labels} values={v.values} title={p(v.title)} /></div>;
      break;
    case "compare":
      body = (
        <div className="grid grid-cols-2 gap-3">
          {[{ m: v.good, ok: true }, { m: v.bad, ok: false }].map(({ m, ok }) => (
            <div key={String(ok)}>
              <MockSvg m={m} />
              <p className={`mt-1 text-center text-sm font-bold ${ok ? "text-jade-700" : "text-rose-700"}`}>{ok ? "✓ " : "✗ "}{p(m.label)}</p>
            </div>
          ))}
        </div>
      );
      break;
    case "design":
      body = <div className="mx-auto max-w-xs"><MockSvg m={v.mock} /></div>;
      break;
    case "chat":
      body = (
        <div className="space-y-2 rounded-xl bg-sand/60 p-3">
          {v.items.map((m, i) => {
            const mine = m.tone === "you" || m.tone === "good" || m.tone === "bad";
            const cls = m.tone === "good" ? "bg-jade-100 ring-jade-300" : m.tone === "bad" ? "bg-rose-50 ring-rose-200" : m.tone === "you" ? "bg-jade-50 ring-jade-200" : "bg-white ring-line";
            return (
              <div key={i} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm ring-1 ${cls}`}>
                  <p className="text-[11px] font-bold text-muted">{m.from}</p>
                  <p>{m.text}</p>
                </div>
              </div>
            );
          })}
        </div>
      );
      break;
    case "metrics":
      body = (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {v.items.map((m) => (
            <div key={m.label} className="rounded-xl bg-white p-3 ring-1 ring-line">
              <p className="text-xs font-bold uppercase text-muted">{m.label}</p>
              <p className="text-2xl font-extrabold text-jade-700">{m.value}</p>
              {m.formula && <p className="mt-1 font-mono text-[11px] text-muted">{m.formula}</p>}
            </div>
          ))}
        </div>
      );
      break;
    case "funnel": {
      const max = Math.max(...v.stages.map((s) => s.value), 1);
      body = (
        <div className="space-y-1.5">
          {v.stages.map((s, i) => (
            <div key={i} className="mx-auto flex items-center justify-between rounded-lg px-3 py-2 text-sm font-bold text-white" style={{ width: `${Math.max(30, (s.value / max) * 100)}%`, background: ["#104F4D", "#176B68", "#3d8f8b", "#6fb0a8", "#E7B75D"][i % 5] }}>
              <span>{p(s.label)}</span><span>{s.value.toLocaleString("en-US")}</span>
            </div>
          ))}
        </div>
      );
      break;
    }
    case "palette":
      body = (
        <div className="flex flex-wrap gap-3">
          {v.colors.map((c) => (
            <div key={c.hex} className="text-center">
              <span className="block h-16 w-16 rounded-2xl ring-1 ring-line" style={{ background: c.hex }} />
              <span className="mt-1 block text-xs font-bold">{p(c.name)}</span>
              <span className="block font-mono text-[11px] text-muted">{c.hex}</span>
            </div>
          ))}
        </div>
      );
      break;
    case "beforeAfter":
      body = (
        <div className="grid gap-3 md:grid-cols-2">
          <div><p className="mb-1 text-sm font-bold text-rose-700">{p({ en: "Before", ur: "Pehle" })}</p><Grid cols={v.before.cols} rows={v.before.rows} /></div>
          <div><p className="mb-1 text-sm font-bold text-jade-700">{p({ en: "After", ur: "Baad mein" })}</p><Grid cols={v.after.cols} rows={v.after.rows} /></div>
        </div>
      );
      break;
    case "profile":
      body = <div className="grid gap-3 md:grid-cols-2"><Profile c={v.strong} tone="good" /><Profile c={v.weak} tone="bad" /></div>;
      break;
    case "calendar":
      body = (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
          {v.days.map((d) => (
            <div key={d.day} className="rounded-xl bg-white p-2 text-sm ring-1 ring-line">
              <p className="text-xs font-bold text-muted">{d.day}</p>
              <p className="font-semibold">{d.post}</p>
              <span className="mt-1 inline-block rounded bg-lavender px-1.5 py-0.5 text-[11px] font-bold">{d.pillar}</span>
            </div>
          ))}
        </div>
      );
      break;
  }
  return (
    <figure className="my-2">
      {body}
      {caption((v as { caption?: Bi }).caption)}
    </figure>
  );
}

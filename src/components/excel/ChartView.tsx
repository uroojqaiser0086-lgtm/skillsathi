"use client";
// Draws a spreadsheet chart (column, bar, line, pie) from its source range as SVG.
import { useMemo } from "react";
import type { Calc, Chart } from "@/lib/excel/engine";
import { chartData } from "@/lib/excel/tools";

const COLORS = ["#0f7a55", "#2f6fdb", "#e08a1e", "#b8436b", "#6b5bd6", "#3a9fa8", "#8a8f3c", "#c4553a"];
const W = 460;
const H = 260;
const PAD = { l: 64, r: 14, t: 34, b: 48 };

const short = (n: number) => {
  const a = Math.abs(n);
  if (a >= 1e7) return `${(n / 1e6).toFixed(0)}M`;
  if (a >= 1e6) return `${(n / 1e6).toFixed(1)}M`;
  if (a >= 1e4) return `${(n / 1e3).toFixed(0)}k`;
  if (a >= 1e3) return `${(n / 1e3).toFixed(1)}k`;
  return Number.isInteger(n) ? String(n) : n.toFixed(2);
};
function niceMax(v: number) {
  if (v <= 0) return 1;
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  const m = v / p;
  return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p;
}

export function ChartView({ chart, calc }: { chart: Chart; calc: Calc }) {
  const d = useMemo(() => chartData(calc, chart), [calc, chart]);
  const series = chart.type === "pie" ? d.series.slice(0, 1) : d.series.slice(0, 6);
  const n = d.labels.length;
  if (!n || !series.length) return <div className="flex h-[200px] items-center justify-center text-sm text-slate-500">No numbers in {chart.source} yet.</div>;
  const all = series.flatMap((s) => s.values);
  const minV = Math.min(0, ...all);
  const maxV = niceMax(Math.max(0, ...all));
  const lo = minV < 0 ? -niceMax(-minV) : 0;
  const iw = W - PAD.l - PAD.r;
  const ih = H - PAD.t - PAD.b;
  const y = (v: number) => PAD.t + ih - ((v - lo) / (maxV - lo)) * ih;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => lo + (maxV - lo) * t);
  const label = (s: string) => (s.length > 10 ? s.slice(0, 9) + "…" : s);

  if (chart.type === "pie") {
    const vals = series[0].values.map((v) => Math.max(0, v));
    const total = vals.reduce((a, b) => a + b, 0) || 1;
    let a0 = -Math.PI / 2;
    const cx = 130;
    const cy = H / 2 + 8;
    const R = 90;
    return (
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={chart.title}>
        <text x={W / 2} y={20} textAnchor="middle" className="fill-slate-800 text-[13px] font-semibold">{chart.title}</text>
        {vals.map((v, i) => {
          const a1 = a0 + (v / total) * Math.PI * 2;
          const large = a1 - a0 > Math.PI ? 1 : 0;
          const p = vals.length === 1 || v === total ? <circle key={i} cx={cx} cy={cy} r={R} fill={COLORS[i % COLORS.length]} /> : <path key={i} d={`M${cx},${cy} L${cx + R * Math.cos(a0)},${cy + R * Math.sin(a0)} A${R},${R} 0 ${large} 1 ${cx + R * Math.cos(a1)},${cy + R * Math.sin(a1)} Z`} fill={COLORS[i % COLORS.length]} stroke="#fff" strokeWidth={1.5} />;
          a0 = a1;
          return p;
        })}
        {d.labels.slice(0, 10).map((l, i) => (
          <g key={l + i} transform={`translate(250, ${50 + i * 20})`}>
            <rect width={11} height={11} rx={2} fill={COLORS[i % COLORS.length]} />
            <text x={17} y={10} className="fill-slate-700 text-[11px]">{label(l)} · {Math.round((vals[i] / total) * 100)}%</text>
          </g>
        ))}
      </svg>
    );
  }

  const horiz = chart.type === "bar";
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={chart.title}>
      <text x={W / 2} y={20} textAnchor="middle" className="fill-slate-800 text-[13px] font-semibold">{chart.title}</text>
      {!horiz &&
        ticks.map((t) => (
          <g key={t}>
            <line x1={PAD.l} x2={W - PAD.r} y1={y(t)} y2={y(t)} stroke="#e5e7eb" />
            <text x={PAD.l - 6} y={y(t) + 4} textAnchor="end" className="fill-slate-500 text-[10px]">{short(t)}</text>
          </g>
        ))}
      {chart.type === "column" &&
        series.map((s, si) =>
          s.values.map((v, i) => {
            const slot = iw / n;
            const bw = Math.max(3, (slot * 0.7) / series.length);
            const x = PAD.l + i * slot + slot * 0.15 + si * bw;
            return <rect key={`${si}-${i}`} x={x} y={Math.min(y(v), y(0))} width={bw} height={Math.abs(y(v) - y(0))} fill={COLORS[si % COLORS.length]} rx={2} />;
          }),
        )}
      {chart.type === "line" &&
        series.map((s, si) => {
          const pts = s.values.map((v, i) => [PAD.l + (n === 1 ? iw / 2 : (i * iw) / (n - 1)), y(v)]);
          return (
            <g key={si}>
              <polyline points={pts.map((p) => p.join(",")).join(" ")} fill="none" stroke={COLORS[si % COLORS.length]} strokeWidth={2.5} strokeLinejoin="round" />
              {pts.map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r={3} fill={COLORS[si % COLORS.length]} />)}
            </g>
          );
        })}
      {horiz &&
        (() => {
          const slot = ih / n;
          const x = (v: number) => PAD.l + 30 + ((v - lo) / (maxV - lo)) * (iw - 30);
          return series.map((s, si) =>
            s.values.map((v, i) => {
              const bh = Math.max(3, (slot * 0.7) / series.length);
              return (
                <g key={`${si}-${i}`}>
                  {si === 0 && <text x={PAD.l + 24} y={PAD.t + i * slot + slot / 2 + 4} textAnchor="end" className="fill-slate-600 text-[10px]">{label(d.labels[i])}</text>}
                  <rect x={Math.min(x(v), x(0))} y={PAD.t + i * slot + slot * 0.15 + si * bh} width={Math.abs(x(v) - x(0))} height={bh} fill={COLORS[si % COLORS.length]} rx={2} />
                </g>
              );
            }),
          );
        })()}
      {!horiz &&
        d.labels.map((l, i) => {
          const every = Math.ceil(n / 12);
          if (i % every) return null;
          const x = chart.type === "line" ? PAD.l + (n === 1 ? iw / 2 : (i * iw) / (n - 1)) : PAD.l + (i + 0.5) * (iw / n);
          return <text key={i} x={x} y={H - PAD.b + 16} textAnchor="middle" className="fill-slate-600 text-[10px]">{label(l)}</text>;
        })}
      {series.length > 1 &&
        series.map((s, si) => (
          <g key={si} transform={`translate(${PAD.l + si * 120}, ${H - 14})`}>
            <rect width={10} height={10} rx={2} fill={COLORS[si % COLORS.length]} />
            <text x={15} y={9} className="fill-slate-700 text-[10px]">{label(s.name)}</text>
          </g>
        ))}
    </svg>
  );
}

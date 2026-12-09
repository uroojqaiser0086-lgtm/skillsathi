// Sample work images for gig galleries and portfolios, drawn in SVG (no files, no uploads).
// Each kind is a small, realistic mock of that type of deliverable, in the item's palette.
// All brands are fictional.
import { getArt, type FlArt } from "@content/freelance";

const F = { fontFamily: "var(--font-figtree), system-ui, sans-serif" } as const;
const D = { fontFamily: "var(--font-bricolage), var(--font-figtree), system-ui, sans-serif" } as const;

export function SampleArt({ id, className, title }: { id: string; className?: string; title?: string }) {
  const art = getArt(id);
  if (!art) return <div className={`flex aspect-[3/2] items-center justify-center bg-slate-100 text-xs text-slate-400 ${className ?? ""}`}>No image</div>;
  return (
    <svg viewBox="0 0 600 400" className={className} role="img" aria-label={title ?? `${art.title} (sample)`} preserveAspectRatio="xMidYMid slice">
      <Art a={art} />
    </svg>
  );
}

function Lines({ x, y, w, n, gap = 14, color = "#cbd5e1", h = 6, last = 0.6 }: { x: number; y: number; w: number; n: number; gap?: number; color?: string; h?: number; last?: number }) {
  return (
    <g fill={color}>
      {Array.from({ length: n }, (_, i) => (
        <rect key={i} x={x} y={y + i * gap} width={i === n - 1 ? w * last : w} height={h} rx={h / 2} />
      ))}
    </g>
  );
}

function Browser({ x, y, w, h, children, bar = "#e2e8f0" }: { x: number; y: number; w: number; h: number; children: React.ReactNode; bar?: string }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx="12" fill="#fff" filter="url(#sh)" />
      <rect x={x} y={y} width={w} height="28" rx="12" fill={bar} />
      <rect x={x} y={y + 16} width={w} height="12" fill={bar} />
      {[0, 1, 2].map((i) => (
        <circle key={i} cx={x + 16 + i * 14} cy={y + 14} r="4.5" fill={["#f87171", "#fbbf24", "#34d399"][i]} />
      ))}
      <rect x={x + 70} y={y + 8} width={w * 0.45} height="12" rx="6" fill="#fff" opacity="0.8" />
      {children}
    </g>
  );
}

function Defs() {
  return (
    <defs>
      <filter id="sh" x="-10%" y="-10%" width="120%" height="130%">
        <feDropShadow dx="0" dy="6" stdDeviation="9" floodColor="#0f172a" floodOpacity="0.14" />
      </filter>
    </defs>
  );
}

function Art({ a }: { a: FlArt }) {
  const [bg, main, acc] = a.palette;
  const dark = parseInt(bg.slice(1, 3), 16) < 80;
  const ink = dark ? "#f8fafc" : "#0f172a";
  switch (a.kind) {
    case "social-grid": {
      const tiles = [0, 1, 2, 3, 4, 5];
      return (
        <g>
          <Defs />
          <rect width="600" height="400" fill={bg} />
          <circle cx="560" cy="30" r="120" fill={acc} opacity="0.25" />
          {tiles.map((i) => {
            const x = 75 + (i % 3) * 155;
            const y = 40 + Math.floor(i / 3) * 165;
            return (
              <g key={i} filter="url(#sh)">
                <rect x={x} y={y} width="140" height="150" rx="10" fill={i % 2 ? acc : main} />
                {i === 0 && (
                  <>
                    <circle cx={x + 70} cy={y + 62} r="34" fill={acc} opacity="0.9" />
                    <text x={x + 70} y={y + 74} textAnchor="middle" fontSize="34" fontWeight="800" fill={main} style={D}>
                      {a.brand[0]}
                    </text>
                    <text x={x + 70} y={y + 128} textAnchor="middle" fontSize="13" fontWeight="700" fill={acc} style={F}>
                      {a.brand}
                    </text>
                  </>
                )}
                {i === 1 && (
                  <>
                    <text x={x + 14} y={y + 46} fontSize="26" fontWeight="800" fill={main} style={D}>
                      NEW
                    </text>
                    <text x={x + 14} y={y + 70} fontSize="13" fontWeight="600" fill={main} style={F}>
                      this weekend
                    </text>
                    <circle cx={x + 104} cy={y + 112} r="26" fill={main} opacity="0.85" />
                    <circle cx={x + 104} cy={y + 112} r="15" fill={bg} opacity="0.9" />
                  </>
                )}
                {i === 2 && (
                  <>
                    <circle cx={x + 70} cy={y + 70} r="44" fill={bg} opacity="0.95" />
                    <circle cx={x + 70} cy={y + 70} r="30" fill={acc} />
                    <rect x={x + 30} y={y + 124} width="80" height="10" rx="5" fill={bg} opacity="0.9" />
                  </>
                )}
                {i === 3 && (
                  <>
                    <text x={x + 14} y={y + 40} fontSize="40" fontWeight="800" fill={main} opacity="0.35" style={D}>
                      “
                    </text>
                    <Lines x={x + 16} y={y + 54} w={108} n={4} gap={14} color={main} h={6} />
                    <circle cx={x + 26} cy={y + 128} r="9" fill={main} />
                    <rect x={x + 42} y={y + 124} width="50" height="8" rx="4" fill={main} opacity="0.6" />
                  </>
                )}
                {i === 4 && (
                  <>
                    <text x={x + 70} y={y + 78} textAnchor="middle" fontSize="44" fontWeight="800" fill={acc} style={D}>
                      20%
                    </text>
                    <text x={x + 70} y={y + 102} textAnchor="middle" fontSize="15" fontWeight="800" fill={bg} letterSpacing="3" style={F}>
                      OFF
                    </text>
                    <rect x={x + 35} y={y + 116} width="70" height="18" rx="9" fill={acc} />
                  </>
                )}
                {i === 5 && (
                  <g fill={main} opacity="0.5">
                    {Array.from({ length: 25 }, (_, k) => (
                      <circle key={k} cx={x + 18 + (k % 5) * 26} cy={y + 22 + Math.floor(k / 5) * 26} r={k % 3 === 0 ? 6 : 3.5} />
                    ))}
                  </g>
                )}
              </g>
            );
          })}
        </g>
      );
    }
    case "logo-set":
      return (
        <g>
          <Defs />
          <rect width="600" height="400" fill={bg} />
          {[0, 1, 2].map((i) => {
            const x = 40 + i * 180;
            return (
              <g key={i}>
                <rect x={x} y="60" width="160" height="200" rx="14" fill={i === 1 ? main : "#fff"} filter="url(#sh)" />
                {i === 0 && (
                  <g>
                    <circle cx={x + 80} cy="140" r="38" fill="none" stroke={main} strokeWidth="6" />
                    <path d={`M${x + 80} 112c16 14 16 42 0 56c-16-14-16-42 0-56z`} fill={acc} />
                  </g>
                )}
                {i === 1 && (
                  <g>
                    <rect x={x + 48} y="104" width="64" height="64" rx="18" fill={bg} />
                    <path d={`M${x + 62} 154l18-36 18 36z`} fill={acc} />
                  </g>
                )}
                {i === 2 && (
                  <g>
                    <circle cx={x + 66} cy="140" r="24" fill={main} />
                    <circle cx={x + 94} cy="140" r="24" fill={acc} opacity="0.85" />
                  </g>
                )}
                <text x={x + 80} y="222" textAnchor="middle" fontSize="22" fontWeight="800" fill={i === 1 ? bg : main} style={D}>
                  {a.brand}
                </text>
                <text x={x + 80} y="242" textAnchor="middle" fontSize="10" fontWeight="600" letterSpacing="3" fill={i === 1 ? bg : "#64748b"} style={F}>
                  CONCEPT {i + 1}
                </text>
              </g>
            );
          })}
          {[main, acc, "#0f172a", "#ffffff"].map((c, i) => (
            <g key={i}>
              <circle cx={208 + i * 62} cy="320" r="20" fill={c} stroke="#cbd5e1" strokeWidth="1" />
              <text x={208 + i * 62} y="358" textAnchor="middle" fontSize="10" fill="#64748b" style={F}>
                {c.toUpperCase()}
              </text>
            </g>
          ))}
        </g>
      );
    case "flyer":
      return (
        <g>
          <Defs />
          <rect width="600" height="400" fill="#e2e8f0" />
          <g transform="rotate(-6 420 210)">
            <rect x="330" y="50" width="200" height="290" rx="6" fill={main} filter="url(#sh)" opacity="0.9" />
            <Lines x={350} y={250} w={150} n={4} color={bg} />
          </g>
          <rect x="120" y="30" width="230" height="340" rx="6" fill={bg} filter="url(#sh)" />
          <rect x="120" y="30" width="230" height="150" rx="6" fill={main} />
          <circle cx="300" cy="110" r="60" fill={acc} opacity="0.35" />
          <text x="140" y="90" fontSize="34" fontWeight="800" fill={bg} style={D}>
            {a.brand.split(" ")[0]}
          </text>
          <text x="140" y="124" fontSize="20" fontWeight="700" fill={bg} style={D}>
            {a.brand.split(" ").slice(1).join(" ") || "Weekend"}
          </text>
          <text x="140" y="225" fontSize="38" fontWeight="800" fill={main} style={D}>
            50% OFF
          </text>
          <text x="140" y="250" fontSize="13" fontWeight="600" fill={acc} style={F}>
            Friday to Sunday only
          </text>
          <Lines x={140} y={272} w={180} n={3} color="#cbd5e1" />
          <rect x="140" y="322" width="110" height="28" rx="14" fill={acc} />
          <text x="195" y="341" textAnchor="middle" fontSize="12" fontWeight="700" fill={bg} style={F}>
            Visit us
          </text>
        </g>
      );
    case "menu": {
      const items = ["Chicken Karahi", "Mixed Grill Platter", "Seekh Kebab", "Garlic Naan", "Mint Raita"];
      const prices = ["Rs 1,850", "Rs 3,200", "Rs 950", "Rs 180", "Rs 220"];
      return (
        <g>
          <Defs />
          <rect width="600" height="400" fill={main} opacity="0.25" />
          <rect width="600" height="400" fill={bg} opacity="0.92" />
          <rect x="140" y="24" width="320" height="352" rx="8" fill={acc} filter="url(#sh)" />
          <rect x="152" y="36" width="296" height="328" rx="4" fill="none" stroke={main} strokeWidth="1.5" />
          <text x="300" y="82" textAnchor="middle" fontSize="28" fontWeight="800" fill={main} style={D}>
            {a.brand}
          </text>
          <text x="300" y="104" textAnchor="middle" fontSize="11" letterSpacing="4" fontWeight="700" fill="#57534e" style={F}>
            {a.id === "menu-cafe" ? "DRINKS & BITES" : "FROM THE GRILL"}
          </text>
          {items.map((it, i) => (
            <g key={i}>
              <text x="176" y={148 + i * 42} fontSize="15" fontWeight="700" fill="#1c1917" style={F}>
                {a.id === "menu-cafe" ? ["Doodh Patti", "Kashmiri Chai", "Cold Coffee", "Bun Kebab", "Club Sandwich"][i] : it}
              </text>
              <line x1="176" x2="424" y1={158 + i * 42} y2={158 + i * 42} stroke="#a8a29e" strokeDasharray="2 4" />
              <text x="424" y={148 + i * 42} textAnchor="end" fontSize="14" fontWeight="800" fill={main} style={F}>
                {a.id === "menu-cafe" ? ["Rs 120", "Rs 250", "Rs 380", "Rs 290", "Rs 520"][i] : prices[i]}
              </text>
              {i === 1 && (
                <rect x="176" y={162 + i * 42} width="70" height="12" rx="6" fill={main} opacity="0.15" />
              )}
            </g>
          ))}
        </g>
      );
    }
    case "excel-dashboard":
      return (
        <g>
          <Defs />
          <rect width="600" height="400" fill="#e2e8f0" />
          <rect x="30" y="24" width="540" height="352" rx="10" fill={bg} filter="url(#sh)" />
          <rect x="30" y="24" width="540" height="34" rx="10" fill={main} />
          <rect x="30" y="46" width="540" height="12" fill={main} />
          <text x="48" y="46" fontSize="13" fontWeight="700" fill="#fff" style={F}>
            {a.brand} · Dashboard.xlsx
          </text>
          {["Revenue", "Orders", "Avg order"].map((k, i) => (
            <g key={k}>
              <rect x={48 + i * 120} y="74" width="108" height="64" rx="8" fill="#fff" stroke="#e2e8f0" />
              <text x={60 + i * 120} y="96" fontSize="10" fill="#64748b" style={F}>
                {k}
              </text>
              <text x={60 + i * 120} y="124" fontSize="20" fontWeight="800" fill="#0f172a" style={F}>
                {["412K", "3,184", "129"][i]}
              </text>
            </g>
          ))}
          <rect x="412" y="74" width="140" height="140" rx="8" fill="#fff" stroke="#e2e8f0" />
          <circle cx="482" cy="144" r="44" fill="none" stroke={main} strokeWidth="18" strokeDasharray="160 277" transform="rotate(-90 482 144)" />
          <circle cx="482" cy="144" r="44" fill="none" stroke={acc} strokeWidth="18" strokeDasharray="70 277" strokeDashoffset="-160" transform="rotate(-90 482 144)" />
          <circle cx="482" cy="144" r="44" fill="none" stroke="#94a3b8" strokeWidth="18" strokeDasharray="47 277" strokeDashoffset="-230" transform="rotate(-90 482 144)" />
          <rect x="48" y="152" width="348" height="208" rx="8" fill="#fff" stroke="#e2e8f0" />
          {[64, 92, 80, 120, 104, 140, 128, 156, 150, 172, 160, 186].map((h, i) => (
            <rect key={i} x={66 + i * 27} y={344 - h} width="16" height={h} rx="3" fill={i === 11 ? acc : main} opacity={i === 11 ? 1 : 0.8} />
          ))}
          <rect x="412" y="226" width="140" height="134" rx="8" fill="#fff" stroke="#e2e8f0" />
          <polyline points="426,330 448,312 470,318 492,290 514,282 536,250" fill="none" stroke={acc} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          <Lines x={426} y={244} w={90} n={2} gap={12} h={5} />
        </g>
      );
    case "spreadsheet": {
      const cols = ["A", "B", "C", "D", "E", "F"];
      return (
        <g>
          <Defs />
          <rect width="600" height="400" fill="#e2e8f0" />
          <rect x="30" y="24" width="540" height="352" rx="10" fill="#fff" filter="url(#sh)" />
          <rect x="30" y="24" width="540" height="34" rx="10" fill={main} />
          <rect x="30" y="46" width="540" height="12" fill={main} />
          <text x="48" y="46" fontSize="13" fontWeight="700" fill="#fff" style={F}>
            {a.brand}
          </text>
          <rect x="30" y="58" width="540" height="22" fill="#f1f5f9" />
          {cols.map((c, i) => (
            <text key={c} x={92 + i * 80} y="74" fontSize="11" fontWeight="700" fill="#64748b" textAnchor="middle" style={F}>
              {c}
            </text>
          ))}
          {Array.from({ length: 11 }, (_, r) => (
            <g key={r}>
              <text x="44" y={100 + r * 25} fontSize="10" fill="#94a3b8" style={F}>
                {r + 1}
              </text>
              <line x1="30" x2="570" y1={106 + r * 25} y2={106 + r * 25} stroke="#e2e8f0" />
              {cols.map((_, c) => (
                <rect key={c} x={62 + c * 80} y={92 + r * 25} width={r === 0 ? 56 : [52, 40, 60, 30, 46, 36][(c + r) % 6]} height="7" rx="3.5" fill={r === 0 ? main : c === 3 ? acc : "#cbd5e1"} opacity={r === 0 ? 0.9 : 1} />
              ))}
              {r > 0 && r % 3 === 0 && <rect x="530" y={89 + r * 25} width="14" height="14" rx="3" fill={main} opacity="0.85" />}
            </g>
          ))}
          {cols.map((_, i) => (
            <line key={i} x1={52 + i * 80} x2={52 + i * 80} y1="58" y2="376" stroke="#e2e8f0" />
          ))}
        </g>
      );
    }
    case "website":
      return (
        <g>
          <Defs />
          <rect width="600" height="400" fill={main} opacity="0.12" />
          <Browser x={40} y={28} w={520} h={344}>
            <rect x="40" y="56" width="520" height="40" fill="#fff" />
            <circle cx="66" cy="76" r="10" fill={main} />
            <text x="84" y="81" fontSize="14" fontWeight="800" fill="#0f172a" style={F}>
              {a.brand}
            </text>
            <Lines x={330} y={73} w={36} n={1} />
            <Lines x={380} y={73} w={36} n={1} />
            <rect x="450" y="66" width="90" height="22" rx="11" fill={acc} />
            <rect x="40" y="96" width="520" height="150" fill={bg} />
            <text x="64" y="146" fontSize="26" fontWeight="800" fill="#0f172a" style={D}>
              {a.id === "web-tour" ? "Explore Hunza" : "Smiles that last"}
            </text>
            <Lines x={64} y={162} w={220} n={2} gap={14} />
            <rect x="64" y="200" width="110" height="28" rx="14" fill={main} />
            <rect x="330" y="110" width="210" height="122" rx="10" fill={main} opacity="0.85" />
            <path d="M330 232l60-60 40 34 30-24 80 50v0z" fill={acc} opacity="0.7" />
            <circle cx="500" cy="138" r="12" fill="#fff" opacity="0.8" />
            {[0, 1, 2].map((i) => (
              <g key={i}>
                <rect x={64 + i * 160} y="266" width="140" height="88" rx="10" fill="#f8fafc" stroke="#e2e8f0" />
                <circle cx={86 + i * 160} cy="290" r="10" fill={i === 1 ? acc : main} opacity="0.8" />
                <Lines x={78 + i * 160} y={312} w={100} n={2} gap={12} h={5} />
              </g>
            ))}
          </Browser>
        </g>
      );
    case "store":
      return (
        <g>
          <Defs />
          <rect width="600" height="400" fill={main} opacity="0.12" />
          <Browser x={40} y={28} w={520} h={344}>
            <text x="64" y="80" fontSize="18" fontWeight="800" fill={acc} style={D}>
              {a.brand}
            </text>
            <rect x="490" y="64" width="46" height="24" rx="12" fill={main} />
            {[0, 1, 2, 3].map((i) => (
              <g key={i}>
                <rect x={64 + i * 120} y="104" width="104" height="120" rx="10" fill={bg} stroke="#fde3d3" />
                <circle cx={116 + i * 120} cy="162" r={i % 2 ? 28 : 32} fill={i % 2 ? acc : main} opacity="0.85" />
                <rect x={64 + i * 120} y="234" width="80" height="8" rx="4" fill="#334155" />
                <text x={64 + i * 120} y="264" fontSize="13" fontWeight="800" fill={main} style={F}>
                  ${[24, 18, 32, 15][i]}.00
                </text>
                <rect x={64 + i * 120} y="278" width="104" height="24" rx="6" fill={acc} />
              </g>
            ))}
            <rect x="64" y="320" width="472" height="34" rx="8" fill={bg} />
            <Lines x={80} y={334} w={200} n={1} />
          </Browser>
        </g>
      );
    case "article":
    case "seo-report":
    case "translation":
      return a.kind === "article" ? <Article a={a} /> : a.kind === "seo-report" ? <SeoReport a={a} /> : <Translation a={a} />;
    case "ad-creative":
      return (
        <g>
          <Defs />
          <rect width="600" height="400" fill={bg} />
          <circle cx="80" cy="340" r="140" fill={acc} opacity="0.15" />
          {[0, 1].map((i) => {
            const x = 100 + i * 220;
            return (
              <g key={i} transform={i === 1 ? "translate(0 18)" : undefined}>
                <rect x={x} y="30" width="190" height="330" rx="16" fill="#fff" filter="url(#sh)" />
                <circle cx={x + 22} cy="54" r="11" fill={main} />
                <rect x={x + 40} y="46" width="70" height="7" rx="3.5" fill="#334155" />
                <text x={x + 40} y="66" fontSize="9" fill="#94a3b8" style={F}>
                  Sponsored
                </text>
                <Lines x={x + 12} y={80} w={160} n={2} gap={12} h={5} />
                <rect x={x} y="108" width="190" height="180" fill={i ? acc : main} opacity="0.9" />
                <circle cx={x + 95} cy="186" r="44" fill="#fff" opacity="0.25" />
                <rect x={x + 78} y="150" width="34" height="76" rx="10" fill="#fff" />
                <rect x={x + 84} y="140" width="22" height="16" rx="4" fill={i ? main : acc} />
                <text x={x + 14} y="276" fontSize="20" fontWeight="800" fill="#fff" style={D}>
                  {i ? "Free delivery" : "30% OFF"}
                </text>
                <rect x={x} y="288" width="190" height="44" fill="#f1f5f9" />
                <text x={x + 12} y="314" fontSize="11" fontWeight="700" fill="#0f172a" style={F}>
                  {a.brand}
                </text>
                <rect x={x + 112} y="300" width="66" height="22" rx="5" fill="#e2e8f0" />
                <text x={x + 145} y="315" textAnchor="middle" fontSize="9" fontWeight="700" fill="#0f172a" style={F}>
                  {i ? "Order now" : "Shop now"}
                </text>
              </g>
            );
          })}
        </g>
      );
    case "va-inbox":
      return (
        <g>
          <Defs />
          <rect width="600" height="400" fill="#eef2ff" />
          <rect x="30" y="30" width="230" height="340" rx="12" fill="#fff" filter="url(#sh)" />
          <text x="50" y="62" fontSize="15" fontWeight="800" fill="#0f172a" style={F}>
            Inbox
          </text>
          <rect x="190" y="48" width="52" height="20" rx="10" fill={main} />
          <text x="216" y="62" textAnchor="middle" fontSize="10" fontWeight="700" fill="#fff" style={F}>
            0 new
          </text>
          {["#22c55e", "#f59e0b", main, "#ef4444", "#22c55e", main].map((c, i) => (
            <g key={i}>
              <line x1="30" x2="260" y1={84 + i * 46} y2={84 + i * 46} stroke="#f1f5f9" />
              <circle cx="52" cy={106 + i * 46} r="5" fill={c} />
              <rect x="66" y={98 + i * 46} width={[120, 90, 140, 100, 80, 130][i]} height="7" rx="3.5" fill="#334155" />
              <rect x="66" y={111 + i * 46} width={[150, 160, 110, 150, 140, 90][i]} height="5" rx="2.5" fill="#cbd5e1" />
            </g>
          ))}
          <rect x="280" y="30" width="290" height="340" rx="12" fill="#fff" filter="url(#sh)" />
          <text x="300" y="62" fontSize="15" fontWeight="800" fill="#0f172a" style={F}>
            {a.brand}
          </text>
          {["M", "T", "W", "T", "F"].map((d, i) => (
            <text key={i} x={318 + i * 52} y="88" textAnchor="middle" fontSize="11" fontWeight="700" fill="#64748b" style={F}>
              {d}
            </text>
          ))}
          {[
            [0, 0, 2, main],
            [1, 1, 1, "#22c55e"],
            [2, 0, 1, "#f59e0b"],
            [2, 2, 2, main],
            [3, 1, 2, "#ef4444"],
            [4, 0, 1, main],
            [4, 3, 1, "#22c55e"],
            [0, 3, 1, "#f59e0b"],
            [1, 3, 2, main],
          ].map(([d, s, l, c], i) => (
            <rect key={i} x={298 + (d as number) * 52} y={100 + (s as number) * 60} width="42" height={(l as number) * 54} rx="6" fill={c as string} opacity="0.85" />
          ))}
        </g>
      );
    case "reel":
      return (
        <g>
          <Defs />
          <rect width="600" height="400" fill={bg} />
          {[0, 1, 2].map((i) => {
            const x = 90 + i * 150;
            return (
              <g key={i} transform={i === 1 ? "translate(0 -10)" : "translate(0 10)"}>
                <rect x={x} y="40" width="130" height="320" rx="18" fill={i === 1 ? main : "#1e293b"} filter="url(#sh)" />
                <circle cx={x + 65} cy={i === 1 ? 170 : 150} r={i === 1 ? 52 : 40} fill={acc} opacity={i === 1 ? 0.55 : 0.35} />
                <rect x={x + 44} y={i === 1 ? 136 : 122} width="42" height="80" rx="14" fill="#fff" opacity="0.85" />
                <rect x={x + 14} y="252" width="102" height="26" rx="6" fill={acc} />
                <text x={x + 65} y="270" textAnchor="middle" fontSize="12" fontWeight="800" fill="#0f172a" style={F}>
                  {["3 moves", "No gym?", "Day 12"][i]}
                </text>
                <rect x={x + 18} y="290" width="94" height="6" rx="3" fill="#fff" opacity="0.6" />
                <rect x={x + 14} y="340" width="102" height="3" rx="1.5" fill="#fff" opacity="0.3" />
                <rect x={x + 14} y="340" width={[60, 80, 30][i]} height="3" rx="1.5" fill="#fff" />
                <path d={`M${x + 58} 52l14 8-14 8z`} fill="#fff" opacity="0.9" />
              </g>
            );
          })}
        </g>
      );
    case "brand-kit":
      return (
        <g>
          <Defs />
          <rect width="600" height="400" fill={bg} />
          <rect x="30" y="30" width="250" height="160" rx="14" fill={main} filter="url(#sh)" />
          <text x="155" y="118" textAnchor="middle" fontSize="38" fontWeight="800" fill="#fff" style={D}>
            {a.brand}
          </text>
          <text x="155" y="144" textAnchor="middle" fontSize="10" letterSpacing="4" fontWeight="700" fill="#fff" opacity="0.8" style={F}>
            NATURAL SKINCARE
          </text>
          <rect x="300" y="30" width="270" height="160" rx="14" fill="#fff" filter="url(#sh)" />
          <text x="324" y="110" fontSize="64" fontWeight="800" fill={acc} style={D}>
            Aa
          </text>
          <Lines x={430} y={70} w={110} n={5} gap={16} />
          {[main, acc, "#f9a8d4", "#fde68a", "#e2e8f0"].map((c, i) => (
            <g key={i}>
              <rect x={30 + i * 110} y="214" width="100" height="120" rx="12" fill={c} filter="url(#sh)" />
              <text x={42 + i * 110} y="318" fontSize="10" fontWeight="700" fill={i < 2 ? "#fff" : "#334155"} style={F}>
                {c.toUpperCase()}
              </text>
            </g>
          ))}
        </g>
      );
    case "slides":
      return (
        <g>
          <Defs />
          <rect width="600" height="400" fill="#e2e8f0" />
          <rect x="40" y="24" width="520" height="292" rx="10" fill={bg} filter="url(#sh)" />
          <rect x="40" y="24" width="12" height="292" rx="6" fill={main} />
          <text x="76" y="76" fontSize="14" fontWeight="700" fill={main} letterSpacing="2" style={F}>
            TRACTION
          </text>
          <text x="76" y="140" fontSize="54" fontWeight="800" fill="#0f172a" style={D}>
            1,200
          </text>
          <text x="76" y="168" fontSize="16" fontWeight="600" fill="#475569" style={F}>
            farmers in 6 months
          </text>
          <Lines x={76} y={200} w={170} n={3} gap={16} />
          {[50, 80, 120, 170, 220].map((h, i) => (
            <rect key={i} x={330 + i * 40} y={280 - h} width="26" height={h} rx="4" fill={main} opacity={0.45 + i * 0.13} />
          ))}
          {[0, 1, 2, 3].map((i) => (
            <rect key={i} x={70 + i * 120} y="334" width="100" height="56" rx="6" fill={i === 1 ? bg : "#fff"} stroke={i === 1 ? main : "#cbd5e1"} strokeWidth={i === 1 ? 2 : 1} />
          ))}
        </g>
      );
    default:
      return <rect width="600" height="400" fill={bg} />;
  }
}

function Article({ a }: { a: FlArt }) {
  const [, main] = a.palette;
  return (
    <g>
      <Defs />
      <rect width="600" height="400" fill={main} opacity="0.1" />
      <rect x="110" y="20" width="380" height="380" rx="8" fill="#fff" filter="url(#sh)" />
      <text x="140" y="60" fontSize="11" fontWeight="700" letterSpacing="2" fill={main} style={F}>
        {a.brand.toUpperCase()}
      </text>
      <text x="140" y="94" fontSize="24" fontWeight="800" fill="#0f172a" style={D}>
        {a.id === "article-travel" ? "5 days in Hunza:" : "How to invoice a"}
      </text>
      <text x="140" y="122" fontSize="24" fontWeight="800" fill="#0f172a" style={D}>
        {a.id === "article-travel" ? "a first-timer's plan" : "client abroad"}
      </text>
      <circle cx="148" cy="146" r="8" fill={main} opacity="0.6" />
      <rect x="162" y="142" width="90" height="7" rx="3.5" fill="#94a3b8" />
      <rect x="140" y="168" width="320" height="96" rx="8" fill={main} opacity="0.18" />
      <path d="M140 264l70-50 50 34 40-28 160 44z" fill={main} opacity="0.35" />
      <Lines x={140} y={282} w={320} n={5} gap={16} />
    </g>
  );
}

function SeoReport({ a }: { a: FlArt }) {
  const [, main] = a.palette;
  return (
    <g>
      <Defs />
      <rect width="600" height="400" fill="#f1f5f9" />
      <rect x="40" y="30" width="520" height="340" rx="12" fill="#fff" filter="url(#sh)" />
      <text x="66" y="70" fontSize="18" fontWeight="800" fill="#0f172a" style={F}>
        {a.brand}
      </text>
      <circle cx="130" cy="160" r="54" fill="none" stroke="#e2e8f0" strokeWidth="14" />
      <circle cx="130" cy="160" r="54" fill="none" stroke={main} strokeWidth="14" strokeDasharray="277 339" strokeLinecap="round" transform="rotate(-90 130 160)" />
      <text x="130" y="170" textAnchor="middle" fontSize="30" fontWeight="800" fill="#0f172a" style={F}>
        82
      </text>
      <polyline points="250,210 300,196 350,200 400,170 450,150 500,118 530,104" fill="none" stroke={main} strokeWidth="4" strokeLinecap="round" />
      <line x1="250" x2="530" y1="214" y2="214" stroke="#e2e8f0" />
      {[0, 1, 2, 3].map((i) => (
        <g key={i}>
          <circle cx="76" cy={262 + i * 26} r="8" fill={i === 2 ? "#ef4444" : main} />
          <rect x="94" y={258 + i * 26} width={[200, 240, 170, 210][i]} height="7" rx="3.5" fill="#cbd5e1" />
        </g>
      ))}
      <rect x="380" y="250" width="150" height="96" rx="10" fill="#f8fafc" stroke="#e2e8f0" />
      <Lines x={396} y={268} w={110} n={4} gap={16} />
    </g>
  );
}

function Translation({ a }: { a: FlArt }) {
  const [, main] = a.palette;
  const en = ["Start", "Try again", "Your streak", "Great job!", "Next lesson"];
  const ur = ["شروع کریں", "دوبارہ کوشش کریں", "آپ کا سلسلہ", "بہت خوب!", "اگلا سبق"];
  return (
    <g>
      <Defs />
      <rect width="600" height="400" fill={main} opacity="0.08" />
      <rect x="40" y="30" width="520" height="340" rx="12" fill="#fff" filter="url(#sh)" />
      <text x="66" y="68" fontSize="16" fontWeight="800" fill="#0f172a" style={F}>
        {a.brand} · strings.xlsx
      </text>
      <rect x="66" y="84" width="230" height="28" rx="6" fill="#f1f5f9" />
      <rect x="304" y="84" width="230" height="28" rx="6" fill={main} opacity="0.12" />
      <text x="80" y="103" fontSize="12" fontWeight="700" fill="#64748b" style={F}>
        English
      </text>
      <text x="520" y="103" textAnchor="end" fontSize="12" fontWeight="700" fill={main} style={F}>
        اردو
      </text>
      {en.map((s, i) => (
        <g key={i}>
          <line x1="66" x2="534" y1={146 + i * 44} y2={146 + i * 44} stroke="#f1f5f9" />
          <text x="80" y={136 + i * 44} fontSize="15" fill="#0f172a" style={F}>
            {s}
          </text>
          <text x="520" y={136 + i * 44} textAnchor="start" fontSize="17" fill="#0f172a" direction="rtl">
            {ur[i]}
          </text>
        </g>
      ))}
    </g>
  );
}

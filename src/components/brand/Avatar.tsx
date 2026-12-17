// Learner avatars: layered SVG parts (background, outfit, skin, hair, expression, glasses, hat,
// accessory). Saved as a small object on the profile's preferences. Some items unlock through real
// achievements; unlocked items are never removed.
import type { Bi } from "@/lib/types";
import { Sathi } from "./Sathi";

export type AvatarGender = "" | "female" | "male";
export type AvatarConfig = {
  /** Chosen first and kept: hair, outfits and accessories never change it. "" = not chosen yet. */
  gender: AvatarGender;
  bg: string;
  skin: string;
  hair: string;
  hairColor: string;
  outfit: string;
  outfitColor: string;
  glasses: string;
  hat: string;
  accessory: string;
  expression: string;
};

export const DEFAULT_AVATAR: AvatarConfig = { gender: "", bg: "teal", skin: "s3", hair: "short", hairColor: "#2b1d14", outfit: "kurta", outfitColor: "#176B68", glasses: "none", hat: "none", accessory: "none", expression: "smile" };

type Opt = { id: string; label: Bi; unlock?: { key: string; label: Bi } };
const o = (id: string, en: string, ur = en, unlock?: Opt["unlock"]): Opt => ({ id, label: { en, ur }, unlock });

/** Styles drawn for one gender only. Everything else suits both. */
const ONLY: Record<string, AvatarGender> = { "hair:bun": "female", "hair:braid": "female", "hair:hijab": "female", "hair:long": "female", "hair:bald": "male", "accessory:earrings": "female" };
export const suits = (part: string, id: string, g: AvatarGender) => !g || !ONLY[`${part}:${id}`] || ONLY[`${part}:${id}`] === g;

/** Changes the gender and swaps only what doesn't suit it; skin, colours, outfit and the rest stay. */
export function withGender(c: AvatarConfig, gender: "female" | "male"): AvatarConfig {
  return { ...c, gender, hair: suits("hair", c.hair, gender) && !(gender === "female" && !c.gender && c.hair === "short") ? c.hair : gender === "female" ? "long" : "short", accessory: suits("accessory", c.accessory, gender) ? c.accessory : "none" };
}

/** Avatars saved before gender was an option: read it from the saved style, once. */
export function guessGender(c: AvatarConfig): AvatarGender {
  if (c.gender) return c.gender;
  return ONLY[`hair:${c.hair}`] || ONLY[`accessory:${c.accessory}`] || (isDefaultAvatar(c) ? "" : "male");
}

export const AVATAR_PARTS: { key: Exclude<keyof AvatarConfig, "gender">; label: Bi; options: Opt[]; colors?: string[] }[] = [
  { key: "skin", label: { en: "Skin", ur: "Rang" }, options: [o("s1", "Fair"), o("s2", "Light"), o("s3", "Wheat", "Gandumi"), o("s4", "Medium"), o("s5", "Tan"), o("s6", "Deep")] },
  { key: "hair", label: { en: "Hair", ur: "Baal" }, options: [o("short", "Short"), o("side", "Side part"), o("long", "Long"), o("bun", "Bun"), o("curly", "Curly"), o("braid", "Braid", "Choti"), o("hijab", "Hijab"), o("bald", "Shaved")], colors: ["#2b1d14", "#4a2f1e", "#7a4a26", "#b9772f", "#d9b27a", "#8a8a8a"] },
  { key: "expression", label: { en: "Expression", ur: "Chehra" }, options: [o("smile", "Smile", "Muskurahat"), o("grin", "Big grin", "Bari hansi"), o("calm", "Calm", "Pursukoon"), o("wink", "Wink", "Aankh maarna"), o("focus", "Focused", "Dhyaan")] },
  {
    key: "outfit",
    label: { en: "Outfit", ur: "Libaas" },
    options: [o("kurta", "Kurta"), o("shalwar", "Shalwar kameez"), o("hoodie", "Hoodie"), o("blazer", "Blazer"), o("tee", "T-shirt"), o("waistcoat", "Waistcoat", "Waistcoat"), o("ajrak", "Ajrak shawl", "Ajrak shawl", { key: "capstone", label: { en: "Pass any capstone", ur: "Koi capstone paas karein" } })],
    colors: ["#176B68", "#2f5fb3", "#7c5ce0", "#9b1b4b", "#e0663f", "#1f8a5b", "#243638", "#e7b75d"],
  },
  { key: "glasses", label: { en: "Glasses", ur: "Ainak" }, options: [o("none", "None", "Koi nahi"), o("round", "Round", "Gol"), o("square", "Square", "Chokor"), o("shades", "Sunglasses", "Dhoop ki ainak")] },
  { key: "hat", label: { en: "Hat", ur: "Topi" }, options: [o("none", "None", "Koi nahi"), o("topi", "Sindhi topi", "Sindhi topi"), o("cap", "Cap"), o("beanie", "Beanie"), o("grad", "Graduation cap", "Graduation topi", { key: "certificate", label: { en: "Earn a course certificate", ur: "Course certificate hasil karein" } })] },
  { key: "accessory", label: { en: "Accessory", ur: "Accessory" }, options: [o("none", "None", "Koi nahi"), o("headphones", "Headphones"), o("earrings", "Jhumkay", "Jhumkay"), o("scarf", "Scarf", "Muffler"), o("medal", "Streak medal", "Streak medal", { key: "streak7", label: { en: "Reach a 7-day streak", ur: "7 din ki streak" } }), o("star", "Gold star", "Sunehri sitara", { key: "xp1000", label: { en: "Earn 1,000 XP", ur: "1,000 XP kamayein" } })] },
  { key: "bg", label: { en: "Background", ur: "Background" }, options: [o("teal", "Teal"), o("sage", "Sage"), o("lavender", "Lavender"), o("gold", "Gold", "Sunehra"), o("rose", "Rose", "Gulabi"), o("night", "Night", "Raat"), o("truck", "Truck art", "Truck art", { key: "weekly3", label: { en: "Pass 3 weekly challenges", ur: "3 hafta war challenges paas" } })] },
];

const SKIN: Record<string, string> = { s1: "#f6dcc5", s2: "#eec7a3", s3: "#d9a77c", s4: "#c18a5e", s5: "#9d6b44", s6: "#6b4630" };
const BG: Record<string, string> = { teal: "#cfe7e4", sage: "#d8ebdd", lavender: "#e4ddf7", gold: "#f7e5bb", rose: "#f8d7e1", night: "#26324a", truck: "#f4d35e" };

export function sanitizeAvatar(raw: unknown): AvatarConfig {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const out = { ...DEFAULT_AVATAR };
  for (const part of AVATAR_PARTS) {
    const v = r[part.key];
    if (typeof v === "string" && part.options.some((x) => x.id === v)) (out as Record<string, string>)[part.key] = v;
  }
  if (r.gender === "female" || r.gender === "male") out.gender = r.gender;
  for (const k of ["hairColor", "outfitColor"] as const) {
    const v = r[k];
    if (typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v)) out[k] = v;
  }
  return out;
}

/** True when the learner never made their own avatar (nothing saved, or only the stock default). */
export function isDefaultAvatar(config?: Partial<AvatarConfig> | null): boolean {
  if (!config || !Object.keys(config).length) return true;
  const a = sanitizeAvatar(config);
  return (Object.keys(DEFAULT_AVATAR) as (keyof AvatarConfig)[]).every((k) => a[k] === DEFAULT_AVATAR[k]);
}

export function Avatar({ config, size = 40, label = "Avatar", className, builder = false }: { config?: Partial<AvatarConfig> | null; size?: number; label?: string; className?: string; builder?: boolean }) {
  // Until a learner builds their own avatar, everyone gets Sathi (neutral for every learner).
  if (!builder && isDefaultAvatar(config)) {
    return (
      <span role="img" aria-label={label} className={`inline-grid shrink-0 place-items-center overflow-hidden rounded-full ${className ?? ""}`} style={{ width: size, height: size, background: "#cfe7e4" }}>
        <Sathi mark title="" aria-hidden width={size * 0.84} height={size * 0.84} style={{ marginTop: size * 0.06 }} />
      </span>
    );
  }
  const a = sanitizeAvatar(config ?? {});
  const skin = SKIN[a.skin] ?? SKIN.s3;
  const hc = a.hairColor;
  const oc = a.outfitColor;
  const ink = "#1d2b2d";
  const id = `av${Math.abs([...JSON.stringify(a)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7))}`;
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} role="img" aria-label={label} className={className}>
      <defs>
        <clipPath id={id}>
          <circle cx="50" cy="50" r="50" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id})`}>
        <rect width="100" height="100" fill={BG[a.bg] ?? BG.teal} />
        {a.bg === "truck" && (
          <g opacity="0.55">
            {[10, 30, 50, 70, 90].map((x, i) => <circle key={x} cx={x} cy={i % 2 ? 14 : 86} r="7" fill={i % 2 ? "#e0573f" : "#2f5fb3"} />)}
            <path d="M0 22 L100 22 M0 78 L100 78" stroke="#1f8a5b" strokeWidth="3" strokeDasharray="6 4" />
          </g>
        )}
        {a.bg === "night" && [12, 80, 30, 88, 64].map((x, i) => <circle key={i} cx={x} cy={[14, 20, 8, 40, 10][i]} r="1.4" fill="#fff" />)}

        {/* hair behind head */}
        {(a.hair === "long" || a.hair === "braid") && <path d="M26 46 C24 70 28 84 34 92 L66 92 C72 84 76 70 74 46 Z" fill={hc} />}
        {a.hair === "hijab" && <path d="M22 50 C20 26 80 26 78 50 L84 100 L16 100 Z" fill={oc} />}

        {/* outfit */}
        <path d="M14 100 C16 82 30 74 50 74 C70 74 84 82 86 100 Z" fill={a.outfit === "tee" || a.outfit === "hoodie" ? oc : oc} />
        {a.outfit === "kurta" && <path d="M50 74 L50 92 M46 78 h8" stroke="#ffffff" strokeOpacity="0.6" strokeWidth="1.6" />}
        {a.outfit === "shalwar" && <path d="M40 75 L50 86 L60 75" stroke="#ffffff" strokeOpacity="0.7" strokeWidth="2" fill="none" />}
        {a.outfit === "hoodie" && <path d="M34 76 C38 86 62 86 66 76" stroke="#ffffff" strokeOpacity="0.5" strokeWidth="2" fill="none" />}
        {a.outfit === "blazer" && (
          <>
            <path d="M42 75 L50 92 L58 75 Z" fill="#ffffff" />
            <path d="M50 80 L48 92 L52 92 Z" fill="#9b1b4b" />
          </>
        )}
        {a.outfit === "waistcoat" && <path d="M38 76 L50 98 L62 76 L66 100 L34 100 Z" fill="#243638" opacity="0.85" />}
        {a.outfit === "ajrak" && (
          <>
            <path d="M18 92 C30 78 70 78 82 92 L82 100 L18 100 Z" fill="#8a1c1c" />
            {[26, 38, 50, 62, 74].map((x) => <circle key={x} cx={x} cy="93" r="2.6" fill="#1d2b4f" stroke="#f7e5bb" strokeWidth="1" />)}
          </>
        )}

        {/* neck + head */}
        <rect x="43" y="62" width="14" height="14" rx="5" fill={skin} />
        <ellipse cx="50" cy="48" rx="20" ry="22" fill={skin} />
        <ellipse cx="30" cy="50" rx="3.5" ry="5" fill={skin} />
        <ellipse cx="70" cy="50" rx="3.5" ry="5" fill={skin} />

        {/* hair on top */}
        {a.hair === "short" && <path d="M30 44 C28 24 72 22 70 44 C64 34 40 32 30 44 Z" fill={hc} />}
        {a.hair === "side" && <path d="M30 46 C26 22 74 20 70 42 C60 30 46 30 36 38 Z" fill={hc} />}
        {a.hair === "long" && <path d="M29 48 C26 22 74 22 71 48 C66 32 36 32 29 48 Z" fill={hc} />}
        {a.hair === "braid" && (
          <>
            <path d="M29 46 C26 22 74 22 71 46 C64 34 36 34 29 46 Z" fill={hc} />
            {[70, 77, 84].map((y) => <ellipse key={y} cx="70" cy={y} rx="4" ry="4" fill={hc} />)}
          </>
        )}
        {a.hair === "bun" && (
          <>
            <circle cx="50" cy="22" r="8" fill={hc} />
            <path d="M30 44 C28 26 72 26 70 44 C64 34 36 34 30 44 Z" fill={hc} />
          </>
        )}
        {a.hair === "curly" && [32, 39, 46, 54, 61, 68].map((x, i) => <circle key={x} cx={x} cy={i % 2 ? 30 : 34} r="7" fill={hc} />)}
        {a.hair === "hijab" && <path d="M28 50 C26 24 74 24 72 50 C70 36 30 36 28 50 Z" fill={oc} />}

        {/* face */}
        {a.expression === "wink" ? (
          <>
            <circle cx="42" cy="49" r="2.4" fill={ink} />
            <path d="M55 49 q3 -2.5 6 0" stroke={ink} strokeWidth="2" fill="none" strokeLinecap="round" />
          </>
        ) : a.expression === "calm" ? (
          <>
            <path d="M39 49 q3 2 6 0" stroke={ink} strokeWidth="2" fill="none" strokeLinecap="round" />
            <path d="M55 49 q3 2 6 0" stroke={ink} strokeWidth="2" fill="none" strokeLinecap="round" />
          </>
        ) : (
          <>
            <circle cx="42" cy="49" r="2.4" fill={ink} />
            <circle cx="58" cy="49" r="2.4" fill={ink} />
          </>
        )}
        {a.expression === "focus" && <path d="M38 43 l7 1.5 M62 43 l-7 1.5" stroke={ink} strokeWidth="1.8" strokeLinecap="round" />}
        <ellipse cx="37" cy="57" rx="3.5" ry="2" fill="#ff8f8f" opacity="0.35" />
        <ellipse cx="63" cy="57" rx="3.5" ry="2" fill="#ff8f8f" opacity="0.35" />
        {a.expression === "grin" ? <path d="M42 58 Q50 68 58 58 Z" fill={ink} /> : a.expression === "focus" ? <path d="M45 61 h10" stroke={ink} strokeWidth="2" strokeLinecap="round" /> : <path d="M43 59 Q50 65 57 59" stroke={ink} strokeWidth="2.2" fill="none" strokeLinecap="round" />}

        {/* the chosen gender shows in the face, so no hat, outfit or accessory can change it */}
        {a.gender === "female" && (
          <g>
            <path d="M38.6 47.6 l-2.6 -1.8 M39.6 46.2 l-1.8 -2.4 M61.4 47.6 l2.6 -1.8 M60.4 46.2 l1.8 -2.4" stroke={ink} strokeWidth="1.3" strokeLinecap="round" />
            <path d="M38.5 42.6 q3.5 -2 7 -0.3 M54.5 42.3 q3.5 -1.7 7 0.3" stroke={ink} strokeWidth="1.1" fill="none" strokeLinecap="round" opacity="0.75" />
            {a.expression !== "grin" && a.expression !== "focus" && <path d="M45.5 60.6 Q50 59 54.5 60.6 Q50 65.6 45.5 60.6 Z" fill="#c4526a" />}
          </g>
        )}
        {a.gender === "male" && (
          <g>
            {a.expression !== "focus" && <path d="M37.5 43.4 q4 -2.4 8 -0.6 M54.5 42.8 q4 -1.8 8 0.6" stroke={a.hair === "bald" ? ink : hc} strokeWidth="2.4" fill="none" strokeLinecap="round" />}
            <path d="M34 60 Q38 70.5 50 70.5 Q62 70.5 66 60 Q62 67 50 67 Q38 67 34 60 Z" fill={a.hair === "bald" ? ink : hc} opacity="0.28" />
          </g>
        )}

        {/* glasses */}
        {a.glasses === "round" && (
          <g stroke={ink} strokeWidth="1.8" fill="none">
            <circle cx="42" cy="49" r="6" />
            <circle cx="58" cy="49" r="6" />
            <path d="M48 49 h4" />
          </g>
        )}
        {a.glasses === "square" && (
          <g stroke={ink} strokeWidth="1.8" fill="none">
            <rect x="35" y="44" width="13" height="10" rx="2" />
            <rect x="52" y="44" width="13" height="10" rx="2" />
            <path d="M48 49 h4" />
          </g>
        )}
        {a.glasses === "shades" && (
          <g>
            <rect x="34" y="44" width="14" height="9" rx="3" fill={ink} />
            <rect x="52" y="44" width="14" height="9" rx="3" fill={ink} />
            <path d="M48 48 h4" stroke={ink} strokeWidth="2" />
          </g>
        )}

        {/* hats */}
        {a.hat === "topi" && (
          <g>
            <path d="M30 34 C30 20 70 20 70 34 Z" fill="#9b1b4b" />
            <path d="M44 25 h12 v9 h-12 z" fill="#1d2b2d" opacity="0.2" />
            {[36, 44, 52, 60].map((x) => <circle key={x} cx={x} cy="30" r="1.6" fill="#f7e5bb" />)}
          </g>
        )}
        {a.hat === "cap" && (
          <g>
            <path d="M29 36 C29 18 71 18 71 36 Z" fill={oc} />
            <path d="M60 34 C72 33 80 35 82 38 L60 38 Z" fill={oc} />
          </g>
        )}
        {a.hat === "beanie" && (
          <g>
            <path d="M29 38 C27 16 73 16 71 38 Z" fill="#e0663f" />
            <rect x="28" y="34" width="44" height="7" rx="3" fill="#c24f2a" />
            <circle cx="50" cy="16" r="4" fill="#f7e5bb" />
          </g>
        )}
        {a.hat === "grad" && (
          <g>
            <path d="M24 28 L50 18 L76 28 L50 38 Z" fill={ink} />
            <rect x="40" y="31" width="20" height="7" rx="2" fill={ink} />
            <path d="M76 28 L78 42" stroke="#e7b75d" strokeWidth="1.6" />
            <circle cx="78" cy="43" r="2" fill="#e7b75d" />
          </g>
        )}

        {/* accessories */}
        {a.accessory === "headphones" && (
          <g>
            <path d="M28 48 C28 22 72 22 72 48" stroke="#1d2b4f" strokeWidth="3.5" fill="none" />
            <rect x="24" y="44" width="8" height="12" rx="3.5" fill="#1d2b4f" />
            <rect x="68" y="44" width="8" height="12" rx="3.5" fill="#1d2b4f" />
          </g>
        )}
        {a.accessory === "earrings" && (
          <g fill="#e7b75d">
            <circle cx="30" cy="57" r="2" />
            <path d="M27 59 h6 l-3 5 z" />
            <circle cx="70" cy="57" r="2" />
            <path d="M67 59 h6 l-3 5 z" />
          </g>
        )}
        {a.accessory === "scarf" && <path d="M34 72 C42 80 58 80 66 72 L68 78 C58 86 42 86 32 78 Z" fill="#e7b75d" />}
        {a.accessory === "medal" && (
          <g>
            <path d="M44 74 L50 86 L56 74" stroke="#e0573f" strokeWidth="3" fill="none" />
            <circle cx="50" cy="88" r="5" fill="#e7b75d" stroke="#bd780b" strokeWidth="1.2" />
          </g>
        )}
        {a.accessory === "star" && <path d="M78 14 l3 6 6 1 -4.5 4 1.2 6 -5.7 -3 -5.7 3 1.2 -6 -4.5 -4 6 -1 z" fill="#e7b75d" stroke="#bd780b" strokeWidth="0.8" />}
      </g>
    </svg>
  );
}

/** Which unlockable avatar items the learner has earned (from real progress only). */
export function earnedUnlocks(x: { capstones: number; certificates: number; longestStreak: number; totalXp: number; weeklies: number }): Set<string> {
  const s = new Set<string>();
  if (x.capstones > 0) s.add("capstone");
  if (x.certificates > 0) s.add("certificate");
  if (x.longestStreak >= 7) s.add("streak7");
  if (x.totalXp >= 1000) s.add("xp1000");
  if (x.weeklies >= 3) s.add("weekly3");
  return s;
}

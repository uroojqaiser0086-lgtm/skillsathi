"use client";
// Motion layer (CSS-first): reduced-motion context (OS setting + the in-app toggle saved as
// `ss_rm`), the thin route progress bar with a fade/rise of the page, scroll reveals, count-ups,
// card tilt, button ripples, flying XP and a confetti overlay. Everything animates only
// transform and opacity, and everything is skipped when motion is reduced.
import { createContext, useCallback, useContext, useEffect, useRef, useState, type CSSProperties, type ElementType, type ReactNode } from "react";
import { usePathname } from "next/navigation";

const RM_KEY = "ss_rm";
type MotionState = { reduced: boolean; userReduced: boolean; toggle: () => void };
const Ctx = createContext<MotionState>({ reduced: false, userReduced: false, toggle: () => {} });

export function isReducedNow(): boolean {
  if (typeof document === "undefined") return false;
  return document.documentElement.hasAttribute("data-rm");
}

/** Inline script: set data-rm on <html> before paint so nothing animates by mistake. */
export const MOTION_BOOT = `(function(){try{var u=localStorage.getItem("${RM_KEY}");var os=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;if(u==="1"||(u!=="0"&&os))document.documentElement.setAttribute("data-rm","");if(sessionStorage.getItem("ss_seen"))document.documentElement.classList.add("ss-seen");else sessionStorage.setItem("ss_seen","1");}catch(e){}})();`;

export function MotionProvider({ children }: { children: ReactNode }) {
  const [os, setOs] = useState(false);
  const [user, setUser] = useState<boolean | null>(null);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setOs(mq.matches);
    const on = () => setOs(mq.matches);
    mq.addEventListener?.("change", on);
    try {
      const v = localStorage.getItem(RM_KEY);
      setUser(v === "1" ? true : v === "0" ? false : null);
    } catch {}
    return () => mq.removeEventListener?.("change", on);
  }, []);
  const reduced = user ?? os;
  useEffect(() => {
    document.documentElement.toggleAttribute("data-rm", reduced);
    window.dispatchEvent(new CustomEvent("ss-motion", { detail: reduced }));
  }, [reduced]);
  const toggle = useCallback(() => {
    const next = !reduced;
    setUser(next);
    try {
      localStorage.setItem(RM_KEY, next ? "1" : "0");
    } catch {}
  }, [reduced]);
  return (
    <Ctx.Provider value={{ reduced, userReduced: user === true, toggle }}>
      {children}
      <MotionLayer reduced={reduced} />
    </Ctx.Provider>
  );
}

export const useReducedMotion = () => useContext(Ctx).reduced;
export const useMotion = () => useContext(Ctx);

/** Route progress sweep + fade/rise of #main on navigation, global button ripples, loader. */
const ROUTE_START = "ss-route-start";
/** Show the top progress bar now (for navigations started with router.push). */
export function startRouteBar() {
  window.dispatchEvent(new Event(ROUTE_START));
}

function MotionLayer({ reduced }: { reduced: boolean }) {
  const path = usePathname();
  const bar = useRef<HTMLDivElement>(null);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const b = bar.current;
    b?.classList.remove("wait");
    if (reduced) return;
    if (b) {
      b.classList.remove("go");
      void b.offsetWidth;
      b.classList.add("go");
    }
    const main = document.getElementById("main");
    main?.animate?.([{ opacity: 0, transform: "translateY(14px)" }, { opacity: 1, transform: "none" }], { duration: 480, easing: "cubic-bezier(.2,.7,.2,1)" });
  }, [path, reduced]);
  useEffect(() => {
    if (reduced || !window.matchMedia("(pointer: fine)").matches) return;
    const down = (e: PointerEvent) => {
      const btn = (e.target as HTMLElement | null)?.closest?.(".btn") as HTMLElement | null;
      if (!btn || btn.hasAttribute("disabled")) return;
      const r = btn.getBoundingClientRect();
      const s = Math.max(r.width, r.height);
      const rip = document.createElement("span");
      rip.className = "rip";
      rip.style.cssText = `width:${s}px;height:${s}px;left:${e.clientX - r.left - s / 2}px;top:${e.clientY - r.top - s / 2}px`;
      btn.appendChild(rip);
      setTimeout(() => rip.remove(), 650);
    };
    document.addEventListener("pointerdown", down);
    return () => document.removeEventListener("pointerdown", down);
  }, [reduced]);
  // instant feedback: the bar starts the moment an in-app link is clicked (or startRouteBar() runs),
  // and finishes when the new page arrives
  useEffect(() => {
    let stuck: ReturnType<typeof setTimeout> | undefined;
    const start = () => {
      const b = bar.current;
      if (!b) return;
      b.classList.remove("go");
      void b.offsetWidth;
      b.classList.add("wait");
      clearTimeout(stuck);
      stuck = setTimeout(() => b.classList.remove("wait"), 9000);
    };
    const click = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as HTMLElement | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const u = new URL(a.href, location.href);
      if (u.origin !== location.origin || u.pathname === location.pathname) return;
      start();
    };
    document.addEventListener("click", click);
    window.addEventListener(ROUTE_START, start);
    return () => {
      document.removeEventListener("click", click);
      window.removeEventListener(ROUTE_START, start);
    };
  }, []);
  return <div ref={bar} className="ss-routebar" aria-hidden />;
}

/** Branded loader: first visit of a session only, at most ~2.6s, never blocks clicks. */
export function Loader({ mark }: { mark: ReactNode }) {
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (document.documentElement.classList.contains("ss-seen") || isReducedNow()) return setDone(true);
    const t = setTimeout(() => setDone(true), 1100);
    return () => clearTimeout(t);
  }, []);
  return (
    <div className={`ss-loader ${done ? "done" : ""}`} aria-hidden>
      <div className="grid justify-items-center gap-3">
        <span className="mark">{mark}</span>
        <b>
          Skill<em>Sathi</em>
        </b>
        <span className="bar">
          <i />
        </span>
      </div>
    </div>
  );
}

/** Fade-up on scroll. Visible straight away when motion is reduced or already on screen. */
export function Reveal({ as, delay = 0, className = "", style, children, ...rest }: { as?: ElementType; delay?: number; className?: string; style?: CSSProperties; children?: ReactNode } & Record<string, unknown>) {
  const Tag = (as ?? "div") as ElementType;
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (isReducedNow() || !("IntersectionObserver" in window)) return void el.classList.add("in");
    const io = new IntersectionObserver(
      (es) =>
        es.forEach((e) => {
          if (e.isIntersecting) {
            el.classList.add("in");
            io.disconnect();
          }
        }),
      { rootMargin: "0px 0px -6% 0px", threshold: 0.05 },
    );
    io.observe(el);
    const safety = setTimeout(() => el.classList.add("in"), 2500);
    return () => {
      io.disconnect();
      clearTimeout(safety);
    };
  }, []);
  return (
    <Tag ref={ref} className={`rv ${className}`} style={{ ...style, ["--d" as string]: `${delay}ms` }} {...rest}>
      {children}
    </Tag>
  );
}

/** Counts a number up from 0 when it first appears. Shows the real value immediately if reduced. */
export function CountUp({ value, duration = 900, format = (n: number) => Math.round(n).toLocaleString("en-US") }: { value: number; duration?: number; format?: (n: number) => string }) {
  const [shown, setShown] = useState(value);
  const prev = useRef<number | null>(null);
  useEffect(() => {
    if (isReducedNow() || prev.current === value) {
      setShown(value);
      prev.current = value;
      return;
    }
    const from = prev.current ?? 0;
    prev.current = value;
    const t0 = performance.now();
    let raf = 0;
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / duration);
      setShown(from + (value - from) * (1 - Math.pow(1 - k, 3)));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value, duration]);
  return <>{format(shown)}</>;
}

/** Gentle 3D tilt + spotlight glow on pointer devices. Spread the returned props on a card. */
export function useTilt<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    el.classList.add("fx-tilt");
    const move = (e: PointerEvent) => {
      if (isReducedNow()) return;
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      el.style.setProperty("--mx", `${x * 100}%`);
      el.style.setProperty("--my", `${y * 100}%`);
      el.style.transform = `perspective(900px) rotateX(${(0.5 - y) * 4}deg) rotateY(${(x - 0.5) * 5}deg) translateY(-2px)`;
    };
    const leave = () => (el.style.transform = "");
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    return () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
    };
  }, []);
  return ref;
}

/** Earned XP flies from the last pointer position to the XP chip in the top bar, which bumps. */
let lastPointer: { x: number; y: number } | null = null;
if (typeof window !== "undefined") window.addEventListener("pointerdown", (e) => (lastPointer = { x: e.clientX, y: e.clientY }), { passive: true });
export function flyXP(amount: number) {
  if (typeof document === "undefined" || amount <= 0) return;
  const chip = document.querySelector<HTMLElement>("[data-xp-target]");
  if (!chip) return;
  const bump = () => {
    chip.classList.remove("bump");
    void chip.offsetWidth;
    chip.classList.add("bump");
  };
  const r = chip.getBoundingClientRect();
  if (isReducedNow() || !r.width) return bump();
  const from = lastPointer ?? { x: window.innerWidth / 2, y: window.innerHeight / 2 };
  const el = document.createElement("div");
  el.className = "ss-xpfly";
  el.textContent = `+${amount} XP`;
  el.style.left = `${from.x}px`;
  el.style.top = `${from.y}px`;
  document.body.appendChild(el);
  const dx = r.left + r.width / 2 - from.x - 30, dy = r.top + r.height / 2 - from.y - 10;
  const a = el.animate(
    [
      { transform: "translate(-50%,-50%) scale(.8)", opacity: 0 },
      { transform: "translate(-50%,-140%) scale(1.1)", opacity: 1, offset: 0.25 },
      { transform: `translate(${dx}px,${dy}px) scale(.7)`, opacity: 0.2 },
    ],
    { duration: 900, easing: "cubic-bezier(.2,.7,.2,1)" },
  );
  a.onfinish = () => {
    el.remove();
    bump();
  };
}

/** One canvas confetti burst over the page. Skipped when motion is reduced. */
export function confetti(duration = 1600) {
  if (typeof document === "undefined" || isReducedNow()) return;
  const c = document.createElement("canvas");
  c.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:85";
  c.width = window.innerWidth * devicePixelRatio;
  c.height = window.innerHeight * devicePixelRatio;
  document.body.appendChild(c);
  const x = c.getContext("2d");
  if (!x) return c.remove();
  x.scale(devicePixelRatio, devicePixelRatio);
  const cols = ["#E8AE2E", "#EE6346", "#7653EE", "#3461E6", "#2B9A57", "#13897C", "#C9C1F4"];
  const ps = Array.from({ length: 140 }, () => ({ x: window.innerWidth / 2 + (Math.random() - 0.5) * 200, y: window.innerHeight * 0.35, vx: (Math.random() - 0.5) * 12, vy: -Math.random() * 12 - 4, r: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.3, w: 6 + Math.random() * 6, h: 4 + Math.random() * 4, c: cols[Math.floor(Math.random() * cols.length)] }));
  const t0 = performance.now();
  const step = (t: number) => {
    const k = (t - t0) / duration;
    x.clearRect(0, 0, window.innerWidth, window.innerHeight);
    ps.forEach((p) => {
      p.vy += 0.35;
      p.x += p.vx;
      p.y += p.vy;
      p.r += p.vr;
      x.save();
      x.globalAlpha = Math.max(0, 1 - k);
      x.translate(p.x, p.y);
      x.rotate(p.r);
      x.fillStyle = p.c;
      x.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      x.restore();
    });
    if (k < 1) requestAnimationFrame(step);
    else c.remove();
  };
  requestAnimationFrame(step);
}

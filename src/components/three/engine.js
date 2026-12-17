// @ts-nocheck

/* =========================================================
   3D LAYER (Three.js r160)
   - SS3D.sathi(el, opts)   → interactive 3D Sathi
   - SS3D.journey(el, opts) → interactive 3D learning journey
   Both share one animation loop that pauses off-screen.
   ========================================================= */
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/* Ported from the SkillSathi design prototype for the Next.js app (client-only, lazy-loaded).
   Changes from the prototype: npm imports instead of the CDN, no globals (getSS3D() returns the
   API), logos come from /public/brand, dark mode is html.dark, reduced motion is html[data-rm],
   and the mascot model is the prototype's buildSathi() (teal body, face plate, gold spark). */
const webglOK = () => { try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch (e) { return false; } };
const SS_LOGOS = { instagram: "/brand/instagram.png", facebook: "/brand/facebook.png", canva: "/brand/canva.png", fiverr: "/brand/fiverr.png", upwork: "/brand/upwork.png" };
const SATHI_STYLE = { body: "#13897C", bodyDark: "#0E5C55", face: "#F7F3EA", eye: "#0F1A1B", spark: "#E8AE2E", cheek: "#F3A58F" };
let API = null;
export function getSS3D() { if (API) return API; if (!webglOK()) return (API = { ok: false }); API = init(); return API; }

function init() {
let REDUCED = document.documentElement.hasAttribute("data-rm") || matchMedia("(prefers-reduced-motion: reduce)").matches;
window.addEventListener("ss-motion", e => { REDUCED = !!e.detail; });
const DPR = Math.min(window.devicePixelRatio || 1, 1.75);
const isDark = () => document.documentElement.classList.contains("dark");
const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
const COURSE_COL = { excel: "#2B9A57", social: "#EE6346", design: "#7653EE", free: "#3461E6" };
const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const clamp01 = t => Math.max(0, Math.min(1, t));

/* ---------- shared loop ---------- */
const actives = new Set();
const clock = new THREE.Clock();
function loop() {
  requestAnimationFrame(loop);
  if (document.hidden) return;
  const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
  actives.forEach(a => { if (a.visible) a.tick(dt, t); });
}
loop();
function watchVisibility(obj, el) {
  obj.visible = true;
  const io = new IntersectionObserver(es => es.forEach(e => obj.visible = e.isIntersecting), { threshold: 0.01 });
  io.observe(el); return io;
}
function makeRenderer(el) {
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  r.setPixelRatio(DPR); r.outputColorSpace = THREE.SRGBColorSpace;
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
  el.appendChild(r.domElement); return r;
}
function shadowTexture() {
  const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d");
  const g = x.createRadialGradient(64, 64, 4, 64, 64, 62); g.addColorStop(0, "rgba(0,0,0,.42)"); g.addColorStop(1, "rgba(0,0,0,0)");
  x.fillStyle = g; x.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const SHADOW_TEX = shadowTexture();

/* =========================================================
   SATHI MODEL
   Style matches SATHI_STYLE in the core script; edit there.
   ========================================================= */
function buildSathi() {
  const S = { body: "#13897C", bodyDark: "#0E5C55", face: "#F7F3EA", eye: "#0F1A1B", spark: "#E8AE2E", cheek: "#F3A58F" };
  const root = new THREE.Group();          // position / jump
  const body = new THREE.Group();          // squash / spin / lean
  root.add(body);
  const mBody = new THREE.MeshPhysicalMaterial({ color: S.body, roughness: .38, clearcoat: .7, clearcoatRoughness: .28, sheen: .3, sheenColor: new THREE.Color("#9FE3D6") });
  const mDark = new THREE.MeshPhysicalMaterial({ color: S.bodyDark, roughness: .45, clearcoat: .4 });
  const mFace = new THREE.MeshStandardMaterial({ color: S.face, roughness: .55 });
  const mEye = new THREE.MeshPhysicalMaterial({ color: S.eye, roughness: .12, clearcoat: 1 });
  const mWhite = new THREE.MeshBasicMaterial({ color: "#ffffff" });
  const mSpark = new THREE.MeshPhysicalMaterial({ color: S.spark, roughness: .3, metalness: .25, emissive: S.spark, emissiveIntensity: .25, clearcoat: .6 });
  const mCheek = new THREE.MeshBasicMaterial({ color: S.cheek, transparent: true, opacity: .55 });

  // Pebble body (lathe profile: wider base, soft top)
  const pts = [];
  for (let i = 0; i <= 32; i++) { const a = i / 32 * Math.PI; const r = Math.sin(a) * (1 + .1 * Math.cos(a)); pts.push(new THREE.Vector2(Math.max(r, 0.0001), -Math.cos(a) * 1.12)); }
  const shell = new THREE.Mesh(new THREE.LatheGeometry(pts, 64), mBody); shell.scale.set(1, 1, .92); body.add(shell);

  const face = new THREE.Group(); body.add(face);
  const plate = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), mFace); plate.scale.set(.7, .58, .33); plate.position.set(0, .04, .63); face.add(plate);
  const eyes = [];
  [-1, 1].forEach(s => {
    const g = new THREE.Group(); g.position.set(s * .25, .1, .9);
    const e = new THREE.Mesh(new THREE.SphereGeometry(.115, 24, 16), mEye); e.scale.set(.85, 1.2, .55); g.add(e);
    const hl = new THREE.Mesh(new THREE.SphereGeometry(.028, 12, 8), mWhite); hl.position.set(.03, .05, .05); g.add(hl);
    face.add(g); eyes.push(g);
  });
  const brows = [-1, 1].map(s => { const b = new THREE.Mesh(new THREE.CapsuleGeometry(.025, .12, 4, 8), mEye); b.rotation.z = Math.PI / 2; b.position.set(s * .25, .32, .9); b.visible = false; face.add(b); return b; });
  [-1, 1].forEach(s => { const c = new THREE.Mesh(new THREE.SphereGeometry(.09, 16, 12), mCheek); c.scale.set(1.1, .6, .3); c.position.set(s * .46, -.08, .84); face.add(c); });
  const smile = new THREE.Mesh(new THREE.TorusGeometry(.11, .026, 10, 24, Math.PI), mEye); smile.rotation.z = Math.PI; smile.position.set(0, -.08, .93); face.add(smile);
  const open = new THREE.Mesh(new THREE.SphereGeometry(.075, 20, 14), mEye); open.scale.set(.9, 1.15, .5); open.position.set(0, -.14, .92); open.visible = false; face.add(open);
  const flat = new THREE.Mesh(new THREE.CapsuleGeometry(.022, .1, 4, 8), mEye); flat.rotation.z = Math.PI / 2; flat.position.set(0, -.13, .93); flat.visible = false; face.add(flat);

  const arms = [-1, 1].map(s => {
    const pivot = new THREE.Group(); pivot.position.set(s * .9, -.12, .05);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(.13, .32, 6, 12), mBody); arm.position.set(s * .1, -.24, 0); arm.rotation.z = s * .25;
    pivot.add(arm); pivot.rotation.z = s * .38; body.add(pivot); return pivot;
  });
  [-1, 1].forEach(s => { const f = new THREE.Mesh(new THREE.SphereGeometry(.26, 20, 14), mDark); f.scale.set(1, .55, 1.25); f.position.set(s * .36, -1.1, .12); body.add(f); });

  const spark = new THREE.Group(); spark.position.set(0, 1.28, 0); body.add(spark);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(.025, .04, .2, 8), mDark); stem.position.y = -.12; spark.add(stem);
  const star = new THREE.Mesh(new THREE.OctahedronGeometry(.16, 0), mSpark); star.scale.set(.9, 1.3, .55); star.position.y = .05; spark.add(star);

  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), new THREE.MeshBasicMaterial({ map: SHADOW_TEX, transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = -1.2; root.add(shadow);

  return { root, body, face, eyes, brows, smile, open, flat, arms, spark, star, shadow };
}



/* ---------- supplied platform logos as 3D medallions (logo images unmodified) ---------- */
const LOGOTEX = {};
function logoTex(k) { const src = SS_LOGOS[k]; if (!src) return null; if (LOGOTEX[k]) return LOGOTEX[k]; const t = new THREE.TextureLoader().load(src); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return (LOGOTEX[k] = t); }
function logoPlane(k, size) { const t = logoTex(k); if (!t) return null; const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false })); m.userData.sharedMap = true; return m; }
function medallion(k, r) { const g = new THREE.Group(); const disc = new THREE.Mesh(new THREE.CylinderGeometry(r, r, r * .2, 48), new THREE.MeshPhysicalMaterial({ color: "#FFFFFF", roughness: .28, clearcoat: 1, clearcoatRoughness: .2 })); disc.rotation.x = Math.PI / 2; g.add(disc);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(r, r * .07, 12, 48), new THREE.MeshPhysicalMaterial({ color: "#E8AE2E", metalness: .5, roughness: .3 })); g.add(rim);
  [1, -1].forEach(sd => { const p = logoPlane(k, r * 1.34); if (p) { p.position.z = sd * (r * .1 + .003); if (sd < 0) p.rotation.y = Math.PI; g.add(p); } }); g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return g; }

/* =========================================================
   COURSE ACCESSORIES (same core Sathi, different outfit)
   excel: glasses, calculator, formula + chart cards
   design: paint palette, brush, floating swatches
   social: smartphone, floating like / comment / notification
   free: briefcase, laptop, client message notification
   opts.compact drops floating cards and ground props (journey map)
   ========================================================= */
function cardSprite(w, h, scale, draw) {
  const c = document.createElement("canvas"); c.width = w * 2; c.height = h * 2; const x = c.getContext("2d"); x.scale(2, 2); draw(x, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false })); s.scale.set(scale * w / h * 1.3, scale * 1.3, 1); return s;
}
function rr(x, X, Y, W, H, R) { x.beginPath(); x.moveTo(X + R, Y); x.arcTo(X + W, Y, X + W, Y + H, R); x.arcTo(X + W, Y + H, X, Y + H, R); x.arcTo(X, Y + H, X, Y, R); x.arcTo(X, Y, X + W, Y, R); x.closePath(); }
const FONT = (w, s, f = "Figtree, system-ui, sans-serif") => `${w} ${s}px ${f}`;
function heartPath(x, cx, cy, s) { x.beginPath(); x.moveTo(cx, cy + s * .35); x.bezierCurveTo(cx - s, cy - s * .35, cx - s * .45, cy - s, cx, cy - s * .45); x.bezierCurveTo(cx + s * .45, cy - s, cx + s, cy - s * .35, cx, cy + s * .35); x.fill(); }
function buildAccessories(M, course, opts = {}) {
  const acc = { items: [], floaters: [] };
  const add = (parent, obj) => { parent.add(obj); acc.items.push([parent, obj]); return obj; };
  const float = (obj, x, y, z, ph) => { obj.position.set(x, y, z); obj.userData.by = y; obj.userData.ph = ph; add(M.root, obj); acc.floaters.push(obj); return obj; };
  const mat = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: .45, clearcoat: .4, ...o });
  const L = M.arms[0], R = M.arms[1];
  const hand = (pivot, obj, s) => { obj.position.set(s * .2, -.62, .16); add(pivot, obj); return obj; };
  if (course === "excel") {
    const gm = mat("#23292A", { metalness: .5, roughness: .25 });
    [-1, 1].forEach(s => { const r = new THREE.Mesh(new THREE.TorusGeometry(.15, .024, 10, 32), gm); r.position.set(s * .25, .1, .975); add(M.face, r);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(.14, 32), new THREE.MeshPhysicalMaterial({ color: "#DAF0E2", transparent: true, opacity: .18, roughness: 0 })); lens.position.set(s * .25, .1, .97); add(M.face, lens); });
    const br = new THREE.Mesh(new THREE.CapsuleGeometry(.018, .14, 4, 8), gm); br.rotation.z = Math.PI / 2; br.position.set(0, .14, .99); add(M.face, br);
    const calc = new THREE.Group();
    const cb = new THREE.Mesh(new RoundedBoxGeometry(.34, .46, .08, 2, .04), mat("#1E6B3F")); calc.add(cb);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(.26, .1), new THREE.MeshBasicMaterial({ color: "#DAF0E2" })); scr.position.set(0, .13, .042); calc.add(scr);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const k = new THREE.Mesh(new RoundedBoxGeometry(.06, .05, .03, 1, .01), mat(i === 2 && j === 2 ? "#E8AE2E" : "#F7F3EA")); k.position.set(-.08 + j * .08, .0 - i * .075, .045); calc.add(k); }
    calc.rotation.set(-.2, .35, .1); hand(L, calc, -1);
    if (!opts.compact) {
      float(cardSprite(210, 70, .42, (x, w, h) => { x.fillStyle = "#FFFFFF"; rr(x, 2, 2, w - 4, h - 4, 14); x.fill(); x.strokeStyle = "#2B9A57"; x.lineWidth = 3; x.stroke(); x.fillStyle = "#2B9A57"; x.font = FONT(600, 22, "JetBrains Mono, ui-monospace, monospace"); x.fillText("=SUMIF(…)", 18, 44); }), 1.45, 1.1, .3, 0);
      float(cardSprite(120, 100, .5, (x, w, h) => { x.fillStyle = "#FFFFFF"; rr(x, 2, 2, w - 4, h - 4, 14); x.fill(); [[.35, "#B6E0C4"], [.6, "#7FC79A"], [.85, "#2B9A57"]].forEach((b, i) => { x.fillStyle = b[1]; x.fillRect(20 + i * 30, h - 18 - b[0] * 60, 20, b[0] * 60); }); }), -1.45, .75, .3, 1.7);
    }
  }
  if (course === "design") {
    const pal = new THREE.Group();
    const shape = new THREE.Shape(); shape.absellipse(0, 0, .3, .23, 0, Math.PI * 2, false, 0);
    const hole = new THREE.Path(); hole.absellipse(-.15, -.08, .05, .05, 0, Math.PI * 2, true, 0); shape.holes.push(hole);
    const board = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: .035, bevelEnabled: true, bevelSize: .012, bevelThickness: .012, bevelSegments: 2, curveSegments: 32 }), mat("#E9CFA3", { roughness: .6 })); pal.add(board);
    [["#7653EE", .1, .1], ["#E8AE2E", -.04, .14], ["#EE6346", .18, -.04], ["#13897C", .06, -.11]].forEach(d => { const b = new THREE.Mesh(new THREE.SphereGeometry(.05, 16, 10), mat(d[0], { clearcoat: 1, roughness: .2 })); b.scale.z = .45; b.position.set(d[1], d[2], .05); pal.add(b); });
    pal.rotation.set(-.15, .4, -.3); hand(L, pal, -1);
    const brush = new THREE.Group();
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(.025, .035, .42, 12), mat("#7A4B2A")); brush.add(handle);
    const ferrule = new THREE.Mesh(new THREE.CylinderGeometry(.036, .036, .07, 12), mat("#C0C6C8", { metalness: .7, roughness: .3 })); ferrule.position.y = .24; brush.add(ferrule);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(.036, .12, 12), mat("#7653EE")); tip.position.y = .33; brush.add(tip);
    brush.rotation.set(.3, 0, -.5); hand(R, brush, 1);
    // beret: a creative touch that keeps the spark visible
    const beret = new THREE.Mesh(new THREE.SphereGeometry(.42, 32, 16), mat("#7653EE", { roughness: .7, clearcoat: .1 })); beret.scale.set(1, .32, 1); beret.position.set(-.28, 1.0, .05); beret.rotation.z = .35; add(M.body, beret);
    if (!opts.compact) {
      const sw = new THREE.Group(); ["#7653EE", "#E8AE2E", "#EE6346", "#C9C1F4"].forEach((c, i) => { const s = new THREE.Mesh(new RoundedBoxGeometry(.24, .24, .04, 2, .05), mat(c)); const a = i / 4 * Math.PI * 2; s.position.set(Math.cos(a) * 1.55, Math.sin(a) * .25, Math.sin(a) * .5); s.rotation.z = a; sw.add(s); });
      sw.userData.spin = true; float(sw, 0, 1.15, 0, 0);
      if (logoTex("canva")) float(medallion("canva", .26), -1.4, .75, .35, 1.2);
    }
  }
  if (course === "social") {
    const ph = new THREE.Group();
    const body = new THREE.Mesh(new RoundedBoxGeometry(.28, .5, .045, 2, .05), mat("#1C1C1C", { roughness: .2 })); ph.add(body);
    const screen = cardSprite(56, 100, .44, (x, w, h) => { x.fillStyle = "#FDE3DB"; x.fillRect(0, 0, w, h); x.fillStyle = "#EE6346"; x.fillRect(6, 18, w - 12, 40); x.fillStyle = "#23292A"; x.fillRect(6, 64, 30, 5); x.fillRect(6, 74, 40, 5); x.fillStyle = "#EE6346"; heartPath(x, w - 12, 90, 8); });
    const sm = new THREE.Mesh(new THREE.PlaneGeometry(.24, .44), new THREE.MeshBasicMaterial({ map: screen.material.map, toneMapped: false })); sm.position.z = .025; ph.add(sm);
    { const lp = logoPlane("instagram", .17); if (lp) { lp.position.set(0, .06, .03); ph.add(lp); } }
    ph.rotation.set(-.2, .4, .15); hand(L, ph, -1);
    if (!opts.compact) {
      float(cardSprite(90, 90, .42, (x, w, h) => { x.fillStyle = "#EE6346"; x.beginPath(); x.arc(45, 42, 38, 0, 7); x.fill(); x.beginPath(); x.moveTo(30, 74); x.lineTo(24, 88); x.lineTo(44, 78); x.fill(); x.fillStyle = "#FFFFFF"; heartPath(x, 45, 46, 22); }), 1.35, 1.25, .35, 0);
      float(cardSprite(120, 80, .38, (x, w, h) => { x.fillStyle = "#FFFFFF"; rr(x, 3, 3, w - 6, h - 20, 16); x.fill(); x.beginPath(); x.moveTo(24, h - 18); x.lineTo(18, h - 4); x.lineTo(40, h - 18); x.fill(); x.fillStyle = "#23292A"; [0, 1, 2].forEach(i => { x.beginPath(); x.arc(38 + i * 22, 33, 6, 0, 7); x.fill(); }); }), -1.4, 1.0, .35, 1.4);
      float(cardSprite(160, 60, .3, (x, w, h) => { x.fillStyle = "#23292A"; rr(x, 2, 2, w - 4, h - 4, 28); x.fill(); x.fillStyle = "#E8AE2E"; x.beginPath(); x.arc(30, 30, 16, 0, 7); x.fill(); x.fillStyle = "#23292A"; x.font = FONT(800, 18); x.fillText("3", 25, 37); x.fillStyle = "#FFFFFF"; x.font = FONT(700, 17); x.fillText("new likes", 56, 37); }), 1.5, .35, .35, 2.6);
    }
  }
  if (course === "free") {
    const bc = new THREE.Group();
    const box = new THREE.Mesh(new RoundedBoxGeometry(.46, .32, .14, 2, .05), mat("#3461E6")); bc.add(box);
    const flap = new THREE.Mesh(new RoundedBoxGeometry(.47, .06, .15, 1, .02), mat("#2448B5")); flap.position.y = .06; bc.add(flap);
    const clasp = new THREE.Mesh(new RoundedBoxGeometry(.08, .06, .03, 1, .01), mat("#E8AE2E", { metalness: .6, roughness: .3 })); clasp.position.set(0, .05, .08); bc.add(clasp);
    const hd = new THREE.Mesh(new THREE.TorusGeometry(.08, .022, 8, 20, Math.PI), mat("#23292A")); hd.position.y = .16; bc.add(hd);
    bc.position.set(-.2, -.72, .12); bc.rotation.set(0, .3, .25); add(L, bc);
    if (!opts.compact) {
      const lap = new THREE.Group(); const dark = mat("#2A2F33", { roughness: .3 });
      const base = new THREE.Mesh(new RoundedBoxGeometry(.7, .04, .46, 2, .02), dark); lap.add(base);
      const lid = new THREE.Group(); lid.position.set(0, .02, -.22); lid.rotation.x = -.28; lap.add(lid);
      const sc = new THREE.Mesh(new RoundedBoxGeometry(.7, .46, .03, 2, .02), dark); sc.position.y = .23; lid.add(sc);
      const disp = cardSprite(140, 90, .4, (x, w, h) => { x.fillStyle = "#DEE6FC"; x.fillRect(0, 0, w, h); x.fillStyle = "#3461E6"; x.fillRect(0, 0, w, 16); x.fillStyle = "#14307E"; x.fillRect(10, 28, 70, 8); x.fillRect(10, 44, 100, 6); x.fillRect(10, 56, 84, 6); x.fillStyle = "#2B9A57"; rr(x, 10, 68, 50, 14, 7); x.fill(); });
      const dm = new THREE.Mesh(new THREE.PlaneGeometry(.62, .4), new THREE.MeshBasicMaterial({ map: disp.material.map, toneMapped: false })); dm.position.set(0, .23, .017); lid.add(dm);
      { const lp = logoPlane("upwork", .24); if (lp) { lp.position.set(0, .25, .02); lid.add(lp); } }
      lap.position.set(1.15, -1.17, .45); lap.rotation.y = -.55; add(M.root, lap);
      float(cardSprite(230, 76, .46, (x, w, h) => { x.fillStyle = "#FFFFFF"; rr(x, 2, 2, w - 4, h - 4, 16); x.fill(); x.strokeStyle = "#3461E6"; x.lineWidth = 3; x.stroke(); x.fillStyle = "#3461E6"; x.beginPath(); x.arc(34, 38, 18, 0, 7); x.fill(); x.fillStyle = "#FFFFFF"; x.font = FONT(800, 16); x.fillText("SC", 23, 44); x.fillStyle = "#14307E"; x.font = FONT(700, 15); x.fillText("New client message", 62, 32); x.fillStyle = "#47575A"; x.font = FONT(500, 13); x.fillText("Can you start today?", 62, 52); }), -1.3, 1.2, .35, 0);
      float(cardSprite(70, 70, .32, (x, w, h) => { x.fillStyle = "#2B9A57"; x.beginPath(); x.arc(35, 35, 32, 0, 7); x.fill(); x.strokeStyle = "#FFFFFF"; x.lineWidth = 7; x.lineCap = "round"; x.lineJoin = "round"; x.beginPath(); x.moveTo(20, 36); x.lineTo(31, 47); x.lineTo(51, 24); x.stroke(); }), 1.45, 1.05, .35, 1.9);
    }
  }
  M.acc = acc; return acc;
}
function removeAccessories(M) {
  if (!M.acc) return;
  M.acc.items.forEach(([p, o]) => { p.remove(o); o.traverse(n => { if (n.geometry) n.geometry.dispose(); if (n.material) [].concat(n.material).forEach(m => { if (m.map && !Object.values(LOGOTEX).includes(m.map)) m.map.dispose(); m.dispose(); }); }); });
  M.acc = null;
}
function tickAccessories(M, dt, t) {
  if (!M.acc) return;
  if (REDUCED) return; // accessories hold still too
  M.acc.floaters.forEach((f, i) => { f.position.y = f.userData.by + Math.sin(t * 1.6 + f.userData.ph) * .07;
    if (f.userData.spin) f.rotation.y += dt * .5;
    else if (!REDUCED) { const k = (Math.sin(t * 1.2 + f.userData.ph * 2) + 1) / 2; const s = 1 + k * .06; f.scale.x = f.userData.sx || (f.userData.sx = f.scale.x); f.scale.set(f.userData.sx * s, (f.userData.sy || (f.userData.sy = f.scale.y)) * s, 1); } });
}

/* Animation controller for one Sathi model */
function sathiAnimator(M) {
  const st = { action: null, t0: 0, dur: 0, blinkAt: 2, look: new THREE.Vector2(), lookT: new THREE.Vector2(), mood: "happy", particles: [] };
  const setMood = (m) => {
    st.mood = m;
    M.smile.visible = m === "happy" || m === "proud" || m === "sad"; M.smile.scale.setScalar(m === "proud" ? 1.25 : m === "sad" ? .8 : 1);
    M.smile.rotation.z = m === "sad" ? 0 : Math.PI; M.smile.position.y = m === "sad" ? -.15 : -.08; // sad: a small frown
    M.open.visible = m === "wow"; M.flat.visible = m === "think";
    M.brows.forEach((b, i) => { b.visible = m === "think" || m === "wow" || m === "sad"; b.rotation.z = Math.PI / 2 + (m === "think" ? (i ? -.35 : .15) : m === "sad" ? (i ? -.42 : .42) : 0); b.position.y = m === "wow" ? .36 : m === "sad" ? .3 : .32; });
  };
  const burst = () => {
    const cols = ["#E8AE2E", "#EE6346", "#7653EE", "#3461E6", "#2B9A57", "#C9C1F4"];
    for (let i = 0; i < 18; i++) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(.08, .08, .02), new THREE.MeshBasicMaterial({ color: cols[i % cols.length], transparent: true }));
      m.position.set(0, .6, 0); const a = Math.random() * Math.PI * 2, sp = 1.6 + Math.random() * 1.6;
      m.userData.v = new THREE.Vector3(Math.cos(a) * sp, 2.5 + Math.random() * 2.2, Math.sin(a) * sp * .6); m.userData.life = 0;
      M.root.add(m); st.particles.push(m);
    }
  };
  return {
    react(name) {
      if (REDUCED) return; // reduce-motion: Sathi stays still, no reactions
      const dur = { wave: 1.6, celebrate: 1.9, encourage: 1.5, think: 2.2, wow: 1.1, sad: 1.0 }[name] || 1.2;
      st.action = name; st.t0 = performance.now() / 1000; st.dur = REDUCED ? Math.min(dur, .6) : dur;
      setMood({ celebrate: "proud", think: "think", wow: "wow", sad: "sad" }[name] || "happy");
      if (name === "celebrate" && !REDUCED) burst();
    },
    lookAt(x, y) { st.lookT.set(x, y); },
    tick(dt, t) {
      const now = performance.now() / 1000;
      let p = st.action ? (now - st.t0) / st.dur : 0;
      if (p >= 1) { st.action = null; p = 0; setMood("happy"); }
      const a = st.action;
      // Idle
      const bob = REDUCED ? 0 : Math.sin(t * 2.1) * .035;
      let y = bob, rotY = 0, rotX = 0, rotZ = 0, sq = 1;
      let armL = REDUCED ? -.38 : -.38 - Math.sin(t * 2.1) * .03, armR = REDUCED ? .38 : .38 + Math.sin(t * 2.1) * .03;
      // Blink
      if (!REDUCED && t > st.blinkAt) { st.blinkAt = t + 2.2 + Math.random() * 3; st.blinking = t; }
      const bt = st.blinking != null ? (t - st.blinking) / .14 : 2;
      const eyeY = bt < 1 ? Math.max(.08, Math.abs(1 - bt * 2)) : 1;
      // Actions
      if (a === "wave") { const k = Math.sin(clamp01(p) * Math.PI); armR = lerp(.38, 2.6, Math.min(1, k * 1.6)) + Math.sin(p * 30) * .35 * k; rotZ = -.08 * k; rotY = .15 * k; }
      if (a === "celebrate") { const hop = Math.abs(Math.sin(p * Math.PI * 2)); y += hop * .55; sq = 1 + (hop < .15 ? (.15 - hop) * .8 : 0); rotY = ease(clamp01(p)) * Math.PI * 2; armL = -2.5 - Math.sin(p * 20) * .2; armR = 2.5 + Math.sin(p * 20) * .2; }
      if (a === "encourage") { rotX = Math.sin(p * Math.PI * 4) * .14 * (1 - p); armR = .38 + 1.6 * Math.sin(clamp01(p) * Math.PI); }
      if (a === "think") { const k = Math.sin(clamp01(p) * Math.PI); rotZ = .18 * k; rotY = -.2 * k; armR = lerp(.38, -2.3, Math.min(1, k * 1.5)); }
      if (a === "sad") { const k = Math.sin(clamp01(p) * Math.PI); rotX = .24 * k; y -= .08 * k; armL = -.14; armR = .14; } // wrong answer: brows down, frown, head droop
      if (a === "wow") { y += Math.sin(clamp01(p) * Math.PI) * .25; armL = -1.3; armR = 1.3; }
      // Look toward pointer
      st.look.lerp(REDUCED ? new THREE.Vector2() : st.lookT, .08);
      M.root.position.y = y;
      M.body.rotation.set(rotX + st.look.y * .25, rotY + st.look.x * .45, rotZ);
      M.body.scale.set(1 + (sq - 1) * .5, 1 / sq, 1 + (sq - 1) * .5);
      M.arms[0].rotation.z = lerp(M.arms[0].rotation.z, armL, .25);
      M.arms[1].rotation.z = lerp(M.arms[1].rotation.z, armR, .25);
      const eyeS = st.mood === "think" ? .55 : st.mood === "wow" ? 1.25 : 1;
      M.eyes.forEach(e => e.scale.set(st.mood === "wow" ? 1.15 : 1, eyeY * eyeS, 1));
      M.star.rotation.y = REDUCED ? 0 : a === "celebrate" ? M.star.rotation.y + dt * 9 : Math.sin(t * 1.3) * .35;
      tickAccessories(M, dt, t);
      M.shadow.scale.setScalar(1 - (y - bob) * .5); M.shadow.position.y = -1.2 - y;
      // Particles
      st.particles = st.particles.filter(m => { m.userData.life += dt; m.userData.v.y -= 7 * dt; m.position.addScaledVector(m.userData.v, dt); m.rotation.x += dt * 8; m.rotation.y += dt * 6; m.material.opacity = 1 - m.userData.life / 1.4;
        if (m.userData.life > 1.4) { M.root.remove(m); m.geometry.dispose(); m.material.dispose(); return false; } return true; });
    }
  };
}
function lights(scene, strength = 1) {
  const hemi = new THREE.HemisphereLight("#FFF8EC", "#2C4A47", 1.15 * strength); scene.add(hemi);
  const key = new THREE.DirectionalLight("#FFFFFF", 2.0 * strength); key.position.set(3, 5, 6); scene.add(key);
  const rim = new THREE.DirectionalLight("#9FE3D6", 1.2 * strength); rim.position.set(-5, 3, -4); scene.add(rim);
  const fill = new THREE.DirectionalLight("#FFD9A8", .5 * strength); fill.position.set(-4, -1, 5); scene.add(fill);
  return { hemi, key, rim, fill };
}

/* =========================================================
   SS3D.sathi — standalone mascot in any container
   ========================================================= */
function sathi(el, opts = {}) {
  const renderer = makeRenderer(el);
  const scene = new THREE.Scene(); lights(scene);
  const camera = new THREE.PerspectiveCamera(30, 1, .1, 100); camera.position.set(0, .45, 8.2); camera.lookAt(0, .2, 0); // a little headroom so the spark and jumps never get cut off
  const M = buildSathi(); scene.add(M.root); M.root.position.y = 0;
  if (opts.course) buildAccessories(M, opts.course);
  const A = sathiAnimator(M);
  const size = () => { const w = el.clientWidth || 200, hh = el.clientHeight || 200; renderer.setSize(w, hh, false); camera.aspect = w / hh;
    const dressed = !!(M.acc && M.acc.floaters.length); const needH = dressed ? 4.9 : 4.6, needW = dressed ? 5.0 : 3.9; const fovRad = camera.fov * Math.PI / 180; const distH = needH / 2 / Math.tan(fovRad / 2); const distW = needW / 2 / (Math.tan(fovRad / 2) * camera.aspect);
    camera.position.z = Math.max(distH, distW); camera.updateProjectionMatrix(); };
  const ro = new ResizeObserver(size); ro.observe(el); size();
  const onMove = (e) => { const r = el.getBoundingClientRect(); const x = ((e.clientX - r.left) / r.width - .5) * 2, y = ((e.clientY - r.top) / r.height - .5) * 2; A.lookAt(Math.max(-1, Math.min(1, x * .6)), Math.max(-1, Math.min(1, y * .5))); };
  window.addEventListener("pointermove", onMove);
  if (!opts.onClick) renderer.domElement.addEventListener("click", () => A.react("wave"));
  const inst = { tick(dt, t) { A.tick(dt, t); renderer.render(scene, camera); }, react: (n) => A.react(n),
    setCourse(c) { removeAccessories(M); if (c) buildAccessories(M, c); size(); },
    dispose() { actives.delete(inst); io.disconnect(); ro.disconnect(); window.removeEventListener("pointermove", onMove);
      scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(m => m.dispose()); }); renderer.dispose(); renderer.domElement.remove(); } };
  const io = watchVisibility(inst, el);
  actives.add(inst);
  return inst;
}

/* =========================================================
   SS3D.journey — 3D MINIATURE CITY learning journey
   One connected city, three zones (Beginner / Intermediate /
   Advanced) joined by the learning road. Milestones sit on
   the road; the city is generated from a seeded layout and a
   per-world style (Lahore, Paris, Tokyo, New York, island,
   Enchanted Academy). Static geometry is merged by material
   to keep draw calls low; shadows from a low golden sun.
   ========================================================= */
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const UPV = new THREE.Vector3(0, 1, 0);
function ctex(w, h, draw, rx = 1, ry = 1) { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; return t; }
function noise(x, w, h, n, cols, a = .08) { for (let i = 0; i < n; i++) { x.fillStyle = cols[i % cols.length]; x.globalAlpha = a * Math.random(); x.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 1 + Math.random() * 3); } x.globalAlpha = 1; }
function archPath(x, cx, top, w, h) { x.beginPath(); x.moveTo(cx - w / 2, top + h); x.lineTo(cx - w / 2, top + w / 2); x.arc(cx, top + w / 2, w / 2, Math.PI, 0); x.lineTo(cx + w / 2, top + h); x.closePath(); }
/* Facade tiles: one tile = one window bay x one floor. Neutral tones; tinted by material colour. */
const FACADES = {};
function facade(kind) {
  if (FACADES[kind]) return FACADES[kind];
  const S = 256; let t;
  const base = (x, col) => { x.fillStyle = col; x.fillRect(0, 0, S, S); noise(x, S, S, 900, ["#000", "#fff"], .12); };
  if (kind === "sand") t = ctex(S, S, x => { base(x, "#F4EEE6"); x.fillStyle = "#E4DACB"; x.fillRect(0, S - 18, S, 18); x.fillRect(0, 0, S, 8);
    x.fillStyle = "#FFFFFF"; archPath(x, S / 2, 46, 112, 170); x.fill(); x.fillStyle = "#3A2A20"; archPath(x, S / 2, 58, 86, 150); x.fill();
    x.fillStyle = "#6B4A34"; x.fillRect(S / 2 - 2, 100, 4, 108); x.fillRect(S / 2 - 43, 150, 86, 4); x.fillStyle = "#FFFFFF"; x.fillRect(S / 2 - 60, 206, 120, 10); });
  if (kind === "brick") t = ctex(S, S, x => { base(x, "#EFE7E0"); x.strokeStyle = "rgba(0,0,0,.10)"; x.lineWidth = 2; for (let r = 0; r < 16; r++) { x.beginPath(); x.moveTo(0, r * 16); x.lineTo(S, r * 16); x.stroke(); for (let c = 0; c < 8; c++) { const o = r % 2 ? 16 : 0; x.beginPath(); x.moveTo(c * 32 + o, r * 16); x.lineTo(c * 32 + o, r * 16 + 16); x.stroke(); } }
    x.fillStyle = "#FFFFFF"; archPath(x, S / 2, 58, 92, 150); x.fill(); x.fillStyle = "#2E221B"; archPath(x, S / 2, 70, 68, 132); x.fill(); });
  if (kind === "colonial") t = ctex(S, S, x => { base(x, "#FBF8F3"); x.fillStyle = "#ECE5DA"; x.fillRect(0, 0, 22, S); x.fillRect(S - 22, 0, 22, S); x.fillRect(0, 0, S, 22); x.fillRect(0, S - 26, S, 26);
    x.fillStyle = "#D9CFC1"; archPath(x, S / 2, 44, 120, 176); x.fill(); x.fillStyle = "#4A5560"; archPath(x, S / 2, 56, 96, 156); x.fill(); x.fillStyle = "#FBF8F3"; x.fillRect(S / 2 - 2, 56, 4, 156); x.fillRect(S / 2 - 48, 130, 96, 4);
    x.fillStyle = "#E2D9CB"; for (let i = 0; i < 8; i++) x.fillRect(40 + i * 23, 214, 8, 16); });
  if (kind === "mughal") t = ctex(S, S, x => { base(x, "#F2E9E2"); x.strokeStyle = "#FFFFFF"; x.lineWidth = 10; x.strokeRect(14, 14, S - 28, S - 28);
    x.fillStyle = "#FFFFFF"; archPath(x, S / 2, 40, 150, 190); x.fill(); x.fillStyle = "#5A2A1E"; x.beginPath(); x.moveTo(S / 2 - 62, 228); x.lineTo(S / 2 - 62, 110); x.quadraticCurveTo(S / 2 - 62, 60, S / 2, 52); x.quadraticCurveTo(S / 2 + 62, 60, S / 2 + 62, 110); x.lineTo(S / 2 + 62, 228); x.fill(); });
  if (kind === "haussmann") t = ctex(S, S, x => { base(x, "#F6F0E4"); x.fillStyle = "#E6DCCB"; for (let r = 0; r < 8; r++) x.fillRect(0, r * 32, S, 2); x.fillStyle = "#3E4650"; x.fillRect(S / 2 - 40, 36, 80, 156); x.fillStyle = "#F6F0E4"; x.fillRect(S / 2 - 2, 36, 4, 156); x.fillRect(S / 2 - 40, 100, 80, 3);
    x.fillStyle = "#1F2326"; x.fillRect(S / 2 - 58, 184, 116, 6); for (let i = 0; i < 12; i++) x.fillRect(S / 2 - 56 + i * 10, 160, 3, 26); x.fillRect(S / 2 - 58, 158, 116, 4); });
  if (kind === "glass") t = ctex(S, S, x => { base(x, "#D9DEE4"); x.fillStyle = "#5B6D80"; x.fillRect(20, 24, S - 40, S - 60); const g = x.createLinearGradient(0, 24, S, S - 36); g.addColorStop(0, "rgba(255,255,255,.35)"); g.addColorStop(.5, "rgba(255,255,255,0)"); g.addColorStop(1, "rgba(255,255,255,.18)"); x.fillStyle = g; x.fillRect(20, 24, S - 40, S - 60); x.fillStyle = "#C7CED6"; x.fillRect(S / 2 - 3, 24, 6, S - 60); });
  if (kind === "wood") t = ctex(S, S, x => { base(x, "#EDE6DA"); x.fillStyle = "#6B4A34"; x.fillRect(0, 0, 16, S); x.fillRect(S - 16, 0, 16, S); x.fillRect(0, S - 18, S, 18); x.fillStyle = "#F7F1E4"; x.fillRect(40, 50, S - 80, 140); x.strokeStyle = "#6B4A34"; x.lineWidth = 4; for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(40 + i * (S - 80) / 4, 50); x.lineTo(40 + i * (S - 80) / 4, 190); x.stroke(); } for (let j = 0; j < 4; j++) { x.beginPath(); x.moveTo(40, 50 + j * 46); x.lineTo(S - 40, 50 + j * 46); x.stroke(); } });
  if (kind === "beach") t = ctex(S, S, x => { base(x, "#FBF8F2"); x.strokeStyle = "rgba(0,0,0,.08)"; x.lineWidth = 3; for (let r = 0; r < 12; r++) { x.beginPath(); x.moveTo(0, r * 22); x.lineTo(S, r * 22); x.stroke(); } x.fillStyle = "#FFFFFF"; x.fillRect(S / 2 - 58, 60, 116, 120); x.fillStyle = "#2F6F86"; x.fillRect(S / 2 - 46, 72, 92, 96); x.fillStyle = "#5BA9C2"; x.fillRect(S / 2 - 80, 64, 24, 112); x.fillRect(S / 2 + 56, 64, 24, 112); });
  if (kind === "stone") t = ctex(S, S, x => { base(x, "#E9E7EF"); x.strokeStyle = "rgba(0,0,0,.14)"; x.lineWidth = 2; for (let r = 0; r < 8; r++) { x.beginPath(); x.moveTo(0, r * 32); x.lineTo(S, r * 32); x.stroke(); for (let c = 0; c < 4; c++) { const o = r % 2 ? 32 : 0; x.beginPath(); x.moveTo(c * 64 + o, r * 32); x.lineTo(c * 64 + o, r * 32 + 32); x.stroke(); } }
    x.fillStyle = "#2A2440"; x.beginPath(); x.moveTo(S / 2 - 34, 210); x.lineTo(S / 2 - 34, 100); x.quadraticCurveTo(S / 2 - 34, 56, S / 2, 40); x.quadraticCurveTo(S / 2 + 34, 56, S / 2 + 34, 100); x.lineTo(S / 2 + 34, 210); x.fill(); });
  return (FACADES[kind] = t);
}
/* Emissive "lit window" maps for night worlds (same tile layout) */
const LITMAPS = {};
function litMap(kind, seed) { const k = kind + seed; if (LITMAPS[k]) return LITMAPS[k]; const r = mulberry(seed); const S = 256;
  return (LITMAPS[k] = ctex(S, S, x => { x.fillStyle = "#000"; x.fillRect(0, 0, S, S); const on = r() < .62; if (!on) return; x.fillStyle = r() < .5 ? "#FFD58A" : "#FFE9BD";
    if (kind === "glass") x.fillRect(20, 24, S - 40, S - 60); else if (kind === "stone") { x.beginPath(); x.moveTo(S / 2 - 34, 210); x.lineTo(S / 2 - 34, 100); x.quadraticCurveTo(S / 2 - 34, 56, S / 2, 40); x.quadraticCurveTo(S / 2 + 34, 56, S / 2 + 34, 100); x.lineTo(S / 2 + 34, 210); x.fill(); } else x.fillRect(S / 2 - 40, 40, 80, 150); })); }
const PAVE = {};
function paveTex(kind) { if (PAVE[kind]) return PAVE[kind]; const S = 128;
  const T = {
    asphalt: x => { x.fillStyle = "#4A4744"; x.fillRect(0, 0, S, S); noise(x, S, S, 1400, ["#000", "#fff"], .16); x.fillStyle = "#F1E6C8"; x.fillRect(0, 60, 54, 8); },
    lahore: x => { x.fillStyle = "#5A5450"; x.fillRect(0, 0, S, S); noise(x, S, S, 1400, ["#000", "#fff"], .14); x.fillStyle = "#EFE3C9"; x.fillRect(0, 61, 50, 6); },
    cobble: x => { x.fillStyle = "#6F6B66"; x.fillRect(0, 0, S, S); for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { x.fillStyle = ["#9A958E", "#8C8781", "#A7A29A", "#93908A"][(r * 3 + c) % 4]; x.beginPath(); x.ellipse(c * 16 + (r % 2 ? 8 : 0) + 8, r * 16 + 8, 7, 6.4, 0, 0, 7); x.fill(); } },
    stone: x => { x.fillStyle = "#B8B0A2"; x.fillRect(0, 0, S, S); x.strokeStyle = "#8F877A"; x.lineWidth = 2; for (let r = 0; r < 4; r++) { x.beginPath(); x.moveTo(0, r * 32); x.lineTo(S, r * 32); x.stroke(); } noise(x, S, S, 700, ["#000", "#fff"], .12); x.fillStyle = "#9C3B2A"; x.fillRect(0, 0, S, 4); x.fillRect(0, S - 4, S, 4); },
    plank: x => { x.fillStyle = "#9A6B40"; x.fillRect(0, 0, S, S); for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? "#B88A5A" : "#A87A4E"; x.fillRect(i * 16 + 1, 0, 14, S); } noise(x, S, S, 600, ["#000"], .15); },
    magic: x => { x.fillStyle = "#4E4398"; x.fillRect(0, 0, S, S); x.fillStyle = "#7466D0"; for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) x.fillRect(c * 16 + (r % 2 ? 8 : 0) + 1, r * 16 + 1, 14, 14); },
    paver: x => { x.fillStyle = "#D8C7AE"; x.fillRect(0, 0, S, S); x.strokeStyle = "rgba(90,60,30,.22)"; x.lineWidth = 2; for (let r = 0; r < 8; r++) { x.beginPath(); x.moveTo(0, r * 16); x.lineTo(S, r * 16); x.stroke(); for (let c = 0; c < 4; c++) { const o = r % 2 ? 16 : 0; x.beginPath(); x.moveTo(c * 32 + o, r * 16); x.lineTo(c * 32 + o, r * 16 + 16); x.stroke(); } } noise(x, S, S, 500, ["#000", "#fff"], .1); },
    dust: x => { x.fillStyle = "#D9C2A0"; x.fillRect(0, 0, S, S); noise(x, S, S, 2400, ["#8A6A46", "#FFF6E6", "#B89870"], .18); },
    grass: x => { x.fillStyle = "#7FA25A"; x.fillRect(0, 0, S, S); noise(x, S, S, 2600, ["#4E7A34", "#A8C47A", "#6E9448"], .35); },
    sand: x => { x.fillStyle = "#EDDCB0"; x.fillRect(0, 0, S, S); noise(x, S, S, 2200, ["#C9A66B", "#FFF8E6"], .25); },
    concrete: x => { x.fillStyle = "#8D9196"; x.fillRect(0, 0, S, S); noise(x, S, S, 1600, ["#000", "#fff"], .1); x.strokeStyle = "rgba(0,0,0,.12)"; x.strokeRect(0, 0, S, S); },
    awning: x => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? "#F7F1E6" : "#C8402F"; x.fillRect(i * 16, 0, 16, S); } },
    water: x => { x.fillStyle = "#2BB0C6"; x.fillRect(0, 0, S, S); x.strokeStyle = "rgba(255,255,255,.35)"; x.lineWidth = 2; for (let i = 0; i < 10; i++) { const yy = Math.random() * S, xx = Math.random() * S; x.beginPath(); x.moveTo(xx, yy); x.quadraticCurveTo(xx + 6, yy - 3, xx + 12, yy); x.stroke(); } },
    lattice: x => { x.fillStyle = "#F4EFE6"; x.fillRect(0, 0, S, S); x.fillStyle = "#C9BFAE"; for (let i = 0; i < 4; i++) x.fillRect(i * 32 + 13, 0, 6, S); x.fillRect(0, 60, S, 4); }
  }[kind];
  return (PAVE[kind] = ctex(S, S, T)); }

/* ---------- City styles (one per learning world) ---------- */
const CITY = {
  lahore: { seed: 7, districts: ["Anarkali", "Mall Road", "Walled City"], sky: "#F2CFA8", fog: [45, 140], exposure: 1.0,
    sun: ["#FFC48A", 3.4, [-24, 20, 14]], hemi: ["#FFE4C4", "#7A5A40", .78], fill: ["#B9C8F0", .35],
    ground: "dust", road: "lahore", walk: "paver", curb: "#F2ECE2", park: "#86A85E", tree: "round", lamp: "lahore", vehicle: "rickshaw",
    zones: { beg: { f: ["sand", "brick"], c: ["#F0D2B0", "#E6BC95", "#EFC9A4", "#D99E7A"], fl: [2, 3], roof: "flat", rc: "#D9BC9A", ex: ["awning", "chhatri", "tank", "bougain"] },
             int: { f: ["colonial", "sand"], c: ["#FBF6EE", "#F4E8D8", "#F7EFE2"], fl: [2, 4], roof: "flat", rc: "#E9DFD0", ex: ["cupola", "bougain"] },
             adv: { f: ["brick", "mughal"], c: ["#D9876A", "#C9735A", "#E3A184"], fl: [2, 3], roof: "flat", rc: "#C46F55", ex: ["chhatri", "bougain", "tank"] } },
    bg: ["#E9CDB0", "#E2BFA0", "#EBD6BF", "#D9AE8F"], bgH: [1, 3.5] },
  paris: { seed: 11, districts: ["Montmartre", "Le Marais", "Champ de Mars"], sky: "#E6DCD6", fog: [40, 140], exposure: 1.05,
    sun: ["#FFE7C8", 2.5, [-20, 24, 14]], hemi: ["#EAF0FF", "#6B6457", 1.1], fill: ["#C8D6FF", .35],
    ground: "concrete", road: "cobble", walk: "paver", curb: "#E8E2D6", park: "#7FA25A", tree: "round", lamp: "paris", vehicle: "car",
    zones: { beg: { f: ["haussmann"], c: ["#F3EAD8", "#EFE3CC"], fl: [3, 5], roof: "mansard", rc: "#6E7E8C", ex: ["chimney"] }, int: { f: ["haussmann"], c: ["#F6EEDD", "#EDE1C8"], fl: [4, 6], roof: "mansard", rc: "#66788A", ex: ["chimney"] }, adv: { f: ["haussmann", "colonial"], c: ["#F4EBD8", "#FBF6EE"], fl: [4, 6], roof: "mansard", rc: "#5E7082", ex: ["chimney"] } },
    bg: ["#E8DFCE", "#DCD3C2", "#C9C2B6"], bgH: [2, 4.5] },
  tokyo: { seed: 23, districts: ["Asakusa", "Shibuya", "Shinjuku"], sky: "#EBDDE6", fog: [40, 140], exposure: 1.05,
    sun: ["#FFF0E6", 2.4, [-20, 26, 12]], hemi: ["#FFF0F4", "#5E5A66", 1.1], fill: ["#D6E0FF", .35],
    ground: "concrete", road: "asphalt", walk: "stone", curb: "#E8E4DC", park: "#8FB070", tree: "sakura", lamp: "tokyo", vehicle: "car", torii: true,
    zones: { beg: { f: ["wood"], c: ["#F3EBDD", "#E9DDCA"], fl: [1, 2], roof: "hip", rc: "#33363C", ex: ["lantern"] }, int: { f: ["glass", "wood"], c: ["#E4E8EE", "#F0EBE2", "#D6DCE4"], fl: [3, 6], roof: "flat", rc: "#B9BEC6", ex: ["sign"] }, adv: { f: ["glass"], c: ["#DDE3EA", "#C9D2DD", "#EEF1F5"], fl: [5, 10], roof: "flat", rc: "#AEB5BF", ex: ["sign", "tank"] } },
    bg: ["#D5D9E1", "#C6CCD6", "#E6E2DC"], bgH: [2, 8] },
  newyork: { seed: 31, districts: ["Brooklyn", "Midtown", "Lower Manhattan"], sky: "#2B2650", fog: [40, 150], exposure: 1.0, night: true,
    sun: ["#9FB2FF", 1.1, [-16, 26, 18]], hemi: ["#8E96D6", "#1E1A2E", .9], fill: ["#FFB27A", .35],
    ground: "concrete", road: "asphalt", walk: "concrete", curb: "#B7BBC2", park: "#4E7A44", tree: "round", lamp: "newyork", vehicle: "taxi",
    zones: { beg: { f: ["brick"], c: ["#B4644E", "#A7553F", "#C07A60"], fl: [3, 5], roof: "flat", rc: "#5B5F66", ex: ["tank", "fireescape"] }, int: { f: ["glass", "brick"], c: ["#C9D2DD", "#B7C0CC", "#D8B49A"], fl: [6, 11], roof: "flat", rc: "#6A6F78", ex: ["tank"] }, adv: { f: ["glass"], c: ["#BFC9D6", "#AAB6C6", "#D6DDE6"], fl: [9, 18], roof: "flat", rc: "#6A6F78", ex: ["spire"] } },
    bg: ["#3A4256", "#2F3648", "#465068"], bgH: [4, 14] },
  island: { seed: 41, districts: ["Lagoon", "Palm Grove", "Lighthouse Point"], sky: "#BFE9F5", fog: [45, 150], exposure: 1.08, water: true,
    sun: ["#FFF6E0", 2.6, [-20, 28, 14]], hemi: ["#E8FBFF", "#5E8A7A", 1.15], fill: ["#BFEFFF", .4],
    ground: "sand", road: "plank", walk: "sand", curb: "#E7D3A4", park: "#7FB36A", tree: "palm", lamp: "island", vehicle: "buggy",
    zones: { beg: { f: ["beach"], c: ["#FFE9E2", "#E5F6F2", "#FFF3D6"], fl: [1, 2], roof: "hip", rc: "#E07A5F", ex: [] }, int: { f: ["beach"], c: ["#E3F2FF", "#FFF0E6", "#EAFBF3"], fl: [1, 2], roof: "hip", rc: "#2F8F9D", ex: [] }, adv: { f: ["beach", "colonial"], c: ["#FFFFFF", "#F3F7FA"], fl: [2, 3], roof: "hip", rc: "#3B7EA1", ex: [] } },
    bg: [], bgH: [1, 2] },
  enchanted: { seed: 53, districts: ["Courtyard", "Grand Library", "Crystal Tower"], sky: "#2A2160", fog: [36, 130], exposure: 1.0, night: true,
    sun: ["#B9A8FF", 1.2, [-18, 26, 16]], hemi: ["#B9AEFF", "#1A1533", .95], fill: ["#7FE7FF", .5],
    ground: "concrete", road: "magic", walk: "stone", curb: "#9C93C8", park: "#3E6A4E", tree: "dark", lamp: "enchanted", vehicle: null,
    zones: { beg: { f: ["stone"], c: ["#B8B6C8", "#A9A6BE"], fl: [2, 3], roof: "cone", rc: "#3B2F7A", ex: [] }, int: { f: ["stone"], c: ["#C2C0D2", "#AEACC4"], fl: [3, 4], roof: "cone", rc: "#2F2766", ex: [] }, adv: { f: ["stone"], c: ["#9F9CB8", "#B4B1C8"], fl: [3, 5], roof: "cone", rc: "#45348F", ex: [] } },
    bg: ["#3A3566", "#2E2A55"], bgH: [2, 6] }
};
const ROUTE = {
  beg: [[-17.3, 10.2], [-13.4, 10.8], [-10, 8.6], [-11.8, 5.4], [-15, 3.4], [-12.4, .6], [-7.6, 1.2]],
  int: [[-4.4, 3], [-.4, 4.4], [3, 2.2], [1.4, -.9], [-2, -2.9], [1.8, -4.6], [5.6, -3.4]],
  adv: [[9, -1.4], [12.6, .6], [16, -1.4], [14.2, -4.2], [10.6, -5.1], [11.6, -7.1], [13.5, -7.5]]
};
const SLOTS = { A: [-11, -10.5, 6.4], B: [13.5, -11.8, 6.8], C: [-19.6, 9.9, 3.2], D: [-1.8, -8, 3.6], E: [-6.4, 6.6, 3.0] };
const STREETS = [[[-40, 13.9], [40, 13.9]], [[7.3, 18], [7.3, -24]], [[-40, -17], [40, -17]]];

function journey(el, opts) {
  const course = opts.course; const CC = new THREE.Color(COURSE_COL[course]);
  let items = opts.items;
  const LOWQ = matchMedia("(max-width: 760px)").matches || (navigator.hardwareConcurrency || 8) <= 4;
  const renderer = makeRenderer(el); renderer.domElement.setAttribute("aria-label", "3D learning city. Use the step list for keyboard navigation.");
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  el.insertBefore(renderer.domElement, el.firstChild);
  const scene = new THREE.Scene();
  const hemi = new THREE.HemisphereLight("#FFE4C4", "#8B6A4C", 1); scene.add(hemi);
  const sun = new THREE.DirectionalLight("#FFC98E", 2.6); sun.castShadow = true; sun.shadow.mapSize.set(LOWQ ? 1024 : 2048, LOWQ ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 24, bottom: -24, near: 1, far: 140 }); sun.shadow.camera.updateProjectionMatrix(); sun.shadow.bias = -.0004; sun.shadow.normalBias = .03; scene.add(sun, sun.target);
  const fill = new THREE.DirectionalLight("#B9C8F0", .35); fill.position.set(18, 10, -14); scene.add(fill);
  const camera = new THREE.PerspectiveCamera(34, 1, .5, 400);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = .08; controls.minDistance = 3.5; controls.maxDistance = 90; // closer zoom allowed
  controls.minPolarAngle = .3; controls.maxPolarAngle = 1.25; controls.rotateSpeed = .6; controls.zoomSpeed = 1.8; controls.screenSpacePanning = false;
  const world = new THREE.Group(); scene.add(world);
  const levels = ["beg", "int", "adv"];

  /* ---------- the learning road ---------- */
  const ctrl = [...ROUTE.beg, ...ROUTE.int, ...ROUTE.adv].map(([x, z]) => new THREE.Vector3(x, 0, z));
  const curve = new THREE.CatmullRomCurve3(ctrl, false, "centripetal", .5);
  const DIV = 3000; const lens = curve.getLengths(DIV); const total = lens[DIV];
  const fracCtrl = k => lens[Math.round(k / (ctrl.length - 1) * DIV)] / total;
  const segIdx = { beg: [0, 6], int: [7, 13], adv: [14, 20] };
  const uAt = [];
  levels.forEach(l => { const idx = items.map((x, i) => [x, i]).filter(([x]) => x.lvl === l).map(([, i]) => i); const a = fracCtrl(segIdx[l][0]), b = fracCtrl(segIdx[l][1]); const pad = (b - a) * .06;
    idx.forEach((i, k) => uAt[i] = idx.length === 1 ? (a + b) / 2 : a + pad + (b - a - 2 * pad) * k / (idx.length - 1)); });
  const pos = uAt.map(u => curve.getPointAt(u));
  const fracAt = i => uAt[i];
  const NS = 700; const samp = []; for (let i = 0; i <= NS; i++) { const u = i / NS, p = curve.getPointAt(u); samp.push([p.x, p.z, u]); }
  const lvlB = [(fracCtrl(6) + fracCtrl(7)) / 2, (fracCtrl(13) + fracCtrl(14)) / 2];
  const lvlOfU = u => u < lvlB[0] ? "beg" : u < lvlB[1] ? "int" : "adv";
  function nearRoad(x, z) { let d = 1e9, u = 0; for (const s of samp) { const dd = (s[0] - x) ** 2 + (s[1] - z) ** 2; if (dd < d) { d = dd; u = s[2]; } } return { d: Math.sqrt(d), u }; }
  function nearStreet(x, z) { let d = 1e9; STREETS.forEach(([[ax, az], [bx, bz]]) => { const vx = bx - ax, vz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz))); d = Math.min(d, Math.hypot(ax + vx * t - x, az + vz * t - z)); }); return d; }

  /* ---------- progress lane (grows along the road) ---------- */
  function ribbonGeo(width, offset = 0, y = .05, N = 520) {
    const P = [], UV = [], ID = []; let acc = 0, prev = null;
    for (let i = 0; i <= N; i++) { const u = i / N, p = curve.getPointAt(u), tg = curve.getTangentAt(u); const side = new THREE.Vector3().crossVectors(tg, UPV).normalize();
      if (prev) acc += p.distanceTo(prev); prev = p; const c = p.clone().addScaledVector(side, offset); const s = side.clone().multiplyScalar(width / 2);
      P.push(c.x - s.x, y, c.z - s.z, c.x + s.x, y, c.z + s.z); UV.push(acc / 2, 0, acc / 2, 1); if (i < N) { const a = i * 2; ID.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(ID); g.computeVertexNormals(); if (g.attributes.normal.getY(0) < 0) { const ix = g.index.array; for (let k = 0; k < ix.length; k += 3) { const t = ix[k + 1]; ix[k + 1] = ix[k + 2]; ix[k + 2] = t; } g.computeVertexNormals(); } return g; }
  const laneGeo = ribbonGeo(.55, 0, .085, 520);
  const lane = new THREE.Mesh(laneGeo, new THREE.MeshStandardMaterial({ color: CC, emissive: CC, emissiveIntensity: .55, roughness: .4, polygonOffset: true, polygonOffsetFactor: -4 })); lane.receiveShadow = true; world.add(lane);
  let shownFrac = 0, targetFrac = 0; const setFrac = f => laneGeo.setDrawRange(0, Math.round(f * 520) * 6);
  const curIdx = () => items.findIndex(x => x.st === "n");
  const doneFrac = () => { const c = curIdx(); if (c < 0) return items.every(x => x.st === "d") ? 1 : 0; return fracAt(c); };
  targetFrac = doneFrac(); shownFrac = REDUCED ? targetFrac : 0; setFrac(shownFrac);

  /* ---------- milestones (checkpoints on the road) ---------- */
  const nodes = [];
  const MAT = {
    d: () => new THREE.MeshPhysicalMaterial({ color: CC, roughness: .35, clearcoat: .6, emissive: CC, emissiveIntensity: .15 }),
    n: () => new THREE.MeshPhysicalMaterial({ color: "#E8AE2E", roughness: .3, clearcoat: .8, emissive: "#E8AE2E", emissiveIntensity: .3 }),
    o: () => new THREE.MeshPhysicalMaterial({ color: "#FFFFFF", roughness: .4, clearcoat: .5 }),
    l: () => new THREE.MeshStandardMaterial({ color: "#B9B4A8", roughness: .9, transparent: true, opacity: .8 })
  };
  const lockGeo = { body: new RoundedBoxGeometry(.34, .28, .16, 2, .05), shackle: new THREE.TorusGeometry(.11, .035, 8, 16, Math.PI) };
  const checkTex = (() => { const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d"); x.fillStyle = COURSE_COL[course]; x.beginPath(); x.arc(32, 32, 28, 0, 7); x.fill(); x.strokeStyle = "#fff"; x.lineWidth = 7; x.lineCap = "round"; x.lineJoin = "round"; x.beginPath(); x.moveTo(19, 33); x.lineTo(28, 42); x.lineTo(45, 23); x.stroke(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  // a pin drawn on top of everything, so every checkpoint stays visible behind buildings or trees
  const pinTex = (fill, ring, dot) => { const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d"); x.fillStyle = "rgba(15,26,27,.35)"; x.beginPath(); x.arc(32, 34, 28, 0, 7); x.fill(); x.fillStyle = fill; x.beginPath(); x.arc(32, 32, 26, 0, 7); x.fill(); x.lineWidth = 5; x.strokeStyle = ring; x.stroke(); if (dot) { x.fillStyle = dot; x.beginPath(); x.arc(32, 32, 9, 0, 7); x.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const PIN = { d: checkTex, n: pinTex("#E8AE2E", "#FFFFFF", "#FFFFFF"), o: pinTex("#FFFFFF", COURSE_COL[course], null), l: pinTex("#B9B4A8", "#FFFFFF", null) };
  function nodeGeo(kind) { if (kind === "lesson") return new THREE.CylinderGeometry(.5, .55, .22, 32); if (kind === "practice") return new THREE.CylinderGeometry(.56, .6, .3, 6); if (kind === "sim") return new RoundedBoxGeometry(1.15, .42, 1.15, 3, .12); return new THREE.CylinderGeometry(.68, .78, .5, 8); }
  function simProp(c) { const g = new THREE.Group(); const col = COURSE_COL[c]; const m = (color) => new THREE.MeshStandardMaterial({ color, roughness: .5 });
    if (c === "excel") [.3, .5, .75].forEach((hh, i) => { const b = new THREE.Mesh(new THREE.BoxGeometry(.2, hh, .2), m(i === 2 ? col : "#9ED7B3")); b.position.set(-.27 + i * .27, hh / 2, 0); g.add(b); });
    if (c === "social") { const ph = new THREE.Mesh(new RoundedBoxGeometry(.46, .8, .07, 2, .05), m("#1C1C1C")); ph.position.y = .46; const sc = new THREE.Mesh(new THREE.PlaneGeometry(.38, .66), new THREE.MeshBasicMaterial({ color: "#FFFFFF" })); sc.position.set(0, .46, .04); g.add(ph, sc); const lp = logoPlane("instagram", .3); if (lp) { lp.position.set(0, .52, .045); g.add(lp); } const lf = logoPlane("facebook", .14); if (lf) { lf.position.set(0, .26, .045); g.add(lf); } }
    if (c === "design") { if (logoTex("canva")) { const md = medallion("canva", .32); md.position.y = .5; g.add(md); g.userData.spin = md; } else { const a = new THREE.Mesh(new THREE.TorusGeometry(.18, .07, 12, 24), m(col)); a.position.set(-.17, .38, 0); const b = new THREE.Mesh(new THREE.ConeGeometry(.17, .34, 24), m("#E8AE2E")); b.position.set(.2, .25, 0); g.add(a, b); g.userData.spin = a; } }
    if (c === "free") { const base = new THREE.Mesh(new RoundedBoxGeometry(.66, .05, .45, 2, .02), m("#2A2F33")); base.position.y = .03; const scr = new THREE.Mesh(new RoundedBoxGeometry(.66, .42, .04, 2, .02), m("#2A2F33")); scr.position.set(0, .26, -.22); scr.rotation.x = -.25; const disp = new THREE.Mesh(new THREE.PlaneGeometry(.58, .34), new THREE.MeshBasicMaterial({ color: col })); disp.position.set(0, .26, -.198); disp.rotation.x = -.25; g.add(base, scr, disp); const lp = logoPlane("upwork", .26); if (lp) { lp.position.set(-.13, .27, -.19); lp.rotation.x = -.25; g.add(lp); } const lf = logoPlane("fiverr", .22); if (lf) { lf.position.set(.15, .27, -.19); lf.rotation.x = -.25; g.add(lf); } }
    g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return g; }
  function makeNode(it, i) {
    const g = new THREE.Group(); g.position.copy(pos[i]); g.position.y = .07; g.userData.base = 1.35; g.rotation.y = Math.atan2(curve.getTangentAt(uAt[i]).x, curve.getTangentAt(uAt[i]).z); world.add(g);
    const geo = nodeGeo(it.kind); geo.computeBoundingBox(); const hgt = geo.boundingBox.max.y - geo.boundingBox.min.y;
    const mesh = new THREE.Mesh(geo, MAT[it.st]()); mesh.position.y = hgt / 2; mesh.userData.idx = i; mesh.castShadow = true; mesh.receiveShadow = true; g.add(mesh);
    let crown = null;
    if (it.kind === "sim") crown = simProp(course);
    if (it.kind === "project") { crown = new THREE.Group(); const star = new THREE.Mesh(new THREE.OctahedronGeometry(.32, 0), new THREE.MeshPhysicalMaterial({ color: "#E8AE2E", metalness: .4, roughness: .25, emissive: "#E8AE2E", emissiveIntensity: .3 })); star.scale.set(1, 1.4, .5); star.position.y = .5; star.castShadow = true; crown.add(star);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, 1.3), new THREE.MeshStandardMaterial({ color: "#5C6B70" })); pole.position.set(.5, .65, 0); crown.add(pole);
      const flag = new THREE.Mesh(new THREE.PlaneGeometry(.46, .28), new THREE.MeshStandardMaterial({ color: CC, side: THREE.DoubleSide })); flag.position.set(.74, 1.12, 0); crown.add(flag); crown.userData.spin = star; }
    if (crown) { crown.position.y = hgt; g.add(crown); }
    const lock = new THREE.Group(); const lb = new THREE.Mesh(lockGeo.body, new THREE.MeshStandardMaterial({ color: "#7A8587", roughness: .6 })); const ls = new THREE.Mesh(lockGeo.shackle, lb.material); ls.position.y = .14; lock.add(lb, ls);
    lock.position.y = hgt + (crown ? .95 : .42); lock.visible = it.st === "l"; g.add(lock);
    const halo = new THREE.Mesh(new THREE.RingGeometry(.78, .92, 48), new THREE.MeshBasicMaterial({ color: "#E8AE2E", transparent: true, opacity: .6, side: THREE.DoubleSide, depthWrite: false })); halo.rotation.x = -Math.PI / 2; halo.position.y = .02; halo.visible = it.st === "n"; g.add(halo);
    const selR = new THREE.Mesh(new THREE.RingGeometry(.98, 1.08, 48), new THREE.MeshBasicMaterial({ color: "#0F1A1B", transparent: true, opacity: .85, side: THREE.DoubleSide, depthWrite: false })); selR.rotation.x = -Math.PI / 2; selR.position.y = .03; selR.visible = false; g.add(selR);
    const tick = new THREE.Sprite(new THREE.SpriteMaterial({ map: PIN[it.st] || PIN.o, depthWrite: false, depthTest: false })); tick.renderOrder = 20; tick.scale.setScalar(.62); tick.position.y = hgt + (crown ? 1.25 : .7); tick.visible = true; g.add(tick);
    nodes[i] = { g, mesh, crown, lock, halo, selR, tick, hgt, hover: 0, pop: 0 };
  }
  items.forEach(makeNode);

  /* ---------- mini Sathi on the pavement ---------- */
  const S = buildSathi(); const carrier = new THREE.Group(); carrier.add(S.root); carrier.scale.setScalar(.78); world.add(carrier); buildAccessories(S, course, { compact: true }); const SA = sathiAnimator(S);
  S.root.traverse(o => { if (o.isMesh) o.castShadow = true; }); S.shadow.visible = false;
  const sathiSpot = i => { const tg = curve.getTangentAt(uAt[i]); const side = new THREE.Vector3().crossVectors(tg, UPV).normalize(); return pos[i].clone().addScaledVector(side, 1.15).setY(.67); };
  let walk = null, roadWalk = null, carrierI = -1, idleAt = performance.now() / 1000 + 6; { const c = curIdx(); carrierI = c >= 0 ? c : items.length - 1; carrier.position.copy(sathiSpot(carrierI)); }
  const spotAtU = u => { const tg = curve.getTangentAt(u); const side = new THREE.Vector3().crossVectors(tg, UPV).normalize(); return curve.getPointAt(u).addScaledVector(side, 1.15).setY(.67); };
  // Sathi only moves when real progress moves (update() below); choosing a step moves the camera.

  /* ---------- zone labels (pill with state icon) ---------- */
  const labelEls = levels.map(l => { const d = document.createElement("div"); d.className = "j-label city"; opts.labels.appendChild(d);
    const idx = items.map((x, i) => [x, i]).filter(([x]) => x.lvl === l).map(([, i]) => i); const c = new THREE.Vector3(); idx.forEach(i => c.add(pos[i])); c.divideScalar(Math.max(1, idx.length)); c.y = 3.2;
    return { l, d, v: c, idx }; });
  const ICON = { done: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 5 5 9-10"/></svg>', lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>', now: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="5" fill="currentColor"/></svg>' };
  function drawLabels(districts) { labelEls.forEach((L, i) => { const st = L.idx.every(j => items[j].st === "d") ? "done" : L.idx.every(j => items[j].st === "l") ? "lock" : "now";
    L.d.dataset.state = st; L.d.innerHTML = `<i>${ICON[st]}</i><span>${opts.levelNames[L.l]}${districts ? " · " + districts[i] : ""}</span>`; }); }

  /* ---------- camera ---------- */
  const fitDist = () => { const asp = camera.aspect; const needW = 42, needH = 24; const f = camera.fov * Math.PI / 180; return Math.max(needH / 2 / Math.tan(f / 2), needW / 2 / (Math.tan(f / 2) * asp)) * .9; };
  const home = () => { const d = fitDist(); return { pos: new THREE.Vector3(-d * .14, d * .66, d * .7), target: new THREE.Vector3(0, 0, -1.6) }; }; // a higher view so the whole road shows
  let fly = null;
  const flyTo = (p2, t2, dur = 1.1) => { fly = { p0: camera.position.clone(), t0: controls.target.clone(), p1: p2, t1: t2, s: performance.now() / 1000, d: REDUCED ? .01 : dur }; };
  const focusNode = (i) => { const p = pos[i]; const D = Math.min(camera.aspect < 1 ? 44 : 28, Math.max(18, fitDist() * (camera.aspect < 1 ? .6 : .6))); const hz = camera.position.clone().sub(controls.target).setY(0).normalize(); const el = .98; const off = hz.multiplyScalar(Math.cos(el) * D).add(new THREE.Vector3(0, Math.sin(el) * D, 0)); flyTo(p.clone().add(off), p.clone()); };
  const size = () => { const w = el.clientWidth, hh = el.clientHeight; renderer.setSize(w, hh, false); camera.aspect = w / hh; camera.updateProjectionMatrix(); controls.maxDistance = fitDist() * 1.7; };
  size(); { const H = home(); camera.position.copy(H.pos); controls.target.copy(H.target); controls.update(); }
  const ro = new ResizeObserver(size); ro.observe(el);
  const V = opts.view; // a saved camera view (coming back from a lesson): restore it, no intro flight
  if (V) { camera.position.set(V.p[0], V.p[1], V.p[2]); controls.target.set(V.t[0], V.t[1], V.t[2]); controls.update(); }
  else if (!REDUCED) { const H = home(); camera.position.copy(H.pos.clone().multiplyScalar(1.4).add(new THREE.Vector3(-10, 10, 0))); flyTo(H.pos, H.target, 1.8); }

  /* ---------- picking ---------- */
  const ray = new THREE.Raycaster(); const ptr = new THREE.Vector2(); let hovered = -1, selected = opts.selected ?? -1, downAt = null;
  const pick = (e) => { const r = renderer.domElement.getBoundingClientRect(); ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ptr, camera); const hit = ray.intersectObjects(nodes.map(n => n.mesh), false)[0]; return hit ? hit.object.userData.idx : -1; };
  const onMove = e => { if (e.buttons) return; const i = pick(e); if (i !== hovered) { hovered = i; renderer.domElement.style.cursor = i >= 0 ? "pointer" : "grab"; }
    const tip = opts.tip; if (i >= 0) { const it = items[i]; tip.textContent = `${it.title} · ${opts.kindNames[it.kind]}${it.st === "l" ? " · locked" : ""}`; const r = el.getBoundingClientRect(); tip.style.left = (e.clientX - r.left) + "px"; tip.style.top = (e.clientY - r.top) + "px"; tip.classList.add("show"); } else tip.classList.remove("show"); };
  const onDown = e => { downAt = [e.clientX, e.clientY]; };
  const onUp = e => { if (!downAt) return; const moved = Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]); downAt = null; if (moved > 6) return; const i = pick(e); if (i >= 0) { if (i === selected) { opts.onSelect(i, true); return; } setSelected(i); focusNode(i); opts.onSelect(i, false); idleAt = performance.now() / 1000 + 10; SA.react(items[i].st === "l" ? "think" : "wave"); } };
  const onLeave = () => { hovered = -1; opts.tip.classList.remove("show"); };
  renderer.domElement.addEventListener("pointermove", onMove); renderer.domElement.addEventListener("pointerdown", onDown); renderer.domElement.addEventListener("pointerup", onUp); renderer.domElement.addEventListener("pointerleave", onLeave);
  function setSelected(i) { selected = i; nodes.forEach((n, j) => n.selR.visible = j === i); }
  setSelected(selected);
  function restyle(i) { const n = nodes[i], it = items[i]; n.mesh.material.dispose(); n.mesh.material = MAT[it.st](); n.halo.visible = it.st === "n"; n.tick.material.map = PIN[it.st] || PIN.o; n.tick.material.needsUpdate = true; if (it.st !== "l" && n.lock.visible) n.lock.userData.fly = 0; }
  let parts = [];
  function burstAt(i) { const cols = [COURSE_COL[course], "#E8AE2E", "#FFFFFF"]; const n = nodes[i];
    for (let k = 0; k < 26; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(.12, .12, .03), new THREE.MeshBasicMaterial({ color: cols[k % 3], transparent: true })); m.position.copy(n.g.position).add(new THREE.Vector3(0, n.hgt + .2, 0)); const a = Math.random() * Math.PI * 2, sp = 2 + Math.random() * 2.5; m.userData.v = new THREE.Vector3(Math.cos(a) * sp, 4 + Math.random() * 3, Math.sin(a) * sp); m.userData.life = 0; world.add(m); parts.push(m); }
    const wave = new THREE.Mesh(new THREE.RingGeometry(.9, 1.05, 48), new THREE.MeshBasicMaterial({ color: COURSE_COL[course], transparent: true, side: THREE.DoubleSide, depthWrite: false })); wave.rotation.x = -Math.PI / 2; wave.position.copy(n.g.position).setY(.12); wave.userData.life = 0; wave.userData.wave = true; world.add(wave); parts.push(wave); }

  /* =======================================================
     CITY GENERATOR
     ======================================================= */
  const cityG = new THREE.Group(); world.add(cityG);
  let cityTickers = [], marker = null, curWorld = "lahore", ST = CITY.lahore;
  const matCache = new Map();
  const M = (key, make) => { if (!matCache.has(key)) matCache.set(key, make()); return matCache.get(key); };
  const std = (color, o = {}) => M("s" + color + JSON.stringify(o), () => new THREE.MeshStandardMaterial({ color, roughness: .8, ...o }));
  const glow = (color, k = 1) => M("g" + color + k, () => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: k, roughness: .4 }));
  const facadeMat = (kind, color, lit) => M("f" + kind + color + (lit || ""), () => new THREE.MeshStandardMaterial({ color, map: facade(kind), roughness: .85, ...(lit ? { emissive: "#FFFFFF", emissiveMap: litMap(kind, lit), emissiveIntensity: .9 } : {}) }));
  function wallGeo(w, h, d, uw = .8, uh = .78) { const g = new THREE.BoxGeometry(w, h, d); const uv = g.attributes.uv; const sz = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let f = 0; f < 6; f++) { const [a, b] = sz[f]; for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * Math.max(1, Math.round(a / uw)), uv.getY(i) * Math.max(1, Math.round(b / uh))); } } return g; }
  const add = (parent, geo, mat, x, y, z, ry = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.y = ry; parent.add(m); return m; };
  function beam(a, b, t, mat, parent) { const d = b.clone().sub(a); const m = new THREE.Mesh(new THREE.BoxGeometry(t, d.length(), t), mat); m.position.copy(a).add(b).multiplyScalar(.5); m.quaternion.setFromUnitVectors(UPV, d.normalize()); parent.add(m); return m; }
  function onion(r, h, mat, parent, x, y, z) { const P = [[0, h], [r * .1, h * .96], [r * .5, h * .8], [r * .95, h * .55], [r, h * .38], [r * .9, h * .18], [r * .72, 0]].map(([a, b]) => new THREE.Vector2(a, b)); const m = new THREE.Mesh(new THREE.LatheGeometry(P, 28), mat); m.position.set(x, y, z); parent.add(m); const f = new THREE.Mesh(new THREE.ConeGeometry(r * .07, r * .45, 8), std("#C9A23A", { metalness: .6, roughness: .3 })); f.position.set(x, y + h + r * .2, z); parent.add(f); return m; }
  function chhatri(parent, x, y, z, s, col, dome) { const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); parent.add(g); add(g, new THREE.BoxGeometry(1, .08, 1), std(col), 0, .04, 0);
    [[-.38, -.38], [.38, -.38], [.38, .38], [-.38, .38]].forEach(([a, b]) => add(g, new THREE.CylinderGeometry(.05, .05, .6, 6), std(col), a, .38, b)); add(g, new THREE.BoxGeometry(1.06, .08, 1.06), std(col), 0, .7, 0); onion(.42, .5, std(dome), g, 0, .74, 0); return g; }
  // keep trees off the road edge and away from checkpoints so markers and mini Sathi stay visible
  const nearCheckpoint = (x, z, r) => pos.some(p => Math.hypot(p.x - x, p.z - z) < r);
  function tree(parent, x, z, s, kind, rng) {
    { const wx = x + parent.position.x, wz = z + parent.position.z; if (nearCheckpoint(wx, wz, 3.6) || nearRoad(wx, wz).d < 2.6) return; }
    const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); g.rotation.y = rng() * 6; parent.add(g);
    if (kind === "palm") { let px = 0, py = 0; const lean = .25 + rng() * .2; for (let i = 0; i < 7; i++) { px += lean * i * .03; add(g, new THREE.CylinderGeometry(.09 - i * .005, .11 - i * .005, .42, 7), std("#8A6A45"), px, py + .21, 0).rotation.z = -lean * i * .06; py += .4; }
      for (let i = 0; i < 7; i++) { const lf = add(g, new THREE.SphereGeometry(1, 8, 5), std("#3F9A4C", { flatShading: true }), px + Math.cos(i * .9) * .62, py - .12, Math.sin(i * .9) * .62); lf.scale.set(.85, .05, .24); lf.rotation.y = -i * .9; lf.rotation.z = -.35; } return g; }
    const trunk = kind === "sakura" ? "#5A4034" : kind === "dark" ? "#3A3048" : "#6E5238";
    const leaves = { round: ["#6E9B4A", "#5E8C3E", "#7FA857", "#4F7E3A"], sakura: ["#F7B6C8", "#F29BB5", "#FBD3DE"], dark: ["#2F5A48", "#3C4F7A", "#2A4A3E"] }[kind] || ["#6E9B4A"];
    add(g, new THREE.CylinderGeometry(.07, .11, .8, 7), std(trunk), 0, .4, 0);
    const n = 4 + Math.floor(rng() * 3); for (let i = 0; i < n; i++) { const r = .32 + rng() * .25; const geo = new THREE.IcosahedronGeometry(r, 1); const p = geo.attributes.position; for (let k = 0; k < p.count; k++) p.setXYZ(k, p.getX(k) * (1 + (rng() - .5) * .25), p.getY(k) * (1 + (rng() - .5) * .25), p.getZ(k) * (1 + (rng() - .5) * .25)); geo.computeVertexNormals();
      add(g, geo, std(leaves[i % leaves.length], { flatShading: true, roughness: .9 }), (rng() - .5) * .6, .95 + rng() * .45, (rng() - .5) * .6); }
    return g; }
  function lamp(parent, x, z, kind) { const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g); const pole = std(kind === "lahore" ? "#2B2520" : kind === "enchanted" ? "#2A2440" : "#1F2326", { metalness: .5, roughness: .4 });
    add(g, new THREE.CylinderGeometry(.03, .05, 1.35, 8), pole, 0, .68, 0); add(g, new THREE.CylinderGeometry(.07, .07, .06, 8), pole, 0, .1, 0);
    const lc = kind === "enchanted" ? "#9FE7FF" : "#FFD98A"; add(g, new THREE.CylinderGeometry(.05, .1, .2, 6), glow(lc, ST.night ? 2.2 : 1.1), 0, 1.45, 0); add(g, new THREE.ConeGeometry(.12, .1, 6), pole, 0, 1.6, 0); return g; }
  function vehicle(kind) { const g = new THREE.Group(); const body = kind === "rickshaw" ? "#2E8B57" : kind === "taxi" ? "#F2C230" : kind === "buggy" ? "#FFFFFF" : ["#C8402F", "#2F4F8F", "#E9E4DA", "#4A4A4A"][Math.floor(Math.random() * 4)];
    if (kind === "rickshaw") { add(g, new RoundedBoxGeometry(.75, .36, .46, 2, .06), new THREE.MeshPhysicalMaterial({ color: body, roughness: .4, clearcoat: .6 }), 0, .3, 0); add(g, new RoundedBoxGeometry(.62, .08, .5, 2, .03), std("#1C1C1C"), .05, .66, 0); add(g, new RoundedBoxGeometry(.24, .3, .42, 2, .05), new THREE.MeshPhysicalMaterial({ color: "#F2C230", roughness: .4, clearcoat: .6 }), -.35, .28, 0);
      [[-.35, 0], [.25, .21], [.25, -.21]].forEach(([a, b]) => add(g, new THREE.CylinderGeometry(.1, .1, .06, 12), std("#222"), a, .1, b).rotation.x = Math.PI / 2); }
    else { add(g, new RoundedBoxGeometry(.95, .26, .48, 2, .07), new THREE.MeshPhysicalMaterial({ color: body, roughness: .35, clearcoat: .8 }), 0, .22, 0); add(g, new RoundedBoxGeometry(.52, .22, .44, 2, .07), new THREE.MeshPhysicalMaterial({ color: kind === "buggy" ? "#2F8F9D" : "#2A3440", roughness: .1, clearcoat: 1 }), -.04, .44, 0);
      if (kind === "taxi") add(g, new THREE.BoxGeometry(.16, .06, .1), glow("#FFF6D0", .9), -.04, .58, 0);
      [[-.3, .23], [.3, .23], [-.3, -.23], [.3, -.23]].forEach(([a, b]) => add(g, new THREE.CylinderGeometry(.1, .1, .06, 12), std("#1A1A1A"), a, .1, b).rotation.x = Math.PI / 2); }
    g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return g; }
  /* merge all static meshes by material: a few dozen draw calls for the whole city */
  function mergeInto(src, dst, shadows = true) { src.updateMatrixWorld(true); const buckets = new Map();
    src.traverse(o => { if (!o.isMesh) return; let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); g.applyMatrix4(o.matrixWorld);
      Object.keys(g.attributes).forEach(k => { if (!["position", "normal", "uv"].includes(k)) g.deleteAttribute(k); });
      if (!g.attributes.uv) g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
      if (!g.attributes.normal) g.computeVertexNormals();
      const k = o.material.uuid; if (!buckets.has(k)) buckets.set(k, { m: o.material, gs: [] }); buckets.get(k).gs.push(g); });
    buckets.forEach(({ m, gs }) => { const merged = mergeGeometries(gs, false); gs.forEach(g => g.dispose()); if (!merged) return; const mesh = new THREE.Mesh(merged, m); mesh.castShadow = shadows && !m.transparent; mesh.receiveShadow = true; dst.add(mesh); });
    src.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); }

  function building(parent, x, z, ang, w, d, floors, Z, rng, zoneKey) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ang; parent.add(g);
    const fk = Z.f[Math.floor(rng() * Z.f.length)], col = Z.c[Math.floor(rng() * Z.c.length)];
    const fh = .78, H = floors * fh; const lit = ST.night ? (1 + Math.floor(rng() * 6)) : 0;
    add(g, wallGeo(w, H, d), facadeMat(fk, col, lit), 0, H / 2, 0);
    const rc = Z.rc;
    if (Z.roof === "flat") { add(g, new THREE.BoxGeometry(w + .06, .08, d + .06), std(rc), 0, H + .04, 0);
      const pr = std(col); [[0, d / 2], [0, -d / 2]].forEach(([a, b]) => add(g, new THREE.BoxGeometry(w + .06, .22, .06), pr, a, H + .15, b)); [[w / 2, 0], [-w / 2, 0]].forEach(([a, b]) => add(g, new THREE.BoxGeometry(.06, .22, d), pr, a, H + .15, b)); }
    if (Z.roof === "mansard") { const r = new THREE.Mesh(new THREE.CylinderGeometry(.52, Math.SQRT1_2, .7, 4), std(rc, { roughness: .5, metalness: .25 })); r.rotation.y = Math.PI / 4; r.scale.set(w * 1.02, 1, d * 1.02); r.position.y = H + .35; g.add(r);
      for (let i = 0; i < Math.max(1, Math.round(w / .8)); i++) add(g, new THREE.BoxGeometry(.18, .22, .14), std("#F3EAD8"), -w / 2 + .4 + i * .8, H + .3, d / 2 - .1); }
    if (Z.roof === "hip") { const r = new THREE.Mesh(new THREE.CylinderGeometry(.04, Math.SQRT1_2 * 1.15, .55, 4), std(rc, { roughness: .6 })); r.rotation.y = Math.PI / 4; r.scale.set(w, 1, d); r.position.y = H + .275; g.add(r); }
    if (Z.roof === "cone") { add(g, new THREE.BoxGeometry(w + .04, .06, d + .04), std("#4A4466"), 0, H + .03, 0); const tc = new THREE.Mesh(new THREE.ConeGeometry(Math.min(w, d) * .34, 1.1, 10), std(rc, { roughness: .5 })); tc.position.set(w * .25, H + .55, -d * .2); g.add(tc); const tw = new THREE.Mesh(new THREE.CylinderGeometry(Math.min(w, d) * .25, Math.min(w, d) * .25, .5, 10), facadeMat("stone", col, lit)); tw.position.set(w * .25, H + .05, -d * .2); g.add(tw); tc.position.y = H + .85; }
    const ex = Z.ex || [];
    if (ex.includes("awning") && floors <= 3 && rng() < .7) { const a = add(g, new THREE.BoxGeometry(w * .8, .04, .5), M("awn", () => new THREE.MeshStandardMaterial({ map: paveTex("awning"), roughness: .8 })), 0, .82, d / 2 + .22); a.rotation.x = .35; }
    if (ex.includes("chhatri") && rng() < .35) chhatri(g, (rng() - .5) * (w - .6), H + .02, (rng() - .5) * (d - .6), .5, col, "#F7F3EA");
    if (ex.includes("cupola") && rng() < .5) { add(g, new THREE.CylinderGeometry(.28, .28, .3, 12), std(col), w / 2 - .35, H + .15, d / 2 - .35); onion(.3, .4, std("#F7F3EA"), g, w / 2 - .35, H + .3, d / 2 - .35); }
    if (ex.includes("tank") && rng() < .35) { add(g, new THREE.CylinderGeometry(.16, .16, .3, 10), std(ST.night ? "#5A4A3A" : "#2B2B2B"), (rng() - .5) * (w - .4), H + .25, (rng() - .5) * (d - .4)); }
    if (ex.includes("chimney")) for (let i = 0; i < 2; i++) add(g, new THREE.BoxGeometry(.14, .36, .3), std("#C9B8A0"), (i ? 1 : -1) * w * .3, H + .62, 0);
    if (ex.includes("spire") && floors >= 14) { add(g, new THREE.BoxGeometry(w * .6, .9, d * .6), facadeMat(fk, col, lit), 0, H + .45, 0); add(g, new THREE.CylinderGeometry(.02, .08, 1.6, 8), std("#C8CCD2", { metalness: .7, roughness: .2 }), 0, H + 1.7, 0); }
    if (ex.includes("sign") && rng() < .5) add(g, new THREE.BoxGeometry(.08, .9, .3), glow(["#EE6346", "#3461E6", "#E8AE2E", "#7653EE"][Math.floor(rng() * 4)], .8), w / 2 + .05, H * .6, d * .2);
    if (ex.includes("lantern") && rng() < .6) add(g, new THREE.SphereGeometry(.09, 10, 8), glow("#E2452E", .7), w * .3, .9, d / 2 + .1);
    if (ex.includes("fireescape") && rng() < .6) for (let f = 1; f < floors; f++) add(g, new THREE.BoxGeometry(w * .5, .03, .22), std("#2A2A2A"), 0, f * fh, d / 2 + .1);
    if (ex.includes("bougain") && rng() < .3) for (let k = 0; k < 4; k++) add(g, new THREE.IcosahedronGeometry(.16 + rng() * .1, 0), std(["#D7378F", "#E25AA4", "#C0267A"][k % 3], { flatShading: true }), -w / 2 + rng() * w, .3 + rng() * (H - .3), d / 2 + .06);
    return g; }

  function streetMeshes(dst) {
    const walkM = new THREE.MeshStandardMaterial({ map: paveTex(ST.walk), roughness: .9, polygonOffset: true, polygonOffsetFactor: -1 });
    const roadM = new THREE.MeshStandardMaterial({ map: paveTex(ST.road), roughness: .85, polygonOffset: true, polygonOffsetFactor: -2, ...(ST.road === "magic" ? { emissive: "#5B47E0", emissiveIntensity: .35 } : {}) });
    const curbM = new THREE.MeshStandardMaterial({ color: ST.curb, roughness: .7, polygonOffset: true, polygonOffsetFactor: -3 });
    [[3.4, 0, .02, walkM], [1.95, 0, .04, roadM], [.12, 1.0, .06, curbM], [.12, -1.0, .06, curbM]].forEach(([w, off, y, m]) => { const me = new THREE.Mesh(ribbonGeo(w, off, y), m); me.receiveShadow = true; dst.add(me); });
    // the side streets used by traffic
    STREETS.forEach(([[ax, az], [bx, bz]]) => { const len = Math.hypot(bx - ax, bz - az), ang = Math.atan2(bx - ax, bz - az);
      [[2.9, .015, walkM, 1], [1.6, .03, roadM, 0]].forEach(([w, y, m, isWalk]) => {
        const p = new THREE.Mesh(new THREE.PlaneGeometry(w, len), m); p.rotation.x = -Math.PI / 2; p.rotation.z = -ang; p.position.set((ax + bx) / 2, y, (az + bz) / 2); p.receiveShadow = true;
        const g = p.geometry, uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) { const u = uv.getX(i), v = uv.getY(i); if (isWalk) uv.setXY(i, u * w / 2, v * len / 2); else uv.setXY(i, v * len / 2, u); }
        dst.add(p); }); });
  }

  /* ---------- landmarks per world (built at fixed slots) ---------- */
  const L = {
    lahoreMinar(g, x, z) { const t = new THREE.Group(); t.position.set(x, 0, z); g.add(t); const W = std("#F4EFE6"), W2 = std("#E9E1D2");
      [0, Math.PI / 4].forEach(r => add(t, new THREE.BoxGeometry(4.6, .35, 4.6), W2, 0, .175, 0, r)); [0, Math.PI / 4].forEach(r => add(t, new THREE.BoxGeometry(3.4, .35, 3.4), W, 0, .52, 0, r));
      for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; const p = add(t, new THREE.BoxGeometry(1.1, 2.2, .45), W, Math.cos(a) * 1.25, 1.7, Math.sin(a) * 1.25); p.rotation.set(0, -a, .28); }
      const prof = [[1.05, 0], [.9, .6], [.7, 1.4], [.55, 2.6], [.46, 4.2], [.4, 6.2], [.36, 7.4]].map(([a, b]) => new THREE.Vector2(a, b));
      const shaft = new THREE.Mesh(new THREE.LatheGeometry(prof, 24), new THREE.MeshStandardMaterial({ color: "#F6F1E8", map: (() => { const tx = paveTex("lattice").clone(); tx.needsUpdate = true; tx.repeat.set(10, 8); return tx; })(), roughness: .7 })); shaft.position.y = 2.6; t.add(shaft);
      [[2.6 + 2.3, .78], [2.6 + 5.2, .62], [2.6 + 7.4, .55]].forEach(([y, r]) => { add(t, new THREE.CylinderGeometry(r, r, .14, 20), W, 0, y, 0); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; add(t, new THREE.CylinderGeometry(.025, .025, .3, 5), W2, Math.cos(a) * (r - .04), y + .2, Math.sin(a) * (r - .04)); } });
      add(t, new THREE.CylinderGeometry(.3, .34, .6, 16), W, 0, 10.3, 0); onion(.36, .55, W, t, 0, 10.6, 0); },
    mughal(g, x, z) { const t = new THREE.Group(); t.position.set(x, 0, z); g.add(t); const red = facadeMat("mughal", "#C9735A"), redP = std("#B9614A"), white = std("#F7F2EA"), dk = std("#5A2A1E");
      add(t, new THREE.BoxGeometry(10.5, .55, 7), redP, 0, .275, 0); add(t, new THREE.BoxGeometry(9.6, .08, 6.2), std("#D9A386"), 0, .59, 0);
      add(t, wallGeo(7.6, 2.4, 2.6, 1.1, 1.2), red, 0, 1.75, -1.6);
      add(t, wallGeo(2.6, 3.6, .7, 1.3, 1.8), red, 0, 2.35, -.1); add(t, new THREE.BoxGeometry(1.5, 2.6, .1), dk, 0, 1.9, .26); add(t, new THREE.CylinderGeometry(.75, .75, .1, 20, 1, false, 0, Math.PI), dk, 0, 3.2, .26).rotation.x = Math.PI / 2;
      add(t, new THREE.CylinderGeometry(1.05, 1.05, .5, 24), redP, 0, 3.2, -1.6); onion(1.15, 1.9, white, t, 0, 3.45, -1.6);
      [-2.6, 2.6].forEach(xx => { add(t, new THREE.CylinderGeometry(.72, .72, .4, 20), redP, xx, 3.1, -1.6); onion(.8, 1.3, white, t, xx, 3.3, -1.6); });
      [[-4.9, -3.1], [4.9, -3.1], [-4.9, 3.1], [4.9, 3.1]].forEach(([a, b]) => { const prof = [[.42, 0], [.38, 2.5], [.32, 5.4]].map(([r, y]) => new THREE.Vector2(r, y)); add(t, new THREE.LatheGeometry(prof, 12), facadeMat("brick", "#C9735A"), a, .55, b);
        [1.9, 3.8, 5.9].forEach(y => add(t, new THREE.CylinderGeometry(.5 - y * .02, .5 - y * .02, .1, 12), white, a, .55 + y - .05, b)); chhatri(t, a, 5.95, b, .7, "#F7F2EA", "#F7F2EA"); });
      // courtyard walls with a gateway facing the road
      [[-3.2, 3.3, 4], [3.2, 3.3, 4]].forEach(([a, b, w]) => add(t, wallGeo(w, 1.2, .4, 1, 1.2), facadeMat("brick", "#C9735A"), a, 1.15, b));
      [-4.95, 4.95].forEach(a => add(t, wallGeo(.4, 1.2, 6.2, 1, 1.2), facadeMat("brick", "#C9735A"), a, 1.15, 0));
      add(t, wallGeo(2.2, 2.4, .9, 1.1, 1.2), red, 0, 1.75, 3.35); add(t, new THREE.BoxGeometry(1, 1.6, .1), dk, 0, 1.35, 3.82); chhatri(t, -.8, 2.95, 3.35, .45, "#F7F2EA", "#F7F2EA"); chhatri(t, .8, 2.95, 3.35, .45, "#F7F2EA", "#F7F2EA"); },
    lahoriGate(g, x, z, ry) { const t = new THREE.Group(); t.position.set(x, 0, z); t.rotation.y = ry; g.add(t); const br = facadeMat("brick", "#C9735A"), dk = std("#4A2418"), w = std("#F7F2EA");
      add(t, wallGeo(3.4, 3.2, 1.4, 1.1, 1.1), br, 0, 1.6, 0); add(t, new THREE.BoxGeometry(1.2, 1.9, .1), dk, 0, .95, .71); add(t, new THREE.CylinderGeometry(.6, .6, .1, 20, 1, false, 0, Math.PI), dk, 0, 1.9, .71).rotation.x = Math.PI / 2;
      for (let i = 0; i < 7; i++) add(t, new THREE.BoxGeometry(.28, .3, 1.45), std("#B9614A"), -1.5 + i * .5, 3.35, 0);
      [-2.1, 2.1].forEach(a => { add(t, new THREE.CylinderGeometry(.62, .7, 3.8, 8), br, a, 1.9, 0); chhatri(t, a, 3.8, 0, .7, "#F7F2EA", "#F7F2EA"); });
      add(t, new THREE.BoxGeometry(1, .5, .35), w, 0, 2.45, .78); },
    colonialHall(g, x, z, ry) { const t = new THREE.Group(); t.position.set(x, 0, z); t.rotation.y = ry; g.add(t); const c = facadeMat("colonial", "#FBF7F0");
      add(t, wallGeo(6, 2.4, 2.4), c, 0, 1.2, 0); add(t, new THREE.BoxGeometry(6.2, .14, 2.6), std("#EEE6D8"), 0, 2.46, 0);
      [-2.8, 2.8].forEach(a => { add(t, new THREE.CylinderGeometry(.45, .45, 3.2, 12), c, a, 1.6, 1.0); onion(.5, .7, std("#F7F3EA"), t, a, 3.2, 1.0); });
      add(t, new THREE.CylinderGeometry(.8, .8, .5, 20), std("#F4EEE4"), 0, 2.75, 0); onion(.85, 1.2, std("#F7F3EA"), t, 0, 3.0, 0);
      for (let i = 0; i < 14; i++) add(t, new THREE.BoxGeometry(.06, .22, .06), std("#E6DCCB"), -2.9 + i * .45, 2.64, 1.24); },
    lattice(g, x, z, H, colors, legW) { const t = new THREE.Group(); t.position.set(x, 0, z); g.add(t); const secs = [[legW, legW * .5, 0, H * .28], [legW * .46, legW * .2, H * .28, H * .58], [legW * .18, legW * .05, H * .58, H * .9]];
      secs.forEach(([w0, w1, y0, y1], si) => { const m = std(colors[si % colors.length], { roughness: .55, metalness: .3 }); const c = [[1, 1], [1, -1], [-1, -1], [-1, 1]];
        c.forEach(([sx, sz]) => beam(new THREE.Vector3(sx * w0, y0, sz * w0), new THREE.Vector3(sx * w1, y1, sz * w1), .16 * (1 - si * .25), m, t));
        const steps = 4 - si; for (let k = 0; k < steps; k++) { const t0 = k / steps, t1 = (k + 1) / steps; const ya = y0 + (y1 - y0) * t0, yb = y0 + (y1 - y0) * t1, wa = w0 + (w1 - w0) * t0, wb = w0 + (w1 - w0) * t1;
          for (let f = 0; f < 4; f++) { const [ax, az] = c[f], [bx, bz] = c[(f + 1) % 4]; beam(new THREE.Vector3(ax * wa, ya, az * wa), new THREE.Vector3(bx * wb, yb, bz * wb), .05, m, t); beam(new THREE.Vector3(bx * wa, ya, bz * wa), new THREE.Vector3(ax * wb, yb, az * wb), .05, m, t); } }
        add(t, new THREE.BoxGeometry(w1 * 2.5 + .3, .18, w1 * 2.5 + .3), m, 0, y1, 0); });
      add(t, new THREE.CylinderGeometry(.02, .07, H * .14, 8), std(colors[0], { metalness: .4 }), 0, H * .97, 0); },
    domeHall(g, x, z) { const t = new THREE.Group(); t.position.set(x, 0, z); g.add(t); const c = facadeMat("colonial", "#F6EEDD");
      add(t, new THREE.BoxGeometry(9, .5, 6.5), std("#E2D7C3"), 0, .25, 0); add(t, wallGeo(7, 2.6, 4), c, 0, 1.8, -.6);
      for (let i = 0; i < 8; i++) add(t, new THREE.CylinderGeometry(.16, .18, 2.4, 12), std("#F4EEE2"), -3.15 + i * .9, 1.7, 1.75); add(t, new THREE.BoxGeometry(7.4, .4, .9), std("#EDE4D2"), 0, 3.1, 1.6);
      const pd = new THREE.Mesh(new THREE.CylinderGeometry(.01, 3.9, 1, 3), std("#EDE4D2")); pd.rotation.set(Math.PI / 2, 0, Math.PI / 2); pd.scale.set(1, .25, 1); pd.position.set(0, 3.55, 1.6);
      add(t, new THREE.CylinderGeometry(1.5, 1.5, 1.2, 24), c, 0, 3.7, -.8); add(t, new THREE.SphereGeometry(1.6, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2), std("#7C93A8", { metalness: .4, roughness: .35 }), 0, 4.3, -.8); add(t, new THREE.CylinderGeometry(.05, .12, .9, 8), std("#C9A23A", { metalness: .6 }), 0, 6.2, -.8); },
    arch(g, x, z, ry) { const t = new THREE.Group(); t.position.set(x, 0, z); t.rotation.y = ry; g.add(t); const s = std("#EFE6D2");
      [-1.35, 1.35].forEach(a => add(t, new THREE.BoxGeometry(1.1, 3.4, 1.4), s, a, 1.7, 0)); add(t, new THREE.BoxGeometry(3.8, 1.2, 1.4), s, 0, 4, 0); add(t, new THREE.BoxGeometry(4, .16, 1.5), std("#E0D4BC"), 0, 3.45, 0);
      add(t, new THREE.CylinderGeometry(.8, .8, 1.42, 20, 1, false, 0, Math.PI), s, 0, 3.4, 0).rotation.x = Math.PI / 2; },
    pagoda(g, x, z) { const t = new THREE.Group(); t.position.set(x, 0, z); g.add(t); add(t, new THREE.BoxGeometry(3.6, .4, 3.6), std("#8C8A7A"), 0, .2, 0);
      for (let i = 0; i < 5; i++) { const s = 1 - i * .14; add(t, new THREE.BoxGeometry(2.1 * s, .85, 2.1 * s), std("#D7442E"), 0, .82 + i * 1.15, 0); const r = new THREE.Mesh(new THREE.CylinderGeometry(.2, 2.25 * s, .3, 4), std("#2B2E33", { roughness: .4 })); r.rotation.y = Math.PI / 4; r.position.y = 1.4 + i * 1.15; t.add(r); }
      add(t, new THREE.CylinderGeometry(.03, .06, 1.6, 8), std("#C9A23A", { metalness: .6 }), 0, 7.4, 0);
      const hall = new THREE.Group(); hall.position.set(-4, 0, 1); t.add(hall); add(hall, wallGeo(3, 1.5, 2), facadeMat("wood", "#F3EBDD"), 0, .75, 0); const hr = new THREE.Mesh(new THREE.CylinderGeometry(.3, 2.3, .9, 4), std("#2B2E33")); hr.rotation.y = Math.PI / 4; hr.scale.set(1.15, 1, .8); hr.position.y = 1.95; hall.add(hr); },
    torii(g, x, z, ry, s = 1) { const t = new THREE.Group(); t.position.set(x, 0, z); t.rotation.y = ry; t.scale.setScalar(s); g.add(t); const v = std("#D7442E", { roughness: .5 }), b = std("#1F1F1F");
      [-1.15, 1.15].forEach(a => add(t, new THREE.CylinderGeometry(.08, .09, 2.1, 10), v, a, 1.05, 0)); add(t, new THREE.BoxGeometry(2.9, .14, .24), b, 0, 2.2, 0); add(t, new THREE.BoxGeometry(2.7, .12, .2), v, 0, 2.08, 0); add(t, new THREE.BoxGeometry(2.4, .09, .12), v, 0, 1.72, 0); },
    skyscraper(g, x, z) { const t = new THREE.Group(); t.position.set(x, 0, z); g.add(t); let hh = 0, w = 3, steps = [9, 3.5, 2.2, 1.4];
      steps.forEach((sh, i) => { add(t, wallGeo(w, sh, w, .8, .78), facadeMat("glass", "#C9D2DD", 3 + i), 0, hh + sh / 2, 0); hh += sh; w *= .74; }); add(t, new THREE.CylinderGeometry(.03, .14, 3, 8), std("#C8CCD2", { metalness: .7, roughness: .2 }), 0, hh + 1.5, 0); },
    statue(g, x, z) { const t = new THREE.Group(); t.position.set(x, 0, z); g.add(t); const pat = std("#6FB59A", { roughness: .6 }), ped = std("#B9AE96");
      [0, Math.PI / 4].forEach(r => add(t, new THREE.BoxGeometry(4, .5, 4), std("#8E8676"), 0, .25, 0, r)); add(t, new THREE.BoxGeometry(1.8, 2.6, 1.8), ped, 0, 1.8, 0); add(t, new THREE.ConeGeometry(.85, 3.4, 12), pat, 0, 4.8, 0); add(t, new THREE.SphereGeometry(.36, 16, 12), pat, 0, 6.7, 0);
      for (let i = 0; i < 7; i++) { const a = (i / 6 - .5) * Math.PI * .9; const sp = add(t, new THREE.ConeGeometry(.06, .4, 6), pat, Math.sin(a) * .36, 6.95 + Math.cos(a) * .14, -.05); sp.rotation.z = -a; }
      beam(new THREE.Vector3(.45, 5.8, 0), new THREE.Vector3(.72, 7.8, 0), .18, pat, t); add(t, new THREE.SphereGeometry(.18, 12, 8), glow("#FFC34A", 1.6), .74, 8.15, 0); add(t, new THREE.BoxGeometry(.45, .6, .1), pat, -.5, 5.2, .35).rotation.z = .3; },
    lighthouse(g, x, z) { const t = new THREE.Group(); t.position.set(x, 0, z); g.add(t); add(t, new THREE.CylinderGeometry(1.6, 1.9, .5, 16), std("#9C8E76"), 0, .25, 0);
      for (let i = 0; i < 5; i++) add(t, new THREE.CylinderGeometry(.85 - (i + 1) * .09, .85 - i * .09, 1.4, 20), std(i % 2 ? "#D2453A" : "#FFFFFF"), 0, 1.2 + i * 1.4, 0);
      add(t, new THREE.CylinderGeometry(.5, .5, .7, 16), glow("#FFE08A", 1.2), 0, 7.9, 0); add(t, new THREE.ConeGeometry(.62, .7, 16), std("#D2453A"), 0, 8.6, 0); return t; },
    pavilion(g, x, z) { const t = new THREE.Group(); t.position.set(x, 0, z); g.add(t); add(t, new THREE.BoxGeometry(7, .3, 5), std("#E9DDC3"), 0, .15, 0); const pool = add(t, new THREE.BoxGeometry(3.6, .05, 2.2), new THREE.MeshStandardMaterial({ color: "#3FC1D6", roughness: .1, metalness: .1 }), -1, .33, 1);
      [[-3, -2], [3, -2], [-3, 2], [3, 2], [0, -2]].forEach(([a, b]) => add(t, new THREE.CylinderGeometry(.1, .1, 2.2, 8), std("#8A6A45"), a, 1.4, b)); const r = new THREE.Mesh(new THREE.ConeGeometry(4.4, 1.8, 4), std("#B58A55", { roughness: 1 })); r.rotation.y = Math.PI / 4; r.scale.set(1.15, 1, .85); r.position.y = 3.3; t.add(r); },
    spire(g, x, z, r, H) { const t = new THREE.Group(); t.position.set(x, 0, z); g.add(t); add(t, new THREE.CylinderGeometry(r, r * 1.08, H, 16), facadeMat("stone", "#B4B1C8", 5), 0, H / 2, 0); add(t, new THREE.ConeGeometry(r * 1.35, H * .45, 16), std("#3B2F7A", { roughness: .5 }), 0, H + H * .225, 0); return t; },
    academy(g, x, z) { const t = new THREE.Group(); t.position.set(x, 0, z); g.add(t); add(t, new THREE.BoxGeometry(9, .5, 6), std("#5E5A7A"), 0, .25, 0); add(t, wallGeo(6, 3, 3), facadeMat("stone", "#B8B6C8", 2), 0, 2, -.8);
      const hr = new THREE.Mesh(new THREE.CylinderGeometry(.01, 2.3, 1.8, 4), std("#3B2F7A")); hr.rotation.y = Math.PI / 4; hr.scale.set(1.9, 1, 1); hr.position.y = 4.4; t.add(hr);
      [[-3.4, .9, .9, 7], [3.4, .9, .9, 6], [0, -2.4, 1.1, 9.5]].forEach(([a, b, r, H]) => { const s = new THREE.Group(); s.position.set(a, .5, b); t.add(s); add(s, new THREE.CylinderGeometry(r, r * 1.08, H, 16), facadeMat("stone", "#ADAAC2", 4), 0, H / 2, 0); add(s, new THREE.ConeGeometry(r * 1.35, H * .45, 16), std("#45348F", { roughness: .5 }), 0, H + H * .225, 0); }); },
    park(g, x, z, r, rng, trees) { add(g, new THREE.CylinderGeometry(r, r, .06, 40), M("grass", () => new THREE.MeshStandardMaterial({ map: (() => { const t = paveTex("grass").clone(); t.needsUpdate = true; t.repeat.set(r, r); return t; })(), roughness: 1 })), x, .03, z);
      add(g, new THREE.TorusGeometry(r * .62, .22, 4, 40), std("#D8C7AE"), x, .04, z).rotation.x = Math.PI / 2;
      if (trees) for (let i = 0; i < Math.round(r * 2.2); i++) { const a = i / Math.round(r * 2.2) * Math.PI * 2 + rng(); tree(g, x + Math.cos(a) * r * .86, z + Math.sin(a) * r * .86, .85 + rng() * .3, ST.tree, rng); } },
    fountain(g, x, z) { add(g, new THREE.CylinderGeometry(1.1, 1.2, .35, 28), std("#E9E1D2"), x, .18, z); add(g, new THREE.CylinderGeometry(.95, .95, .05, 28), new THREE.MeshStandardMaterial({ color: "#5CC6DA", roughness: .1, metalness: .2, emissive: "#2B9FB5", emissiveIntensity: .15 }), x, .34, z); add(g, new THREE.CylinderGeometry(.12, .2, .9, 12), std("#E9E1D2"), x, .7, z); add(g, new THREE.CylinderGeometry(.4, .3, .1, 16), std("#E9E1D2"), x, 1.12, z); }
  };

  const MARKERS = {
    lahore: () => { const g = new THREE.Group(); const k = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(0, .45), new THREE.Vector2(.32, 0), new THREE.Vector2(0, -.5), new THREE.Vector2(-.32, 0)])), new THREE.MeshStandardMaterial({ color: "#E8AE2E", emissive: "#E8AE2E", emissiveIntensity: .35, side: THREE.DoubleSide })); g.add(k); const tail = new THREE.Mesh(new THREE.BoxGeometry(.04, .5, .01), new THREE.MeshStandardMaterial({ color: "#EE6346" })); tail.position.y = -.75; g.add(tail); return g; },
    paris: () => { const g = new THREE.Group(); const env = new THREE.Mesh(new THREE.SphereGeometry(.4, 20, 14), new THREE.MeshStandardMaterial({ color: "#3461E6" })); env.scale.y = 1.15; g.add(env); const band = new THREE.Mesh(new THREE.TorusGeometry(.4, .05, 8, 24), new THREE.MeshStandardMaterial({ color: "#D2453A" })); band.rotation.x = Math.PI / 2; g.add(band); const bas = new THREE.Mesh(new THREE.BoxGeometry(.18, .16, .18), new THREE.MeshStandardMaterial({ color: "#7A5A3C" })); bas.position.y = -.7; g.add(bas); return g; },
    tokyo: () => { const g = new THREE.Group(); const l = new THREE.Mesh(new THREE.SphereGeometry(.38, 20, 14), new THREE.MeshStandardMaterial({ color: "#E2452E", emissive: "#E2452E", emissiveIntensity: .55 })); l.scale.y = 1.25; g.add(l); [-1, 1].forEach(s => { const c = new THREE.Mesh(new THREE.CylinderGeometry(.18, .18, .08, 16), new THREE.MeshStandardMaterial({ color: "#1F1F1F" })); c.position.y = s * .47; g.add(c); }); return g; },
    newyork: () => { const g = new THREE.Group(); g.add(new THREE.Mesh(new RoundedBoxGeometry(.7, .3, .3, 2, .06), new THREE.MeshStandardMaterial({ color: "#F2C230", emissive: "#F2C230", emissiveIntensity: .5 }))); const t = new THREE.Sprite(new THREE.SpriteMaterial({ map: ctex(128, 48, (x, w, h) => { x.fillStyle = "#1A1A1A"; x.font = "800 30px Figtree, sans-serif"; x.textAlign = "center"; x.fillText("TAXI", w / 2, 35); }), transparent: true, depthWrite: false, toneMapped: false })); t.scale.set(.62, .23, 1); t.position.z = .17; g.add(t); return g; },
    island: () => { const t = ctex(64, 32, (x, w, h) => { ["#EE6346", "#FFFFFF", "#3461E6", "#FFFFFF", "#E8AE2E", "#FFFFFF"].forEach((c, i) => { x.fillStyle = c; x.fillRect(i * w / 6, 0, w / 6 + 1, h); }); }); return new THREE.Mesh(new THREE.SphereGeometry(.36, 24, 16), new THREE.MeshStandardMaterial({ map: t, roughness: .3 })); },
    enchanted: () => { const g = new THREE.Group(); const c = new THREE.Mesh(new THREE.OctahedronGeometry(.32, 0), new THREE.MeshStandardMaterial({ color: "#9B7BFF", emissive: "#9B7BFF", emissiveIntensity: 1.2 })); c.scale.y = 1.7; g.add(c); const ring = new THREE.Mesh(new THREE.TorusGeometry(.55, .02, 8, 40), new THREE.MeshStandardMaterial({ color: "#FFD27A", emissive: "#FFD27A", emissiveIntensity: 1.3 })); ring.rotation.x = Math.PI / 2; g.add(ring); return g; }
  };

  function particles(n, box, color, size, vel, add2 = false) {
    const g = new THREE.BufferGeometry(); const a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = box[0] + Math.random() * (box[1] - box[0]); a[i * 3 + 1] = box[2] + Math.random() * (box[3] - box[2]); a[i * 3 + 2] = box[4] + Math.random() * (box[5] - box[4]); }
    g.setAttribute("position", new THREE.BufferAttribute(a, 3)); const p = new THREE.Points(g, new THREE.PointsMaterial({ color, size, transparent: true, opacity: .85, depthWrite: false, blending: add2 ? THREE.AdditiveBlending : THREE.NormalBlending })); cityG.add(p);
    cityTickers.push((dt, t) => { if (REDUCED) return; for (let i = 0; i < n; i++) { a[i * 3] += (vel[0] + Math.sin(t + i) * (vel[3] || 0)) * dt; a[i * 3 + 1] += vel[1] * dt; a[i * 3 + 2] += vel[2] * dt; if (a[i * 3 + 1] > box[3]) a[i * 3 + 1] = box[2]; if (a[i * 3 + 1] < box[2]) a[i * 3 + 1] = box[3]; if (a[i * 3] > box[1]) a[i * 3] = box[0]; } g.attributes.position.needsUpdate = true; }); }

  function buildCity(id) {
    ST = CITY[id] || CITY.lahore; curWorld = CITY[id] ? id : "lahore";
    const rng = mulberry(ST.seed); const stat = new THREE.Group();
    // light + atmosphere
    sun.color.set(ST.sun[0]); sun.intensity = ST.sun[1]; sun.position.set(...ST.sun[2]); hemi.color.set(ST.hemi[0]); hemi.groundColor.set(ST.hemi[1]); hemi.intensity = ST.hemi[2]; fill.color.set(ST.fill[0]); fill.intensity = ST.fill[1];
    scene.fog = new THREE.Fog(ST.sky, ST.fog[0], ST.fog[1]); renderer.toneMappingExposure = ST.exposure;
    // ground
    const gm = new THREE.MeshStandardMaterial({ map: (() => { const t = paveTex(ST.ground).clone(); t.needsUpdate = true; t.repeat.set(60, 60); return t; })(), roughness: 1 });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(ST.water ? 64 : 320, ST.water ? 50 : 320), gm); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; cityG.add(ground);
    if (ST.water) { ground.geometry.dispose(); ground.geometry = new THREE.CircleGeometry(27, 64); ground.scale.set(1, .8, 1);
      const wt = paveTex("water").clone(); wt.needsUpdate = true; wt.repeat.set(40, 40); const water = new THREE.Mesh(new THREE.PlaneGeometry(320, 320), new THREE.MeshStandardMaterial({ color: "#8FE3EE", map: wt, roughness: .12, metalness: .15 })); water.rotation.x = -Math.PI / 2; water.position.y = -.12; water.receiveShadow = true; cityG.add(water); cityTickers.push(dt => { wt.offset.x += dt * .01; wt.offset.y += dt * .006; });
      const shore = new THREE.Mesh(new THREE.RingGeometry(26.6, 28.6, 64), new THREE.MeshStandardMaterial({ color: "#F6EBCB", transparent: true, opacity: .8 })); shore.rotation.x = -Math.PI / 2; shore.scale.set(1, .8, 1); shore.position.y = -.08; cityG.add(shore); }
    streetMeshes(cityG);
    // zone ground tint patches
    const zoneTint = { lahore: ["#E8CFAE", "#E9DCC6", "#D9A98C"], paris: ["#B8B6B2", "#C2BFB9", "#B0ADA8"], tokyo: ["#BDBDB8", "#C3C6CA", "#B6BAC0"], newyork: ["#7E8287", "#878B91", "#73777D"], island: ["#F0E2BA", "#EFDDB2", "#F3E6C2"], enchanted: ["#5C5878", "#625E82", "#565274"] }[curWorld];
    levels.forEach((l, li) => { const c = new THREE.Vector3(); const idx = items.map((x, i) => [x, i]).filter(([x]) => x.lvl === l).map(([, i]) => i); idx.forEach(i => c.add(pos[i])); c.divideScalar(Math.max(1, idx.length));
      add(stat, new THREE.CylinderGeometry(9.5, 9.5, .02, 48), std(zoneTint[li], { roughness: 1 }), c.x, .008, c.z).scale.set(1, 1, .75); });
    // reserved spots
    const reserved = Object.values(SLOTS).map(([x, z, r]) => ({ x, z, r }));
    const placed = [];
    const free = (x, z, r) => reserved.every(q => Math.hypot(q.x - x, q.z - z) > q.r + r) && placed.every(q => Math.hypot(q.x - x, q.z - z) > q.r + r);
    // detailed buildings along the learning road
    for (let gx = -26; gx <= 26; gx += 1.55) for (let gz = -20; gz <= 17; gz += 1.55) {
      const x = gx + (rng() - .5) * .7, z = gz + (rng() - .5) * .7; if (ST.water && (x * x) / 26 ** 2 + (z * z) / 20.5 ** 2 > .92) continue;
      const nr = nearRoad(x, z); if (nr.d < 3.3 || nr.d > 10) continue; if (nearCheckpoint(x, z, 4.8)) continue; // keep buildings back from the road and checkpoints if (nearStreet(x, z) < 2.1) continue;
      const lvl = lvlOfU(nr.u); const Z = ST.zones[lvl];
      const w = 1.1 + rng() * .9, d = 1.1 + rng() * .8, r = Math.max(w, d) * .62; if (!free(x, z, r)) continue;
      const p = curve.getPointAt(nr.u); const ang = Math.atan2(p.x - x, p.z - z);
      const far = nr.d > 6.5; let fl = Z.fl[0] + Math.floor(rng() * (Z.fl[1] - Z.fl[0] + 1)) + (far ? Math.floor(rng() * 2) : 0); if (nr.d < 5) fl = Math.min(fl, 2); // low near the road so it stays visible
      building(stat, x, z, ang, w, d, fl, Z, rng, lvl); placed.push({ x, z, r });
    }
    // street trees + lamps along the learning road
    for (let i = 0; i < 46; i++) { const u = (i + .5) / 46; const p = curve.getPointAt(u), tg = curve.getTangentAt(u); const side = new THREE.Vector3().crossVectors(tg, UPV).normalize(); const s = i % 2 ? 1 : -1;
      const q = p.clone().addScaledVector(side, (i % 3 === 0 ? 1.55 : 2.9) * s); if (nodes.some((n, k) => pos[k].distanceTo(q) < 2.2)) continue;
      if (i % 3 === 0) lamp(stat, q.x, q.z, ST.lamp); else if (free(q.x, q.z, .3)) tree(stat, q.x, q.z, .75 + rng() * .2, ST.tree, rng); }
    // outskirts: a dense textured city fading into the haze (instanced, one draw call per type)
    if (ST.bg.length) {
      const zoneKeys = ["beg", "int", "adv"]; const types = []; const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v3 = new THREE.Vector3(), sc = new THREE.Vector3();
      zoneKeys.forEach((zk, zi) => { const Z = ST.zones[zk]; [0, 1].forEach(hv => { const fl = Math.max(1, Z.fl[0] + hv * (Z.fl[1] - Z.fl[0]) + (ST.bgH[1] > 6 ? 2 + hv * 3 : 0)); const w = 1.7, H = fl * .78;
        const geo = wallGeo(w, H, w); geo.translate(0, H / 2, 0); const wall = facadeMat(Z.f[0], Z.c[(zi + hv) % Z.c.length], ST.night ? 2 + zi : 0); const roof = std(Z.rc);
        types.push({ geo, mats: [wall, wall, roof, roof, wall, wall], list: [] }); }); });
      const step = LOWQ ? 3.1 : 2.35;
      for (let x = -78; x <= 78; x += step) for (let z = -108; z <= 12; z += step) {
        if (z > -19.5 && Math.abs(x) < 28.5) continue; if (STREETS.some(([[ax, az], [bx, bz]]) => (az === bz ? Math.abs(z - az) < 1.6 : Math.abs(x - ax) < 1.6))) continue;
        if ((Math.round(x / step) % 6 === 0) || (Math.round(z / step) % 5 === 0)) continue; // avenues
        if (rng() < .12) continue; const ti = Math.floor(rng() * types.length); types[ti].list.push([x + (rng() - .5) * .5, z + (rng() - .5) * .5, (rng() < .5 ? 0 : Math.PI / 2), .8 + rng() * .45]); }
      types.forEach(T => { if (!T.list.length) return; const im = new THREE.InstancedMesh(T.geo, T.mats, T.list.length);
        T.list.forEach(([x, z, r, s2], i) => { m4.compose(v3.set(x, 0, z), q.setFromAxisAngle(UPV, r), sc.set(s2, .75 + s2 * .4, s2)); im.setMatrixAt(i, m4); }); im.receiveShadow = true; cityG.add(im); });
      // instanced outskirts trees
      const canopy = mergeGeometries([new THREE.IcosahedronGeometry(.6, 1).translate(0, 1.05, 0), new THREE.CylinderGeometry(.07, .1, .6, 6).translate(0, .3, 0).toNonIndexed()]); const tm = new THREE.InstancedMesh(canopy, std(ST.tree === "sakura" ? "#F2A9C0" : ST.tree === "palm" ? "#4E9A50" : ST.tree === "dark" ? "#2F4A48" : "#6A9446", { flatShading: true }), LOWQ ? 220 : 480); let k = 0;
      for (let i = 0; i < tm.count * 3 && k < tm.count; i++) { const x = -78 + rng() * 156, z = -108 + rng() * 120; if (z > -19.5 && Math.abs(x) < 28.5) continue; if (pos.some(p => Math.hypot(p.x - x, p.z - z) < 4) || nearRoad(x, z).d < 3) continue; m4.compose(v3.set(x, 0, z), q.identity(), sc.setScalar(.7 + rng() * .7)); tm.setMatrixAt(k++, m4); }
      tm.count = k; cityG.add(tm);
      if (curWorld === "lahore") for (let i = 0; i < 12; i++) { const x = -70 + rng() * 140, z = -40 - rng() * 60; const t = new THREE.Group(); t.position.set(x, 0, z); stat.add(t); if (i % 3) { add(t, new THREE.BoxGeometry(2.4, 2.2, 2.4), std("#E3B596"), 0, 1.1, 0); chhatri(t, 0, 2.2, 0, 1.6, "#E7C2A2", "#F3E8DA"); } else { add(t, new THREE.CylinderGeometry(.35, .5, 6 + rng() * 3, 10), std("#D9A386"), 0, 3.5, 0); chhatri(t, 0, 6.6, 0, .9, "#E7C2A2", "#F3E8DA"); } }
    }
    // landmarks + world extras
    const W = curWorld;
    if (W === "lahore") { L.park(stat, SLOTS.A[0], SLOTS.A[1], 5.6, rng, true); L.lahoreMinar(stat, SLOTS.A[0], SLOTS.A[1]); L.mughal(stat, SLOTS.B[0], SLOTS.B[1]); L.lahoriGate(stat, SLOTS.C[0], SLOTS.C[1], Math.PI / 2); L.colonialHall(stat, SLOTS.D[0], SLOTS.D[1], 0); L.park(stat, SLOTS.E[0], SLOTS.E[1], 2.6, rng, true); L.fountain(stat, SLOTS.E[0], SLOTS.E[1]);
      // bazaar stalls near the start
      [[-14.4, 12.2, 0], [-12.2, 12.4, 0], [-9.6, 11.2, .4], [-15.6, 6.4, 1.3]].forEach(([x, z, r]) => { const s = new THREE.Group(); s.position.set(x, 0, z); s.rotation.y = r; stat.add(s); add(s, new THREE.BoxGeometry(1.2, .5, .6), std("#8A5A36"), 0, .35, 0);
        for (let k = 0; k < 6; k++) add(s, new THREE.SphereGeometry(.09, 8, 6), std(["#E8AE2E", "#D2453A", "#7FA25A", "#EE8A3A"][k % 4]), -.45 + k * .18, .66, (k % 2) * .15 - .07); [[-.55, -.28], [.55, -.28], [-.55, .28], [.55, .28]].forEach(([a, b]) => add(s, new THREE.CylinderGeometry(.025, .025, 1.2, 6), std("#5A3A24"), a, .6, b)); const aw = add(s, new THREE.BoxGeometry(1.4, .05, .9), M("awn", () => new THREE.MeshStandardMaterial({ map: paveTex("awning"), roughness: .8 })), 0, 1.25, 0); aw.rotation.x = .2; }); }
    if (W === "paris") { L.park(stat, SLOTS.A[0], SLOTS.A[1], 5.6, rng, true); L.lattice(stat, SLOTS.A[0], SLOTS.A[1], 15, ["#7A5C3E"], 2.7); L.domeHall(stat, SLOTS.B[0], SLOTS.B[1]); L.arch(stat, SLOTS.C[0], SLOTS.C[1], Math.PI / 2); L.park(stat, SLOTS.D[0], SLOTS.D[1], 3.2, rng, true); L.fountain(stat, SLOTS.D[0], SLOTS.D[1]); L.park(stat, SLOTS.E[0], SLOTS.E[1], 2.6, rng, true);
      [[-9.6, 11.4], [-15, 6.2], [4.6, 5.8]].forEach(([x, z]) => { const u = new THREE.Group(); u.position.set(x, 0, z); stat.add(u); add(u, new THREE.CylinderGeometry(.02, .02, 1.1, 6), std("#333"), 0, .55, 0); add(u, new THREE.ConeGeometry(.7, .32, 8), std("#B23A3A"), 0, 1.2, 0); add(u, new THREE.CylinderGeometry(.28, .28, .04, 16), std("#2B2B2B"), 0, .68, 0); }); }
    if (W === "tokyo") { L.park(stat, SLOTS.A[0], SLOTS.A[1], 5.4, rng, true); L.lattice(stat, SLOTS.A[0], SLOTS.A[1], 14, ["#E25A2C", "#F5F5F5"], 2.3); L.pagoda(stat, SLOTS.B[0] + 1, SLOTS.B[1] - .5); L.torii(stat, SLOTS.C[0], SLOTS.C[1], Math.PI / 2, 1.6); L.park(stat, SLOTS.D[0], SLOTS.D[1], 3.2, rng, true); L.fountain(stat, SLOTS.D[0], SLOTS.D[1]); L.park(stat, SLOTS.E[0], SLOTS.E[1], 2.6, rng, true);
      for (let i = 0; i < items.length - 1; i++) { if (items[i].lvl !== items[i + 1].lvl) continue; const u = (fracAt(i) + fracAt(i + 1)) / 2; const p = curve.getPointAt(u), tg = curve.getTangentAt(u); L.torii(stat, p.x, p.z, Math.atan2(tg.x, tg.z), .85); }
      const fuji = new THREE.Mesh(new THREE.ConeGeometry(26, 17, 40), std("#9AA9C9", { roughness: 1 })); fuji.position.set(-18, 8.5, -95); cityG.add(fuji); const cap = new THREE.Mesh(new THREE.ConeGeometry(7.65, 5.0, 40), std("#FFFFFF")); cap.position.set(-18, 14.5, -95); cityG.add(cap);
      particles(LOWQ ? 140 : 280, [-26, 26, 0, 14, -20, 16], "#F7B6C8", .16, [.35, -.55, 0, .35]); }
    if (W === "newyork") { L.skyscraper(stat, SLOTS.A[0], SLOTS.A[1]); L.statue(stat, SLOTS.B[0], SLOTS.B[1]); L.park(stat, SLOTS.D[0], SLOTS.D[1], 3.4, rng, true); L.park(stat, SLOTS.E[0], SLOTS.E[1], 2.8, rng, true); L.fountain(stat, SLOTS.E[0], SLOTS.E[1]);
      const st = new THREE.Group(); st.position.set(SLOTS.C[0], 0, SLOTS.C[1]); stat.add(st); add(st, new THREE.BoxGeometry(2.2, 1.2, 1.4), std("#2E5B3A"), 0, .6, 0); add(st, new THREE.BoxGeometry(2.4, .12, 1.6), std("#1F3E28"), 0, 1.25, 0); add(st, new THREE.BoxGeometry(1.4, .3, .05), glow("#FFFFFF", .6), 0, .95, .72);
      particles(LOWQ ? 120 : 240, [-80, 80, 18, 40, -90, -20], "#FFFFFF", .3, [0, 0, 0], true); }
    if (W === "island") { L.lighthouse(stat, SLOTS.A[0] - 4, SLOTS.A[1] - 4); L.pavilion(stat, SLOTS.B[0], SLOTS.B[1]); L.park(stat, SLOTS.D[0], SLOTS.D[1], 3, rng, true); L.park(stat, SLOTS.E[0], SLOTS.E[1], 2.6, rng, true); L.fountain(stat, SLOTS.E[0], SLOTS.E[1]);
      const beam2 = new THREE.Mesh(new THREE.ConeGeometry(1.4, 10, 20, 1, true), new THREE.MeshBasicMaterial({ color: "#FFF3C4", transparent: true, opacity: .16, depthWrite: false, side: THREE.DoubleSide })); beam2.rotation.z = Math.PI / 2; beam2.position.x = 5; const bg = new THREE.Group(); bg.position.set(SLOTS.A[0] - 4, 7.9, SLOTS.A[1] - 4); bg.add(beam2); cityG.add(bg); cityTickers.push(dt => bg.rotation.y += dt * .6);
      for (let i = 0; i < 20; i++) { const a = rng() * Math.PI * 2; tree(stat, Math.cos(a) * 24, Math.sin(a) * 18.5, 1.3 + rng() * .5, "palm", rng); }
      [[-14, 12.4, "#EE6346"], [-9.8, 11.8, "#3461E6"], [5, 6, "#E8AE2E"]].forEach(([x, z, c]) => { const u = new THREE.Group(); u.position.set(x, 0, z); stat.add(u); add(u, new THREE.CylinderGeometry(.03, .03, 1.5, 6), std("#EEEEEE"), 0, .75, 0); add(u, new THREE.ConeGeometry(.9, .4, 10), std(c), 0, 1.5, 0); add(u, new RoundedBoxGeometry(.5, .08, 1.1, 1, .03), std("#FFFFFF"), .7, .18, 0); });
      const boat = new THREE.Group(); const hull = new THREE.Mesh(new THREE.CylinderGeometry(.5, .2, 2.2, 3, 1), new THREE.MeshStandardMaterial({ color: "#FFFFFF" })); hull.rotation.z = Math.PI / 2; hull.rotation.x = Math.PI; hull.scale.set(1, 1, .6); boat.add(hull); const sail = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(0, 2.2), new THREE.Vector2(1.3, 0)])), new THREE.MeshStandardMaterial({ color: "#FFFFFF", side: THREE.DoubleSide })); sail.position.set(-.4, .3, 0); boat.add(sail); cityG.add(boat);
      cityTickers.push((dt, t) => { const a = t * .05; boat.position.set(Math.cos(a) * 34, Math.sin(t * 1.4) * .05, -4 + Math.sin(a) * 27); boat.rotation.y = -a; }); }
    if (W === "enchanted") { L.spire(stat, SLOTS.A[0], SLOTS.A[1], 1.3, 11); L.academy(stat, SLOTS.B[0], SLOTS.B[1]); L.arch(stat, SLOTS.C[0], SLOTS.C[1], Math.PI / 2); L.park(stat, SLOTS.D[0], SLOTS.D[1], 3.2, rng, true); L.park(stat, SLOTS.E[0], SLOTS.E[1], 2.6, rng, true);
      const moon = new THREE.Mesh(new THREE.SphereGeometry(5, 24, 16), new THREE.MeshBasicMaterial({ color: "#F4EED8", fog: false })); moon.position.set(-40, 40, -110); cityG.add(moon);
      for (let i = 0; i < 12; i++) { const u = (i + .5) / 12, p = curve.getPointAt(u); const l = new THREE.Mesh(new THREE.SphereGeometry(.15, 12, 8), new THREE.MeshStandardMaterial({ color: "#FFC86B", emissive: "#FFC86B", emissiveIntensity: 1.5 })); l.scale.y = 1.3; l.position.set(p.x + (i % 2 ? 1.6 : -1.6), 2.4, p.z); cityG.add(l); const by = 2.4, ph = i; cityTickers.push((dt, t) => l.position.y = by + Math.sin(t * 1.2 + ph) * .18); }
      const covers = ["#7A1E3A", "#1E5A7A", "#2E6B3A", "#6B4A1E"];
      for (let i = 0; i < 8; i++) { const b = new THREE.Group(); [-1, 1].forEach(s => { const half = new THREE.Group(); half.rotation.z = s * .35; b.add(half); const c1 = new THREE.Mesh(new THREE.BoxGeometry(.5, .04, .7), new THREE.MeshStandardMaterial({ color: covers[i % 4] })); c1.position.x = s * .25; half.add(c1); const p1 = new THREE.Mesh(new THREE.BoxGeometry(.46, .05, .64), new THREE.MeshStandardMaterial({ color: "#F3EBD6" })); p1.position.set(s * .24, .03, 0); half.add(p1); });
        b.position.set(-18 + i * 5, 7 + (i % 3) * 2, -6 - (i % 2) * 6); b.rotation.y = i; cityG.add(b); const by = b.position.y, ph = i; cityTickers.push((dt, t) => { b.position.y = by + Math.sin(t * .8 + ph) * .4; b.rotation.y += dt * .3; b.children.forEach((hf, j) => hf.rotation.z = (j ? 1 : -1) * (.35 + Math.sin(t * 2.4 + ph) * .12)); }); }
      particles(LOWQ ? 120 : 240, [-26, 26, 0, 16, -20, 16], "#FFD98A", .14, [0, .45, 0, .2], true); }
    // merge static geometry
    // Final clearance pass (every world): nothing tall may stand by the road or around a checkpoint,
    // so checkpoints and mini Sathi (who walks just beside the road) are never hidden.
    { const bb = new THREE.Box3(), sz = new THREE.Vector3(), c = new THREE.Vector3(); stat.updateMatrixWorld(true);
      const blocks = o => { bb.setFromObject(o); if (bb.isEmpty() || bb.max.y < .55) return false; bb.getSize(sz); bb.getCenter(c);
        const half = Math.max(sz.x, sz.z) / 2; if (sz.x < .35 && sz.z < .35) return false; // thin poles (lamps) are fine
        return pos.some(p => Math.hypot(p.x - c.x, p.z - c.z) < 3.4 + half) || nearRoad(c.x, c.z).d < 2.2 + half; };
      const clear = g => { [...g.children].forEach(o => { bb.setFromObject(o); bb.getSize(sz); if (sz.x > 7 || sz.z > 7) { clear(o); return; } if (blocks(o)) g.remove(o); }); };
      clear(stat); }
    mergeInto(stat, cityG);
    // traffic on the side streets
    if (ST.vehicle) { const lanes = [[0, .42, 1], [0, -.42, -1], [1, .42, 1], [1, -.42, -1]];
      lanes.forEach(([si, off, dir], li) => { for (let k = 0; k < (LOWQ ? 2 : 3); k++) { const v = vehicle(ST.vehicle); cityG.add(v); const [[ax, az], [bx, bz]] = STREETS[si]; const len = Math.hypot(bx - ax, bz - az); const ux = (bx - ax) / len, uz = (bz - az) / len; const ph = (k / 3 + li * .13) % 1; const sp = 1.6 + (li % 2) * .5;
        cityTickers.push((dt, t) => { const s = ((ph * len + (REDUCED ? 0 : t * sp) * dir) % len + len) % len; v.position.set(ax + ux * s - uz * off, 0, az + uz * s + ux * off); v.rotation.y = Math.atan2(ux * dir, uz * dir) - Math.PI / 2; }); } }); }
    // birds
    if (!ST.night) for (let f = 0; f < 3; f++) { const flock = new THREE.Group(); cityG.add(flock); const birds = []; for (let i = 0; i < 4; i++) { const b = new THREE.Group(); const wm = new THREE.MeshBasicMaterial({ color: "#7A6658", side: THREE.DoubleSide, fog: true }); [-1, 1].forEach(s => { const w = new THREE.Mesh(new THREE.PlaneGeometry(.35, .1), wm); w.geometry.translate(s * .17, 0, 0); w.rotation.x = -Math.PI / 2; b.add(w); }); b.position.set(i * .7, (i % 2) * .3, i * .4); flock.add(b); birds.push(b); }
      const r = 20 + f * 8, h = 17 + f * 3, sp = .07 + f * .02, ph = f * 2; flock.scale.setScalar(.6); cityTickers.push((dt, t) => { const a = t * sp + ph; flock.position.set(Math.cos(a) * r, h, Math.sin(a) * r * .7 - 4); flock.rotation.y = -a; birds.forEach((b, i) => { b.children[0].rotation.y = Math.sin(t * 9 + i) * .5; b.children[1].rotation.y = -Math.sin(t * 9 + i) * .5; }); }); }
    // soft clouds
    if (!ST.night) for (let i = 0; i < 7; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: CLOUD, transparent: true, opacity: .55, depthWrite: false, fog: false })); s.scale.set(28 + i * 3, 8 + i, 1); s.position.set(-70 + i * 24, 30 + (i % 3) * 6, -100); cityG.add(s); const bx = s.position.x; cityTickers.push((dt, t) => s.position.x = bx + Math.sin(t * .02 + i) * 6); }
    // checkpoint marker for this world
    marker = (MARKERS[curWorld] || MARKERS.lahore)(); world.add(marker); marker.traverse(o => { if (o.isMesh) o.castShadow = true; });
    drawLabels(ST.districts); el.dataset.world = curWorld;
    sun.target.position.set(0, 0, 0);
  }
  const CLOUD = ctex(256, 128, (x, w, h) => { for (let i = 0; i < 9; i++) { const g = x.createRadialGradient(40 + i * 22, 70 + Math.sin(i) * 14, 4, 40 + i * 22, 70 + Math.sin(i) * 14, 46); g.addColorStop(0, "rgba(255,250,240,.9)"); g.addColorStop(1, "rgba(255,250,240,0)"); x.fillStyle = g; x.fillRect(0, 0, w, h); } });
  const SHARED_TEX = () => new Set([...Object.values(FACADES), ...Object.values(PAVE), ...Object.values(LITMAPS), ...Object.values(LOGOTEX), SHADOW_TEX]);
  function clearCity() { cityTickers = []; const cached = new Set(matCache.values()), keep = SHARED_TEX();
    const kill = m => { if (cached.has(m)) return; ["map", "emissiveMap"].forEach(k => { if (m[k] && !keep.has(m[k])) m[k].dispose(); }); m.dispose(); };
    if (marker) { world.remove(marker); marker.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(kill); }); marker = null; }
    while (cityG.children.length) { const o = cityG.children.pop(); o.traverse(n => { if (n.geometry) n.geometry.dispose(); if (n.material) [].concat(n.material).forEach(kill); }); }
    matCache.forEach(m => m.dispose()); matCache.clear(); }
  function applyWorld(id) { clearCity(); buildCity(id); renderer.shadowMap.needsUpdate = true; }

  const inst = {
    // Selecting only moves the camera. Sathi stays at the learner's real checkpoint (saved
    // progress), and reacts: a wave for an open step, a thinking look for a locked one.
    select(i, move = true) { setSelected(i); focusNode(i); if (move && i >= 0 && i !== carrierI) { idleAt = performance.now() / 1000 + 10; SA.react(items[i] && items[i].st === "l" ? "think" : "wave"); } },
    reset() { const H = home(); flyTo(H.pos, H.target); },
    // +/- buttons: fly the camera towards / away from what it is looking at
    zoom(f) { const off = camera.position.clone().sub(controls.target); const d = Math.max(controls.minDistance, Math.min(controls.maxDistance, off.length() * f)); flyTo(controls.target.clone().add(off.setLength(d)), controls.target.clone(), .45); },
    getView() { return { p: camera.position.toArray(), t: controls.target.toArray() }; },
    resize: size,
    setWorld(id) { applyWorld(id); SA.react("wow"); },
    update(newItems, doneI, nextI) {
      items = newItems; items.forEach((_, j) => restyle(j)); nodes[doneI].pop = 1; burstAt(doneI); targetFrac = doneFrac(); drawLabels(ST.districts);
      const newLevel = nextI >= 0 && doneI >= 0 && items[nextI].lvl !== items[doneI].lvl;
      const arrive = () => { SA.react("celebrate"); burstAt(carrierI); if (newLevel) setTimeout(() => SA.react("wow"), 2000); };
      if (nextI >= 0 && items[nextI].st === "n") {
        const u0 = uAt[carrierI] ?? uAt[0], u1 = uAt[nextI]; carrierI = nextI; walk = null; idleAt = performance.now() / 1000 + 14;
        if (REDUCED) { carrier.position.copy(sathiSpot(nextI)); arrive(); }
        else roadWalk = { u0, u1, s: performance.now() / 1000 + .35, d: Math.min(2.8, .9 + Math.abs(u1 - u0) * 5), then: arrive };
        setSelected(nextI); setTimeout(() => focusNode(nextI), 300); nodes[nextI].pop = 1;
      } else SA.react("celebrate");
    },
    tick(dt, t) {
      if (fly) { const k = ease(clamp01((performance.now() / 1000 - fly.s) / fly.d)); camera.position.lerpVectors(fly.p0, fly.p1, k); controls.target.lerpVectors(fly.t0, fly.t1, k); if (k >= 1) fly = null; }
      controls.target.x = Math.max(-20, Math.min(20, controls.target.x)); controls.target.z = Math.max(-14, Math.min(13, controls.target.z)); controls.target.y = Math.max(-1, Math.min(5, controls.target.y)); controls.update();
      if (Math.abs(shownFrac - targetFrac) > .0005) { shownFrac = lerp(shownFrac, targetFrac, Math.min(1, dt * 2.2)); setFrac(shownFrac); }
      nodes.forEach((n, i) => { n.hover = lerp(n.hover, i === hovered ? 1 : 0, .2); if (n.pop > 0) n.pop = Math.max(0, n.pop - dt * 1.6); const popS = 1 + Math.sin((1 - n.pop) * Math.PI) * .35 * (n.pop > 0 ? 1 : 0); n.g.scale.setScalar(n.g.userData.base * (1 + n.hover * .12 + (i === selected ? .15 : 0)) * popS);
        if (n.halo.visible && !REDUCED) { const k = (t * .8) % 1; n.halo.scale.setScalar(1 + k * .9); n.halo.material.opacity = .65 * (1 - k); }
        if (n.crown && n.crown.userData.spin) n.crown.userData.spin.rotation.y += dt * 1.4;
        if (n.lock.visible) { if (n.lock.userData.fly != null) { n.lock.userData.fly += dt; n.lock.position.y += dt * 2.5; n.lock.rotation.y += dt * 8; n.lock.children.forEach(c => { c.material.transparent = true; c.material.opacity = Math.max(0, 1 - n.lock.userData.fly * 1.4); }); if (n.lock.userData.fly > .8) n.lock.visible = false; } else n.lock.position.y = n.hgt + (n.crown ? .95 : .42) + Math.sin(t * 2 + i) * .06; }
        n.tick.position.y = n.hgt + (n.crown ? 1.25 : .7) + (REDUCED ? 0 : Math.sin(t * 2 + i) * .05); });
      if (roadWalk) { const k = clamp01((performance.now() / 1000 - roadWalk.s) / roadWalk.d); if (k > 0) { const e = ease(k); const u = lerp(roadWalk.u0, roadWalk.u1, e); const p = spotAtU(u); const hops = Math.max(2, Math.round(roadWalk.d * 3)); p.y += Math.abs(Math.sin(k * Math.PI * hops)) * .45; carrier.position.copy(p); const tg = curve.getTangentAt(u).multiplyScalar(roadWalk.u1 >= roadWalk.u0 ? 1 : -1); carrier.rotation.y = Math.atan2(tg.x, tg.z) * Math.sin(Math.min(1, k * 1.2) * Math.PI); if (k >= 1) { carrier.rotation.y = 0; const th = roadWalk.then; roadWalk = null; th ? th() : SA.react("wave"); } } }
      // idle: while waiting, Sathi does a small wave or cheer now and then (never with reduced motion)
      if (!REDUCED && !roadWalk && !walk && performance.now() / 1000 > idleAt) { idleAt = performance.now() / 1000 + 9 + Math.random() * 6; SA.react(Math.random() < .5 ? "wave" : "encourage"); }
      if (walk) { const k = clamp01((performance.now() / 1000 - walk.s) / walk.d); if (k > 0) { const e = ease(k); carrier.position.lerpVectors(walk.from, walk.to, e); carrier.position.y += Math.sin(e * Math.PI) * 1.2; carrier.rotation.y = Math.atan2(walk.to.x - walk.from.x, walk.to.z - walk.from.z) * Math.sin(e * Math.PI); if (k >= 1) { carrier.position.copy(walk.to); carrier.rotation.y = 0; const th = walk.then; walk = null; th && th(); } } }
      SA.tick(dt, t);
      cityTickers.forEach(f => f(dt, t));
      if (marker) { const c = curIdx(); marker.visible = c >= 0; if (c >= 0) { const n = nodes[c]; marker.position.lerp(new THREE.Vector3(pos[c].x, n.hgt + 2.3 + Math.sin(t * 1.8) * .15, pos[c].z), .08); marker.rotation.y += dt * .9; } }
      parts = parts.filter(m => { m.userData.life += dt; if (m.userData.wave) { m.scale.setScalar(1 + m.userData.life * 3); m.material.opacity = Math.max(0, 1 - m.userData.life * 1.4); } else { m.userData.v.y -= 9 * dt; m.position.addScaledVector(m.userData.v, dt); m.rotation.x += dt * 9; m.material.opacity = Math.max(0, 1 - m.userData.life / 1.3); }
        if (m.userData.life > 1.3) { world.remove(m); m.geometry.dispose(); m.material.dispose(); return false; } return true; });
      const w = el.clientWidth, hh = el.clientHeight; const v = new THREE.Vector3();
      const close = camera.position.distanceTo(controls.target) < fitDist() * .8; // focused view: district labels step back so they don't hide Sathi or checkpoints
      labelEls.forEach(L2 => { v.copy(L2.v).project(camera); L2.d.style.left = ((v.x + 1) / 2 * w) + "px"; L2.d.style.top = ((1 - v.y) / 2 * hh) + "px"; L2.d.style.opacity = v.z < 1 ? (close ? .28 : 1) : 0; });
      renderer.render(scene, camera);
    },
    dispose() { actives.delete(inst); io.disconnect(); ro.disconnect(); controls.dispose(); clearCity();
      scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(m => { if (m.map && m.map !== SHADOW_TEX && !Object.values(LOGOTEX).includes(m.map) && !Object.values(FACADES).includes(m.map) && !Object.values(PAVE).includes(m.map)) m.map.dispose(); m.dispose(); }); });
      labelEls.forEach(L2 => L2.d.remove()); renderer.dispose(); renderer.domElement.remove(); }
  };
  applyWorld(opts.world || "lahore");
  const io = watchVisibility(inst, el);
  actives.add(inst);
  if (!V) setTimeout(() => { if (selected >= 0) focusNode(selected); }, REDUCED ? 0 : 1900);
  if (V && selected >= 0) { carrierI = selected; carrier.position.copy(sathiSpot(selected)); }
  setTimeout(() => SA.react("wave"), REDUCED ? 0 : 2300);
  return inst;
}

return { ok: true, sathi, journey };
}


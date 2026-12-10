// Built-in sample "photos" for the Design Studio, drawn from simple shapes so they work offline,
// on the server, and in exports. Coordinates are in a 100×100 box, stretched to the image.
export type Prim =
  | { k: "grad"; from: string; to: string; vertical?: boolean }
  | { k: "rect"; x: number; y: number; w: number; h: number; c: string; o?: number }
  | { k: "circle"; x: number; y: number; r: number; c: string; o?: number }
  | { k: "poly"; pts: number[]; c: string; o?: number };

export const SCENES: Record<string, { name: string; prims: Prim[] }> = {
  food: { name: "Food on a table", prims: [{ k: "grad", from: "#7c2d12", to: "#f59e0b" }, { k: "circle", x: 30, y: 60, r: 24, c: "#fef3c7" }, { k: "circle", x: 30, y: 60, r: 17, c: "#b45309" }, { k: "circle", x: 75, y: 35, r: 18, c: "#fef3c7" }, { k: "circle", x: 75, y: 35, r: 12, c: "#dc2626" }, { k: "circle", x: 80, y: 82, r: 10, c: "#fde68a", o: 0.9 }] },
  nature: { name: "Green hills", prims: [{ k: "grad", from: "#bae6fd", to: "#ecfccb", vertical: true }, { k: "circle", x: 80, y: 22, r: 9, c: "#fde047" }, { k: "poly", pts: [0, 70, 30, 45, 60, 70, 100, 40, 100, 100, 0, 100], c: "#4d7c0f" }, { k: "poly", pts: [0, 85, 40, 65, 75, 88, 100, 70, 100, 100, 0, 100], c: "#365314" }] },
  fabric: { name: "Printed fabric", prims: [{ k: "grad", from: "#fce7f3", to: "#be185d" }, ...[10, 30, 50, 70, 90].flatMap((x) => [10, 30, 50, 70, 90].map((y) => ({ k: "circle" as const, x, y, r: 6, c: (x + y) % 40 ? "#9d174d" : "#fbcfe8", o: 0.7 })))] },
  city: { name: "City at dusk", prims: [{ k: "grad", from: "#1e3a8a", to: "#f97316", vertical: true }, { k: "rect", x: 5, y: 50, w: 12, h: 50, c: "#0f172a" }, { k: "rect", x: 20, y: 35, w: 14, h: 65, c: "#1e293b" }, { k: "rect", x: 38, y: 55, w: 10, h: 45, c: "#0f172a" }, { k: "rect", x: 52, y: 25, w: 16, h: 75, c: "#1e293b" }, { k: "rect", x: 72, y: 45, w: 12, h: 55, c: "#0f172a" }, { k: "rect", x: 87, y: 60, w: 10, h: 40, c: "#1e293b" }] },
  tech: { name: "Desk with laptop", prims: [{ k: "grad", from: "#0f172a", to: "#334155" }, { k: "rect", x: 20, y: 30, w: 60, h: 38, c: "#94a3b8" }, { k: "rect", x: 23, y: 33, w: 54, h: 32, c: "#38bdf8" }, { k: "poly", pts: [12, 72, 88, 72, 95, 78, 5, 78], c: "#cbd5e1" }, { k: "circle", x: 88, y: 20, r: 6, c: "#facc15", o: 0.8 }] },
  people: { name: "Happy customers", prims: [{ k: "grad", from: "#fde68a", to: "#fb7185" }, { k: "circle", x: 35, y: 40, r: 12, c: "#7c2d12" }, { k: "poly", pts: [18, 100, 22, 62, 48, 62, 52, 100], c: "#1d4ed8" }, { k: "circle", x: 68, y: 44, r: 11, c: "#451a03" }, { k: "poly", pts: [52, 100, 56, 66, 80, 66, 84, 100], c: "#be123c" }] },
};
export const SCENE_IDS = Object.keys(SCENES);

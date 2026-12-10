// Seeded dataset generator for the Excel Analytics Lab. Every business is fictional.
// The same seed always gives the same data, so a learner gets a different dataset each
// attempt while the checker can still work out every correct answer.
import { hash32, rng } from "@/lib/lab/random";

export type Product = { code: string; name: string; category: string; price: number; cost: number };
export type Business = { id: string; name: string; city: string; kind: string; branches: string[]; products: Product[] };

const P = (code: string, name: string, category: string, price: number, cost: number): Product => ({ code, name, category, price, cost });

export const BUSINESSES: Record<string, Business> = {
  clothing: {
    id: "clothing",
    name: "Zarnish Studio",
    city: "Lahore",
    kind: "clothing brand",
    branches: ["Lahore", "Karachi", "Islamabad"],
    products: [P("ZS-101", "Embroidered Lawn 3pc", "Lawn", 6500, 3900), P("ZS-102", "Printed Lawn 2pc", "Lawn", 3800, 2100), P("ZS-201", "Silk Kurta", "Pret", 5200, 2900), P("ZS-202", "Cotton Kurta", "Pret", 2900, 1500), P("ZS-301", "Chiffon Dupatta", "Accessories", 1800, 800), P("ZS-302", "Embroidered Clutch", "Accessories", 2400, 1200), P("ZS-401", "Khussa", "Footwear", 3200, 1700)],
  },
  supermarket: {
    id: "supermarket",
    name: "Saving Mart",
    city: "Karachi",
    kind: "supermarket",
    branches: ["Clifton", "Gulshan", "Nazimabad", "DHA"],
    products: [P("SM-01", "Basmati Rice 5kg", "Grocery", 2450, 2050), P("SM-02", "Cooking Oil 3L", "Grocery", 1890, 1640), P("SM-03", "Fresh Milk 1L", "Dairy", 280, 235), P("SM-04", "Yogurt 1kg", "Dairy", 340, 270), P("SM-05", "Cheddar Cheese 200g", "Dairy", 890, 690), P("SM-06", "Tea 950g", "Beverages", 1650, 1380), P("SM-07", "Mango Juice 1L", "Beverages", 360, 270), P("SM-08", "Detergent 2kg", "Household", 1150, 880), P("SM-09", "Dishwash Liquid", "Household", 420, 300), P("SM-10", "Biscuits Family Pack", "Snacks", 260, 190), P("SM-11", "Potato Chips", "Snacks", 150, 100)],
  },
  cafe: {
    id: "cafe",
    name: "Brew Lane Café",
    city: "Islamabad",
    kind: "café",
    branches: ["F-7", "F-10", "Blue Area"],
    products: [P("BL-1", "Doodh Patti", "Drinks", 180, 60), P("BL-2", "Cappuccino", "Drinks", 520, 170), P("BL-3", "Cold Coffee", "Drinks", 590, 200), P("BL-4", "Club Sandwich", "Food", 780, 330), P("BL-5", "Chicken Paratha Roll", "Food", 450, 190), P("BL-6", "Chocolate Brownie", "Desserts", 390, 140), P("BL-7", "Cheesecake Slice", "Desserts", 690, 280)],
  },
  cosmetics: {
    id: "cosmetics",
    name: "Noor Skin",
    city: "Online",
    kind: "online cosmetics business",
    branches: ["Website", "Instagram", "Daraz"],
    products: [P("NS-11", "Vitamin C Serum", "Skincare", 2850, 950), P("NS-12", "Sunscreen SPF 50", "Skincare", 1950, 700), P("NS-13", "Night Cream", "Skincare", 2400, 820), P("NS-21", "Matte Lipstick", "Makeup", 1450, 420), P("NS-22", "Liquid Foundation", "Makeup", 2650, 900), P("NS-31", "Hair Oil", "Haircare", 990, 310)],
  },
  electronics: {
    id: "electronics",
    name: "ByteHub Electronics",
    city: "Lahore",
    kind: "electronics retailer",
    branches: ["Hafeez Centre", "DHA", "Johar Town"],
    products: [P("BH-L1", "Laptop 14in", "Laptops", 145000, 128000), P("BH-L2", "Gaming Laptop", "Laptops", 265000, 236000), P("BH-P1", "Smartphone A", "Phones", 58000, 51000), P("BH-P2", "Smartphone Pro", "Phones", 129000, 114000), P("BH-A1", "Wireless Earbuds", "Accessories", 6500, 3900), P("BH-A2", "Power Bank 20000", "Accessories", 5200, 3100), P("BH-A3", "Laptop Bag", "Accessories", 3800, 2000)],
  },
  restaurant: {
    id: "restaurant",
    name: "Smoky Tikka House",
    city: "Lahore",
    kind: "restaurant chain",
    branches: ["Lahore", "Karachi", "Islamabad"],
    products: [P("ST-1", "Chicken Karahi", "Mains", 2200, 1150), P("ST-2", "Mutton Handi", "Mains", 3400, 2050), P("ST-3", "Seekh Kebab Platter", "BBQ", 1600, 820), P("ST-4", "Chicken Tikka", "BBQ", 1100, 560), P("ST-5", "Garlic Naan", "Breads", 150, 45), P("ST-6", "Kheer", "Desserts", 350, 120), P("ST-7", "Gulab Jamun", "Desserts", 300, 95)],
  },
  textile: {
    id: "textile",
    name: "Faisal Weaves Exports",
    city: "Faisalabad",
    kind: "textile exporter",
    branches: ["UK", "Germany", "UAE", "USA"],
    products: [P("FW-1", "Bed Sheet Set", "Home Textile", 5200, 3600), P("FW-2", "Towel Pack", "Home Textile", 2300, 1500), P("FW-3", "Denim Fabric (roll)", "Fabric", 18500, 14100), P("FW-4", "Cotton Yarn (bale)", "Yarn", 26000, 21500)],
  },
};

export const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function seedRand(seed: number, salt: string) {
  return rng(hash32(`${salt}:${seed}`));
}
export const pick = <T,>(r: () => number, xs: T[]): T => xs[Math.floor(r() * xs.length)];
export const int = (r: () => number, lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1));
export const iso = (y: number, m: number, d: number) => `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

/** Monthly totals with a seasonal shape (Eid, wedding season, summer lawn). */
export function seasonal(r: () => number, base: number, month: number, kind: string): number {
  const shape = kind === "clothing" ? [0.8, 0.85, 1.25, 1.45, 1.1, 0.9, 0.85, 0.9, 1.0, 1.05, 1.2, 1.35] : kind === "cafe" ? [1.25, 1.15, 1.0, 0.95, 0.85, 0.75, 0.8, 0.85, 0.95, 1.05, 1.15, 1.3] : [0.9, 0.9, 1.0, 1.05, 1.0, 0.95, 1.0, 1.05, 1.1, 1.1, 1.2, 1.3];
  return Math.round((base * shape[month] * (0.88 + r() * 0.24)) / 100) * 100;
}

export type TxnIssue = "duplicates" | "branchSpelling" | "categoryCase" | "invalidDates" | "blankQty" | "negativeQty" | "textNumbers";
export type Txn = { id: string; date: string; branch: string; code: string; product: string; category: string; qty: number | null; price: number };
export type TxnSet = { rows: Txn[]; clean: Txn[]; issues: Record<TxnIssue, number>; branches: string[]; categories: string[] };

/**
 * Sales transactions for a business over some months, with realistic problems injected.
 * `clean` is the correct version (duplicates removed, spellings fixed, bad rows repaired),
 * which the checks use as the answer key.
 */
export function transactions(seed: number, biz: Business, n: number, opts: { year?: number; months?: number[]; issues?: Partial<Record<TxnIssue, number>> } = {}): TxnSet {
  const r = seedRand(seed, `txn-${biz.id}`);
  const year = opts.year ?? 2026;
  const months = opts.months ?? [1, 2, 3, 4, 5, 6];
  const clean: Txn[] = [];
  const popularity = biz.products.map(() => 0.5 + r());
  const total = popularity.reduce((a, b) => a + b, 0);
  const branchWeight = biz.branches.map((_, i) => 1.5 - i * 0.25 + r() * 0.3);
  const bTotal = branchWeight.reduce((a, b) => a + b, 0);
  const weighted = <T,>(xs: T[], w: number[], t: number) => {
    let x = r() * t;
    for (let i = 0; i < xs.length; i++) {
      x -= w[i];
      if (x <= 0) return xs[i];
    }
    return xs[xs.length - 1];
  };
  const dates: string[] = [];
  for (let i = 0; i < n; i++) {
    const m = months[Math.floor((i / n) * months.length)];
    dates.push(iso(year, m, int(r, 1, 28)));
  }
  dates.sort();
  for (let i = 0; i < n; i++) {
    const p = weighted(biz.products, popularity, total);
    const qty = p.price > 50000 ? int(r, 1, 2) : p.price > 5000 ? int(r, 1, 4) : int(r, 1, 8);
    clean.push({ id: `${biz.id.slice(0, 2).toUpperCase()}-${String(1001 + i)}`, date: dates[i], branch: weighted(biz.branches, branchWeight, bTotal), code: p.code, product: p.name, category: p.category, qty, price: p.price });
  }
  const rows = clean.map((t) => ({ ...t }));
  const issues: Record<TxnIssue, number> = { duplicates: 0, branchSpelling: 0, categoryCase: 0, invalidDates: 0, blankQty: 0, negativeQty: 0, textNumbers: 0 };
  const want = opts.issues ?? {};
  const victims = (k: number) => {
    const set = new Set<number>();
    while (set.size < Math.min(k, rows.length)) set.add(int(r, 0, rows.length - 1));
    return [...set];
  };
  for (const i of victims(want.branchSpelling ?? 0)) {
    const b = rows[i].branch;
    rows[i].branch = pick(r, [b.toLowerCase(), ` ${b}`, `${b} `, b.toUpperCase(), b.length > 5 ? b.slice(0, -1) : b + "e"]);
    issues.branchSpelling++;
  }
  for (const i of victims(want.categoryCase ?? 0)) {
    rows[i].category = pick(r, [rows[i].category.toLowerCase(), `${rows[i].category} `, rows[i].category.toUpperCase()]);
    issues.categoryCase++;
  }
  for (const i of victims(want.invalidDates ?? 0)) {
    const [y, m] = rows[i].date.split("-");
    rows[i].date = pick(r, [`${y}-${m}-31`.replace(/-(02|04|06|09|11)-31$/, "-$1-31"), `${y}-02-30`, `31/13/${y}`, `${y}-${m}-00`]);
    if (/^\d{4}-(01|03|05|07|08|10|12)-31$/.test(rows[i].date)) rows[i].date = `${y}-02-30`;
    issues.invalidDates++;
  }
  for (const i of victims(want.blankQty ?? 0)) {
    rows[i].qty = null;
    issues.blankQty++;
  }
  for (const i of victims(want.negativeQty ?? 0)) {
    if (rows[i].qty !== null) {
      rows[i].qty = -(rows[i].qty as number);
      issues.negativeQty++;
    }
  }
  // duplicates last, copying already-messy rows (as a re-imported batch would)
  const dupCount = want.duplicates ?? 0;
  for (let k = 0; k < dupCount; k++) {
    const i = int(r, 0, rows.length - 1);
    rows.splice(int(r, i, rows.length), 0, { ...rows[i] });
    issues.duplicates++;
  }
  return { rows, clean, issues, branches: biz.branches, categories: Array.from(new Set(biz.products.map((p) => p.category))) };
}

export const txnHeader = ["Order ID", "Date", "Branch", "Product Code", "Product", "Category", "Qty", "Unit Price"];
export const txnRow = (t: Txn): (string | number | null)[] => [t.id, t.date, t.branch, t.code, t.product, t.category, t.qty, t.price];

/** Monthly sales by category for one year. */
export function monthlyByCategory(seed: number, biz: Business, categories: string[], base: number): number[][] {
  const r = seedRand(seed, `monthly-${biz.id}`);
  return MONTH_NAMES.map((_, m) => categories.map((_, j) => seasonal(r, base * (1 - j * 0.22), m, biz.id)));
}

/** Daily café data with a few closed days (blank sales). */
export function dailySales(seed: number, days: number): { date: string; customers: number | null; sales: number | null }[] {
  const r = seedRand(seed, "daily");
  const closed = new Set([int(r, 3, 9), int(r, 15, 22)]);
  return Array.from({ length: days }, (_, i) => {
    const d = i + 1;
    if (closed.has(d)) return { date: iso(2026, 11, d), customers: null, sales: null };
    const weekend = new Date(Date.UTC(2026, 10, d)).getUTCDay() % 6 === 0;
    const customers = int(r, weekend ? 150 : 90, weekend ? 240 : 170);
    return { date: iso(2026, 11, d), customers, sales: Math.round((customers * (480 + r() * 160)) / 10) * 10 };
  });
}

export const STAFF_FIRST = ["Ayesha", "Bilal", "Hamza", "Sana", "Usman", "Hira", "Fahad", "Zainab", "Ali", "Mahnoor", "Saad", "Iqra", "Danish", "Mehwish", "Omer", "Rabia", "Talha", "Kiran", "Waqas", "Noor"];
export const STAFF_LAST = ["Khan", "Ahmed", "Malik", "Qureshi", "Siddiqui", "Butt", "Raza", "Shah", "Iqbal", "Chaudhry", "Javed", "Hussain"];

import type { FlArt, FlAvatar } from "./types";

// Sample images for gig galleries and portfolio projects. They are drawn in SVG by
// src/components/freelance/SampleArt.tsx, so no image files or uploads are needed.
// All brands shown are fictional.
export const ART: FlArt[] = [
  { id: "ig-chai-grid", kind: "social-grid", title: "Instagram feed for a café", brand: "Chai Junction", category: "graphics-design", palette: ["#0f3d2e", "#f2b632", "#fbf7ee"] },
  { id: "ig-lawn-grid", kind: "social-grid", title: "Eid lawn collection posts", brand: "Zarnish", category: "digital-marketing", palette: ["#fdf2f4", "#9d174d", "#f4c6d2"] },
  { id: "ig-fitness-grid", kind: "social-grid", title: "Fitness coach carousel set", brand: "FitWithSara", category: "graphics-design", palette: ["#111827", "#22d3ee", "#f472b6"] },
  { id: "logo-terra", kind: "logo-set", title: "Logo concepts for a plant shop", brand: "Terra", category: "graphics-design", palette: ["#f7f3ec", "#3f6b4f", "#c8693d"] },
  { id: "logo-tech", kind: "logo-set", title: "Fintech logo and icon", brand: "Paisa", category: "graphics-design", palette: ["#0b1736", "#4f7cff", "#38e0b5"] },
  { id: "flyer-sale", kind: "flyer", title: "Weekend sale flyer", brand: "Kapra Bazaar", category: "graphics-design", palette: ["#fff7ed", "#ea580c", "#1f2937"] },
  { id: "flyer-event", kind: "flyer", title: "University event poster", brand: "LUMS TechFest", category: "graphics-design", palette: ["#1e1b4b", "#a78bfa", "#fde047"] },
  { id: "menu-bbq", kind: "menu", title: "BBQ restaurant menu", brand: "Saffron & Smoke", category: "graphics-design", palette: ["#1c1917", "#b91c1c", "#f5e6c8"] },
  { id: "menu-cafe", kind: "menu", title: "Café drinks board", brand: "Brew Lane", category: "graphics-design", palette: ["#f5efe6", "#6b4226", "#2f6f4f"] },
  { id: "excel-sales", kind: "excel-dashboard", title: "Sales dashboard in Excel", brand: "Desi Threads", category: "data", palette: ["#f8fafc", "#107c41", "#f59e0b"] },
  { id: "excel-hr", kind: "excel-dashboard", title: "HR attendance dashboard", brand: "Pak Textiles", category: "data", palette: ["#f8fafc", "#2563eb", "#10b981"] },
  { id: "sheet-clean", kind: "spreadsheet", title: "Cleaned customer data", brand: "Order list", category: "data", palette: ["#ffffff", "#107c41", "#e2e8f0"] },
  { id: "sheet-model", kind: "spreadsheet", title: "Startup financial model", brand: "3-year model", category: "data", palette: ["#ffffff", "#0f766e", "#e2e8f0"] },
  { id: "web-clinic", kind: "website", title: "Clinic website homepage", brand: "BrightSmile", category: "programming-tech", palette: ["#f0f9ff", "#0284c7", "#14b8a6"] },
  { id: "web-tour", kind: "website", title: "Tour company landing page", brand: "Northern Trails", category: "programming-tech", palette: ["#f8fafc", "#065f46", "#f59e0b"] },
  { id: "store-shopify", kind: "store", title: "Shopify store design", brand: "Petite Paws", category: "programming-tech", palette: ["#fff7f2", "#f97316", "#0f172a"] },
  { id: "article-fintech", kind: "article", title: "Blog post: invoicing abroad", brand: "Freelancer's Guide", category: "writing-translation", palette: ["#ffffff", "#1d4ed8", "#0f172a"] },
  { id: "article-travel", kind: "article", title: "Travel guide: 5 days in Hunza", brand: "Trail Notes", category: "writing-translation", palette: ["#ffffff", "#047857", "#0f172a"] },
  { id: "translate-app", kind: "translation", title: "English to Urdu app strings", brand: "Sabaq", category: "writing-translation", palette: ["#ffffff", "#7c3aed", "#0f172a"] },
  { id: "ad-skincare", kind: "ad-creative", title: "Skincare ad creatives", brand: "Glow Theory", category: "digital-marketing", palette: ["#fff1e6", "#db2777", "#f59e0b"] },
  { id: "ad-food", kind: "ad-creative", title: "Food delivery ad set", brand: "Nashta Box", category: "digital-marketing", palette: ["#fef3c7", "#c2410c", "#065f46"] },
  { id: "seo-audit", kind: "seo-report", title: "SEO audit report", brand: "Site audit", category: "digital-marketing", palette: ["#ffffff", "#16a34a", "#0f172a"] },
  { id: "va-calendar", kind: "va-inbox", title: "Inbox and calendar system", brand: "Founder's week", category: "virtual-assistance", palette: ["#ffffff", "#4f46e5", "#0f172a"] },
  { id: "reel-fitness", kind: "reel", title: "Workout Reels with captions", brand: "Coach Ayesha", category: "video-animation", palette: ["#0f172a", "#f43f5e", "#fde047"] },
  { id: "reel-food", kind: "reel", title: "Recipe short video", brand: "Desi Kitchen", category: "video-animation", palette: ["#1c1917", "#f59e0b", "#ffffff"] },
  { id: "brand-kit", kind: "brand-kit", title: "Brand kit: colours and type", brand: "Noor Skin", category: "graphics-design", palette: ["#fffbf5", "#be185d", "#334155"] },
  { id: "slides-pitch", kind: "slides", title: "Startup pitch deck", brand: "AgriLink", category: "graphics-design", palette: ["#f0fdf4", "#15803d", "#0f172a"] },
];

export function getArt(id: string): FlArt | undefined {
  return ART.find((a) => a.id === id);
}

export const AVATARS: FlAvatar[] = [
  { id: "a1", skin: "#c68a5c", hair: "#1f1a17", style: "short", shirt: "#0a8458", bg: "#d3f5e5" },
  { id: "a2", skin: "#e0a77a", hair: "#2b211c", style: "hijab", shirt: "#4451bd", bg: "#dfe3ff" },
  { id: "a3", skin: "#a8714b", hair: "#120f0d", style: "curly", shirt: "#c3432d", bg: "#ffdcd5" },
  { id: "a4", skin: "#d39a6a", hair: "#3b2a20", style: "long", shirt: "#bd780b", bg: "#fdeec2" },
  { id: "a5", skin: "#8d5a3b", hair: "#111111", style: "cap", shirt: "#0f172a", bg: "#e2e8f0" },
  { id: "a6", skin: "#e8b48a", hair: "#5b3a24", style: "bun", shirt: "#0e7490", bg: "#cffafe" },
  { id: "a7", skin: "#b67c52", hair: "#1c1917", style: "hijab", shirt: "#0a8458", bg: "#ecfdf5" },
  { id: "a8", skin: "#cf9468", hair: "#2a1d15", style: "short", shirt: "#7c3aed", bg: "#ede9fe" },
];

export const AVATAR_COLORS = ["#0a8458", "#4451bd", "#c3432d", "#bd780b", "#0e7490", "#7c3aed", "#be185d", "#334155"];

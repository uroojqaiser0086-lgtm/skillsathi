import type { FlCategory } from "./types";

// Service categories, modelled on how Fiverr and Upwork group work. Prices are typical
// ranges for new sellers, for guidance only.
export const CATEGORIES: FlCategory[] = [
  {
    id: "graphics-design",
    name: { en: "Graphics & Design", ur: "Graphics aur Design" },
    icon: "palette",
    skills: ["Adobe Illustrator", "Adobe Photoshop", "Canva", "Figma", "Logo Design", "Brand Identity", "Social Media Design", "Flyer Design", "Menu Design", "Typography", "Print Design"],
    subcategories: [
      {
        id: "logo-design",
        name: { en: "Logo Design", ur: "Logo Design" },
        keywords: ["logo", "brand", "identity", "icon", "wordmark", "vector"],
        priceGuide: { basic: [10, 40], premium: [80, 250] },
        features: ["Logo concepts", "Transparent PNG", "Vector file (AI, SVG)", "Source file", "Social media kit", "Brand colour palette", "Stationery design", "3D mockup", "Commercial use"],
        tagIdeas: ["logo design", "minimalist logo", "brand identity", "business logo", "modern logo"],
      },
      {
        id: "social-media-design",
        name: { en: "Social Media Design", ur: "Social Media Design" },
        keywords: ["instagram", "post", "facebook", "social", "story", "carousel", "template", "canva"],
        priceGuide: { basic: [10, 30], premium: [60, 180] },
        features: ["Number of designs", "Instagram feed posts", "Story designs", "Carousel posts", "Editable Canva templates", "Caption writing", "Source file", "Commercial use"],
        tagIdeas: ["instagram post", "social media design", "canva templates", "facebook post", "carousel design"],
      },
      {
        id: "flyer-design",
        name: { en: "Flyer & Brochure", ur: "Flyer aur Brochure" },
        keywords: ["flyer", "brochure", "poster", "print", "leaflet", "pamphlet"],
        priceGuide: { basic: [10, 30], premium: [50, 150] },
        features: ["Single-sided design", "Double-sided design", "Print-ready PDF", "Source file", "Bleed and crop marks", "Stock images", "Commercial use"],
        tagIdeas: ["flyer design", "brochure", "event poster", "print design", "business flyer"],
      },
      {
        id: "menu-design",
        name: { en: "Menu Design", ur: "Menu Design" },
        keywords: ["menu", "restaurant", "cafe", "food", "print", "board"],
        priceGuide: { basic: [15, 40], premium: [80, 200] },
        features: ["Menu pages", "Print-ready PDF", "Digital menu (QR)", "Food photo editing", "Source file", "Commercial use"],
        tagIdeas: ["menu design", "restaurant menu", "cafe menu", "food menu", "digital menu"],
      },
      {
        id: "presentation-design",
        name: { en: "Presentation Design", ur: "Presentation Design" },
        keywords: ["pitch", "deck", "presentation", "slides", "powerpoint", "google slides", "investor"],
        priceGuide: { basic: [15, 50], premium: [120, 400] },
        features: ["Number of slides", "Custom infographics", "Icons and illustrations", "Editable source file", "Speaker notes", "Commercial use"],
        tagIdeas: ["pitch deck", "powerpoint design", "presentation", "google slides", "investor deck"],
      },
    ],
  },
  {
    id: "digital-marketing",
    name: { en: "Digital Marketing", ur: "Digital Marketing" },
    icon: "megaphone",
    skills: ["Social Media Marketing", "Facebook Ads", "Instagram Marketing", "Content Calendar", "Meta Business Suite", "Community Management", "SEO", "Keyword Research", "Google Analytics", "WhatsApp Marketing", "Copywriting"],
    subcategories: [
      {
        id: "social-media-marketing",
        name: { en: "Social Media Marketing", ur: "Social Media Marketing" },
        keywords: ["social media", "instagram", "facebook", "tiktok", "content", "calendar", "engagement", "posting", "community", "followers"],
        priceGuide: { basic: [20, 60], premium: [150, 500] },
        features: ["Content calendar", "Posts per month", "Captions and hashtags", "Story posts", "Community management", "Monthly report", "Competitor research", "Page setup"],
        tagIdeas: ["social media manager", "instagram marketing", "content calendar", "facebook page", "social media marketing"],
      },
      {
        id: "paid-social",
        name: { en: "Facebook & Instagram Ads", ur: "Facebook aur Instagram Ads" },
        keywords: ["ads", "facebook ads", "meta", "campaign", "roas", "pixel", "targeting", "audience", "conversion", "retargeting"],
        priceGuide: { basic: [30, 80], premium: [200, 600] },
        features: ["Campaign setup", "Audience research", "Ad copy", "Ad creatives", "Pixel setup", "A/B testing", "Weekly report", "Retargeting setup"],
        tagIdeas: ["facebook ads", "meta ads", "instagram ads", "ads manager", "ppc"],
      },
      {
        id: "seo",
        name: { en: "SEO", ur: "SEO" },
        keywords: ["seo", "google", "ranking", "keyword", "audit", "backlink", "on-page", "search", "traffic"],
        priceGuide: { basic: [25, 60], premium: [150, 450] },
        features: ["Site audit", "Keyword research", "On-page fixes", "Competitor analysis", "Google Business Profile", "Monthly report", "Meta titles and descriptions"],
        tagIdeas: ["seo audit", "keyword research", "on page seo", "local seo", "google ranking"],
      },
    ],
  },
  {
    id: "writing-translation",
    name: { en: "Writing & Translation", ur: "Writing aur Translation" },
    icon: "pen",
    skills: ["Blog Writing", "Article Writing", "Copywriting", "Product Descriptions", "SEO Writing", "Proofreading", "English to Urdu Translation", "Urdu to English Translation", "Content Strategy", "Technical Writing"],
    subcategories: [
      {
        id: "articles-blogs",
        name: { en: "Articles & Blog Posts", ur: "Articles aur Blog Posts" },
        keywords: ["blog", "article", "writing", "content", "seo", "research", "words", "post"],
        priceGuide: { basic: [10, 30], premium: [60, 200] },
        features: ["Words", "Topic research", "SEO keywords", "Plagiarism check", "References", "Meta description", "Images sourced"],
        tagIdeas: ["blog writing", "article writer", "seo content", "content writing", "blog post"],
      },
      {
        id: "copywriting",
        name: { en: "Copywriting", ur: "Copywriting" },
        keywords: ["copy", "product description", "ad copy", "landing page", "sales", "etsy", "shopify", "brand voice"],
        priceGuide: { basic: [10, 30], premium: [60, 220] },
        features: ["Number of descriptions", "SEO keywords", "Brand voice guide", "Headlines", "Bullet points", "Revisions included"],
        tagIdeas: ["product description", "copywriting", "sales copy", "etsy listing", "ad copy"],
      },
      {
        id: "translation",
        name: { en: "Translation", ur: "Translation" },
        keywords: ["translation", "translate", "urdu", "english", "localization", "localisation", "native", "proofread"],
        priceGuide: { basic: [10, 25], premium: [50, 150] },
        features: ["Words translated", "Proofreading", "Localisation for Pakistan", "Formatting kept", "Glossary", "Native speaker check"],
        tagIdeas: ["english to urdu", "urdu translation", "translation", "localization", "app translation"],
      },
    ],
  },
  {
    id: "data",
    name: { en: "Data & Excel", ur: "Data aur Excel" },
    icon: "table",
    skills: ["Microsoft Excel", "Google Sheets", "Pivot Tables", "Data Cleaning", "Data Entry", "Dashboards", "XLOOKUP", "Power Query", "Data Visualization", "Financial Modeling", "Shopify Product Upload"],
    subcategories: [
      {
        id: "excel",
        name: { en: "Excel & Google Sheets", ur: "Excel aur Google Sheets" },
        keywords: ["excel", "sheets", "spreadsheet", "pivot", "formula", "dashboard", "vlookup", "xlookup", "clean", "report", "model"],
        priceGuide: { basic: [10, 35], premium: [80, 300] },
        features: ["Data cleaning", "Formulas", "Pivot tables", "Dashboard", "Charts", "Automation", "Video walkthrough", "Source file"],
        tagIdeas: ["excel dashboard", "google sheets", "data cleaning", "excel formulas", "pivot tables"],
      },
      {
        id: "data-entry",
        name: { en: "Data Entry", ur: "Data Entry" },
        keywords: ["data entry", "copy paste", "product upload", "listing", "typing", "web research", "shopify", "csv"],
        priceGuide: { basic: [5, 20], premium: [40, 120] },
        features: ["Number of entries", "Web research", "Product upload", "CSV or Excel file", "Accuracy check", "Fast delivery"],
        tagIdeas: ["data entry", "product upload", "web research", "copy paste", "shopify data entry"],
      },
    ],
  },
  {
    id: "virtual-assistance",
    name: { en: "Virtual Assistance", ur: "Virtual Assistance" },
    icon: "headset",
    skills: ["Virtual Assistant", "Email Management", "Calendar Management", "Google Workspace", "Notion", "HubSpot", "Customer Support", "Live Chat", "Shopify", "Gorgias", "Lead Generation"],
    subcategories: [
      {
        id: "virtual-assistant",
        name: { en: "Virtual Assistant", ur: "Virtual Assistant" },
        keywords: ["assistant", "inbox", "email", "calendar", "schedule", "crm", "hubspot", "notion", "admin", "research", "organised", "organized"],
        priceGuide: { basic: [10, 30], premium: [80, 250] },
        features: ["Hours of support", "Inbox management", "Calendar scheduling", "CRM updates", "Research", "Daily report", "Same-day replies"],
        tagIdeas: ["virtual assistant", "admin support", "email management", "executive assistant", "personal assistant"],
      },
      {
        id: "customer-support",
        name: { en: "Customer Support", ur: "Customer Support" },
        keywords: ["support", "customer", "chat", "tickets", "email", "shopify", "gorgias", "zendesk", "refund", "night", "shift"],
        priceGuide: { basic: [10, 30], premium: [80, 250] },
        features: ["Hours of support", "Live chat", "Email tickets", "Order tracking", "Refund handling", "Daily summary", "US time zone cover"],
        tagIdeas: ["customer support", "live chat", "shopify support", "email support", "chat agent"],
      },
    ],
  },
  {
    id: "video-animation",
    name: { en: "Video & Animation", ur: "Video aur Animation" },
    icon: "clapperboard",
    skills: ["Video Editing", "CapCut", "Adobe Premiere Pro", "Reels Editing", "Captions and Subtitles", "Motion Graphics", "YouTube Editing", "Thumbnail Design"],
    subcategories: [
      {
        id: "reels-shorts",
        name: { en: "Reels & Short Videos", ur: "Reels aur Short Videos" },
        keywords: ["reels", "shorts", "tiktok", "video", "edit", "captions", "subtitles", "hook", "capcut", "premiere", "trending"],
        priceGuide: { basic: [10, 30], premium: [80, 250] },
        features: ["Number of videos", "Captions and subtitles", "Background music", "Hook and text overlays", "Colour correction", "Thumbnail", "Source file"],
        tagIdeas: ["reels editing", "short video editing", "tiktok editing", "youtube shorts", "video editor"],
      },
    ],
  },
  {
    id: "programming-tech",
    name: { en: "Websites & Tech", ur: "Websites aur Tech" },
    icon: "code",
    skills: ["WordPress", "Elementor", "Shopify", "HTML", "CSS", "Website Design", "Landing Pages", "Website Speed", "Google Business Profile"],
    subcategories: [
      {
        id: "wordpress",
        name: { en: "WordPress Websites", ur: "WordPress Websites" },
        keywords: ["wordpress", "website", "elementor", "pages", "responsive", "booking", "domain", "hosting", "landing"],
        priceGuide: { basic: [40, 120], premium: [300, 900] },
        features: ["Number of pages", "Responsive design", "Contact form", "Booking or WhatsApp button", "Speed optimisation", "Basic SEO", "Content upload"],
        tagIdeas: ["wordpress website", "elementor", "business website", "landing page", "website design"],
      },
      {
        id: "shopify",
        name: { en: "Shopify Stores", ur: "Shopify Stores" },
        keywords: ["shopify", "store", "ecommerce", "e-commerce", "theme", "products", "checkout", "apps"],
        priceGuide: { basic: [40, 120], premium: [300, 900] },
        features: ["Theme setup", "Product upload", "Payment setup", "Apps setup", "Responsive design", "Store pages"],
        tagIdeas: ["shopify store", "shopify website", "ecommerce store", "shopify design", "dropshipping store"],
      },
    ],
  },
];

export const ALL_SKILLS: string[] = Array.from(new Set(CATEGORIES.flatMap((c) => c.skills))).sort((a, b) => a.localeCompare(b));

export function getCategory(id: string): FlCategory | undefined {
  return CATEGORIES.find((c) => c.id === id);
}

export function getSubcategory(catId: string, subId: string) {
  return getCategory(catId)?.subcategories.find((s) => s.id === subId);
}

export const LANGUAGES = ["English", "Urdu", "Punjabi", "Sindhi", "Pashto", "Saraiki", "Balochi", "Arabic", "Hindko"];
export const LANGUAGE_LEVELS = [
  { id: "basic", name: { en: "Basic", ur: "Basic" } },
  { id: "conversational", name: { en: "Conversational", ur: "Baat cheet" } },
  { id: "fluent", name: { en: "Fluent", ur: "Rawan" } },
  { id: "native", name: { en: "Native or bilingual", ur: "Madri zuban" } },
] as const;

export const PK_CITIES = ["Lahore", "Karachi", "Islamabad", "Rawalpindi", "Faisalabad", "Multan", "Peshawar", "Quetta", "Sialkot", "Gujranwala", "Hyderabad", "Abbottabad", "Bahawalpur", "Sukkur"];

export const EXPERIENCE_LEVELS = [
  { id: "entry", name: { en: "Entry level", ur: "Entry level" }, hint: { en: "I'm new to this work", ur: "Main is kaam mein naya hoon" } },
  { id: "intermediate", name: { en: "Intermediate", ur: "Intermediate" }, hint: { en: "I have some paid experience", ur: "Kuch paid tajurba hai" } },
  { id: "expert", name: { en: "Expert", ur: "Expert" }, hint: { en: "I have deep, proven experience", ur: "Gehra, sabit tajurba hai" } },
] as const;

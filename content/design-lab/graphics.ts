// Original vector graphics for the Design Studio (drawn for SkillSathi, 24×24 view box).
// One colour each, so learners practise using their palette.
export type Graphic = { id: string; name: string; d: string; tags: string[] };

export const GRAPHICS: Graphic[] = [
  { id: "star", name: "Star", d: "M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7.1L12 17.3 5.8 21l1.6-7.1L2 9.2l7.1-.6z", tags: ["rating", "review"] },
  { id: "heart", name: "Heart", d: "M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.7 4.5c2.1 0 3.6 1.2 5.3 3.1 1.7-1.9 3.2-3.1 5.3-3.1 3.7 0 5.8 3.9 4.3 7.3C19.5 16.4 12 21 12 21z", tags: ["love", "wellness"] },
  { id: "burst", name: "Sale burst", d: "M12 1l2.2 3.3 3.9-.9.4 4 3.6 1.7-1.9 3.5 1.9 3.5-3.6 1.7-.4 4-3.9-.9L12 23l-2.2-3.3-3.9.9-.4-4-3.6-1.7L3.8 12 1.9 8.5l3.6-1.7.4-4 3.9.9z", tags: ["sale", "offer", "badge"] },
  { id: "leaf", name: "Leaf", d: "M20 3C9 3 4 9 4 15c0 2 .6 3.6 1.4 4.8L3 22l1.4 1 2.3-2.3C8 21.6 9.5 22 11 22c6 0 10-5 9-19zM8 18c2-4 5-7 9-9-3 3-6 6-8 10z", tags: ["nature", "organic", "skincare"] },
  { id: "cup", name: "Chai cup", d: "M4 8h13v5a6 6 0 0 1-6 6H10a6 6 0 0 1-6-6zM17 9h1.5a3 3 0 0 1 0 6H17v-2h1.5a1 1 0 0 0 0-2H17zM3 20h16v2H3zM8 2c1 1.2 1 2.3 0 3.5M11.5 2c1 1.2 1 2.3 0 3.5", tags: ["cafe", "food", "chai"] },
  { id: "bag", name: "Shopping bag", d: "M5 7h14l1 15H4zM8 7a4 4 0 0 1 8 0h-2a2 2 0 0 0-4 0z", tags: ["shop", "retail", "sale"] },
  { id: "tag", name: "Price tag", d: "M2 12V3h9l11 11-9 9zM7 6a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z", tags: ["price", "offer"] },
  { id: "phone", name: "Phone", d: "M6.6 2h3l1.5 4.5-2 1.6a12 12 0 0 0 6.8 6.8l1.6-2L22 14.4v3a2.6 2.6 0 0 1-2.8 2.6C10.5 19.4 4.6 13.5 4 4.8A2.6 2.6 0 0 1 6.6 2z", tags: ["contact", "call", "whatsapp"] },
  { id: "pin", name: "Location pin", d: "M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z", tags: ["address", "location"] },
  { id: "clock", name: "Clock", d: "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm1 10.6l3.5 2.1-1 1.7L11 13.2V6h2z", tags: ["time", "hours", "event"] },
  { id: "calendar", name: "Calendar", d: "M7 2h2v2h6V2h2v2h3v18H4V4h3zm-1 8v10h12V10zm2 2h3v3H8z", tags: ["date", "event"] },
  { id: "arrow", name: "Arrow", d: "M3 11h13.2l-5-5L12.6 4.6 20 12l-7.4 7.4-1.4-1.4 5-5H3z", tags: ["cta", "direction"] },
  { id: "sparkle", name: "Sparkle", d: "M12 1l2.4 7.6L22 11l-7.6 2.4L12 21l-2.4-7.6L2 11l7.6-2.4z", tags: ["new", "shine", "beauty"] },
  { id: "moon", name: "Crescent moon", d: "M14.5 2A9.5 9.5 0 1 0 22 15.2 7.5 7.5 0 1 1 14.5 2z", tags: ["eid", "ramadan", "night"] },
  { id: "check", name: "Check mark", d: "M9 16.2L4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z", tags: ["done", "benefit"] },
  { id: "bolt", name: "Lightning", d: "M13 2L4 14h6l-1 8 9-12h-6z", tags: ["fast", "tech", "energy"] },
  { id: "laptop", name: "Laptop", d: "M4 5h16v10H4zm2 2v6h12V7zM2 17h20l-1 2H3z", tags: ["tech", "course", "online"] },
  { id: "chat", name: "Chat bubble", d: "M3 4h18v12H8l-5 4z", tags: ["message", "contact"] },
  { id: "dish", name: "Dish", d: "M3 17h18v2H3zM12 6a8 8 0 0 1 8 9H4a8 8 0 0 1 8-9zm-1-3h2v2h-2z", tags: ["food", "restaurant"] },
  { id: "scissors", name: "Scissors", d: "M6 3a3 3 0 1 0 1.9 5.3L10.6 11 7.9 13.7A3 3 0 1 0 9.3 15L12 12.4l7 7 2-1L8.6 6A3 3 0 0 0 6 3zm0 2a1 1 0 1 1 0 2 1 1 0 0 1 0-2zm0 10a1 1 0 1 1 0 2 1 1 0 0 1 0-2zM14 9.6L19 4.6l2 1L15.4 11z", tags: ["fashion", "tailor", "salon"] },
];

export const getGraphic = (id: string) => GRAPHICS.find((g) => g.id === id) ?? GRAPHICS[0];

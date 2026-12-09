// Sample Freelancing Lab data for tests: a good profile, a thin one, and proposals.
import type { FlGig, FlProfile, FlProposalInput } from "@/lib/freelance/model";

export function goodProfile(): FlProfile {
  return {
    displayName: "Ayesha Khan",
    avatar: { kind: "avatar", id: "a2" },
    title: "Social Media Manager for Fashion and Food Brands",
    category: "digital-marketing",
    subcategory: "social-media-marketing",
    overview:
      "I help Pakistani fashion and food brands grow on Instagram and Facebook with a clear content calendar, captions in English and Roman Urdu, and posts that turn followers into WhatsApp orders.\n\nIn the last year I managed pages for a Lahore bakery and a student clothing brand, growing one page from 2,000 to 9,500 followers in four months.\n\n- Content calendars and Canva posts\n- Meta Business Suite scheduling\n- Weekly reports on reach, engagement and DMs\n\nSend me a message with your page link and I'll suggest three quick wins.",
    skills: ["Social Media Marketing", "Instagram Marketing", "Content Calendar", "Canva", "Meta Business Suite", "Copywriting"],
    languages: [
      { name: "English", level: "fluent" },
      { name: "Urdu", level: "native" },
    ],
    experience: "intermediate",
    hourlyRate: 10,
    city: "Lahore",
    portfolio: [
      {
        id: "p1",
        title: "Eid lawn launch for a student clothing brand",
        description: "Planned a 3-week Eid launch calendar, designed 12 carousel posts in Canva and wrote Roman Urdu captions. Reach grew 3x and DM orders doubled during launch week.",
        artId: "ig-lawn-grid",
        category: "digital-marketing",
        skills: ["Social Media Marketing", "Canva"],
        role: "Social media manager",
      },
      {
        id: "p2",
        title: "Instagram feed for a café",
        description: "Built a consistent green and yellow feed with 15 editable Canva templates so café staff could post daily specials themselves.",
        artId: "ig-chai-grid",
        category: "graphics-design",
        skills: ["Canva", "Social Media Design"],
        role: "Designer",
      },
    ],
    education: [{ id: "e1", school: "LUMS", degree: "BSc", field: "Management Science", from: 2023, to: 2027 }],
    certifications: [{ id: "c1", name: "Social Media Management", issuer: "SkillSathi", year: 2026 }],
  };
}

export function thinProfile(): FlProfile {
  return {
    displayName: "Ali",
    avatar: { kind: "initials", color: "#0a8458" },
    title: "Freelancer",
    category: "",
    subcategory: "",
    overview: "Hi, I am Ali. I am hardworking and dedicated.",
    skills: ["Canva"],
    languages: [{ name: "English", level: "basic" }],
    experience: "entry",
    hourlyRate: 2,
    city: "",
    portfolio: [],
    education: [],
    certifications: [],
  };
}

export const STRONG_COVER = `Hi Hira, your Eid lawn launch in five weeks is the perfect moment to win back the engagement Zarnish Studio has lost, and I'd love to run it with you.

My plan for the launch:
- Week 1: a 30-day content calendar with a teaser phase (fabric close-ups, countdown stories) before the reveal
- Captions in English and Roman Urdu that sound premium but warm, with clear DM and WhatsApp calls to action
- Canva carousels and stories from your shoot, scheduled in Meta Business Suite
- Launch week: I'll reply to comments and DMs every evening and send you a weekly report on reach, engagement and DM enquiries

I have managed a similar Eid launch for a student clothing brand in Lahore: reach grew 3x and DM orders doubled (attached).

Could you share your last three months of Instagram insights so I can suggest the first week's posts?`;

export function strongProposal(): FlProposalInput {
  return {
    jobSlug: "social-media-manager-lawn-brand",
    coverLetter: STRONG_COVER,
    bid: 12,
    timeline: "",
    answers: [
      "I managed the Instagram page of a student clothing brand during Eid. My teaser carousels and Roman Urdu captions grew reach 3x and doubled DM orders in launch week.",
      "Two weeks of teasers: fabric close-ups, countdown stories, a behind-the-scenes Reel from the shoot, and a 'guess the print' poll to bring engagement back before launch day.",
    ],
    portfolioIds: ["p1"],
  };
}

export function weakProposal(): FlProposalInput {
  return {
    jobSlug: "social-media-manager-lawn-brand",
    coverLetter:
      "Dear Sir/Madam, I have read your job description carefully and I am the best fit for this job. I am hardworking and I can do this job. Please give me a chance, I really need this job. I will do my best work for you!!! Thanks plz reply.",
    bid: 3,
    timeline: "",
    answers: ["yes", "I will post a lot"],
    portfolioIds: [],
  };
}

export function goodGig(): FlGig {
  return {
    title: "I will design 10 engaging Instagram posts for your café or restaurant",
    category: "graphics-design",
    subcategory: "social-media-design",
    tags: ["instagram post", "social media design", "canva templates", "restaurant", "cafe"],
    description:
      "Struggling to keep your café's Instagram looking consistent? I design scroll-stopping posts that match your brand and bring customers through the door.\n\nWhat you get:\n- Custom Instagram posts in your brand colours\n- Editable Canva templates your staff can update on a phone\n- Captions with local hashtags\n\nWhy work with me: I have designed feeds for two cafés in Lahore and Islamabad, and both now post daily without a designer.\n\nMessage me before ordering so we can talk about your menu and style.",
    packages: {
      basic: { name: "Starter", description: "3 Instagram posts in your brand style", price: 15, deliveryDays: 3, revisions: 1, features: ["Number of designs", "Instagram feed posts"] },
      standard: { name: "Growth", description: "6 posts plus 3 stories and captions", price: 35, deliveryDays: 4, revisions: 2, features: ["Number of designs", "Instagram feed posts", "Story designs", "Caption writing"] },
      premium: { name: "Complete Feed", description: "10 posts, 5 stories, editable Canva templates", price: 70, deliveryDays: 6, revisions: 3, features: ["Number of designs", "Instagram feed posts", "Story designs", "Caption writing", "Editable Canva templates", "Commercial use"] },
    },
    gallery: ["ig-chai-grid", "menu-cafe", "brand-kit"],
    faqs: [
      { id: "f1", q: "What do you need from me?", a: "Your logo, brand colours, menu items and any photos you'd like used. I can source stock photos if needed." },
      { id: "f2", q: "Can I edit the designs later?", a: "Yes. The Premium package includes editable Canva templates so your staff can change text and photos on a phone." },
      { id: "f3", q: "Do you offer rush delivery?", a: "Yes, message me before ordering and I can usually deliver the Starter package within 24 hours for a small extra." },
    ],
    requirements: [
      { id: "r1", q: "Please share your logo, brand colours and 2 or 3 Instagram accounts whose style you like.", required: true },
      { id: "r2", q: "Which menu items or offers should the posts feature?", required: true },
    ],
  };
}

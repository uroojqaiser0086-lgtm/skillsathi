// Campaign builders shared by the Marketing Lab unit and integration tests.
import { getBusiness, type FbCampaignConfig } from "@content/lab";
import { addDaysIso, emptyConfig } from "@/lib/lab/fbConfig";

export const TODAY = "2026-12-09";

export function good(slug: string, budget = 20_000, days = 7): FbCampaignConfig {
  const b = getBusiness(slug)!;
  const c = emptyConfig(b, TODAY);
  const obj = b.bestObjectives[0];
  c.campaign.objective = obj;
  const dest = obj === "awareness" ? "page" : b.landing[0].destination;
  c.adSet.destination = dest;
  c.adSet.locations = [...b.ideal.cities];
  c.adSet.ageMin = b.ideal.ageMin;
  c.adSet.ageMax = b.ideal.ageMax;
  c.adSet.gender = b.ideal.gender;
  c.adSet.interests = b.ideal.interests.slice(0, 3);
  c.adSet.behaviours = b.ideal.behaviours.slice(0, 1);
  c.adSet.budgetType = "lifetime";
  c.adSet.budget = budget;
  c.adSet.endDate = addDaysIso(c.adSet.startDate, days - 1);
  c.ad.creativeId = b.creatives[0].id;
  c.ad.primaryText = `${b.products[0].name.en} for PKR ${b.products[0].price}. ${b.offer.en}. Order now in ${b.ideal.cities[0]}. ${b.keywords.slice(0, 3).join(", ")}`;
  c.ad.headline = `${b.keywords[0]} ${b.keywords[1]}`;
  c.ad.cta = obj === "leads" ? "sign_up" : dest === "whatsapp" ? "send_whatsapp" : obj === "awareness" ? "learn_more" : "shop_now";
  c.ad.url = b.landing.find((l) => l.destination === dest)?.url ?? b.landing[0].url;
  return c;
}

export function bad(slug: string, budget = 20_000): FbCampaignConfig {
  const b = getBusiness(slug)!;
  const c = good(slug, budget);
  c.campaign.objective = "engagement";
  c.adSet.destination = "page";
  c.adSet.locations = ["quetta"];
  c.adSet.gender = b.ideal.gender === "women" ? "men" : "women";
  c.adSet.ageMin = 50;
  c.adSet.ageMax = 65;
  c.adSet.interests = ["cricket"];
  c.ad.creativeId = b.creatives[2].id;
  c.ad.primaryText = "BEST DEALS EVER!!!! BUY NOW!!!!";
  c.ad.cta = "contact_us";
  return c;
}


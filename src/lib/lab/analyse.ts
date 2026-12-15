// Turns a simulated result into plain-language lessons: what worked, what didn't,
// and what to try next. Rules only (instant, free); the Mentor can go deeper with AI.
import { OBJECTIVES, PLACEMENTS, type Bi, type FbCampaignConfig, type LabBusiness } from "@content/lab";
import { breadth, marketShare, type SimResult } from "./simulate";

export type Verdict = "good" | "ok" | "poor";
export type Analysis = {
  worked: Bi[];
  didnt: Bi[];
  audience: { verdict: Verdict; text: Bi };
  budget: { verdict: Verdict; text: Bi };
  ad: { verdict: Verdict; text: Bi };
  next: Bi[];
};

const pkr = (n: number) => `PKR ${Math.round(n).toLocaleString("en-PK")}`;
const v = (x: number): Verdict => (x >= 0.8 ? "good" : x >= 0.55 ? "ok" : "poor");

export function analyse(c: FbCampaignConfig, b: LabBusiness, r: SimResult): Analysis {
  const f = r.factors;
  const worked: Bi[] = [];
  const didnt: Bi[] = [];
  const next: Bi[] = [];
  const obj = OBJECTIVES.find((o) => o.id === c.campaign.objective);
  const best = b.bestObjectives.map((o) => OBJECTIVES.find((x) => x.id === o)!.name.en).join(" or ");
  const cr = b.creatives.find((x) => x.id === c.ad.creativeId);

  // Objective
  if (f.objective >= 0.95) worked.push({ en: `${obj?.name.en} fits the business goal, so Facebook looked for the right kind of people.`, ur: `${obj?.name.ur} business goal se milta hai, is liye Facebook ne sahi qism ke log dhoonde.` });
  else {
    didnt.push({
      en: `The ${obj?.name.en} objective doesn't match the goal "${b.goal.en}". Facebook optimised for the wrong result.`,
      ur: `${obj?.name.ur} objective goal "${b.goal.ur}" se nahi milta. Facebook ne ghalat nateeje ke liye optimise kiya.`,
    });
    next.push({ en: `Try the ${best} objective next time.`, ur: `Agli baar ${best} objective try karein.` });
  }

  // Audience
  const share = marketShare(c, b);
  const br = breadth(r.audienceSize);
  let audText: Bi;
  if (share < 0.5)
    audText = {
      en: `Only about ${Math.round(share * 100)}% of the people reached were in ${b.name}'s market (city, age or gender didn't match). ${b.ideal.note.en}`,
      ur: `Pohanche gaye logon mein se sirf taqreeban ${Math.round(share * 100)}% ${b.name} ki market mein thay (shehar, umar ya gender nahi mila). ${b.ideal.note.ur}`,
    };
  else if (br === "too_narrow")
    audText = {
      en: `The audience (about ${r.audienceSize.toLocaleString("en-PK")} people) is too narrow. The same people saw the ad ${r.frequency} times on average and costs went up.`,
      ur: `Audience (taqreeban ${r.audienceSize.toLocaleString("en-PK")} log) bohat tang hai. Wahi log ad ausatan ${r.frequency} dafa dekhte rahe aur kharcha barh gaya.`,
    };
  else if (f.audience >= 0.8)
    audText = { en: "The audience matches the business's customers in location, age and interests.", ur: "Audience business ke customers se location, umar aur interests mein milti hai." };
  else
    audText = {
      en: `The audience is partly right. ${b.ideal.note.en}`,
      ur: `Audience kuch had tak sahi hai. ${b.ideal.note.ur}`,
    };
  if (f.audience >= 0.8 && share >= 0.5) worked.push({ en: "Your targeting reached the right customers.", ur: "Aap ki targeting sahi customers tak pohanchi." });
  else {
    didnt.push({ en: "Part of the budget was shown to people unlikely to buy.", ur: "Budget ka kuch hissa un logon ko dikhaya gaya jo khareedne ka kam imkaan rakhte hain." });
    // One piece of advice that fits both the cause and the objective, so tips never contradict.
    const awareness = c.campaign.objective === "awareness";
    if (share < 0.5)
      next.push(
        awareness
          ? { en: "Set location, age and gender to the business's market, but keep interests broad: awareness needs reach within the right people.", ur: "Location, umar aur gender business ki market ke mutabiq karein, lekin interests khule rakhein: awareness ko sahi logon mein reach chahiye." }
          : { en: "Set location, age and gender to the business's market, then add a few interests that match the ideal customer.", ur: "Location, umar aur gender business ki market ke mutabiq karein, phir ideal customer se milte kuch interests shamil karein." },
      );
    else if (br === "too_narrow") next.push({ en: "Widen the audience: remove a few interests or add nearby areas, keeping the same market.", ur: "Audience barhayein: kuch interests hatayein ya qareebi ilaqe shamil karein, market wahi rakhein." });
    else
      next.push(
        awareness
          ? { en: "Keep the right cities and ages, and stay broad on interests: for awareness, reach matters more than precision.", ur: "Sahi shehar aur umar rakhein, aur interests khule rakhein: awareness mein reach precision se zyada ahem hai." }
          : { en: "Keep the right cities and ages, and narrow interests to people likely to buy.", ur: "Sahi shehar aur umar rakhein, aur interests ko un logon tak mehdood karein jo khareed sakte hain." },
      );
  }
  if (r.frequency > 3) {
    didnt.push({ en: `Frequency ${r.frequency}: people saw the ad too often and stopped clicking (ad fatigue).`, ur: `Frequency ${r.frequency}: log ad bohat baar dekh kar click karna chhor gaye (ad fatigue).` });
    // Don't also suggest narrowing: widen the audience (or shorten) instead.
    for (let i = next.length - 1; i >= 0; i--) if (/narrow interests|add a few interests/.test(next[i].en)) next.splice(i, 1);
    next.push({ en: "Widen the audience or shorten the campaign to bring frequency under 3.", ur: "Frequency 3 se neeche laane ke liye audience barhayein ya campaign chhoti karein." });
  }

  // Budget
  const daily = r.totalBudget / r.days;
  let budText: Bi;
  if (r.underDelivered)
    budText = {
      en: `Only ${pkr(r.spend)} of ${pkr(r.totalBudget)} could be spent: the audience was too small for this budget.`,
      ur: `${pkr(r.totalBudget)} mein se sirf ${pkr(r.spend)} kharch ho saka: is budget ke liye audience bohat chhoti thi.`,
    };
  else if (f.budget < 0.8)
    budText = {
      en: `${pkr(daily)} a day over ${r.days} days is thin. Delivery needs a few days and enough daily budget to learn who responds.`,
      ur: `${r.days} din mein ${pkr(daily)} rozana kam hai. Delivery ko seekhne ke liye kuch din aur kaafi rozana budget chahiye.`,
    };
  else
    budText = {
      en: `${pkr(daily)} a day for ${r.days} days gave delivery enough room to learn. The first two days are always slower.`,
      ur: `${r.days} din ke liye ${pkr(daily)} rozana ne delivery ko seekhne ki jagah di. Pehle do din hamesha dheemay hote hain.`,
    };
  if (r.underDelivered) next.push({ en: "Lower the budget or widen the audience so it can be spent.", ur: "Budget kam karein ya audience barhayein taake kharch ho sake." });
  if (f.budget < 0.8) next.push({ en: "Run for at least 5 days with PKR 1,000 or more a day, or fewer days with a bigger daily budget.", ur: "Kam az kam 5 din PKR 1,000 ya zyada rozana chalayein, ya kam din zyada rozana budget ke saath." });

  // Ad
  let adText: Bi;
  if (cr) adText = cr.note;
  else adText = { en: "No creative was chosen.", ur: "Koi creative nahi chuna gaya." };
  if (f.creative >= 0.75) worked.push({ en: `The creative ("${cr?.title.en}") stopped the scroll.`, ur: `Creative ("${cr?.title.ur}") ne scroll roka.` });
  else {
    didnt.push({ en: `The creative ("${cr?.title.en}") didn't attract enough clicks.`, ur: `Creative ("${cr?.title.ur}") ne kaafi clicks nahi liye.` });
    next.push({ en: "Choose a creative that shows the product clearly, in the right shape for your placements.", ur: "Aisa creative chunein jo product saaf dikhaye, aur placements ke mutabiq shape ho." });
  }
  if (f.copy >= 0.7) worked.push({ en: "Your ad text was clear, relevant and told people what to do.", ur: "Aap ka ad text saaf, mutaliq tha aur logon ko bataya kya karna hai." });
  else {
    didnt.push({ en: "The ad text could be clearer: product, price or offer, and the next step.", ur: "Ad text zyada saaf ho sakta hai: product, price ya offer, aur agla qadam." });
    next.push({ en: "Rewrite the primary text: product + offer + city (if local) + action.", ur: "Primary text dobara likhein: product + offer + shehar (agar local) + action." });
  }
  if (f.destination < 0.8) {
    didnt.push({ en: "People landed somewhere that made it harder to buy or sign up (wrong destination or link).", ur: "Log aisi jagah pohanche jahan khareedna ya sign up karna mushkil tha (ghalat destination ya link)." });
    next.push({ en: `Send people to ${b.landing[0].label.en}.`, ur: `Logon ko ${b.landing[0].label.ur} par bhejein.` });
  }
  if (f.cta < 1) next.push({ en: "Pick a button that matches the next step, such as 'Shop now' for a store or 'Sign up' for a form.", ur: "Aisa button chunein jo agle qadam se mile, jaise store ke liye 'Shop now' ya form ke liye 'Sign up'." });

  // Placements
  const vertical = PLACEMENTS.filter((p) => p.vertical).map((p) => p.id);
  if (cr && c.adSet.placementMode === "manual") {
    const usesVertical = c.adSet.placements.some((p) => vertical.includes(p));
    if (cr.shape === "square" && c.adSet.placements.every((p) => vertical.includes(p)))
      didnt.push({ en: "A square creative in only Stories and Reels looks cropped and performs worse.", ur: "Square creative sirf Stories aur Reels mein kata hua lagta hai aur kam chalta hai." });
    else if (cr.shape === "vertical" && usesVertical && c.adSet.placements.every((p) => vertical.includes(p)))
      worked.push({ en: "Vertical video in vertical placements: a strong match.", ur: "Vertical placements mein vertical video: zabardast mel." });
  }

  // Numbers that explain themselves
  if (r.ctr < 0.6 && r.impressions > 1000)
    didnt.push({ en: `Many impressions but few clicks (CTR ${r.ctr}%). The ad was seen but didn't persuade.`, ur: `Impressions zyada lekin clicks kam (CTR ${r.ctr}%). Ad dekha gaya lekin qaail nahi kar saka.` });
  if (r.clicks > 50 && r.conversionRate < 1 && (c.campaign.objective === "sales" || c.campaign.objective === "leads"))
    didnt.push({ en: `People clicked but few converted (${r.conversionRate}%). Check the destination, offer and audience.`, ur: `Log click karte rahe lekin kam convert hue (${r.conversionRate}%). Destination, offer aur audience check karein.` });

  if (next.length === 0) next.push({ en: "Try a harder challenge, or test one change at a time (for example a different creative) to see its effect.", ur: "Mushkil challenge try karein, ya ek waqt mein ek tabdeeli test karein (jaise doosra creative) aur asar dekhein." });

  return {
    worked,
    didnt,
    audience: { verdict: share < 0.5 || br === "too_narrow" ? "poor" : v(f.audience), text: audText },
    budget: { verdict: r.underDelivered ? "poor" : v(f.budget), text: budText },
    ad: { verdict: v((f.creative + f.copy) / 2), text: adText },
    next: next.slice(0, 5),
  };
}

"use client";
// The Ads Manager simulation screens: business brief, campaign, ad set, ad and review.
import { useMemo, useState } from "react";
import { Building2, CheckCircle2, Lightbulb, MapPin, Rocket, Search, ShoppingBag, Target, Users } from "lucide-react";
import {
  AGE_MAX,
  AGE_MIN,
  BEHAVIOURS,
  BUSINESSES,
  CITIES,
  CTAS,
  DESTINATIONS,
  INTERESTS,
  LANGUAGES,
  MIN_DAILY_BUDGET,
  OBJECTIVES,
  PLACEMENTS,
  type FbCampaignConfig,
  type LabBusiness,
  type LabChallenge,
  type Placement,
} from "@content/lab";
import { ALL_PLACEMENTS, daysBetween, destinationsFor, totalBudget, type Issue } from "@/lib/lab/fbConfig";
import { checkCopy } from "@/lib/lab/copyCheck";
import { estimateDelivery } from "@/lib/lab/simulate";
import { useApp } from "../../AppProvider";
import { CreativeArt } from "../CreativeArt";
import { fmtCompact, fmtNum, fmtPkr } from "../format";
import { AdPreview } from "./AdPreview";
import { Chip, Explain, Field, IssueList, Panel, Tip, fbInput } from "./parts";

export type StepProps = {
  config: FbCampaignConfig;
  update: (fn: (c: FbCampaignConfig) => void) => void;
  business: LabBusiness;
  challenge: LabChallenge;
  issues: Issue[];
};

// ---------------------------------------------------------------- business brief

export function BusinessStep({
  business,
  challenge,
  onPick,
  canPick,
}: {
  business: LabBusiness | null;
  challenge: LabChallenge;
  onPick: (slug: string) => void;
  canPick: boolean;
}) {
  const { p } = useApp();
  const [hints, setHints] = useState(false);
  return (
    <div className="space-y-4">
      <Panel title={p(challenge.title)} help={p(challenge.brief)} id="brief">
        {challenge.goals.length > 0 && (
          <ul className="space-y-1" data-testid="challenge-goals">
            {challenge.goals.map((g, i) => (
              <li key={i} className="flex items-center gap-2 text-sm font-bold text-slate-800">
                <Target className="h-4 w-4 text-[#1b74e4]" aria-hidden /> {p(g.label)}
              </li>
            ))}
            {challenge.maxTotalBudget && (
              <li className="flex items-center gap-2 text-sm font-bold text-slate-800">
                <ShoppingBag className="h-4 w-4 text-[#1b74e4]" aria-hidden />
                {p({ en: `Budget limit: ${fmtPkr(challenge.maxTotalBudget)} in total`, ur: `Budget ki had: kul ${fmtPkr(challenge.maxTotalBudget)}` })}
              </li>
            )}
          </ul>
        )}
        {challenge.hints.length > 0 && (
          <div>
            <button type="button" className="inline-flex items-center gap-1 text-sm font-bold text-[#1b74e4]" onClick={() => setHints((h) => !h)} aria-expanded={hints}>
              <Lightbulb className="h-4 w-4" aria-hidden /> {hints ? p({ en: "Hide hints", ur: "Hints chhupayein" }) : p({ en: "Show hints", ur: "Hints dikhayein" })}
            </button>
            {hints && (
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-600">
                {challenge.hints.map((h, i) => (
                  <li key={i}>{p(h)}</li>
                ))}
              </ul>
            )}
          </div>
        )}
      </Panel>

      {canPick && (
        <Panel title={p({ en: "Choose a business to advertise", ur: "Advertise karne ke liye business chunein" })} id="pick">
          <ul className="grid gap-2 sm:grid-cols-2">
            {BUSINESSES.map((b) => (
              <li key={b.slug}>
                <button
                  type="button"
                  onClick={() => onPick(b.slug)}
                  aria-pressed={business?.slug === b.slug}
                  data-testid={`biz-${b.slug}`}
                  className={`flex w-full items-center gap-3 rounded-lg border p-3 text-left transition ${
                    business?.slug === b.slug ? "border-[#1b74e4] bg-[#e7f0fd]" : "border-slate-200 bg-white hover:border-slate-400"
                  }`}
                >
                  <span className="text-2xl" aria-hidden>
                    {b.icon}
                  </span>
                  <span>
                    <span className="block font-bold text-slate-900">{b.name}</span>
                    <span className="block text-xs text-slate-500">{p(b.category)}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      {business && (
        <Panel title={`${business.icon} ${business.name}`} help={`${p(business.category)} · ${p(business.city)}`} id="biz">
          <p className="text-sm text-slate-700">{p(business.about)}</p>
          <p className="rounded-lg bg-[#eef4fd] p-3 text-sm font-bold text-slate-800">
            <Building2 className="mr-1 inline h-4 w-4 text-[#1b74e4]" aria-hidden />
            {p({ en: "Business objective: ", ur: "Business ka maqsad: " })}
            {p(business.goal)}
          </p>
          <div>
            <h4 className="text-sm font-bold text-slate-800">{p({ en: "Products and prices", ur: "Products aur qeematein" })}</h4>
            <ul className="mt-1 grid gap-1 text-sm text-slate-700 sm:grid-cols-2">
              {business.products.map((x, i) => (
                <li key={i}>
                  {p(x.name)}: <strong>{x.price ? fmtPkr(x.price) : p({ en: "Free", ur: "Free" })}</strong>
                </li>
              ))}
            </ul>
          </div>
          <p className="text-sm text-slate-700">
            <strong>{p({ en: "Current offer: ", ur: "Abhi ka offer: " })}</strong>
            {p(business.offer)}
          </p>
          <p className="text-sm text-slate-700">
            <strong>{p({ en: "Where customers can go: ", ur: "Customers kahan ja sakte hain: " })}</strong>
            {business.landing.map((l) => p(l.label)).join(" · ")}
          </p>
          <Tip>
            {p({
              en: "Think about who buys from this business before you build. You'll pick the audience yourself; the Mentor can help if you're unsure.",
              ur: "Banane se pehle sochein is business se kaun khareedta hai. Audience aap khud chunenge; agar shak ho to Mentor madad kar sakta hai.",
            })}
          </Tip>
        </Panel>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- campaign level

export function CampaignStep({ config, update, issues }: StepProps) {
  const { p } = useApp();
  const obj = OBJECTIVES.find((o) => o.id === config.campaign.objective);
  return (
    <div className="space-y-4">
      <Explain
        q={{ en: "Campaign, ad set and ad: what's the difference?", ur: "Campaign, ad set aur ad: farq kya hai?" }}
        a={{
          en: "Ads Manager has three levels. The CAMPAIGN holds your objective (what you want). The AD SET decides who sees it, where, when and for how much (audience, placements, budget, schedule). The AD is what people actually see (image or video, text, button and link). One campaign can have several ad sets, and each ad set several ads.",
          ur: "Ads Manager ke teen levels hain. CAMPAIGN mein objective hota hai (aap kya chahte hain). AD SET tay karta hai kaun, kahan, kab aur kitne mein dekhega (audience, placements, budget, schedule). AD woh hai jo log asal mein dekhte hain (image ya video, text, button aur link). Ek campaign mein kai ad sets, aur har ad set mein kai ads ho sakte hain.",
        }}
      />
      <Panel title={p({ en: "Campaign name", ur: "Campaign ka naam" })} id="cname">
        <input
          id="campaign-name"
          className={fbInput}
          value={config.campaign.name}
          maxLength={80}
          onChange={(e) => update((c) => void (c.campaign.name = e.target.value))}
          data-testid="campaign-name"
        />
        <IssueList issues={issues} level="campaign" fields={["name"]} />
      </Panel>
      <Panel
        title={p({ en: "Campaign objective", ur: "Campaign objective" })}
        help={p({ en: "Choose what you want people to do when they see your ad. Facebook shows the ad to people most likely to do that.", ur: "Chunein ke log ad dekh kar kya karein. Facebook ad un logon ko dikhata hai jo yeh karne ka sab se zyada imkaan rakhte hain." })}
        id="obj"
      >
        <div role="radiogroup" aria-label={p({ en: "Campaign objective", ur: "Campaign objective" })} className="grid gap-2 sm:grid-cols-2">
          {OBJECTIVES.map((o) => {
            const on = config.campaign.objective === o.id;
            return (
              <button
                type="button"
                role="radio"
                aria-checked={on}
                key={o.id}
                data-testid={`objective-${o.id}`}
                onClick={() =>
                  update((c) => {
                    c.campaign.objective = o.id;
                    if (c.adSet.destination && !DESTINATIONS.find((d) => d.id === c.adSet.destination)?.objectives.includes(o.id)) c.adSet.destination = null;
                    if (o.id === "awareness") c.adSet.destination = "page";
                  })
                }
                className={`rounded-lg border p-3 text-left transition ${on ? "border-[#1b74e4] bg-[#e7f0fd] ring-1 ring-[#1b74e4]" : "border-slate-200 bg-white hover:border-slate-400"}`}
              >
                <span className="block font-extrabold text-slate-900">{p(o.name)}</span>
                <span className="mt-0.5 block text-xs text-slate-600">{p(o.example)}</span>
              </button>
            );
          })}
        </div>
        {obj && (
          <Tip>
            <strong>{p(obj.name)}: </strong>
            {p(obj.good)} {p({ en: "Main result:", ur: "Asal nateeja:" })} <strong>{p(obj.result)}</strong>.
          </Tip>
        )}
        <IssueList issues={issues} level="campaign" fields={["objective"]} />
      </Panel>
    </div>
  );
}

// ---------------------------------------------------------------- ad set level

export function AdSetStep({ config, update, business, challenge, issues }: StepProps) {
  const { p } = useApp();
  const s = config.adSet;
  const [q, setQ] = useState("");
  const est = useMemo(() => estimateDelivery(config, business), [config, business]);
  const days = Math.max(0, daysBetween(s.startDate, s.endDate));
  const total = totalBudget(config);
  const dests = destinationsFor(business, config.campaign.objective);
  const toggle = (list: string[], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  const interests = INTERESTS.filter((i) => !q || p(i.name).toLowerCase().includes(q.toLowerCase()));
  const meter = { too_narrow: 8, narrow: 30, good: 55, broad: 88 }[est.breadth];
  const meterLabel = {
    too_narrow: { en: "Too specific", ur: "Bohat mehdood" },
    narrow: { en: "Specific", ur: "Mehdood" },
    good: { en: "Defined", ur: "Munasib" },
    broad: { en: "Broad", ur: "Wasee" },
  }[est.breadth];

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1fr)_280px]">
      <div className="space-y-4">
        <Panel title={p({ en: "Ad set name", ur: "Ad set ka naam" })} id="asname">
          <input className={fbInput} value={s.name} maxLength={80} onChange={(e) => update((c) => void (c.adSet.name = e.target.value))} aria-label={p({ en: "Ad set name", ur: "Ad set ka naam" })} />
          <IssueList issues={issues} level="adset" fields={["name"]} />
        </Panel>

        <Panel
          title={p({ en: "Conversion location", ur: "Conversion location" })}
          help={p({ en: "Where should people go after they click?", ur: "Click ke baad log kahan jayein?" })}
          id="dest"
        >
          {!config.campaign.objective ? (
            <Tip tone="warn">{p({ en: "Choose a campaign objective first.", ur: "Pehle campaign objective chunein." })}</Tip>
          ) : (
            <div role="radiogroup" aria-label={p({ en: "Conversion location", ur: "Conversion location" })} className="grid gap-2 sm:grid-cols-2">
              {dests.map((d) => {
                const def = DESTINATIONS.find((x) => x.id === d)!;
                const landing = business.landing.find((l) => l.destination === d);
                const on = s.destination === d;
                return (
                  <button
                    type="button"
                    role="radio"
                    aria-checked={on}
                    key={d}
                    data-testid={`dest-${d}`}
                    onClick={() =>
                      update((c) => {
                        c.adSet.destination = d;
                        if (landing && d !== "instant_form") c.ad.url = landing.url;
                      })
                    }
                    className={`rounded-lg border p-3 text-left transition ${on ? "border-[#1b74e4] bg-[#e7f0fd]" : "border-slate-200 bg-white hover:border-slate-400"}`}
                  >
                    <span className="block font-bold text-slate-900">{p(def.name)}</span>
                    <span className="block text-xs text-slate-600">{landing ? p(landing.label) : p(def.help)}</span>
                  </button>
                );
              })}
            </div>
          )}
          <IssueList issues={issues} fields={["destination"]} />
        </Panel>

        <Panel title={p({ en: "Budget and schedule", ur: "Budget aur schedule" })} id="budget">
          <div className="flex gap-2" role="radiogroup" aria-label={p({ en: "Budget type", ur: "Budget ki qisam" })}>
            {(["daily", "lifetime"] as const).map((t) => (
              <Chip key={t} on={s.budgetType === t} onClick={() => update((c) => {
                const d = Math.max(1, daysBetween(c.adSet.startDate, c.adSet.endDate));
                if (c.adSet.budgetType !== t) c.adSet.budget = t === "lifetime" ? c.adSet.budget * d : Math.round(c.adSet.budget / d);
                c.adSet.budgetType = t;
              })} testId={`budget-${t}`}>
                {t === "daily" ? p({ en: "Daily budget", ur: "Rozana budget" }) : p({ en: "Lifetime budget", ur: "Lifetime budget" })}
              </Chip>
            ))}
          </div>
          <Field
            label={s.budgetType === "daily" ? p({ en: "Daily budget (PKR)", ur: "Rozana budget (PKR)" }) : p({ en: "Lifetime budget (PKR)", ur: "Poori muddat ka budget (PKR)" })}
            htmlFor="budget-amount"
            hint={
              s.budgetType === "daily"
                ? p({ en: `Spent evenly each day. Minimum PKR ${MIN_DAILY_BUDGET} a day.`, ur: `Har din barabar kharch hota hai. Kam az kam PKR ${MIN_DAILY_BUDGET} rozana.` })
                : p({ en: "Spent over the whole schedule. Facebook can spend more on good days.", ur: "Poore schedule mein kharch hota hai. Facebook ache dinon par zyada kharch kar sakta hai." })
            }
          >
            <input
              id="budget-amount"
              type="number"
              min={0}
              step={100}
              inputMode="numeric"
              className={fbInput}
              value={s.budget}
              onChange={(e) => update((c) => void (c.adSet.budget = Math.max(0, Math.round(Number(e.target.value) || 0))))}
              data-testid="budget-amount"
            />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={p({ en: "Start date", ur: "Shuru ki tareekh" })} htmlFor="start">
              <input id="start" type="date" className={fbInput} value={s.startDate} onChange={(e) => update((c) => void (c.adSet.startDate = e.target.value))} data-testid="start-date" />
            </Field>
            <Field label={p({ en: "End date", ur: "Khatam ki tareekh" })} htmlFor="end">
              <input id="end" type="date" className={fbInput} value={s.endDate} min={s.startDate} onChange={(e) => update((c) => void (c.adSet.endDate = e.target.value))} data-testid="end-date" />
            </Field>
          </div>
          <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-700" data-testid="budget-summary">
            {p({ en: `Duration: ${days} ${days === 1 ? "day" : "days"}. Total budget: `, ur: `Muddat: ${days} din. Kul budget: ` })}
            <strong>{fmtPkr(total)}</strong>
            {days > 0 && p({ en: ` (about ${fmtPkr(total / days)} a day)`, ur: ` (taqreeban ${fmtPkr(total / days)} rozana)` })}
            {challenge.maxTotalBudget && (
              <span className={total > challenge.maxTotalBudget ? "font-bold text-red-700" : ""}>
                {p({ en: ` · Challenge limit ${fmtPkr(challenge.maxTotalBudget)}`, ur: ` · Challenge ki had ${fmtPkr(challenge.maxTotalBudget)}` })}
              </span>
            )}
          </p>
          <Explain
            q={{ en: "How much should I spend?", ur: "Mujhe kitna kharch karna chahiye?" }}
            a={{
              en: "Delivery needs a few days and enough daily budget to learn who responds. Very small daily budgets or 1 to 2 day campaigns stay in this 'learning' phase and cost more per result. Too much budget for a small audience shows the same people the ad again and again (high frequency).",
              ur: "Delivery ko seekhne ke liye kuch din aur kaafi rozana budget chahiye. Bohat kam rozana budget ya 1-2 din ki campaigns 'learning' phase mein rehti hain aur har nateeja mehenga parta hai. Chhoti audience ke liye bohat zyada budget wahi logon ko ad baar baar dikhata hai (zyada frequency).",
            }}
          />
          <IssueList issues={issues} fields={["budget", "dates"]} />
        </Panel>

        <Panel title={p({ en: "Audience", ur: "Audience" })} help={p({ en: "Define who you want to see your ads.", ur: "Tay karein aap ke ads kaun dekhe." })} id="aud">
          <Field label={p({ en: "Locations", ur: "Locations" })}>
            <div className="flex flex-wrap gap-2">
              {CITIES.map((ct) => (
                <Chip
                  key={ct.id}
                  on={s.locations.includes(ct.id)}
                  testId={`loc-${ct.id}`}
                  onClick={() =>
                    update((c) => {
                      if (ct.id === "pk") c.adSet.locations = c.adSet.locations.includes("pk") ? [] : ["pk"];
                      else c.adSet.locations = toggle(c.adSet.locations.filter((x) => x !== "pk"), ct.id);
                    })
                  }
                >
                  <MapPin className="mr-1 inline h-3 w-3" aria-hidden />
                  {p(ct.name)}
                </Chip>
              ))}
            </div>
          </Field>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label={p({ en: "Age from", ur: "Umar se" })} htmlFor="age-min">
              <select id="age-min" className={fbInput} value={s.ageMin} onChange={(e) => update((c) => void (c.adSet.ageMin = Number(e.target.value)))} data-testid="age-min">
                {Array.from({ length: AGE_MAX - AGE_MIN + 1 }, (_, i) => AGE_MIN + i).map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={p({ en: "Age to", ur: "Umar tak" })} htmlFor="age-max">
              <select id="age-max" className={fbInput} value={s.ageMax} onChange={(e) => update((c) => void (c.adSet.ageMax = Number(e.target.value)))} data-testid="age-max">
                {Array.from({ length: AGE_MAX - AGE_MIN + 1 }, (_, i) => AGE_MIN + i).map((a) => (
                  <option key={a} value={a}>
                    {a === AGE_MAX ? "65+" : a}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={p({ en: "Gender", ur: "Gender" })}>
              <div className="flex flex-wrap gap-1">
                {(["all", "men", "women"] as const).map((g) => (
                  <Chip key={g} on={s.gender === g} onClick={() => update((c) => void (c.adSet.gender = g))} testId={`gender-${g}`}>
                    {g === "all" ? p({ en: "All", ur: "Sab" }) : g === "men" ? p({ en: "Men", ur: "Mard" }) : p({ en: "Women", ur: "Khawateen" })}
                  </Chip>
                ))}
              </div>
            </Field>
          </div>
          <Field
            label={p({ en: "Detailed targeting: interests", ur: "Tafseeli targeting: interests" })}
            hint={p({ en: "People who match ANY interest you pick. Leave empty for a broad audience.", ur: "Woh log jo aap ke chune hue KISI BHI interest se milte hain. Wasee audience ke liye khali chhor dein." })}
          >
            <div className="relative mb-2">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" aria-hidden />
              <input className={`${fbInput} pl-9`} placeholder={p({ en: "Search interests", ur: "Interests talaash karein" })} value={q} onChange={(e) => setQ(e.target.value)} aria-label={p({ en: "Search interests", ur: "Interests talaash karein" })} />
            </div>
            <div className="flex flex-wrap gap-2">
              {interests.map((i) => (
                <Chip key={i.id} on={s.interests.includes(i.id)} onClick={() => update((c) => void (c.adSet.interests = toggle(c.adSet.interests, i.id)))} testId={`int-${i.id}`}>
                  {p(i.name)}
                </Chip>
              ))}
            </div>
          </Field>
          <Field
            label={p({ en: "Behaviours (narrows further)", ur: "Behaviours (aur mehdood karta hai)" })}
            hint={p({ en: "People must ALSO match one of these behaviours.", ur: "Logon ko IN mein se kisi behaviour se BHI milna hoga." })}
          >
            <div className="flex flex-wrap gap-2">
              {BEHAVIOURS.map((b) => (
                <Chip key={b.id} on={s.behaviours.includes(b.id)} onClick={() => update((c) => void (c.adSet.behaviours = toggle(c.adSet.behaviours, b.id)))} testId={`beh-${b.id}`}>
                  {p(b.name)}
                </Chip>
              ))}
            </div>
          </Field>
          <Field label={p({ en: "Languages (optional)", ur: "Zabanein (ikhtiyari)" })}>
            <div className="flex flex-wrap gap-2">
              {LANGUAGES.map((l) => (
                <Chip key={l.id} on={s.languages.includes(l.id)} onClick={() => update((c) => void (c.adSet.languages = toggle(c.adSet.languages, l.id)))}>
                  {p(l.name)}
                </Chip>
              ))}
            </div>
          </Field>
          <IssueList issues={issues} fields={["locations", "age"]} />
        </Panel>

        <Panel
          title={p({ en: "Placements", ur: "Placements" })}
          help={p({ en: "Where your ad appears. Instagram placements are part of this Facebook campaign.", ur: "Aap ka ad kahan nazar aaye. Instagram placements isi Facebook campaign ka hissa hain." })}
          id="pl"
        >
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={p({ en: "Placement mode", ur: "Placement mode" })}>
            <Chip on={s.placementMode === "advantage"} onClick={() => update((c) => { c.adSet.placementMode = "advantage"; c.adSet.placements = [...ALL_PLACEMENTS]; })} testId="placements-advantage">
              {p({ en: "Advantage+ placements (automatic)", ur: "Advantage+ placements (automatic)" })}
            </Chip>
            <Chip on={s.placementMode === "manual"} onClick={() => update((c) => void (c.adSet.placementMode = "manual"))} testId="placements-manual">
              {p({ en: "Manual placements", ur: "Manual placements" })}
            </Chip>
          </div>
          {s.placementMode === "advantage" ? (
            <Tip>{p({ en: "Facebook spreads your budget across all six placements and shifts it to where results are cheapest.", ur: "Facebook budget ko chhe placements mein phaila kar wahan zyada lagata hai jahan nateeja sasta ho." })}</Tip>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2">
              {(["Facebook", "Instagram"] as const).map((net) => (
                <fieldset key={net} className="rounded-lg border border-slate-200 p-3">
                  <legend className="px-1 text-sm font-bold text-slate-800">{net}</legend>
                  {PLACEMENTS.filter((pl) => pl.id.startsWith(net === "Facebook" ? "fb" : "ig")).map((pl) => (
                    <label key={pl.id} className="flex items-center gap-2 py-1 text-sm text-slate-700">
                      <input
                        type="checkbox"
                        className="h-4 w-4 accent-[#1b74e4]"
                        checked={s.placements.includes(pl.id)}
                        onChange={() => update((c) => void (c.adSet.placements = toggle(c.adSet.placements, pl.id) as Placement[]))}
                        data-testid={`pl-${pl.id}`}
                      />
                      {p(pl.name)}
                      <span className="text-xs text-slate-400">{pl.vertical ? "9:16" : "1:1"}</span>
                    </label>
                  ))}
                </fieldset>
              ))}
            </div>
          )}
          <IssueList issues={issues} fields={["placements"]} />
        </Panel>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-4 lg:self-start">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm" data-testid="audience-meter">
          <h3 className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
            <Users className="h-4 w-4 text-[#1b74e4]" aria-hidden /> {p({ en: "Audience definition", ur: "Audience ki tareef" })}
          </h3>
          <div className="mt-3 h-2 rounded-full bg-gradient-to-r from-red-300 via-emerald-300 to-amber-300" aria-hidden>
            <div className="relative h-2">
              <span className="absolute -top-1 h-4 w-1.5 rounded bg-slate-900 transition-all" style={{ left: `${meter}%` }} />
            </div>
          </div>
          <div className="mt-1 flex justify-between text-[11px] text-slate-500">
            <span>{p({ en: "Specific", ur: "Mehdood" })}</span>
            <span>{p({ en: "Broad", ur: "Wasee" })}</span>
          </div>
          <p className="mt-2 text-sm font-bold text-slate-800">{p(meterLabel)}</p>
          <p className="text-sm text-slate-600">
            {p({ en: "Estimated audience size: ", ur: "Andaazan audience: " })}
            <strong data-testid="audience-size">{s.locations.length ? `${fmtCompact(est.size * 0.9)} – ${fmtCompact(est.size * 1.1)}` : "–"}</strong>
          </p>
          <hr className="my-3 border-slate-200" />
          <h4 className="text-sm font-extrabold text-slate-900">{p({ en: "Estimated daily results", ur: "Andaazan rozana nataij" })}</h4>
          <p className="text-sm text-slate-600">
            {p({ en: "Reach: ", ur: "Reach: " })}
            <strong>{s.locations.length && est.dailyBudget > 0 ? `${fmtNum(est.dailyReach[0])} – ${fmtNum(est.dailyReach[1])}` : "–"}</strong>
          </p>
          <p className="mt-2 text-[11px] text-slate-400">{p({ en: "Simulated estimate, not real Facebook data.", ur: "Simulated andaza, asal Facebook data nahi." })}</p>
        </div>
      </aside>
    </div>
  );
}

// ---------------------------------------------------------------- ad level

export function AdStep({ config, update, business, issues, onAskMentor }: StepProps & { onAskMentor: (q: string) => void }) {
  const { p } = useApp();
  const a = config.ad;
  const copy = useMemo(() => checkCopy(config, business), [config, business]);
  const instantForm = config.adSet.destination === "instant_form";
  const landing = business.landing.find((l) => l.destination === config.adSet.destination);
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="space-y-4">
        <Panel title={p({ en: "Ad name", ur: "Ad ka naam" })} id="adname">
          <input className={fbInput} value={a.name} maxLength={80} onChange={(e) => update((c) => void (c.ad.name = e.target.value))} aria-label={p({ en: "Ad name", ur: "Ad ka naam" })} />
          <p className="text-sm text-slate-600">
            {p({ en: "Identity: ", ur: "Pehchan: " })}
            <strong>
              {business.icon} {business.name}
            </strong>{" "}
            {p({ en: "(Facebook Page and Instagram account)", ur: "(Facebook Page aur Instagram account)" })}
          </p>
        </Panel>

        <Panel title={p({ en: "Ad creative", ur: "Ad creative" })} help={p({ en: "Choose the image or video for your ad.", ur: "Ad ke liye image ya video chunein." })} id="creative">
          <div role="radiogroup" aria-label={p({ en: "Ad creative", ur: "Ad creative" })} className="grid grid-cols-3 gap-2">
            {business.creatives.map((cr) => {
              const on = a.creativeId === cr.id;
              return (
                <button
                  type="button"
                  role="radio"
                  aria-checked={on}
                  key={cr.id}
                  onClick={() => update((c) => void (c.ad.creativeId = cr.id))}
                  data-testid={`creative-${cr.id}`}
                  className={`overflow-hidden rounded-lg border text-left transition ${on ? "border-[#1b74e4] ring-2 ring-[#1b74e4]" : "border-slate-200 hover:border-slate-400"}`}
                >
                  <div className="flex h-28 items-center justify-center bg-slate-100 sm:h-36">
                    <CreativeArt creative={cr} brand={business.name} className={cr.shape === "vertical" ? "h-full" : "h-full"} />
                  </div>
                  <div className="p-2">
                    <span className="block text-xs font-bold text-slate-900">{p(cr.title)}</span>
                    <span className="block text-[11px] text-slate-500">
                      {cr.format === "video" ? p({ en: "Video", ur: "Video" }) : cr.format === "carousel" ? "Carousel" : p({ en: "Image", ur: "Image" })} · {cr.shape === "vertical" ? "9:16" : "1:1"}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
          <IssueList issues={issues} fields={["creative"]} />
        </Panel>

        <Panel title={p({ en: "Text and button", ur: "Text aur button" })} id="copy">
          <Field label={p({ en: "Primary text", ur: "Primary text" })} htmlFor="primary" counter={`${a.primaryText.length}/125`} hint={p({ en: "Shown above the image. About 125 characters show before 'See more'.", ur: "Image ke upar dikhta hai. 'See more' se pehle taqreeban 125 characters dikhte hain." })}>
            <textarea id="primary" rows={4} className={fbInput} value={a.primaryText} maxLength={1000} onChange={(e) => update((c) => void (c.ad.primaryText = e.target.value))} data-testid="primary-text" />
          </Field>
          <Field label={p({ en: "Headline", ur: "Headline" })} htmlFor="headline" counter={`${a.headline.length}/40`}>
            <input id="headline" className={fbInput} value={a.headline} maxLength={120} onChange={(e) => update((c) => void (c.ad.headline = e.target.value))} data-testid="headline" />
          </Field>
          <Field label={p({ en: "Description (optional)", ur: "Description (ikhtiyari)" })} htmlFor="desc" counter={`${a.description.length}/30`}>
            <input id="desc" className={fbInput} value={a.description} maxLength={120} onChange={(e) => update((c) => void (c.ad.description = e.target.value))} data-testid="description" />
          </Field>
          <Field label={p({ en: "Call-to-action button", ur: "Call-to-action button" })} htmlFor="cta">
            <select id="cta" className={fbInput} value={a.cta ?? ""} onChange={(e) => update((c) => void (c.ad.cta = (e.target.value || null) as typeof c.ad.cta))} data-testid="cta">
              <option value="">{p({ en: "Choose a button", ur: "Button chunein" })}</option>
              {CTAS.map((x) => (
                <option key={x.id} value={x.id}>
                  {p(x.name)}
                </option>
              ))}
            </select>
          </Field>
          {instantForm ? (
            <Tip>
              {p({ en: "Destination: ", ur: "Destination: " })}
              <strong>{landing ? p(landing.label) : "Instant form"}</strong>. {p({ en: "No website link needed: the form opens inside Facebook.", ur: "Website link ki zaroorat nahi: form Facebook ke andar khulta hai." })}
            </Tip>
          ) : (
            <Field label={p({ en: "Destination link (URL)", ur: "Manzil ka link (URL)" })} htmlFor="url" hint={p({ en: "Fictional addresses (.example) are used in this simulation.", ur: "Is simulation mein farzi addresses (.example) use hote hain." })}>
              <input id="url" className={fbInput} value={a.url} maxLength={300} onChange={(e) => update((c) => void (c.ad.url = e.target.value.trim()))} data-testid="url" />
              <div className="mt-2 flex flex-wrap gap-2">
                {business.landing
                  .filter((l) => l.destination !== "instant_form")
                  .map((l) => (
                    <button key={l.url} type="button" className="rounded-full border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:border-slate-500" onClick={() => update((c) => void (c.ad.url = l.url))}>
                      {p(l.label)}
                    </button>
                  ))}
              </div>
            </Field>
          )}
          <IssueList issues={issues} level="ad" fields={["primaryText", "headline", "cta", "url", "name"]} />
        </Panel>

        <Panel title={p({ en: "Feedback on your ad text", ur: "Ad text par feedback" })} id="copyfb">
          <ul className="space-y-1" data-testid="copy-tips">
            {copy.tips.map((t, i) => (
              <li key={i} className={`flex items-start gap-2 text-sm ${t.kind === "good" ? "text-emerald-800" : "text-amber-900"}`}>
                {t.kind === "good" ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden /> : <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden />}
                {p(t.text)}
              </li>
            ))}
          </ul>
          <button
            type="button"
            className="inline-flex items-center gap-1 text-sm font-bold text-[#1b74e4]"
            onClick={() => onAskMentor(p({ en: "Can you review my ad text and tell me how to make it clearer and more relevant to my audience?", ur: "Kya aap mera ad text dekh kar bata sakte hain ke isay kaise zyada saaf aur audience ke liye mutaliq banaun?" }))}
            data-testid="ask-review"
          >
            {p({ en: "Ask the Mentor for a deeper review", ur: "Mentor se tafseeli review mangein" })}
          </button>
        </Panel>
      </div>
      <aside className="lg:sticky lg:top-4 lg:self-start">
        <AdPreview config={config} business={business} />
      </aside>
    </div>
  );
}

// ---------------------------------------------------------------- review

export function ReviewStep({ config, business, challenge, issues, onEdit, onLaunch, launching }: StepProps & { onEdit: (s: "campaign" | "adset" | "ad") => void; onLaunch: () => void; launching: boolean }) {
  const { p } = useApp();
  const s = config.adSet;
  const days = Math.max(0, daysBetween(s.startDate, s.endDate));
  const errors = issues.filter((i) => i.severity === "error");
  const cr = business.creatives.find((x) => x.id === config.ad.creativeId);
  const name = <T extends { id: string; name: { en: string; ur: string } }>(list: T[], id: string | null) => {
    const x = list.find((y) => y.id === id);
    return x ? p(x.name) : "–";
  };
  const row = (k: string, v: string) => (
    <div className="flex flex-wrap justify-between gap-x-4 border-b border-slate-100 py-1.5 text-sm last:border-0">
      <span className="text-slate-500">{k}</span>
      <span className="min-w-0 break-words text-right font-semibold text-slate-900 [overflow-wrap:anywhere]">{v}</span>
    </div>
  );
  const block = (lvl: "campaign" | "adset" | "ad", title: string, rows: [string, string][]) => {
    const n = issues.filter((i) => i.level === lvl && i.severity === "error").length;
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex items-center justify-between">
          <h3 className="font-extrabold text-slate-900">{title}</h3>
          <button type="button" className="text-sm font-bold text-[#1b74e4]" onClick={() => onEdit(lvl)}>
            {p({ en: "Edit", ur: "Edit" })}
          </button>
        </div>
        {n > 0 && <p className="mt-1 text-xs font-bold text-red-700">{p({ en: `${n} error(s) to fix`, ur: `${n} ghalti theek karni hai` })}</p>}
        <div className="mt-2">{rows.map(([k, v]) => <div key={k}>{row(k, v)}</div>)}</div>
      </div>
    );
  };
  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-3">
        {block("campaign", p({ en: "Campaign", ur: "Campaign" }), [
          [p({ en: "Name", ur: "Naam" }), config.campaign.name || "–"],
          [p({ en: "Objective", ur: "Objective" }), name(OBJECTIVES, config.campaign.objective)],
        ])}
        {block("adset", p({ en: "Ad set", ur: "Ad set" }), [
          [p({ en: "Conversion location", ur: "Conversion location" }), name(DESTINATIONS, s.destination)],
          [p({ en: "Locations", ur: "Locations" }), s.locations.map((l) => name(CITIES, l)).join(", ") || "–"],
          [p({ en: "Age and gender", ur: "Umar aur gender" }), `${s.ageMin}–${s.ageMax === 65 ? "65+" : s.ageMax}, ${s.gender}`],
          [p({ en: "Interests", ur: "Interests" }), s.interests.map((i) => name(INTERESTS, i)).join(", ") || p({ en: "Broad", ur: "Wasee" })],
          [p({ en: "Behaviours", ur: "Behaviours" }), s.behaviours.map((i) => name(BEHAVIOURS, i)).join(", ") || "–"],
          [p({ en: "Budget", ur: "Budget" }), `${s.budgetType === "daily" ? p({ en: "Daily", ur: "Rozana" }) : "Lifetime"} ${fmtPkr(s.budget)} · ${p({ en: "total", ur: "kul" })} ${fmtPkr(totalBudget(config))}`],
          [p({ en: "Schedule", ur: "Schedule" }), `${s.startDate} → ${s.endDate} (${days} ${p({ en: "days", ur: "din" })})`],
          [p({ en: "Placements", ur: "Placements" }), s.placementMode === "advantage" ? "Advantage+" : s.placements.map((x) => name(PLACEMENTS, x)).join(", ") || "–"],
        ])}
        {block("ad", p({ en: "Ad", ur: "Ad" }), [
          [p({ en: "Name", ur: "Naam" }), config.ad.name || "–"],
          [p({ en: "Creative", ur: "Creative" }), cr ? p(cr.title) : "–"],
          [p({ en: "Headline", ur: "Headline" }), config.ad.headline || "–"],
          [p({ en: "Button", ur: "Button" }), name(CTAS, config.ad.cta)],
          [p({ en: "Link", ur: "Link" }), config.adSet.destination === "instant_form" ? "Instant form" : config.ad.url || "–"],
        ])}
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm" data-testid="review-issues">
        <h3 className="font-extrabold text-slate-900">
          {errors.length
            ? p({ en: `${errors.length} error(s) to fix before launching`, ur: `Launch se pehle ${errors.length} ghaltiyan theek karein` })
            : p({ en: "No errors. Ready to launch.", ur: "Koi ghalti nahi. Launch ke liye tayyar." })}
        </h3>
        <div className="mt-2">
          <IssueList issues={issues} />
        </div>
      </div>

      {challenge.goals.length > 0 && (
        <Tip>
          <strong>{p({ en: "Your targets: ", ur: "Aap ke targets: " })}</strong>
          {challenge.goals.map((g) => p(g.label)).join(" · ")}
        </Tip>
      )}

      <div className="rounded-xl border-2 border-dashed border-[#1b74e4]/40 bg-[#f5f9ff] p-4 text-center">
        <p className="text-sm text-slate-700">
          {p({
            en: "Launching starts a SIMULATION. Nothing is published to Facebook or Instagram, no ad account is used and no money is spent.",
            ur: "Launch karne se SIMULATION shuru hoti hai. Facebook ya Instagram par kuch publish nahi hota, koi ad account use nahi hota aur koi paisa kharch nahi hota.",
          })}
        </p>
        <button type="button" className="mt-3 inline-flex items-center gap-2 rounded-lg bg-[#1b74e4] px-6 py-3 font-bold text-white transition hover:bg-[#1565c9] disabled:cursor-not-allowed disabled:opacity-50" disabled={errors.length > 0 || launching} onClick={onLaunch} data-testid="launch-btn">
          <Rocket className="h-5 w-5" aria-hidden />
          {launching ? p({ en: "Running your simulated campaign…", ur: "Aap ki simulated campaign chal rahi hai…" }) : p({ en: "Launch simulation", ur: "Simulation launch karein" })}
        </button>
      </div>
    </div>
  );
}

"use client";
// How a gig looks to buyers: the search-result card and the full Fiverr-style gig page
// (gallery, about, package selector, compare table, FAQs, about the seller, reviews).
import Link from "next/link";
import { useState } from "react";
import { Check, ChevronDown, ChevronLeft, ChevronRight, Clock, Heart, Lock, MapPin, MessageSquare, RefreshCw, Star } from "lucide-react";
import { LANGUAGE_LEVELS, getCategory, getSubcategory } from "@content/freelance";
import { PACKAGE_IDS, UNLIMITED_REVISIONS, type FlGig, type FlProfile, type PackageId } from "@/lib/freelance/model";
import { PACKAGE_LABEL } from "@/lib/freelance/gigCheck";
import { useApp } from "../../AppProvider";
import { SampleArt } from "../SampleArt";
import { Avatar, Card, Pill, cx } from "../ui";

export const revLabel = (n: number, p: (b: { en: string; ur: string }) => string) => (n === UNLIMITED_REVISIONS ? p({ en: "Unlimited revisions", ur: "Unlimited revisions" }) : p({ en: `${n} revision${n === 1 ? "" : "s"}`, ur: `${n} revisions` }));
export const dayLabel = (n: number, p: (b: { en: string; ur: string }) => string) => p({ en: `${n}-day delivery`, ur: `${n} din mein delivery` });

export function GigCard({ gig, profile, href }: { gig: FlGig; profile: FlProfile | null; href?: string }) {
  const { p } = useApp();
  const body = (
    <>
      <div className="relative overflow-hidden rounded-lg border border-slate-200">
        {gig.gallery[0] ? <SampleArt id={gig.gallery[0]} className="block aspect-[3/2] w-full transition duration-300 group-hover:scale-[1.03]" /> : <div className="flex aspect-[3/2] items-center justify-center bg-slate-100 text-sm text-slate-400">{p({ en: "Add a cover image", ur: "Cover image lagayein" })}</div>}
        <span className="absolute right-2 top-2 rounded-full bg-white/90 p-1.5 text-slate-500 shadow-sm">
          <Heart className="h-4 w-4" aria-hidden />
        </span>
      </div>
      <div className="mt-2.5 flex items-center gap-2">
        <Avatar choice={profile?.avatar} name={profile?.displayName ?? "?"} size={24} />
        <span className="truncate text-sm font-semibold">{profile?.displayName ?? "You"}</span>
        <span className="ml-auto shrink-0 text-xs font-semibold text-slate-500">{p({ en: "New seller", ur: "Naya seller" })}</span>
      </div>
      <p className="mt-1.5 line-clamp-2 text-[15px] leading-snug text-slate-800 group-hover:underline">{gig.title || p({ en: "Your gig title", ur: "Aap ki gig ka title" })}</p>
      <p className="mt-1.5 flex items-center gap-1 text-sm">
        <Star className="h-3.5 w-3.5 text-slate-300" fill="currentColor" aria-hidden /> <span className="text-slate-500">{p({ en: "No reviews yet", ur: "Abhi reviews nahi" })}</span>
      </p>
      <p className="mt-1 text-[15px] font-bold">
        {p({ en: "From", ur: "Shuruaat" })} ${gig.packages.basic.price || 0}
      </p>
    </>
  );
  return href ? (
    <Link href={href} className="group block" data-testid="gig-card">
      {body}
    </Link>
  ) : (
    <div className="group" data-testid="gig-card">
      {body}
    </div>
  );
}

export function GigPage({ gig, profile, banner, actions }: { gig: FlGig; profile: FlProfile | null; banner?: React.ReactNode; actions?: React.ReactNode }) {
  const { p } = useApp();
  const [img, setImg] = useState(0);
  const [pkg, setPkg] = useState<PackageId>("standard");
  const [faq, setFaq] = useState<string | null>(null);
  const cat = getCategory(gig.category);
  const sub = getSubcategory(gig.category, gig.subcategory);
  const P = gig.packages[pkg];
  const allFeatures = Array.from(new Set(PACKAGE_IDS.flatMap((id) => gig.packages[id].features)));

  return (
    <div data-testid="gig-page">
      {banner}
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0">
          <nav className="mb-3 text-sm text-slate-500" aria-label={p({ en: "Breadcrumb", ur: "Breadcrumb" })}>
            {cat ? p(cat.name) : "-"} <ChevronRight className="inline h-3.5 w-3.5" aria-hidden /> <span className="text-slate-700">{sub ? p(sub.name) : "-"}</span>
          </nav>
          <h1 className="text-2xl font-bold leading-snug text-slate-900 sm:text-[28px]" data-testid="gig-title">
            {gig.title || p({ en: "Your gig title", ur: "Aap ki gig ka title" })}
          </h1>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Avatar choice={profile?.avatar} name={profile?.displayName ?? "?"} size={44} online />
            <div>
              <p className="font-bold">{profile?.displayName}</p>
              <p className="flex flex-wrap items-center gap-2 text-sm text-slate-500">
                <span className="font-semibold text-slate-700">{p({ en: "Level: New seller", ur: "Level: Naya seller" })}</span>
                <span className="inline-flex items-center gap-1">
                  <Star className="h-3.5 w-3.5 text-slate-300" fill="currentColor" aria-hidden /> {p({ en: "No reviews yet (simulated)", ur: "Abhi reviews nahi (simulated)" })}
                </span>
              </p>
            </div>
          </div>

          {/* Gallery */}
          <div className="mt-6">
            <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
              {gig.gallery[img] ? <SampleArt id={gig.gallery[img]} className="block aspect-[3/2] w-full" /> : <div className="flex aspect-[3/2] items-center justify-center text-slate-400">{p({ en: "No images yet", ur: "Abhi images nahi" })}</div>}
              {gig.gallery.length > 1 && (
                <>
                  <button type="button" onClick={() => setImg((i) => (i - 1 + gig.gallery.length) % gig.gallery.length)} className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-white/95 p-2 shadow-md hover:bg-white" aria-label={p({ en: "Previous image", ur: "Pichhli tasveer" })}>
                    <ChevronLeft className="h-5 w-5" aria-hidden />
                  </button>
                  <button type="button" onClick={() => setImg((i) => (i + 1) % gig.gallery.length)} className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-white/95 p-2 shadow-md hover:bg-white" aria-label={p({ en: "Next image", ur: "Agli tasveer" })}>
                    <ChevronRight className="h-5 w-5" aria-hidden />
                  </button>
                </>
              )}
            </div>
            {gig.gallery.length > 1 && (
              <div className="mt-3 flex gap-2">
                {gig.gallery.map((a, i) => (
                  <button key={a} type="button" onClick={() => setImg(i)} className={cx("w-24 overflow-hidden rounded-md border-2", i === img ? "border-jade-600" : "border-transparent opacity-70 hover:opacity-100")} aria-label={`Image ${i + 1}`}>
                    <SampleArt id={a} className="block aspect-[3/2] w-full" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <section className="mt-10">
            <h2 className="mb-4 text-xl font-bold">{p({ en: "About this gig", ur: "Is gig ke baare mein" })}</h2>
            <div className="whitespace-pre-line text-[15px] leading-relaxed text-slate-700" data-testid="gig-description">
              {gig.description || p({ en: "Your description will appear here.", ur: "Aap ki description yahan aayegi." })}
            </div>
            {gig.tags.length > 0 && (
              <div className="mt-5 flex flex-wrap gap-2">
                {gig.tags.map((t) => (
                  <span key={t} className="rounded-full border border-slate-300 px-3 py-1 text-xs text-slate-600">
                    {t}
                  </span>
                ))}
              </div>
            )}
          </section>

          <section className="mt-10">
            <h2 className="mb-4 text-xl font-bold">{p({ en: "Compare packages", ur: "Packages ka muqabla" })}</h2>
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full min-w-[560px] text-sm" data-testid="compare-table">
                <thead>
                  <tr className="bg-slate-50">
                    <th className="w-1/4 p-4 text-left font-semibold text-slate-500">{p({ en: "Package", ur: "Package" })}</th>
                    {PACKAGE_IDS.map((id) => (
                      <th key={id} className="p-4 text-left align-top">
                        <p className="text-lg font-bold">${gig.packages[id].price}</p>
                        <p className="font-bold uppercase tracking-wide text-slate-500">{p(PACKAGE_LABEL[id])}</p>
                        <p className="font-semibold">{gig.packages[id].name}</p>
                        <p className="mt-1 font-normal text-slate-500">{gig.packages[id].description}</p>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {allFeatures.map((f) => (
                    <tr key={f} className="border-t border-slate-100">
                      <td className="p-4 text-slate-700">{f}</td>
                      {PACKAGE_IDS.map((id) => (
                        <td key={id} className="p-4">
                          {gig.packages[id].features.includes(f) ? <Check className="h-5 w-5 text-slate-900" aria-label={p({ en: "Included", ur: "Shamil" })} /> : <span className="text-slate-300">-</span>}
                        </td>
                      ))}
                    </tr>
                  ))}
                  <tr className="border-t border-slate-100">
                    <td className="p-4 text-slate-700">{p({ en: "Revisions", ur: "Revisions" })}</td>
                    {PACKAGE_IDS.map((id) => (
                      <td key={id} className="p-4">
                        {gig.packages[id].revisions === UNLIMITED_REVISIONS ? p({ en: "Unlimited", ur: "Unlimited" }) : gig.packages[id].revisions}
                      </td>
                    ))}
                  </tr>
                  <tr className="border-t border-slate-100">
                    <td className="p-4 text-slate-700">{p({ en: "Delivery time", ur: "Delivery ka waqt" })}</td>
                    {PACKAGE_IDS.map((id) => (
                      <td key={id} className="p-4">
                        {p({ en: `${gig.packages[id].deliveryDays} days`, ur: `${gig.packages[id].deliveryDays} din` })}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          {gig.faqs.length > 0 && (
            <section className="mt-10">
              <h2 className="mb-4 text-xl font-bold">FAQ</h2>
              <div className="divide-y divide-slate-200 border-y border-slate-200">
                {gig.faqs.map((f) => (
                  <div key={f.id}>
                    <button type="button" onClick={() => setFaq(faq === f.id ? null : f.id)} className="flex w-full items-center justify-between gap-4 py-4 text-left font-semibold" aria-expanded={faq === f.id}>
                      {f.q} <ChevronDown className={cx("h-5 w-5 shrink-0 transition", faq === f.id && "rotate-180")} aria-hidden />
                    </button>
                    {faq === f.id && <p className="whitespace-pre-line pb-4 text-[15px] leading-relaxed text-slate-600">{f.a}</p>}
                  </div>
                ))}
              </div>
            </section>
          )}

          {profile && (
            <section className="mt-10">
              <h2 className="mb-4 text-xl font-bold">{p({ en: "About the seller", ur: "Seller ke baare mein" })}</h2>
              <div className="flex items-center gap-4">
                <Avatar choice={profile.avatar} name={profile.displayName} size={88} online />
                <div>
                  <p className="text-lg font-bold">{profile.displayName}</p>
                  <p className="text-slate-600">{profile.title}</p>
                  <p className="mt-1 text-sm text-slate-500">{p({ en: "New seller · no reviews yet", ur: "Naya seller · abhi reviews nahi" })}</p>
                </div>
              </div>
              <Card className="mt-5 p-5">
                <dl className="grid gap-4 border-b border-slate-100 pb-4 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-slate-500">{p({ en: "From", ur: "Se" })}</dt>
                    <dd className="flex items-center gap-1 font-semibold">
                      <MapPin className="h-4 w-4" aria-hidden /> {profile.city || "Pakistan"}, Pakistan
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">{p({ en: "Languages", ur: "Zubanein" })}</dt>
                    <dd className="font-semibold">{profile.languages.map((l) => `${l.name} (${p(LANGUAGE_LEVELS.find((x) => x.id === l.level)!.name)})`).join(", ")}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">{p({ en: "Avg. response time", ur: "Ausat jawab ka waqt" })}</dt>
                    <dd className="font-semibold">{p({ en: "1 hour (simulated)", ur: "1 ghanta (simulated)" })}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">{p({ en: "Last delivery", ur: "Aakhri delivery" })}</dt>
                    <dd className="font-semibold">{p({ en: "None yet", ur: "Abhi nahi" })}</dd>
                  </div>
                </dl>
                <p className="mt-4 line-clamp-5 whitespace-pre-line text-sm leading-relaxed text-slate-700">{profile.overview}</p>
              </Card>
            </section>
          )}

          <section className="mt-10">
            <h2 className="mb-4 text-xl font-bold">{p({ en: "Reviews", ur: "Reviews" })}</h2>
            <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
              <Star className="mx-auto mb-2 h-6 w-6 text-slate-300" fill="currentColor" aria-hidden />
              {p({ en: "No reviews yet. Simulated orders, deliveries and buyer reviews come in later Lab activities.", ur: "Abhi reviews nahi. Simulated orders, deliveries aur buyer reviews aage ki Lab activities mein." })}
            </div>
          </section>
        </div>

        {/* Package selector */}
        <aside className="lg:sticky lg:top-24 lg:self-start">
          {actions}
          <Card className="overflow-hidden shadow-sm" data-testid="package-box">
            <div role="tablist" className="grid grid-cols-3 border-b border-slate-200">
              {PACKAGE_IDS.map((id) => (
                <button key={id} role="tab" type="button" aria-selected={pkg === id} onClick={() => setPkg(id)} className={cx("border-b-2 py-3.5 text-sm font-bold transition", pkg === id ? "border-slate-900 text-slate-900" : "border-transparent text-slate-500 hover:bg-slate-50")} data-testid={`pkg-tab-${id}`}>
                  {p(PACKAGE_LABEL[id])}
                </button>
              ))}
            </div>
            <div className="p-6">
              <div className="flex items-baseline justify-between gap-3">
                <p className="font-bold uppercase tracking-wide text-slate-800">{P.name || p(PACKAGE_LABEL[pkg])}</p>
                <p className="text-2xl font-extrabold" data-testid="pkg-price">
                  ${P.price}
                </p>
              </div>
              <p className="mt-3 text-[15px] text-slate-600">{P.description}</p>
              <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold text-slate-700">
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-4 w-4" aria-hidden /> {dayLabel(P.deliveryDays, p)}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <RefreshCw className="h-4 w-4" aria-hidden /> {revLabel(P.revisions, p)}
                </span>
              </div>
              {P.features.length > 0 && (
                <ul className="mt-4 space-y-2 text-sm">
                  {allFeatures.map((f) => (
                    <li key={f} className={cx("flex items-center gap-2", P.features.includes(f) ? "text-slate-800" : "text-slate-300")}>
                      <Check className="h-4 w-4" aria-hidden /> {f}
                    </li>
                  ))}
                </ul>
              )}
              <button type="button" disabled className="mt-6 flex h-12 w-full cursor-not-allowed items-center justify-center gap-2 rounded-lg bg-slate-900 font-bold text-white opacity-90" title={p({ en: "Orders come in a later Lab activity", ur: "Orders aage ki Lab activity mein" })}>
                <Lock className="h-4 w-4" aria-hidden /> {p({ en: `Continue ($${P.price})`, ur: `Aage ($${P.price})` })}
              </button>
              <p className="mt-2 text-center text-xs text-slate-400">{p({ en: "Buyers can't order in the Lab yet. Simulated orders arrive in a later activity.", ur: "Lab mein abhi order nahi ho sakta. Simulated orders aage aayenge." })}</p>
            </div>
          </Card>
          <div className="mt-4 flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white p-4 text-sm font-semibold text-slate-600">
            <MessageSquare className="h-4 w-4" aria-hidden /> {p({ en: "Contact seller (simulated)", ur: "Seller se rabta (simulated)" })}
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Pill tone="gold">{p({ en: "Lab simulation", ur: "Lab simulation" })}</Pill>
          </div>
        </aside>
      </div>
    </div>
  );
}

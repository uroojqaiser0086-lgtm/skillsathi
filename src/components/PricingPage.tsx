"use client";
import { Check, Minus } from "lucide-react";
import { PLANS } from "@/config/plans";
import { useApp } from "./AppProvider";
import { Footer } from "./Footer";
import { PublicNav } from "./PublicNav";
import { PricingCards } from "./PricingCards";

export function PricingPage() {
  const { t, p, usage } = useApp();
  const rows: { label: { en: string; ur: string }; free: string | boolean; premium: string | boolean }[] = [
    { label: { en: "Monthly price", ur: "Mahana qeemat" }, free: p(PLANS.free.priceLabel), premium: p(PLANS.premium.priceLabel) + " *" },
    { label: { en: "AI-marked answers per month", ur: "Har mahine AI-marked jawab" }, free: String(PLANS.free.aiMarkedPerMonth), premium: String(PLANS.premium.aiMarkedPerMonth) },
    { label: { en: "AI mentor questions per month (Ask Sathi and all lab mentors)", ur: "Har mahine AI mentor sawal (Ask Sathi aur saare lab mentors)" }, free: String(PLANS.free.tutorPerMonth), premium: String(PLANS.premium.tutorPerMonth) },
    { label: { en: "Marketing Lab simulations", ur: "Marketing Lab simulations" }, free: p({ en: "Unlimited", ur: "La mehdood" }), premium: p({ en: "Unlimited", ur: "La mehdood" }) },
    { label: { en: "Multiple choice and true/false practice", ur: "Multiple choice aur true/false practice" }, free: p({ en: "Unlimited", ur: "La mehdood" }), premium: p({ en: "Unlimited", ur: "La mehdood" }) },
    { label: { en: "Social Media Management for Beginners", ur: "Beginners ke liye Social Media Management" }, free: true, premium: true },
    { label: { en: "Excel for Work", ur: "Kaam ke liye Excel" }, free: true, premium: true },
    { label: { en: "Freelancing Basics: Fiverr and Upwork", ur: "Freelancing ki Bunyaad: Fiverr aur Upwork" }, free: true, premium: true },
    { label: { en: "Canva for Small Businesses", ur: "Chhote Businesses ke liye Canva" }, free: true, premium: true },
    { label: { en: "XP, streak, lessons and history", ur: "XP, streak, lessons aur history" }, free: true, premium: true },
    { label: { en: "Detailed insights per topic", ur: "Har topic par tafseeli insights" }, free: false, premium: true },
    { label: { en: "Personalised practice recommendations", ur: "Aap ke liye khaas practice suggestions" }, free: true, premium: true },
    { label: { en: "New paths as they are added", ur: "Naye paths jaise hi shamil hon" }, free: false, premium: true },
  ];
  const cell = (v: string | boolean) =>
    typeof v === "string" ? v : v ? <Check className="mx-auto h-5 w-5 text-jade-600" aria-label="Yes" /> : <Minus className="mx-auto h-5 w-5 text-line" aria-label="No" />;
  return (
    <div className="flex min-h-screen flex-col">
      <PublicNav />
      <main id="main" tabIndex={-1} className="mx-auto w-full max-w-4xl flex-1 px-4 py-12 sm:px-6">
        <h1 className="text-center text-4xl font-extrabold">{t("pricingTitle")}</h1>
        <p className="mt-2 text-center text-muted">{t("pricingBody")}</p>
        {usage && (
          <p className="mt-2 text-center text-sm font-semibold text-jade-700">
            {t("aiMarkedThisMonth")}: {usage.used} / {usage.limit}
          </p>
        )}
        <div className="mt-10">
          <PricingCards />
        </div>
        <h2 className="mt-14 text-2xl font-extrabold">{t("compare")}</h2>
        <div className="card mt-4 overflow-x-auto">
          <table className="w-full min-w-[480px] text-sm">
            <thead>
              <tr className="border-b-2 border-line text-left">
                <th className="p-3" scope="col"></th>
                <th className="p-3 text-center" scope="col">{p(PLANS.free.name)}</th>
                <th className="p-3 text-center" scope="col">{p(PLANS.premium.name)}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.label.en} className="border-b border-line last:border-0">
                  <th scope="row" className="p-3 text-left font-semibold">{p(r.label)}</th>
                  <td className="p-3 text-center">{cell(r.free)}</td>
                  <td className="p-3 text-center">{cell(r.premium)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-muted">* {p(PLANS.premium.priceNote!)}</p>
      </main>
      <Footer />
    </div>
  );
}

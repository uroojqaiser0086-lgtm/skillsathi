"use client";
// Live preview of the ad in a phone frame: Feed, Stories or Reels.
import { useState } from "react";
import { Heart, MessageCircle, Send, ThumbsUp } from "lucide-react";
import { CTAS, type FbCampaignConfig, type LabBusiness } from "@content/lab";
import { useApp } from "../../AppProvider";
import { CreativeArt } from "../CreativeArt";

type View = "feed" | "story" | "reel";

export function AdPreview({ config, business }: { config: FbCampaignConfig; business: LabBusiness }) {
  const { p } = useApp();
  const [view, setView] = useState<View>("feed");
  const a = config.ad;
  const cr = business.creatives.find((x) => x.id === a.creativeId);
  const cta = CTAS.find((x) => x.id === a.cta);
  const text = a.primaryText || p({ en: "Your primary text appears here.", ur: "Aap ka primary text yahan nazar aayega." });
  const short = text.length > 125 ? text.slice(0, 125) + "… " : text;
  const host = (() => {
    try {
      return a.url ? new URL(a.url).host.toUpperCase() : "";
    } catch {
      return "";
    }
  })();

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm" data-testid="ad-preview">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-extrabold text-slate-900">{p({ en: "Ad preview", ur: "Ad preview" })}</h3>
        <div className="flex gap-1 rounded-lg bg-slate-100 p-0.5 text-xs font-bold" role="tablist">
          {(["feed", "story", "reel"] as View[]).map((v) => (
            <button
              key={v}
              type="button"
              role="tab"
              aria-selected={view === v}
              onClick={() => setView(v)}
              className={`rounded-md px-2 py-1 ${view === v ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"}`}
            >
              {v === "feed" ? "Feed" : v === "story" ? "Stories" : "Reels"}
            </button>
          ))}
        </div>
      </div>

      <div className="mx-auto w-full max-w-[280px] overflow-hidden rounded-[1.6rem] border-[6px] border-slate-900 bg-white">
        {view === "feed" ? (
          <div className="text-[12px] text-slate-900">
            <div className="flex items-center gap-2 p-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-100">{business.icon}</span>
              <div className="leading-tight">
                <p className="font-bold">{business.name}</p>
                <p className="text-[10px] text-slate-500">Sponsored</p>
              </div>
            </div>
            <p className="whitespace-pre-wrap px-2 pb-2">
              {short}
              {text.length > 125 && <span className="font-semibold text-slate-500">See more</span>}
            </p>
            <div className="aspect-square bg-slate-100">
              {cr ? (
                <CreativeArt creative={cr} brand={business.name} className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full items-center justify-center text-slate-400">{p({ en: "Choose a creative", ur: "Creative chunein" })}</div>
              )}
            </div>
            <div className="flex items-center justify-between gap-2 bg-slate-50 p-2">
              <div className="min-w-0">
                {host && <p className="truncate text-[10px] text-slate-500">{host}</p>}
                <p className="truncate font-bold">{a.headline || p({ en: "Headline", ur: "Headline" })}</p>
                {a.description && <p className="truncate text-[11px] text-slate-500">{a.description}</p>}
              </div>
              {cta && <span className="shrink-0 rounded-md bg-slate-200 px-2 py-1 text-[11px] font-bold">{p(cta.name)}</span>}
            </div>
            <div className="flex justify-around border-t border-slate-100 py-1.5 text-[11px] text-slate-500">
              <span className="flex items-center gap-1">
                <ThumbsUp className="h-3 w-3" aria-hidden /> Like
              </span>
              <span className="flex items-center gap-1">
                <MessageCircle className="h-3 w-3" aria-hidden /> Comment
              </span>
              <span className="flex items-center gap-1">
                <Send className="h-3 w-3" aria-hidden /> Share
              </span>
            </div>
          </div>
        ) : (
          <div className="relative aspect-[9/16] bg-slate-900 text-white">
            {cr ? (
              <div className="absolute inset-0 flex items-center justify-center">
                <CreativeArt creative={cr} brand={business.name} className={cr.shape === "vertical" ? "h-full w-full" : "w-full"} />
              </div>
            ) : null}
            {cr?.shape === "square" && (
              <p className="absolute left-2 right-2 top-10 rounded bg-black/60 p-1 text-center text-[10px]">
                {p({ en: "Square creative: Facebook adds bars or crops it here.", ur: "Square creative: Facebook yahan bars lagata ya kaat deta hai." })}
              </p>
            )}
            <div className="absolute left-2 top-2 flex items-center gap-1.5 text-[11px] font-bold drop-shadow">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/90 text-slate-900">{business.icon}</span>
              {business.name} <span className="font-normal opacity-80">· Sponsored</span>
            </div>
            {view === "reel" && (
              <div className="absolute bottom-16 right-2 flex flex-col items-center gap-3 text-[10px]">
                <Heart className="h-5 w-5" aria-hidden />
                <MessageCircle className="h-5 w-5" aria-hidden />
                <Send className="h-5 w-5" aria-hidden />
              </div>
            )}
            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-2 pt-6">
              <p className="line-clamp-2 text-[11px]">{text}</p>
              {cta && <span className="mt-2 block rounded-full bg-white py-1.5 text-center text-[11px] font-bold text-slate-900">{p(cta.name)}</span>}
            </div>
          </div>
        )}
      </div>
      <p className="mt-2 text-center text-[11px] text-slate-400">{p({ en: "Preview only. Nothing is published.", ur: "Sirf preview. Kuch publish nahi hota." })}</p>
    </div>
  );
}

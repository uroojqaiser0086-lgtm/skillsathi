"use client";
// "My gigs": manage gigs like a seller dashboard (active, paused, drafts), and one gig's
// public page with owner controls.
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Eye, Pause, Pencil, Play, Plus, Store, Trash2 } from "lucide-react";
import { getSubcategory } from "@content/freelance";
import type { FlGigRecord } from "@/lib/freelance/model";
import { checkGig } from "@/lib/freelance/gigCheck";
import { useApp } from "../../AppProvider";
import { useFreelance, useSathiPage } from "../FreelanceProvider";
import { SampleArt } from "../SampleArt";
import { GigCard, GigPage } from "./GigView";
import { Button, Card, EmptyState, LinkButton, Modal, PageLoading, Pill, ScoreBar, cx } from "../ui";

type Tab = "published" | "paused" | "draft";

export function GigsList() {
  const { p } = useApp();
  const { state, gigAction, toast } = useFreelance();
  const [tab, setTab] = useState<Tab>("published");
  const [del, setDel] = useState<FlGigRecord | null>(null);
  useSathiPage({ page: "dashboard" });
  if (!state) return <PageLoading />;
  const by = (t: Tab) => state.gigs.filter((g) => g.status === t);
  const list = by(tab);

  async function act(g: FlGigRecord, action: "publish" | "unpublish") {
    const r = await gigAction({ action, id: g.id });
    if (!r.ok) toast("error", p(r.message));
    else toast("info", action === "publish" ? p({ en: "Gig is live again", ur: "Gig dobara live hai" }) : p({ en: "Gig paused", ur: "Gig pause ho gayi" }));
  }

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="mb-2 flex items-center gap-2"><span className="logo-orb" style={{ ["--z" as string]: "40px" }}><img src="/brand/fiverr.png" alt="Fiverr logo" /></span><span className="eyebrow">{p({ en: "Fiverr-style gigs", ur: "Fiverr jaisi gigs" })}</span></div>
          <h1 className="text-3xl font-bold">{p({ en: "My gigs", ur: "Meri gigs" })}</h1>
          <p className="mt-1 text-slate-600">{p({ en: "Services you sell at a fixed price, the way sellers do on Fiverr.", ur: "Fixed price par bechi jane wali services, jaise Fiverr par sellers karte hain." })}</p>
        </div>
        <LinkButton href="/freelance/gigs/new" data-testid="new-gig">
          <Plus className="h-4 w-4" aria-hidden /> {p({ en: "Create a new gig", ur: "Nayi gig banayein" })}
        </LinkButton>
      </div>
      <Card className="overflow-hidden">
        <div role="tablist" className="flex gap-6 overflow-x-auto border-b border-slate-200 px-5 pt-4 sm:px-6">
          {(
            [
              ["published", { en: "Active", ur: "Active" }],
              ["paused", { en: "Paused", ur: "Paused" }],
              ["draft", { en: "Drafts", ur: "Drafts" }],
            ] as const
          ).map(([id, label]) => (
            <button key={id} role="tab" type="button" aria-selected={tab === id} onClick={() => setTab(id)} className={cx("-mb-px shrink-0 border-b-2 pb-3 text-[15px] font-semibold", tab === id ? "border-jade-600 text-slate-900" : "border-transparent text-slate-500 hover:text-slate-800")} data-testid={`gtab-${id}`}>
              {p(label)} <span className="ml-1 rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">{by(id).length}</span>
            </button>
          ))}
        </div>
        {list.length ? (
          <ul className="divide-y divide-slate-200" data-testid="gig-list">
            {list.map((g) => {
              const sub = getSubcategory(g.gig.category, g.gig.subcategory);
              const score = checkGig(g.gig).score;
              return (
                <li key={g.id} className="grid gap-4 p-5 sm:grid-cols-[150px_minmax(0,1fr)_auto] sm:items-center sm:px-6">
                  <div className="overflow-hidden rounded-lg border border-slate-200">{g.gig.gallery[0] ? <SampleArt id={g.gig.gallery[0]} className="block aspect-[3/2] w-full" /> : <div className="aspect-[3/2] bg-slate-100" />}</div>
                  <div className="min-w-0">
                    <p className="line-clamp-2 font-semibold" data-testid="gig-row-title">
                      {g.gig.title || p({ en: "Untitled gig", ur: "Be-naam gig" })}
                    </p>
                    <p className="mt-1 text-sm text-slate-500">
                      {sub ? p(sub.name) : p({ en: "No category", ur: "Category nahi" })} · {p({ en: "From", ur: "Shuruaat" })} ${g.gig.packages.basic.price || 0} · {p({ en: "Updated", ur: "Update" })} {new Date(g.updatedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
                    </p>
                    <div className="mt-2 flex max-w-xs items-center gap-2">
                      <span className="text-xs font-semibold text-slate-500">{p({ en: "Gig score", ur: "Gig score" })}</span>
                      <ScoreBar value={score} className="flex-1" />
                      <span className="text-xs font-bold tabular-nums">{score}</span>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {g.status !== "draft" && (
                      <LinkButton href={`/freelance/gigs/${g.id}`} variant="secondary" size="sm">
                        <Eye className="h-4 w-4" aria-hidden /> {p({ en: "View", ur: "Dekhein" })}
                      </LinkButton>
                    )}
                    <LinkButton href={`/freelance/gigs/${g.id}/edit`} variant="secondary" size="sm" data-testid="gig-edit">
                      <Pencil className="h-4 w-4" aria-hidden /> {g.status === "draft" ? p({ en: "Continue", ur: "Jari rakhein" }) : p({ en: "Edit", ur: "Edit" })}
                    </LinkButton>
                    {g.status === "published" && (
                      <Button variant="ghost" size="sm" onClick={() => act(g, "unpublish")} aria-label={p({ en: "Pause", ur: "Pause" })}>
                        <Pause className="h-4 w-4" aria-hidden />
                      </Button>
                    )}
                    {g.status === "paused" && (
                      <Button variant="ghost" size="sm" onClick={() => act(g, "publish")} aria-label={p({ en: "Activate", ur: "Activate" })}>
                        <Play className="h-4 w-4" aria-hidden />
                      </Button>
                    )}
                    <Button variant="ghost" size="sm" onClick={() => setDel(g)} aria-label={p({ en: "Delete", ur: "Delete" })} data-testid="gig-delete">
                      <Trash2 className="h-4 w-4" aria-hidden />
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="p-6">
            <EmptyState
              icon={<Store className="h-6 w-6" aria-hidden />}
              title={tab === "published" ? p({ en: "No active gigs yet", ur: "Abhi koi active gig nahi" }) : tab === "paused" ? p({ en: "No paused gigs", ur: "Koi paused gig nahi" }) : p({ en: "No drafts", ur: "Koi draft nahi" })}
              body={tab === "published" ? p({ en: "Turn one service you're good at into a gig with three clear packages.", ur: "Jis service mein achhe hain use teen wazeh packages wali gig banayein." }) : undefined}
              action={tab === "published" ? <LinkButton href="/freelance/gigs/new">{p({ en: "Create your first gig", ur: "Pehli gig banayein" })}</LinkButton> : undefined}
            />
          </div>
        )}
      </Card>

      {by("published").length > 0 && (
        <section className="mt-10">
          <h2 className="mb-4 text-xl font-bold">{p({ en: "How your gigs appear to buyers", ur: "Buyers ko aap ki gigs kaise nazar aati hain" })}</h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {by("published").map((g) => (
              <GigCard key={g.id} gig={g.gig} profile={state.profile} href={`/freelance/gigs/${g.id}`} />
            ))}
          </div>
        </section>
      )}

      <Modal
        open={!!del}
        onClose={() => setDel(null)}
        title={p({ en: "Delete this gig?", ur: "Yeh gig delete karein?" })}
        footer={
          <>
            <Button variant="secondary" onClick={() => setDel(null)}>
              {p({ en: "Cancel", ur: "Cancel" })}
            </Button>
            <Button
              variant="danger"
              onClick={async () => {
                const r = await gigAction({ action: "delete", id: del!.id });
                setDel(null);
                toast(r.ok ? "info" : "error", r.ok ? p({ en: "Gig deleted", ur: "Gig delete ho gayi" }) : p(r.message));
              }}
              data-testid="gig-delete-confirm"
            >
              {p({ en: "Delete", ur: "Delete" })}
            </Button>
          </>
        }
      >
        <p className="text-sm text-slate-600">{p({ en: "This can't be undone. XP you earned stays.", ur: "Yeh wapas nahi hoga. Kamaya hua XP rehta hai." })}</p>
      </Modal>
    </div>
  );
}

export function GigDetailPage({ id }: { id: string }) {
  const { p } = useApp();
  const router = useRouter();
  const { state, gigAction, toast } = useFreelance();
  const g = state?.gigs.find((x) => x.id === id);
  useSathiPage({ page: "gig", gig: g?.gig });
  if (!state) return <PageLoading />;
  if (!g) return <EmptyState icon={<Store className="h-6 w-6" aria-hidden />} title={p({ en: "Gig not found", ur: "Gig nahi mili" })} action={<LinkButton href="/freelance/gigs">{p({ en: "My gigs", ur: "Meri gigs" })}</LinkButton>} />;
  const banner = (
    <div className={cx("mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl px-5 py-3 text-sm", g.status === "published" ? "bg-jade-50 ring-1 ring-jade-200" : "bg-amber-50 ring-1 ring-amber-200")}>
      <span className="flex items-center gap-2 font-medium">
        {g.status === "published" ? <Pill tone="jade">{p({ en: "Live", ur: "Live" })}</Pill> : <Pill tone="gold">{g.status === "paused" ? p({ en: "Paused", ur: "Paused" }) : p({ en: "Draft", ur: "Draft" })}</Pill>}
        {g.status === "published" ? p({ en: "This is how buyers see your gig in the Freelancing Lab.", ur: "Freelancing Lab mein buyers aap ki gig aise dekhte hain." }) : p({ en: "Buyers can't see this gig right now.", ur: "Buyers abhi yeh gig nahi dekh sakte." })}
      </span>
      <span className="flex gap-2">
        <LinkButton href={`/freelance/gigs/${g.id}/edit`} variant="secondary" size="sm">
          <Pencil className="h-4 w-4" aria-hidden /> {p({ en: "Edit gig", ur: "Gig edit karein" })}
        </LinkButton>
        {g.status === "published" ? (
          <Button
            variant="secondary"
            size="sm"
            onClick={async () => {
              const r = await gigAction({ action: "unpublish", id: g.id });
              if (r.ok) toast("info", p({ en: "Gig paused", ur: "Gig pause ho gayi" }));
            }}
          >
            <Pause className="h-4 w-4" aria-hidden /> {p({ en: "Pause", ur: "Pause" })}
          </Button>
        ) : (
          <Button size="sm" onClick={() => router.push(`/freelance/gigs/${g.id}/edit`)}>
            {p({ en: "Publish", ur: "Publish" })}
          </Button>
        )}
      </span>
    </div>
  );
  return <GigPage gig={g.gig} profile={state.profile} banner={banner} />;
}

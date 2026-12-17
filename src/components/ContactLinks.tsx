"use client";
// SkillSathi's real Instagram account and email address.
import Image from "next/image";
import { Mail } from "lucide-react";
import { useApp } from "./AppProvider";
import { CONTACT_EMAIL, INSTAGRAM_HANDLE, INSTAGRAM_URL } from "@/config/contact";

export function ContactLinks({ className = "" }: { className?: string }) {
  const link = "focus-ring inline-flex min-h-[44px] items-center gap-2.5 rounded-lg text-sm font-semibold hover:underline";
  return (
    <div className={`flex flex-col items-start ${className}`}>
      <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className={link} aria-label={`Instagram ${INSTAGRAM_HANDLE}`} data-testid="contact-instagram">
        <Image src="/brand/instagram.png" alt="" width={22} height={22} className="h-[22px] w-[22px]" /> {INSTAGRAM_HANDLE}
      </a>
      <a href={`mailto:${CONTACT_EMAIL}`} className={`${link} break-all`} data-testid="contact-email">
        <Mail className="h-[22px] w-[22px] shrink-0" aria-hidden /> {CONTACT_EMAIL}
      </a>
    </div>
  );
}

/** "Questions? Talk to us": the same card on the public homepage and the dashboard. */
export function ContactCard({ className = "" }: { className?: string }) {
  const { p } = useApp();
  return (
    <section id="contact" className={`scroll-mt-24 ${className}`} aria-labelledby="contact-h" data-testid="contact-card">
      <div className="card flex flex-wrap items-center justify-between gap-x-10 gap-y-3 p-6 sm:p-8">
        <div className="max-w-md">
          <h2 id="contact-h" className="text-2xl font-bold">{p({ en: "Questions? Talk to us", ur: "Sawal hain? Hum se baat karein" })}</h2>
          <p className="mt-1 text-muted">{p({ en: "Follow us on Instagram or send an email. We read every message.", ur: "Instagram par follow karein ya email bhejein. Hum har message parhte hain." })}</p>
        </div>
        <ContactLinks />
      </div>
    </section>
  );
}

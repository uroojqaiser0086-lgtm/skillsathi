"use client";
// SkillSathi's real Instagram account and email address.
import Image from "next/image";
import { Mail } from "lucide-react";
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

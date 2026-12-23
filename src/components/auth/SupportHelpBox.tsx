import React from "react";
import { Mail, Phone, LifeBuoy } from "lucide-react";

const SUPPORT_EMAIL = "support@ruralroots.in";
const SUPPORT_PHONE = "+91 98765 43210";
const SUPPORT_PHONE_HREF = "tel:+919876543210";

export function SupportHelpBox() {
  return (
    <div className="rounded-2xl bg-[#F8F5EC] border border-[#A47148]/25 p-4 space-y-2.5 text-xs">
      <div className="flex items-center gap-2 font-semibold text-[#A47148] uppercase tracking-wider">
        <LifeBuoy className="h-3.5 w-3.5 shrink-0" />
        <span>Contact for Help</span>
      </div>
      <p className="text-[#1F2937]/75 leading-relaxed">
        Didn&apos;t receive the email or having trouble? Reach out to our
        support team:
      </p>
      <div className="space-y-1.5 pt-0.5">
        <a
          href={`mailto:${SUPPORT_EMAIL}`}
          className="flex items-center gap-2 font-medium text-[#1B4332] hover:underline"
        >
          <Mail className="h-3.5 w-3.5 shrink-0 text-[#1B4332]/70" />
          <span>{SUPPORT_EMAIL}</span>
        </a>
        <a
          href={SUPPORT_PHONE_HREF}
          className="flex items-center gap-2 font-medium text-[#1B4332] hover:underline"
        >
          <Phone className="h-3.5 w-3.5 shrink-0 text-[#1B4332]/70" />
          <span>{SUPPORT_PHONE}</span>
        </a>
      </div>
    </div>
  );
}

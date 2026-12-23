"use client";

import React, { useState } from "react";
import { ShieldCheck, MessageSquare, Clock, Globe, CheckCircle2 } from "lucide-react";
import { FarmHost } from "@/types";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface FarmHostInquiryProps {
  host: FarmHost;
  farmTitle: string;
}

export function FarmHostInquiry({ host, farmTitle }: FarmHostInquiryProps) {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);

  const initials = host.name
    .split(" ")
    .filter((w) => w !== "&")
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    setSent(true);
    setMessage("");
  };

  return (
    <>
      <div className="rounded-3xl bg-white p-6 border border-[#1B4332]/10 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#1B4332] font-serif text-xl font-bold text-[#D8F3DC]">
              {initials}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-serif text-xl font-semibold text-[#1B4332]">
                  Hosted by {host.name}
                </h2>
                {host.verified && (
                  <ShieldCheck
                    className="h-5 w-5 text-[#52B788]"
                    aria-label="Verified Farmer Host"
                  />
                )}
              </div>
              <p className="text-xs font-medium text-[#A47148] mt-0.5">
                {host.village} · {host.yearsHosting} years hosting travelers
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setSent(false);
              setOpen(true);
            }}
          >
            <MessageSquare className="h-4 w-4 text-[#1B4332]" />
            <span>Message Host</span>
          </Button>
        </div>

        <p className="text-sm text-[#1F2937]/80 leading-relaxed">{host.bio}</p>

        <div className="flex flex-wrap items-center gap-5 pt-2 border-t border-[#1B4332]/8 text-xs text-[#1F2937]/75">
          <span className="inline-flex items-center gap-1.5">
            <Globe className="h-3.5 w-3.5 text-[#52B788]" />
            Speaks {host.languages.join(", ")}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-[#A47148]" />
            Typically replies within 1 hour
          </span>
        </div>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="bg-[#F8F5EC]">
          <DialogHeader>
            <DialogTitle>Message {host.name}</DialogTitle>
            <DialogDescription>
              Ask about harvest seasons, dietary preferences, or transport to{" "}
              {farmTitle}.
            </DialogDescription>
          </DialogHeader>

          {sent ? (
            <div className="rounded-2xl bg-white p-6 text-center space-y-3 border border-[#52B788]/30">
              <CheckCircle2 className="h-8 w-8 text-[#52B788] mx-auto" />
              <p className="font-serif text-lg font-semibold text-[#1B4332]">
                Inquiry Sent to {host.name}
              </p>
              <p className="text-xs text-[#1F2937]/70">
                Your note has been queued for our farmer host messaging API.
              </p>
              <Button size="sm" onClick={() => setOpen(false)}>
                Done
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSend} className="space-y-4">
              <textarea
                required
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={`Hi ${host.name.split(" ")[0]}, we're planning a visit and would love to know about...`}
                className="w-full rounded-2xl border border-[#1B4332]/15 bg-white p-3.5 text-sm text-[#1F2937] placeholder:text-[#1F2937]/45 focus:outline-none focus:ring-2 focus:ring-[#52B788]/50"
              />
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" size="sm">
                  Send Message
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

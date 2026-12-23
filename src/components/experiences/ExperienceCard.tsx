"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Clock, Star, MapPin, Check, ArrowUpRight } from "lucide-react";
import { RuralExperience } from "@/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatCurrency } from "@/lib/utils";

interface ExperienceCardProps {
  experience: RuralExperience;
}

export function ExperienceCard({ experience }: ExperienceCardProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <article
        onClick={() => setOpen(true)}
        className="group cursor-pointer flex flex-col overflow-hidden rounded-3xl bg-white border border-[#1B4332]/8 shadow-[0_6px_26px_-14px_rgba(27,67,50,0.12)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_16px_38px_-14px_rgba(27,67,50,0.2)]"
      >
        <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#D8F3DC]/30">
          <Image
            src={experience.image}
            alt={experience.title}
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#1B4332]/55 via-transparent to-transparent" />

          <div className="absolute top-3.5 left-3.5">
            <Badge className="bg-white/92 backdrop-blur-sm text-[#1B4332]">
              {experience.category}
            </Badge>
          </div>

          <div className="absolute bottom-3.5 inset-x-4 flex items-center justify-between text-white">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium bg-black/30 backdrop-blur-sm rounded-full px-3 py-1">
              <Clock className="h-3.5 w-3.5 text-[#D8F3DC]" />
              {experience.duration}
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-semibold bg-black/30 backdrop-blur-sm rounded-full px-2.5 py-1">
              <Star className="h-3 w-3 fill-[#52B788] text-[#52B788]" />
              {experience.rating}
            </span>
          </div>
        </div>

        <div className="flex flex-1 flex-col p-5">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-sans text-[20px] font-semibold tracking-[-0.01em] leading-snug text-[#1B4332] group-hover:text-[#52B788] transition-colors">
              {experience.title}
            </h3>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F8F5EC] text-[#1B4332] group-hover:bg-[#D8F3DC] transition-colors">
              <ArrowUpRight className="h-4 w-4" />
            </span>
          </div>

          <p className="mt-1 text-xs font-semibold text-[#A47148]">
            {experience.tagline}
          </p>

          <p className="mt-2.5 text-sm text-[#1F2937]/75 leading-relaxed line-clamp-2 flex-1">
            {experience.description}
          </p>

          <div className="mt-4 pt-3.5 border-t border-[#1B4332]/8 flex items-center justify-between text-sm">
            <div>
              <span className="font-bold text-[#1B4332]">
                {formatCurrency(experience.pricePerPerson)}
              </span>
              <span className="text-xs text-[#1F2937]/60"> / guest</span>
            </div>
            <span className="text-xs font-medium text-[#52B788]">
              {experience.participantsCount}
            </span>
          </div>
        </div>
      </article>

      {/* Experience Quick-View Modal */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-xl p-0 overflow-hidden bg-[#F8F5EC]">
          <div className="relative h-56 w-full">
            <Image
              src={experience.image}
              alt={experience.title}
              fill
              sizes="(max-width: 768px) 100vw, 640px"
              className="object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#1B4332]/75 via-transparent to-transparent" />
            <div className="absolute bottom-4 left-6 right-6 text-white">
              <Badge className="mb-2 bg-[#52B788] text-white">
                {experience.category}
              </Badge>
              <DialogHeader>
                <DialogTitle className="text-2xl text-white">
                  {experience.title}
                </DialogTitle>
                <DialogDescription className="text-[#D8F3DC]">
                  {experience.tagline}
                </DialogDescription>
              </DialogHeader>
            </div>
          </div>

          <div className="p-6 space-y-4">
            <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-[#1F2937]/80">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-[#52B788]" />
                {experience.duration}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-[#A47148]" />
                {experience.location}
              </span>
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#1B4332]">
                <Star className="h-4 w-4 fill-[#A47148] text-[#A47148]" />
                {experience.rating}
              </span>
            </div>

            <p className="text-sm leading-relaxed text-[#1F2937]/85">
              {experience.description}
            </p>

            <div className="rounded-2xl bg-white p-4 border border-[#1B4332]/10">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-2.5">
                What You&apos;ll Experience
              </p>
              <ul className="space-y-2">
                {experience.highlights.map((item) => (
                  <li key={item} className="flex items-start gap-2 text-sm text-[#1F2937]">
                    <Check className="h-4 w-4 text-[#52B788] shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex items-center justify-between pt-2">
              <div>
                <span className="text-xl font-bold text-[#1B4332]">
                  {formatCurrency(experience.pricePerPerson)}
                </span>
                <span className="text-xs text-[#1F2937]/60"> per guest</span>
              </div>

              <div className="flex items-center gap-2.5">
                <Button variant="outline" size="sm" onClick={() => setOpen(false)}>
                  Close
                </Button>
                <Button asChild size="default">
                  <Link href="/farms" onClick={() => setOpen(false)}>
                    Pair With a Farm Stay
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

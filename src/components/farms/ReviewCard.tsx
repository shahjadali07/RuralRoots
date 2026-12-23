import React from "react";
import { Star, Quote, Calendar } from "lucide-react";
import { FarmReview } from "@/types";
import { Badge } from "@/components/ui/badge";

interface ReviewCardProps {
  review: FarmReview;
  farmTitle?: string;
}

export function ReviewCard({ review, farmTitle }: ReviewCardProps) {
  return (
    <article className="rounded-3xl bg-white p-6 border border-[#1B4332]/10 shadow-sm flex flex-col justify-between gap-4">
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#D8F3DC] font-serif text-sm font-bold text-[#1B4332]">
              {review.guestName
                .split(" ")
                .map((n) => n[0])
                .join("")
                .slice(0, 2)
                .toUpperCase()}
            </div>
            <div>
              <p className="font-semibold text-sm text-[#1B4332]">
                {review.guestName}
              </p>
              <p className="text-xs text-[#1F2937]/60">{review.guestOrigin}</p>
            </div>
          </div>

          <div className="flex items-center gap-1 rounded-full bg-[#F8F5EC] px-2.5 py-1 text-xs font-semibold text-[#1B4332]">
            <Star className="h-3.5 w-3.5 fill-[#A47148] text-[#A47148]" />
            <span>{review.rating.toFixed(1)}</span>
          </div>
        </div>

        {farmTitle && (
          <p className="text-xs font-semibold text-[#52B788]">{farmTitle}</p>
        )}

        <div className="relative pl-4 border-l-2 border-[#D8F3DC]">
          <Quote className="h-4 w-4 text-[#52B788]/60 mb-1" />
          <p className="text-sm text-[#1F2937]/80 leading-relaxed">
            {review.comment}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#1B4332]/8 text-xs text-[#1F2937]/60">
        <Badge variant="cream">{review.stayHighlight}</Badge>
        <span className="inline-flex items-center gap-1">
          <Calendar className="h-3.5 w-3.5 text-[#A47148]" />
          {review.visitDate}
        </span>
      </div>
    </article>
  );
}

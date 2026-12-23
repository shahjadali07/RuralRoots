"use client";

import React, { useState } from "react";
import { Heart, Share2, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useBookingStore } from "@/store/useBookingStore";

interface FarmHeaderActionsProps {
  farmId: string;
  title: string;
}

export function FarmHeaderActions({ farmId, title }: FarmHeaderActionsProps) {
  const { savedFarmIds, toggleSavedFarm } = useBookingStore();
  const isSaved = savedFarmIds.includes(farmId);
  const [copied, setCopied] = useState(false);

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="flex items-center gap-2.5">
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={handleShare}
        aria-label={`Share ${title}`}
      >
        {copied ? (
          <>
            <Check className="h-4 w-4 text-[#52B788]" />
            <span>Link Copied</span>
          </>
        ) : (
          <>
            <Share2 className="h-4 w-4" />
            <span>Share</span>
          </>
        )}
      </Button>

      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => toggleSavedFarm(farmId)}
        className={cn(isSaved && "border-[#A47148]/40 bg-[#F8F5EC]")}
      >
        <Heart
          className={cn(
            "h-4 w-4",
            isSaved ? "fill-[#A47148] text-[#A47148]" : "text-[#1F2937]"
          )}
        />
        <span>{isSaved ? "Saved" : "Save"}</span>
      </Button>
    </div>
  );
}

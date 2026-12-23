"use client";

import React, { useState } from "react";
import { MapPin, Compass, Train, Mountain, Copy, Check } from "lucide-react";
import { FarmLocationMeta } from "@/types";
import { Button } from "@/components/ui/button";

interface FarmLocationMapProps {
  location: string;
  state: string;
  meta: FarmLocationMeta;
}

export function FarmLocationMap({ location, state, meta }: FarmLocationMapProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(meta.coordinates);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="rounded-3xl bg-white border border-[#1B4332]/10 overflow-hidden shadow-sm">
      {/* Stylized Topographic Countryside Map Placeholder */}
      <div className="relative h-64 w-full bg-[#D8F3DC]/45 overflow-hidden flex items-center justify-center">
        {/* Decorative Organic Contour Rings */}
        <svg
          viewBox="0 0 800 320"
          className="absolute inset-0 h-full w-full text-[#1B4332]/10"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M0,220 Q180,140 380,210 T800,180"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          />
          <path
            d="M0,260 Q220,180 420,245 T800,220"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          />
          <path
            d="M0,120 Q240,60 460,130 T800,90"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          />
          <circle
            cx="400"
            cy="160"
            r="95"
            fill="none"
            stroke="#52B788"
            strokeOpacity="0.3"
            strokeDasharray="6 6"
            strokeWidth="2"
          />
          <circle
            cx="400"
            cy="160"
            r="145"
            fill="none"
            stroke="#1B4332"
            strokeOpacity="0.12"
            strokeWidth="1.5"
          />
        </svg>

        {/* Map Pin & Radius Card */}
        <div className="relative z-10 flex flex-col items-center text-center px-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#1B4332] text-white shadow-xl ring-8 ring-[#52B788]/25 mb-3">
            <MapPin className="h-6 w-6 text-[#D8F3DC]" />
          </div>
          <div className="rounded-2xl bg-white/95 backdrop-blur-sm px-5 py-2.5 shadow-md border border-[#1B4332]/10">
            <p className="font-serif text-base font-semibold text-[#1B4332]">
              {location}, {state}
            </p>
            <p className="text-xs text-[#A47148] font-medium">
              Exact farm gate directions shared upon reservation
            </p>
          </div>
        </div>

        <div className="absolute bottom-3 left-4 rounded-full bg-white/90 px-3 py-1 text-[11px] font-mono text-[#1B4332] border border-[#1B4332]/10">
          {meta.coordinates}
        </div>

        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={handleCopy}
          className="absolute bottom-3 right-4 h-8 bg-white/95 text-xs"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-[#52B788]" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              <span>Copy Coordinates</span>
            </>
          )}
        </Button>
      </div>

      {/* Neighborhood & Transit Info */}
      <div className="p-6 space-y-4">
        <p className="text-sm text-[#1F2937]/80 leading-relaxed">
          {meta.neighborhoodSummary}
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-[#1B4332]/10 text-xs">
          <div className="flex items-start gap-2.5">
            <Compass className="h-4 w-4 text-[#52B788] shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-[#1B4332]">Nearest Town</p>
              <p className="text-[#1F2937]/70 mt-0.5">{meta.nearestTown}</p>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <Train className="h-4 w-4 text-[#A47148] shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-[#1B4332]">Rail & Air Access</p>
              <p className="text-[#1F2937]/70 mt-0.5">{meta.nearestTransit}</p>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <Mountain className="h-4 w-4 text-[#52B788] shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-[#1B4332]">Elevation</p>
              <p className="text-[#1F2937]/70 mt-0.5">{meta.elevation}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

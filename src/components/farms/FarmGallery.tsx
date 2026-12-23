"use client";

import React, { useState } from "react";
import Image from "next/image";
import { Images, ChevronLeft, ChevronRight } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

interface FarmGalleryProps {
  title: string;
  images: string[];
}

export function FarmGallery({ title, images }: FarmGalleryProps) {
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  const safeImages = images.length > 0 ? images : ["/images/hero-farm.jpg"];

  const openAt = (index: number) => {
    setActiveIndex(index);
    setLightboxOpen(true);
  };

  const prev = () =>
    setActiveIndex((i) => (i - 1 + safeImages.length) % safeImages.length);
  const next = () => setActiveIndex((i) => (i + 1) % safeImages.length);

  return (
    <>
      <div className="relative grid grid-cols-1 md:grid-cols-12 gap-3.5 rounded-3xl overflow-hidden">
        {/* Main Large Image */}
        <button
          type="button"
          onClick={() => openAt(0)}
          className="md:col-span-7 relative aspect-[4/3] md:aspect-auto md:h-[460px] w-full overflow-hidden group cursor-pointer focus:outline-none"
        >
          <Image
            src={safeImages[0]}
            alt={title}
            fill
            priority
            sizes="(max-width: 768px) 100vw, 60vw"
            className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors" />
        </button>

        {/* Secondary Stacked Photos */}
        <div className="md:col-span-5 grid grid-cols-2 md:grid-cols-1 gap-3.5 md:h-[460px]">
          <button
            type="button"
            onClick={() => openAt(1 % safeImages.length)}
            className="relative h-44 md:h-full w-full overflow-hidden group cursor-pointer focus:outline-none"
          >
            <Image
              src={safeImages[1] ?? safeImages[0]}
              alt={`${title} landscape`}
              fill
              sizes="(max-width: 768px) 50vw, 40vw"
              className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
            />
            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors" />
          </button>

          <button
            type="button"
            onClick={() => openAt(2 % safeImages.length)}
            className="relative h-44 md:h-full w-full overflow-hidden group cursor-pointer focus:outline-none"
          >
            <Image
              src={safeImages[2] ?? safeImages[0]}
              alt={`${title} village experience`}
              fill
              sizes="(max-width: 768px) 50vw, 40vw"
              className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
            />
            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors" />
          </button>
        </div>

        {/* View All Photos Pill */}
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => openAt(0)}
          className="absolute bottom-4 right-4 bg-white/95 backdrop-blur-sm border-[#1B4332]/20 shadow-md"
        >
          <Images className="h-4 w-4 text-[#1B4332]" />
          <span>Show all {safeImages.length} photos</span>
        </Button>
      </div>

      {/* Lightbox Modal */}
      <Dialog open={lightboxOpen} onOpenChange={setLightboxOpen}>
        <DialogContent className="max-w-4xl bg-[#1B4332] border-white/15 text-white p-4 sm:p-6">
          <DialogHeader>
            <DialogTitle className="text-white text-lg sm:text-xl pr-8">
              {title} ({activeIndex + 1} / {safeImages.length})
            </DialogTitle>
          </DialogHeader>

          <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl bg-black/30">
            <Image
              src={safeImages[activeIndex]}
              alt={`${title} gallery image ${activeIndex + 1}`}
              fill
              sizes="90vw"
              className="object-cover"
            />

            {safeImages.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={prev}
                  aria-label="Previous photo"
                  className="absolute left-3 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-[#1B4332] shadow-lg hover:bg-white cursor-pointer"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={next}
                  aria-label="Next photo"
                  className="absolute right-3 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-[#1B4332] shadow-lg hover:bg-white cursor-pointer"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </>
            )}
          </div>

          <div className="flex items-center justify-center gap-2.5 pt-1">
            {safeImages.map((src, idx) => (
              <button
                key={`${src}-${idx}`}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className={`relative h-14 w-20 overflow-hidden rounded-xl border-2 transition-all cursor-pointer ${
                  idx === activeIndex
                    ? "border-[#52B788] scale-105"
                    : "border-transparent opacity-60 hover:opacity-100"
                }`}
              >
                <Image src={src} alt="" fill sizes="80px" className="object-cover" />
              </button>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

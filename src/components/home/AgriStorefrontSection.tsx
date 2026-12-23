"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Leaf } from "lucide-react";
import { Button } from "@/components/ui/button";

export function AgriStorefrontSection() {
  return (
    <section className="pb-20 sm:pb-24 px-4 sm:px-6 lg:px-8 mx-auto w-full max-w-7xl">
      <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#E9F3EA] via-[#F2F7F0] to-[#E3EFE2] border border-[#1B4332]/10 px-6 py-12 sm:px-12 sm:py-16 lg:px-16 lg:py-20 shadow-[0_20px_50px_-24px_rgba(27,67,50,0.18)]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
          {/* Left Copy & CTAs */}
          <div className="lg:col-span-5 space-y-6">
            <h2 className="font-serif text-4xl sm:text-5xl font-bold tracking-[-0.02em] text-[#111827] leading-[1.12]">
              Have a Farm?
              <br />
              Turn It Into an{" "}
              <span className="relative inline-block">
                Experience
                <svg
                  viewBox="0 0 220 18"
                  fill="none"
                  aria-hidden="true"
                  className="absolute -bottom-2 left-0 w-full h-3.5 text-[#EAB308]"
                >
                  <path
                    d="M3 12.5C58 4.5 148 3.5 217 9.5"
                    stroke="currentColor"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
            </h2>

            <p className="text-base text-[#1F2937]/80 leading-relaxed max-w-md">
              Welcome mindful travelers to your orchard, homestead, or craft
              workshop. Earn dignified seasonal income while sharing your
              agricultural heritage — or book a 1:1 farmstay and learn directly
              from local growers.
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-3.5">
              <Button
                asChild
                size="lg"
                className="bg-[#237A37] hover:bg-[#1B4332] text-white rounded-xl px-6 shadow-md"
              >
                <Link href="/farms">
                  <span>Explore RuralRoots</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>

              <Button
                asChild
                size="lg"
                variant="outline"
                className="bg-white hover:bg-[#F8F5EC] text-[#111827] border-[#1B4332]/12 rounded-xl px-6 shadow-xs"
              >
                <Link href="/host">Become a Host</Link>
              </Button>
            </div>
          </div>

          {/* Right Tactile Collage */}
          <div className="lg:col-span-7 relative min-h-[420px] sm:min-h-[460px] flex items-center justify-center">
            <div className="relative w-full max-w-[560px] h-[430px] sm:h-[460px]">
              {/* Top annotation: learn it on the farm */}
              <div className="hidden sm:flex items-center gap-1.5 absolute top-0 left-20 text-xs italic text-[#1B4332]/80 font-medium z-20">
                <span>learn it on the farm</span>
                <svg
                  width="36"
                  height="20"
                  viewBox="0 0 36 20"
                  fill="none"
                  aria-hidden="true"
                  className="text-[#1B4332]/70"
                >
                  <path
                    d="M2 8C14 2 24 4 33 14M33 14L27 14M33 14L32 8"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>

              {/* 1. Polaroid Photo Card */}
              <motion.div
                whileHover={{ rotate: 0, scale: 1.03, zIndex: 30 }}
                transition={{ type: "spring", stiffness: 260, damping: 20 }}
                className="absolute top-6 left-2 sm:left-6 w-52 sm:w-64 -rotate-3 bg-white p-3 pb-4 rounded-sm shadow-[0_18px_35px_-12px_rgba(0,0,0,0.2)] border border-black/5 z-10"
              >
                {/* Tape strips */}
                <div className="absolute -top-2.5 left-4 w-12 h-4 bg-white/75 backdrop-blur-xs -rotate-12 shadow-2xs border border-black/5" />
                <div className="absolute -top-2.5 right-4 w-12 h-4 bg-white/75 backdrop-blur-xs rotate-12 shadow-2xs border border-black/5" />

                <Link href="/farms/farm-3" className="block">
                  <div className="relative aspect-square w-full overflow-hidden bg-[#D8F3DC]">
                    <Image
                      src="/images/farm-kerala.jpg"
                      alt="A weekend on the farm"
                      fill
                      sizes="260px"
                      className="object-cover"
                    />
                  </div>
                  <p className="mt-3 text-center text-xs sm:text-sm italic text-[#1F2937]/80 font-serif">
                    a weekend on the farm
                  </p>
                </Link>
              </motion.div>

              {/* 2. Event Ticket Card */}
              <motion.div
                whileHover={{ rotate: 0, scale: 1.03, zIndex: 30 }}
                transition={{ type: "spring", stiffness: 260, damping: 20 }}
                className="absolute top-3 right-0 sm:right-2 w-60 sm:w-68 rotate-2 z-20"
              >
                <Link
                  href="/experiences"
                  className="flex overflow-hidden rounded-xl bg-[#FAF6EE] shadow-[0_16px_34px_-12px_rgba(27,67,50,0.24)] border border-[#1B4332]/10"
                >
                  <div className="w-4 bg-[#237A37] shrink-0" />
                  <div className="p-3.5 sm:p-4 flex-1 space-y-2">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#A47148]">
                      Event · On The Farm
                    </p>
                    <div>
                      <p className="font-sans text-base font-bold text-[#111827] leading-tight">
                        Organic Coffee Workshop
                      </p>
                      <p className="text-[11px] text-[#1F2937]/65 mt-0.5">
                        with Raghavendra Gowda · Coorg
                      </p>
                    </div>
                    <div className="pt-1 flex items-center justify-between gap-2">
                      <span className="text-xs sm:text-sm font-bold text-[#111827]">
                        ₹1,450{" "}
                        <span className="font-normal text-[#1F2937]/60">
                          / seat
                        </span>
                      </span>
                      {/* Decorative Barcode */}
                      <div
                        className="flex items-center gap-[1.5px] h-4 opacity-75"
                        aria-hidden="true"
                      >
                        {[2, 1, 3, 1, 2, 1, 1, 3, 2, 1, 2, 1, 3, 1].map(
                          (w, i) => (
                            <span
                              key={i}
                              style={{ width: `${w}px` }}
                              className="h-full bg-[#111827]"
                            />
                          )
                        )}
                      </div>
                    </div>
                  </div>
                </Link>
              </motion.div>

              {/* 3. 1:1 Expert Advice Card */}
              <motion.div
                whileHover={{ scale: 1.03, zIndex: 30 }}
                transition={{ type: "spring", stiffness: 260, damping: 20 }}
                className="absolute top-44 sm:top-44 right-1 sm:right-4 w-60 sm:w-68 z-20"
              >
                <Link
                  href="/experiences"
                  className="block rounded-2xl bg-white p-4 shadow-[0_18px_40px_-14px_rgba(27,67,50,0.22)] border border-[#1B4332]/10 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <div className="relative h-10 w-10 rounded-full overflow-hidden bg-[#D8F3DC] shrink-0">
                        <Image
                          src="/images/exp-organic-farming.jpg"
                          alt="Arjun Rao"
                          fill
                          sizes="40px"
                          className="object-cover"
                        />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-[#111827]">
                          Arjun Rao
                        </p>
                        <p className="text-[11px] text-[#1F2937]/65">
                          Agroforestry · 10 yrs
                        </p>
                      </div>
                    </div>
                    <Leaf className="h-4 w-4 text-[#237A37] shrink-0" />
                  </div>

                  <div className="pt-2 border-t border-[#1B4332]/8 flex items-center justify-between text-xs">
                    <span className="text-[#1F2937]/70">
                      1:1 video call · 90 min
                    </span>
                    <span className="font-bold text-[#111827] text-sm">
                      ₹2,000
                    </span>
                  </div>
                </Link>
              </motion.div>

              {/* Bottom right annotation: ask someone who's done it */}
              <div className="hidden sm:flex items-center gap-1.5 absolute bottom-12 right-4 text-xs italic text-[#1B4332]/80 font-medium z-20">
                <svg
                  width="28"
                  height="22"
                  viewBox="0 0 28 22"
                  fill="none"
                  aria-hidden="true"
                  className="text-[#1B4332]/70"
                >
                  <path
                    d="M24 18C14 17 8 11 4 3M4 3L3 9M4 3L10 5"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <span>ask someone who&apos;s done it</span>
              </div>

              {/* 4. Farm Stay Hang-Tag */}
              <motion.div
                whileHover={{ rotate: 0, scale: 1.03, zIndex: 30 }}
                transition={{ type: "spring", stiffness: 260, damping: 20 }}
                className="absolute bottom-2 left-16 sm:left-32 w-56 sm:w-64 rotate-3 z-20"
              >
                <Link
                  href="/farms/farm-1"
                  className="relative flex items-center gap-3 rounded-xl bg-[#EAD6B3] p-4 pl-6 shadow-[0_16px_32px_-12px_rgba(27,67,50,0.25)] border border-[#A47148]/20"
                >
                  {/* Tag hole */}
                  <span className="absolute left-2.5 top-5 h-2.5 w-2.5 rounded-full bg-[#F2F7F0] border border-[#A47148]/30" />
                  <div className="space-y-1">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#A47148]">
                      Farm Stay
                    </p>
                    <p className="font-sans text-base font-bold text-[#111827] leading-tight">
                      Misty Cardamom Farm
                    </p>
                    <p className="text-[11px] text-[#1F2937]/70">
                      Madikeri, Coorg, Karnataka
                    </p>
                    <p className="pt-1 text-sm font-bold text-[#111827]">
                      ₹3,800{" "}
                      <span className="font-normal text-xs text-[#1F2937]/70">
                        / night
                      </span>
                    </p>
                  </div>
                </Link>
              </motion.div>

              {/* Bottom left annotation: stay the night */}
              <div className="hidden sm:flex items-center gap-1.5 absolute bottom-10 left-0 text-xs italic text-[#1B4332]/80 font-medium z-20">
                <span>stay the night</span>
                <svg
                  width="32"
                  height="18"
                  viewBox="0 0 32 18"
                  fill="none"
                  aria-hidden="true"
                  className="text-[#1B4332]/70"
                >
                  <path
                    d="M2 5C12 4 21 7 29 13M29 13L23 13M29 13L28 7"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

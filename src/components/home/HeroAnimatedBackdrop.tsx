"use client";

import React from "react";
import { motion } from "framer-motion";
import { ChevronDown } from "lucide-react";

export function HeroAnimatedAccents() {
  return (
    <>
      {/* Ambient floating light accents */}
      <motion.div
        aria-hidden="true"
        animate={{ y: [0, -14, 0], opacity: [0.25, 0.42, 0.25] }}
        transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none absolute -top-16 -left-16 h-72 w-72 rounded-full bg-[#52B788]/25 blur-3xl"
      />
      <motion.div
        aria-hidden="true"
        animate={{ y: [0, 14, 0], opacity: [0.2, 0.35, 0.2] }}
        transition={{
          duration: 8.5,
          repeat: Infinity,
          ease: "easeInOut",
          delay: 1,
        }}
        className="pointer-events-none absolute bottom-10 -right-12 h-80 w-80 rounded-full bg-[#D8F3DC]/20 blur-3xl"
      />
    </>
  );
}

export function HeroScrollCue() {
  return (
    <motion.a
      href="#popular-stays"
      aria-label="Scroll to Popular Farm Stays"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1, y: [0, 7, 0] }}
      transition={{
        opacity: { delay: 0.6, duration: 0.5 },
        y: { duration: 2.2, repeat: Infinity, ease: "easeInOut" },
      }}
      className="mt-6 inline-flex flex-col items-center gap-1 text-[11px] font-medium uppercase tracking-[0.2em] text-[#D8F3DC]/80 hover:text-white transition-colors"
    >
      <span>Explore</span>
      <ChevronDown className="h-4 w-4" />
    </motion.a>
  );
}

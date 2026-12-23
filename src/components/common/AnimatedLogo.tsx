"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

interface AnimatedLogoProps {
  variant?: "navbar" | "footer";
  transparentHero?: boolean;
}

export function AnimatedLogo({
  variant = "navbar",
  transparentHero = false,
}: AnimatedLogoProps) {
  const isFooter = variant === "footer";

  return (
    <Link href="/" className="inline-flex items-center shrink-0 group">
      <motion.div
        initial={{ opacity: 0, scale: 0.92, y: -4 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        whileHover={{ scale: 1.06, y: -2 }}
        whileTap={{ scale: 0.97 }}
        className="relative"
      >
        <motion.div
          animate={{ y: [0, -2.5, 0] }}
          transition={{
            duration: 4.5,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        >
          <Image
            src="/images/logo.png"
            alt="RuralRoots — Discover, Experience, Support"
            width={isFooter ? 320 : 280}
            height={isFooter ? 162 : 142}
            priority={!isFooter}
            className={cn(
              "w-auto object-contain transition-all duration-300",
              isFooter
                ? "h-20 sm:h-24 drop-shadow-[0_3px_12px_rgba(255,255,255,0.65)] group-hover:drop-shadow-[0_4px_18px_rgba(82,183,136,0.75)]"
                : "h-16 sm:h-20",
              !isFooter &&
                transparentHero &&
                "drop-shadow-[0_2px_10px_rgba(255,255,255,0.8)] group-hover:drop-shadow-[0_4px_14px_rgba(255,255,255,0.95)]"
            )}
          />
        </motion.div>
      </motion.div>
    </Link>
  );
}

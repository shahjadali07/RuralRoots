"use client";

import React from "react";
import { motion } from "framer-motion";

interface MotionRevealProps {
  children: React.ReactNode;
  delay?: number;
  direction?: "up" | "down" | "left" | "right" | "scale";
  hoverLift?: boolean;
  className?: string;
}

export function MotionReveal({
  children,
  delay = 0,
  direction = "up",
  hoverLift = false,
  className,
}: MotionRevealProps) {
  const initialOffset =
    direction === "up"
      ? { opacity: 0, y: 22 }
      : direction === "down"
      ? { opacity: 0, y: -22 }
      : direction === "left"
      ? { opacity: 0, x: 24 }
      : direction === "right"
      ? { opacity: 0, x: -24 }
      : { opacity: 0, scale: 0.95 };

  return (
    <motion.div
      initial={initialOffset}
      whileInView={{ opacity: 1, x: 0, y: 0, scale: 1 }}
      whileHover={
        hoverLift
          ? { y: -6, transition: { duration: 0.25, ease: "easeOut" } }
          : undefined
      }
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.55, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

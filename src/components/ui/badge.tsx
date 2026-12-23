import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-colors",
  {
    variants: {
      variant: {
        default: "border-transparent bg-[#D8F3DC] text-[#1B4332]",
        forest: "border-transparent bg-[#1B4332] text-white",
        earth: "border-transparent bg-[#A47148]/15 text-[#A47148]",
        outline: "border-[#1B4332]/20 bg-white/90 text-[#1B4332]",
        cream: "border-[#A47148]/20 bg-[#F8F5EC] text-[#1F2937]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };

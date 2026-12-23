import * as React from "react";
import { cn } from "@/lib/utils";

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          "flex h-11 w-full rounded-xl border border-[#1B4332]/15 bg-white px-3.5 py-2 text-sm text-[#1F2937] placeholder:text-[#1F2937]/45 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#52B788]/50 focus-visible:border-[#1B4332] disabled:cursor-not-allowed disabled:opacity-50",
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Input.displayName = "Input";

export { Input };

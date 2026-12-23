import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-semibold transition-all duration-200 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:ring-2 focus-visible:ring-[#52B788]/60 focus-visible:ring-offset-2 cursor-pointer",
  {
    variants: {
      variant: {
        default:
          "bg-[#1B4332] text-white shadow-sm hover:bg-[#143326] active:scale-[0.99]",
        secondary:
          "bg-[#D8F3DC] text-[#1B4332] hover:bg-[#c5ebd0] active:scale-[0.99]",
        accent:
          "bg-[#52B788] text-white shadow-sm hover:bg-[#419d72] active:scale-[0.99]",
        earth:
          "bg-[#A47148] text-white shadow-sm hover:bg-[#8d5f3b] active:scale-[0.99]",
        outline:
          "border border-[#1B4332]/20 bg-white text-[#1B4332] hover:bg-[#F8F5EC] hover:border-[#1B4332]/40",
        ghost:
          "text-[#1F2937] hover:bg-[#D8F3DC]/60 hover:text-[#1B4332]",
        link: "text-[#1B4332] underline-offset-4 hover:underline",
      },
      size: {
        default: "h-11 px-6 py-2.5",
        sm: "h-9 px-4 text-xs",
        lg: "h-12 px-8 text-base",
        icon: "size-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };

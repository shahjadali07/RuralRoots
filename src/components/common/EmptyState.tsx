import React from "react";
import Link from "next/link";
import { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  actionHref?: string;
  onAction?: () => void;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  actionHref,
  onAction,
}: EmptyStateProps) {
  return (
    <div className="rounded-3xl border border-dashed border-[#1B4332]/20 bg-white/70 p-10 text-center space-y-4">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#D8F3DC] text-[#1B4332]">
        <Icon className="h-6 w-6" />
      </div>
      <div className="max-w-md mx-auto space-y-1.5">
        <h3 className="font-serif text-xl font-semibold text-[#1B4332]">
          {title}
        </h3>
        <p className="text-sm text-[#1F2937]/70 leading-relaxed">
          {description}
        </p>
      </div>
      {actionLabel && (
        <div className="pt-1">
          {actionHref ? (
            <Button asChild size="sm">
              <Link href={actionHref}>{actionLabel}</Link>
            </Button>
          ) : (
            <Button size="sm" onClick={onAction}>
              {actionLabel}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

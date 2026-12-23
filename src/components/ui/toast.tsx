"use client";

import React from "react";
import { create } from "zustand";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type ToastVariant = "success" | "error" | "info";

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant: ToastVariant;
}

interface ToastStore {
  toasts: ToastItem[];
  addToast: (toast: Omit<ToastItem, "id">) => void;
  removeToast: (id: string) => void;
}

export const useToastStore = create<ToastStore>((set) => ({
  toasts: [],
  addToast: (toast) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    set((state) => ({
      toasts: [...state.toasts, { ...toast, id }],
    }));
    setTimeout(() => {
      set((state) => ({
        toasts: state.toasts.filter((t) => t.id !== id),
      }));
    }, 3800);
  },
  removeToast: (id) =>
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    })),
}));

export function useToast() {
  const addToast = useToastStore((s) => s.addToast);
  const toast = React.useCallback(
    (options: {
      title: string;
      description?: string;
      variant?: ToastVariant;
    }) =>
      addToast({
        title: options.title,
        description: options.description,
        variant: options.variant ?? "success",
      }),
    [addToast]
  );
  return { toast };
}

export function ToastViewport() {
  const toasts = useToastStore((s) => s.toasts);
  const removeToast = useToastStore((s) => s.removeToast);

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 w-full max-w-sm px-4 sm:px-0 pointer-events-none"
    >
      {toasts.map((item) => {
        const Icon =
          item.variant === "error"
            ? AlertCircle
            : item.variant === "info"
              ? Info
              : CheckCircle2;

        return (
          <div
            key={item.id}
            className={cn(
              "pointer-events-auto flex items-start gap-3 rounded-2xl border p-4 shadow-xl backdrop-blur-md transition-all animate-in fade-in slide-in-from-bottom-3",
              item.variant === "error"
                ? "bg-red-50/95 border-red-200 text-red-900"
                : item.variant === "info"
                  ? "bg-white/95 border-[#1B4332]/15 text-[#1F2937]"
                  : "bg-[#1B4332] border-[#52B788]/40 text-white"
            )}
          >
            <Icon
              className={cn(
                "h-5 w-5 shrink-0 mt-0.5",
                item.variant === "error"
                  ? "text-red-600"
                  : item.variant === "info"
                    ? "text-[#1B4332]"
                    : "text-[#52B788]"
              )}
            />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold leading-snug">{item.title}</p>
              {item.description && (
                <p
                  className={cn(
                    "text-xs mt-1 leading-relaxed",
                    item.variant === "success"
                      ? "text-[#D8F3DC]/90"
                      : "text-[#1F2937]/70"
                  )}
                >
                  {item.description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => removeToast(item.id)}
              aria-label="Close notification"
              className="rounded-full p-1 opacity-70 hover:opacity-100 transition-opacity cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

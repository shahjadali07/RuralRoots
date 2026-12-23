"use client";

import React, { useMemo } from "react";
import { ImagePlus, X, AlertCircle } from "lucide-react";

interface ImageUploadFieldProps {
  label: string;
  helperText?: string;
  multiple?: boolean;
  maxFiles?: number;
  files: File[];
  existingUrls?: string[];
  onChange: (files: File[]) => void;
  onRemoveExisting?: (url: string, index: number) => void;
  error?: string;
}

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["image/jpeg", "image/jpg", "image/png", "image/webp"]);

export function ImageUploadField({
  label,
  helperText = "JPEG, PNG or WebP up to 5 MB each",
  multiple = true,
  maxFiles = 6,
  files,
  existingUrls = [],
  onChange,
  onRemoveExisting,
  error,
}: ImageUploadFieldProps) {
  const [localError, setLocalError] = React.useState("");

  const previews = useMemo(
    () =>
      files.map((file) => ({
        name: file.name,
        url: URL.createObjectURL(file),
      })),
    [files]
  );

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    setLocalError("");
    const selected = Array.from(e.target.files || []);
    if (selected.length === 0) return;

    const valid: File[] = [];
    for (const file of selected) {
      if (!ALLOWED_TYPES.has(file.type)) {
        setLocalError("Only JPEG, PNG, and WebP images are allowed.");
        continue;
      }
      if (file.size > MAX_BYTES) {
        setLocalError("Each image must be 5 MB or smaller.");
        continue;
      }
      valid.push(file);
    }

    if (multiple) {
      const remainingSlots = Math.max(0, maxFiles - existingUrls.length);
      onChange([...files, ...valid].slice(0, remainingSlots));
    } else if (valid[0]) {
      onChange([valid[0]]);
    }
    e.target.value = "";
  };

  const removeFile = (index: number) => {
    onChange(files.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148]">
          {label}
        </label>
        <span className="text-[11px] text-[#1F2937]/60">{helperText}</span>
      </div>

      <label className="flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#1B4332]/20 bg-[#F8F5EC]/70 p-6 text-center cursor-pointer hover:border-[#52B788] hover:bg-[#D8F3DC]/25 transition-colors">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-[#1B4332] shadow-xs">
          <ImagePlus className="h-5 w-5" />
        </div>
        <div>
          <p className="text-sm font-semibold text-[#1B4332]">
            Click to choose {multiple ? "images" : "an image"}
          </p>
          <p className="text-xs text-[#1F2937]/60 mt-0.5">
            {multiple
              ? `Up to ${maxFiles} photos (${existingUrls.length + files.length} total)`
              : "1 photo"}
          </p>
        </div>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple={multiple}
          onChange={handleFileInput}
          className="hidden"
        />
      </label>

      {(localError || error) && (
        <p className="flex items-center gap-1.5 text-xs text-red-600">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          <span>{localError || error}</span>
        </p>
      )}

      {(existingUrls.length > 0 || previews.length > 0) && (
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5 pt-1">
          {existingUrls.map((url, idx) => (
            <div
              key={`existing-${idx}`}
              className="relative aspect-square overflow-hidden rounded-xl border border-[#1B4332]/15 bg-white"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={url}
                alt="Saved upload"
                className="h-full w-full object-cover"
              />
              {onRemoveExisting && (
                <button
                  type="button"
                  onClick={() => onRemoveExisting(url, idx)}
                  aria-label="Delete saved image"
                  title="Delete image"
                  className="absolute top-1 right-1 flex h-6 w-6 items-center justify-center rounded-full bg-black/65 text-white hover:bg-red-600 transition-colors cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          ))}

          {previews.map((item, idx) => (
            <div
              key={`${item.name}-${idx}`}
              className="relative aspect-square overflow-hidden rounded-xl border border-[#52B788] bg-white group"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={item.url}
                alt={item.name}
                className="h-full w-full object-cover"
              />
              <button
                type="button"
                onClick={() => removeFile(idx)}
                aria-label="Remove selected image"
                className="absolute top-1 right-1 flex h-6 w-6 items-center justify-center rounded-full bg-black/65 text-white hover:bg-red-600 transition-colors cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

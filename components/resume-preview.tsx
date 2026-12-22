"use client";

import { useState } from "react";
import { Eye } from "lucide-react";
import { btnPrimary } from "@/components/ui/primitives";

// The Drive viewer is about 3 MB and sets third-party cookies, so it loads only on request.
export function ResumePreview({ src, title }: Readonly<{ src: string; title: string }>) {
  const [open, setOpen] = useState(false);
  if (!open)
    return (
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-4 border-t border-line px-6 text-center">
        <button type="button" className={btnPrimary} onClick={() => setOpen(true)}>
          <Eye size={16} aria-hidden />
          Show preview
        </button>
        <p className="text-sm text-muted">Loads the PDF viewer from Google Drive.</p>
      </div>
    );
  return (
    <div className="relative min-h-0 flex-1 border-t border-line">
      <p className="absolute inset-x-0 top-1/2 px-6 text-center text-sm text-muted">
        Loading resume. If it stays blank, open it in a new tab.
      </p>
      <iframe
        // The button that had focus is gone; move keyboard users into the preview.
        ref={(el) => el?.focus()}
        src={src}
        title={title}
        className="relative size-full"
        allowFullScreen
      />
    </div>
  );
}

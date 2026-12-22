"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { DropdownMenu } from "radix-ui";
import { resumes } from "@/lib/profile";

export function ResumeMenu({ className, children }: { className: string; children: ReactNode }) {
  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger className={className}>{children}</DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="start"
          sideOffset={6}
          className="z-50 min-w-56 border border-line bg-bg p-1 text-fg"
        >
          {Object.values(resumes).map((o) => (
            <DropdownMenu.Item key={o.href} asChild>
              <Link
                href={o.href}
                className="block min-h-11 rounded-sm px-3 py-2 outline-none data-highlighted:bg-tint"
              >
                <span className="block text-sm font-medium">{o.label}</span>
                <span className="block text-xs text-muted">{o.note}</span>
              </Link>
            </DropdownMenu.Item>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

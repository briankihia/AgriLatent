"use client";

import { Sprout } from "lucide-react";
import { Card } from "@/components/ui/card";

interface AdvisorPanelProps {
  advisory: string;
}

/** Renders the mock backend's lightweight markdown (bold section headers,
 * blank-line-separated paragraphs) without pulling in a full markdown
 * dependency for a handful of formatting rules. */
function renderAdvisory(text: string) {
  const blocks = text.trim().split(/\n\n+/);
  return blocks.map((block, i) => {
    const headerMatch = block.match(/^\*\*(.+)\*\*\n?/);
    if (headerMatch) {
      const heading = headerMatch[1];
      const body = block.slice(headerMatch[0].length).trim();
      return (
        <div key={i} className="space-y-1.5">
          <h4 className="font-display text-sm font-semibold text-moss-700">{heading}</h4>
          <p className="text-sm leading-relaxed text-ink-soft">{body}</p>
        </div>
      );
    }
    return (
      <p key={i} className="text-sm leading-relaxed text-ink-soft">
        {block}
      </p>
    );
  });
}

export default function AdvisorPanel({ advisory }: AdvisorPanelProps) {
  return (
    <Card className="relative overflow-hidden border-moss-100 bg-moss-50/40 p-5">
      <div className="pointer-events-none absolute -right-6 -top-6 h-28 w-28 rounded-full bg-moss-100/60 blur-2xl" />
      <div className="mb-4 flex items-center gap-2">
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-moss-600 text-white">
          <Sprout className="h-4 w-4" />
        </span>
        <h3 className="font-display text-sm uppercase tracking-wide text-ink-soft">AI Farm Advisor</h3>
      </div>
      <div className="space-y-4">{renderAdvisory(advisory)}</div>
    </Card>
  );
}

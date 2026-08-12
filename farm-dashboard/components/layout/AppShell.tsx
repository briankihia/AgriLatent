"use client";

import { useState } from "react";
import { ChevronUp, ChevronDown, Leaf } from "lucide-react";
import { cn } from "@/lib/utils";

interface AppShellProps {
  map: React.ReactNode;
  dashboard: React.ReactNode;
}

/**
 * Desktop: true split-screen — map fills the left column, the assessment
 * dashboard is a fixed-width scrollable right column.
 *
 * Mobile: the map is full-bleed behind a draggable-feeling bottom drawer
 * (tap the handle to snap between peek / expanded) so the map stays the
 * primary, always-visible surface per the brief.
 */
export default function AppShell({ map, dashboard }: AppShellProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="flex h-dvh w-full flex-col overflow-hidden bg-paper">
      {/* Header — thin utility bar at top */}
      <header className="z-[1100] flex shrink-0 items-center gap-2 border-b border-paper-line bg-paper px-4 py-3 md:px-6 md:py-3">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-moss-600 text-white shadow-sm">
          <Leaf className="h-4 w-4" />
        </span>
        <span className="font-display text-sm font-semibold tracking-wide text-ink">
          Terra Index
          <span className="ml-1.5 font-mono text-[10px] font-normal uppercase tracking-widest text-ink-faint">
            land assessment engine
          </span>
        </span>
      </header>

      {/* Main split view */}
      <div className="relative flex flex-1 flex-col overflow-hidden md:flex-row">
        {/* Map: full-bleed on mobile, 58% left column on desktop */}
        <section className="relative flex-1 md:w-[58%] md:flex-none md:border-r md:border-paper-line">
          {map}
        </section>

        {/* Desktop dashboard column */}
        <aside className="hidden overflow-y-auto bg-paper-soft px-6 py-6 md:block md:w-[42%]">
          {dashboard}
        </aside>
      </div>

      {/* Mobile bottom drawer */}
      <div
        className={cn(
          "fixed inset-x-0 bottom-0 z-[1200] flex flex-col rounded-t-2xl border-t border-paper-line bg-paper-soft shadow-[0_-8px_30px_rgba(22,31,25,0.15)] transition-[height] duration-300 ease-out md:hidden",
          expanded ? "h-[86dvh]" : "h-[168px]"
        )}
      >
        <button
          onClick={() => setExpanded((v) => !v)}
          className="flex shrink-0 flex-col items-center gap-1 py-2.5"
          aria-expanded={expanded}
          aria-label={expanded ? "Collapse dashboard" : "Expand dashboard"}
        >
          <span className="h-1 w-10 rounded-full bg-paper-line" />
          {expanded ? (
            <ChevronDown className="h-4 w-4 text-ink-faint" />
          ) : (
            <ChevronUp className="h-4 w-4 text-ink-faint" />
          )}
        </button>
        <div className="no-scrollbar flex-1 overflow-y-auto px-5 pb-8">{dashboard}</div>
      </div>
    </div>
  );
}

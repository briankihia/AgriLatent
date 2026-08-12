"use client";

import { Check, Loader2 } from "lucide-react";
import { ANALYSIS_STEPS, AnalysisStepId } from "@/lib/types";
import { cn } from "@/lib/utils";

interface ProgressStepsProps {
  activeStep: AnalysisStepId | null;
}

export default function ProgressSteps({ activeStep }: ProgressStepsProps) {
  const activeIndex = activeStep
    ? ANALYSIS_STEPS.findIndex((s) => s.id === activeStep)
    : -1;

  return (
    <ol className="space-y-3">
      {ANALYSIS_STEPS.map((step, i) => {
        const isDone = activeIndex > i;
        const isActive = activeIndex === i;
        const isUpcoming = activeIndex !== -1 && i > activeIndex;

        return (
          <li key={step.id} className="flex items-center gap-3">
            <span
              className={cn(
                "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border font-mono text-[11px]",
                isDone && "border-moss-500 bg-moss-500 text-white",
                isActive && "border-moss-500 bg-white text-moss-600",
                isUpcoming && "border-paper-line bg-white text-ink-faint"
              )}
            >
              {isDone ? (
                <Check className="h-3.5 w-3.5" />
              ) : isActive ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                i + 1
              )}
            </span>
            <span
              className={cn(
                "text-sm",
                isActive && "text-ink font-medium animate-step-pulse",
                isDone && "text-ink-soft",
                isUpcoming && "text-ink-faint"
              )}
            >
              {step.label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

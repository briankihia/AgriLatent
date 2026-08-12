"use client";

import { Droplet } from "lucide-react";
import { CropMatch } from "@/lib/types";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const waterLabel: Record<CropMatch["waterNeed"], string> = {
  low: "Low water",
  moderate: "Moderate water",
  high: "High water",
};

export default function CropComparisonList({ crops }: { crops: CropMatch[] }) {
  return (
    <div className="space-y-4">
      {crops.map((crop, i) => (
        <div key={crop.id} className="space-y-1.5">
          <div className="flex items-baseline justify-between gap-2">
            <div className="flex items-baseline gap-2">
              <span className="font-mono text-xs text-ink-faint">0{i + 1}</span>
              <span className="font-display text-sm font-medium text-ink">{crop.name}</span>
              <span className="text-xs italic text-ink-faint">{crop.scientificName}</span>
            </div>
            <span className="font-mono text-sm text-moss-700">{crop.matchPercent}%</span>
          </div>
          <Progress
            value={crop.matchPercent}
            indicatorClassName={cn(i === 0 ? "bg-moss-500" : i === 1 ? "bg-moss-300" : "bg-ochre-300")}
          />
          <div className="flex items-center gap-2 pt-0.5">
            <Badge variant={i === 0 ? "moss" : "neutral"}>
              <Droplet className="h-3 w-3" /> {waterLabel[crop.waterNeed]}
            </Badge>
            <span className="text-xs text-ink-faint">{crop.cycleDays}-day cycle</span>
          </div>
        </div>
      ))}
    </div>
  );
}

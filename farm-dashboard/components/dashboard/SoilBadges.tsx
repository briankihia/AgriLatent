"use client";

import { Droplets, Layers, CloudRain, Thermometer } from "lucide-react";
import { MicroclimateProfile, SoilProfile } from "@/lib/types";
import { Card } from "@/components/ui/card";

interface SoilBadgesProps {
  soil: SoilProfile;
  microclimate: MicroclimateProfile;
}

function StatCard({
  icon,
  label,
  value,
  detail,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  detail?: string;
}) {
  return (
    <Card className="flex flex-col gap-2 p-4">
      <div className="flex items-center gap-2 text-ink-faint">
        {icon}
        <span className="text-xs font-medium uppercase tracking-wide">{label}</span>
      </div>
      <span className="font-display text-xl text-ink">{value}</span>
      {detail && <span className="font-mono text-xs text-ink-faint">{detail}</span>}
    </Card>
  );
}

export default function SoilBadges({ soil, microclimate }: SoilBadgesProps) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      <StatCard
        icon={<Droplets className="h-4 w-4" />}
        label="Soil pH"
        value={soil.phLevel.toFixed(1)}
        detail={soil.phRating}
      />
      <StatCard
        icon={<Layers className="h-4 w-4" />}
        label="Clay / Sand"
        value={`${soil.clayPercent}% / ${soil.sandPercent}%`}
        detail={`silt ${soil.siltPercent}%`}
      />
      <StatCard
        icon={<CloudRain className="h-4 w-4" />}
        label="Rainfall"
        value={`${microclimate.meanAnnualRainfallMm}mm`}
        detail="mean annual"
      />
      <StatCard
        icon={<Thermometer className="h-4 w-4" />}
        label="Mean temp"
        value={`${microclimate.meanTemperatureC}°C`}
        detail={`${microclimate.elevationM}m elevation`}
      />
    </div>
  );
}

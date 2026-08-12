"use client";

import { useState } from "react";
import AppShell from "@/components/layout/AppShell";
import MapPanel from "@/components/map/MapPanel";
import AssessmentControls from "@/components/dashboard/AssessmentControls";
import ResultsView from "@/components/dashboard/ResultsView";
import { useAssessment } from "@/lib/hooks/useAssessment";
import { Coordinates } from "@/lib/types";

const DEFAULT_COORDS: Coordinates = { lat: -1.3733, lng: 36.8894 }; // Nairobi outskirts

export default function HomePage() {
  const [coords, setCoords] = useState<Coordinates>(DEFAULT_COORDS);
  const [locationLabel, setLocationLabel] = useState("Nairobi outskirts, Kenya");

  const { runAssessment, result, isPending, activeStep, reset } = useAssessment();

  function handleCoordsChange(next: Coordinates, label?: string) {
    setCoords(next);
    setLocationLabel(label ?? `${next.lat.toFixed(4)}, ${next.lng.toFixed(4)}`);
  }

  function handleAnalyze() {
    runAssessment({ coords, locationLabel });
  }

  return (
    <AppShell
      map={<MapPanel coords={coords} onSelect={handleCoordsChange} />}
      dashboard={
        result ? (
          <ResultsView result={result} onReset={reset} />
        ) : (
          <AssessmentControls
            coords={coords}
            locationLabel={locationLabel}
            onCoordsChange={handleCoordsChange}
            onAnalyze={handleAnalyze}
            isPending={isPending}
            activeStep={activeStep}
          />
        )
      }
    />
  );
}

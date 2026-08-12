"use client";

import { useEffect, useState } from "react";
import { Sprout, Satellite } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import ProgressSteps from "./ProgressSteps";
import { AnalysisStepId, Coordinates } from "@/lib/types";
import { formatCoord } from "@/lib/utils";

interface AssessmentControlsProps {
  coords: Coordinates;
  locationLabel: string;
  onCoordsChange: (coords: Coordinates) => void;
  onAnalyze: () => void;
  isPending: boolean;
  activeStep: AnalysisStepId | null;
}

export default function AssessmentControls({
  coords,
  locationLabel,
  onCoordsChange,
  onAnalyze,
  isPending,
  activeStep,
}: AssessmentControlsProps) {
  // Local text state lets the user type freely (including partial numbers,
  // minus signs, trailing dots) without the map fighting the input on
  // every keystroke.
  const [latText, setLatText] = useState(formatCoord(coords.lat));
  const [lngText, setLngText] = useState(formatCoord(coords.lng));

  useEffect(() => {
    setLatText(formatCoord(coords.lat));
    setLngText(formatCoord(coords.lng));
  }, [coords]);

  function commitCoords(nextLat: string, nextLng: string) {
    const lat = parseFloat(nextLat);
    const lng = parseFloat(nextLng);
    if (Number.isFinite(lat) && Number.isFinite(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
      onCoordsChange({ lat, lng });
    }
  }

  return (
    <Card className="border-none bg-transparent shadow-none">
      <CardHeader className="pb-2">
        <div className="flex items-center gap-2">
          <Satellite className="h-4 w-4 text-moss-600" />
          <CardTitle>Assessment target</CardTitle>
        </div>
        <p className="line-clamp-1 font-display text-lg text-ink">
          {locationLabel || "Untitled parcel"}
        </p>
      </CardHeader>

      <CardContent className="space-y-5">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="lat" className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-ink-faint">
              Latitude
            </label>
            <Input
              id="lat"
              inputMode="decimal"
              value={latText}
              onChange={(e) => setLatText(e.target.value)}
              onBlur={() => commitCoords(latText, lngText)}
              placeholder="-1.29210"
            />
          </div>
          <div>
            <label htmlFor="lng" className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-ink-faint">
              Longitude
            </label>
            <Input
              id="lng"
              inputMode="decimal"
              value={lngText}
              onChange={(e) => setLngText(e.target.value)}
              onBlur={() => commitCoords(latText, lngText)}
              placeholder="36.82194"
            />
          </div>
        </div>

        <Button
          onClick={onAnalyze}
          disabled={isPending}
          size="lg"
          className="w-full"
        >
          <Sprout className="h-4 w-4" />
          {isPending ? "Analyzing parcel..." : "Analyze Farm Potential"}
        </Button>

        {isPending && (
          <div className="rounded-xl border border-paper-line bg-white/70 p-4">
            <ProgressSteps activeStep={activeStep} />
          </div>
        )}

        <p className="text-xs leading-relaxed text-ink-faint">
          Drop a pin on the map, search a place, or type coordinates directly.
          The engine pulls a satellite vector, cross-references soil grids,
          and ranks crops by suitability for this exact parcel.
        </p>
      </CardContent>
    </Card>
  );
}

"use client";

import { Download, MapPin, RotateCcw } from "lucide-react";
import { AssessmentResult } from "@/lib/types";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import CropMatchRing from "./CropMatchRing";
import CropComparisonList from "./CropComparisonList";
import SoilBadges from "./SoilBadges";
import AdvisorPanel from "./AdvisorPanel";

interface ResultsViewProps {
  result: AssessmentResult;
  onReset: () => void;
}

export default function ResultsView({ result, onReset }: ResultsViewProps) {
  const [topCrop, ...rest] = result.crops;

  function handleExport() {
    // Print-to-PDF keeps this dependency-free. Swap for a server route
    // (e.g. /api/report) generating a real PDF via `@react-pdf/renderer`
    // or a headless-browser service if a branded, non-interactive file
    // is required.
    window.print();
  }

  return (
    <div id="assessment-report" className="animate-slide-up space-y-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-xs text-ink-faint">
          <MapPin className="h-3.5 w-3.5" />
          <span className="font-mono">
            {result.coordinates.lat.toFixed(5)}, {result.coordinates.lng.toFixed(5)}
          </span>
        </div>
        <button
          onClick={onReset}
          className="flex items-center gap-1 text-xs font-medium text-ink-faint hover:text-ink print:hidden"
        >
          <RotateCcw className="h-3 w-3" /> New assessment
        </button>
      </div>

      {/* Hero scorecard */}
      <Card className="contour-bg overflow-hidden border-moss-100">
        <CardContent className="flex flex-col items-center gap-4 p-6 text-center sm:flex-row sm:text-left">
          <CropMatchRing percent={topCrop.matchPercent} />
          <div className="flex-1">
            <span className="text-xs font-medium uppercase tracking-wide text-ochre-600">
              Top recommendation
            </span>
            <h2 className="font-display text-2xl font-semibold text-ink">{topCrop.name}</h2>
            <p className="text-sm italic text-ink-faint">{topCrop.scientificName}</p>
            <p className="mt-2 text-sm text-ink-soft">
              {topCrop.cycleDays}-day cycle · {topCrop.waterNeed} water requirement
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Top 3 comparison */}
      <Card className="p-5">
        <h3 className="mb-4 font-display text-sm uppercase tracking-wide text-ink-soft">
          Top 3 crop matches
        </h3>
        <CropComparisonList crops={[topCrop, ...rest]} />
      </Card>

      {/* Soil & microclimate */}
      <div>
        <h3 className="mb-3 font-display text-sm uppercase tracking-wide text-ink-soft">
          Soil &amp; microclimate
        </h3>
        <SoilBadges soil={result.soil} microclimate={result.microclimate} />
      </div>

      {/* AI advisor */}
      <AdvisorPanel advisory={result.advisory} />

      <Button onClick={handleExport} variant="ochre" size="lg" className="w-full print:hidden">
        <Download className="h-4 w-4" /> Download PDF Report
      </Button>
    </div>
  );
}

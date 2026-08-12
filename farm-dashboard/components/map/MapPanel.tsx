"use client";

import dynamic from "next/dynamic";
import { Loader2 } from "lucide-react";
import MapSearch from "./MapSearch";
import { Coordinates, LocationResult } from "@/lib/types";

// react-leaflet touches `window` at module scope, so it must never be
// rendered during SSR.
const FarmMap = dynamic(() => import("./FarmMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center bg-paper">
      <Loader2 className="h-6 w-6 animate-spin text-moss-500" />
    </div>
  ),
});

interface MapPanelProps {
  coords: Coordinates;
  onSelect: (coords: Coordinates, label?: string) => void;
}

export default function MapPanel({ coords, onSelect }: MapPanelProps) {
  function handleLocate(result: LocationResult) {
    onSelect({ lat: result.lat, lng: result.lng }, result.displayName);
  }

  return (
    <div className="relative h-full w-full overflow-hidden">
      <FarmMap coords={coords} onSelect={(c) => onSelect(c)} className="topo-lines" />
      <MapSearch onLocate={handleLocate} />

      <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex justify-between text-[11px] font-mono text-ink-soft sm:right-auto">
        <span className="rounded-lg bg-white/90 px-2.5 py-1 shadow-sm shadow-ink/10">
          {coords.lat.toFixed(5)}, {coords.lng.toFixed(5)}
        </span>
      </div>
    </div>
  );
}

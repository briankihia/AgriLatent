"use client";

import { useEffect, useMemo, useRef } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  useMap,
  useMapEvents,
} from "react-leaflet";
import L from "leaflet";
import { Coordinates } from "@/lib/types";

// Leaflet's default marker assets don't resolve correctly under Next.js
// bundling, so we ship a custom SVG pin instead of patching L.Icon.Default.
const pinIcon = L.divIcon({
  className: "terra-pin",
  html: `
    <svg width="34" height="44" viewBox="0 0 34 44" xmlns="http://www.w3.org/2000/svg">
      <path d="M17 43C17 43 31 27.5 31 17C31 8.16 24.28 1 17 1C9.72 1 3 8.16 3 17C3 27.5 17 43 17 43Z"
            fill="#2F6D4F" stroke="#0F2419" stroke-width="1.5"/>
      <circle cx="17" cy="16.5" r="6.5" fill="#ECEFE6"/>
    </svg>`,
  iconSize: [34, 44],
  iconAnchor: [17, 42],
});

interface ClickCaptureProps {
  onSelect: (coords: Coordinates) => void;
}

function ClickCapture({ onSelect }: ClickCaptureProps) {
  useMapEvents({
    click(e) {
      onSelect({ lat: e.latlng.lat, lng: e.latlng.lng });
    },
  });
  return null;
}

interface RecenterProps {
  coords: Coordinates;
  zoom?: number;
}

/** Flies the map to new coordinates whenever they change, e.g. from typed
 * input, a search result, or the "My Location" button — not just clicks. */
function Recenter({ coords, zoom }: RecenterProps) {
  const map = useMap();
  const lastFlown = useRef<string>("");

  useEffect(() => {
    const key = `${coords.lat.toFixed(5)},${coords.lng.toFixed(5)}`;
    if (key === lastFlown.current) return;
    lastFlown.current = key;
    map.flyTo([coords.lat, coords.lng], zoom ?? Math.max(map.getZoom(), 12), {
      duration: 0.9,
    });
  }, [coords, zoom, map]);

  return null;
}

interface FarmMapProps {
  coords: Coordinates;
  onSelect: (coords: Coordinates) => void;
  className?: string;
}

export default function FarmMap({ coords, onSelect, className }: FarmMapProps) {
  const center = useMemo<[number, number]>(() => [coords.lat, coords.lng], []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <MapContainer
      center={center}
      zoom={6}
      scrollWheelZoom
      className={className}
      style={{ height: "100%", width: "100%" }}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <Marker position={[coords.lat, coords.lng]} icon={pinIcon} />
      <ClickCapture onSelect={onSelect} />
      <Recenter coords={coords} />
    </MapContainer>
  );
}

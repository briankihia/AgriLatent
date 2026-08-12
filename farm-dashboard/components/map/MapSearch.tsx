"use client";

import { useState, useRef, useCallback } from "react";
import { Search, Crosshair, Loader2, MapPin } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { searchLocation } from "@/lib/api";
import { LocationResult } from "@/lib/types";
import { cn } from "@/lib/utils";

interface MapSearchProps {
  onLocate: (result: LocationResult) => void;
}

export default function MapSearch({ onLocate }: MapSearchProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<LocationResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [open, setOpen] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>();

  const runSearch = useCallback(async (value: string) => {
    if (value.trim().length < 3) {
      setResults([]);
      return;
    }
    setIsSearching(true);
    try {
      const found = await searchLocation(value);
      setResults(found);
      setOpen(true);
    } catch {
      setResults([]);
    } finally {
      setIsSearching(false);
    }
  }, []);

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const value = e.target.value;
    setQuery(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => runSearch(value), 400);
  }

  function handleSelect(result: LocationResult) {
    setQuery(result.displayName);
    setOpen(false);
    setResults([]);
    onLocate(result);
  }

  function handleMyLocation() {
    if (!navigator.geolocation) return;
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const result: LocationResult = {
          displayName: "My current location",
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        };
        setQuery(result.displayName);
        onLocate(result);
        setIsLocating(false);
      },
      () => setIsLocating(false),
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }

  return (
    <div className="absolute left-3 right-3 top-3 z-[1000] sm:left-4 sm:right-auto sm:w-80">
      <div className="flex items-center gap-2 rounded-xl border border-paper-line bg-white/95 p-1.5 shadow-lg shadow-ink/10 backdrop-blur">
        <Search className="ml-2 h-4 w-4 shrink-0 text-ink-faint" />
        <input
          value={query}
          onChange={handleChange}
          onFocus={() => results.length > 0 && setOpen(true)}
          placeholder="Search a place or address..."
          className="h-8 w-full flex-1 bg-transparent text-sm text-ink placeholder:text-ink-faint focus:outline-none"
        />
        {isSearching && <Loader2 className="h-4 w-4 animate-spin text-moss-500" />}
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-8 w-8 shrink-0"
          onClick={handleMyLocation}
          aria-label="Use my current location"
          title="Use my current location"
        >
          {isLocating ? (
            <Loader2 className="h-4 w-4 animate-spin text-moss-500" />
          ) : (
            <Crosshair className="h-4 w-4 text-moss-600" />
          )}
        </Button>
      </div>

      {open && results.length > 0 && (
        <div className="mt-1.5 max-h-64 overflow-y-auto rounded-xl border border-paper-line bg-white shadow-lg shadow-ink/10">
          {results.map((r, i) => (
            <button
              key={`${r.lat}-${r.lng}-${i}`}
              onClick={() => handleSelect(r)}
              className={cn(
                "flex w-full items-start gap-2 px-3 py-2.5 text-left text-sm hover:bg-moss-50",
                i !== results.length - 1 && "border-b border-paper-line"
              )}
            >
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-clay-500" />
              <span className="line-clamp-2 text-ink-soft">{r.displayName}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

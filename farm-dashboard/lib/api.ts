import {
  AssessmentResult,
  Coordinates,
  CropMatch,
  LocationResult,
} from "./types";

/**
 * Deterministic pseudo-random generator seeded from a string.
 * Ensures the same coordinates always return the same mock assessment,
 * which makes the demo feel like a real backed-by-data engine rather
 * than random noise on every click.
 */
function seededRandom(seed: string) {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return function () {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}

const CROP_LIBRARY: Omit<CropMatch, "matchPercent">[] = [
  { id: "maize", name: "Maize", scientificName: "Zea mays", cycleDays: 120, waterNeed: "moderate" },
  { id: "cassava", name: "Cassava", scientificName: "Manihot esculenta", cycleDays: 300, waterNeed: "low" },
  { id: "beans", name: "Common Bean", scientificName: "Phaseolus vulgaris", cycleDays: 90, waterNeed: "moderate" },
  { id: "sorghum", name: "Sorghum", scientificName: "Sorghum bicolor", cycleDays: 110, waterNeed: "low" },
  { id: "rice", name: "Upland Rice", scientificName: "Oryza sativa", cycleDays: 135, waterNeed: "high" },
  { id: "sweet-potato", name: "Sweet Potato", scientificName: "Ipomoea batatas", cycleDays: 100, waterNeed: "low" },
  { id: "coffee", name: "Arabica Coffee", scientificName: "Coffea arabica", cycleDays: 730, waterNeed: "moderate" },
  { id: "banana", name: "Banana", scientificName: "Musa spp.", cycleDays: 365, waterNeed: "high" },
  { id: "sunflower", name: "Sunflower", scientificName: "Helianthus annuus", cycleDays: 95, waterNeed: "low" },
];

function buildAdvisory(top: CropMatch, soilPh: number, rainfall: number): string {
  const phNote =
    soilPh < 5.5
      ? "The profile reads acidic. Apply agricultural lime at 1.5-2 t/ha, worked into the top 15cm at least four weeks before planting."
      : soilPh > 7.5
      ? "The profile reads alkaline. Incorporate composted organic matter and elemental sulphur to gradually bring pH down toward neutral."
      : "Soil pH sits in a comfortable neutral band — no correction needed before planting.";

  const waterNote =
    top.waterNeed === "high"
      ? "This crop is water-demanding; plan supplemental irrigation for dry spells, especially during flowering."
      : top.waterNeed === "low"
      ? "This crop tolerates moisture stress well, but avoid waterlogging during the first three weeks after planting."
      : "Rainfall at this site should carry the crop through most of the cycle; keep irrigation on standby for extended dry weeks.";

  return `**Land preparation**
Clear residual vegetation and plough to 20-25cm depth at least two weeks before planting to allow the soil structure to settle. Break down large clods with a disc harrow pass, then form ridges or beds oriented across the slope to slow runoff.

**Soil treatment**
${phNote} Add 3-5 t/ha of well-rotted manure or compost to lift organic matter and improve moisture retention.

**Planting window**
With mean annual rainfall of ${Math.round(rainfall)}mm, target the onset of the long rains for planting ${top.name.toLowerCase()}. Space rows to match the crop's canopy spread and thin seedlings within two weeks of emergence.

**Water management**
${waterNote}

**Monitoring**
Scout weekly for early pest and disease pressure, and re-test soil every two seasons to track how amendments are shifting pH and nutrient balance.`;
}

/**
 * Simulates a call to an AI land assessment backend. In production this
 * would hit an endpoint that pulls satellite vectors, soil grids (e.g.
 * SoilGrids/ISRIC), and climate normals, then runs a similarity model
 * against a crop suitability library.
 */
export async function generateAssessment(
  coords: Coordinates,
  locationLabel: string
): Promise<AssessmentResult> {
  const rand = seededRandom(`${coords.lat.toFixed(3)},${coords.lng.toFixed(3)}`);

  const phLevel = 4.8 + rand() * 3.2; // 4.8 - 8.0
  const phRating: AssessmentResult["soil"]["phRating"] =
    phLevel < 6 ? "acidic" : phLevel > 7.3 ? "alkaline" : "neutral";

  const clayPercent = Math.round(15 + rand() * 40);
  const sandPercent = Math.round(15 + rand() * (75 - clayPercent));
  const siltPercent = Math.max(0, 100 - clayPercent - sandPercent);

  const meanAnnualRainfallMm = Math.round(400 + rand() * 1600);
  const meanTemperatureC = Math.round((16 + rand() * 14) * 10) / 10;
  const growingSeasonDays = Math.round(120 + rand() * 180);
  const elevationM = Math.round(300 + rand() * 2200);

  // Score every crop in the library against this synthetic environment,
  // then keep the strongest matches.
  const scored = CROP_LIBRARY.map((crop) => {
    let score = 55 + rand() * 20;
    if (crop.waterNeed === "high") score += (meanAnnualRainfallMm - 900) / 40;
    if (crop.waterNeed === "low") score += (900 - meanAnnualRainfallMm) / 60;
    if (phRating === "neutral") score += 6;
    score += (rand() - 0.5) * 10;
    return { ...crop, matchPercent: score };
  });

  scored.sort((a, b) => b.matchPercent - a.matchPercent);
  const top3 = scored.slice(0, 3).map((c, i) => ({
    ...c,
    matchPercent: Math.round(
      i === 0 ? Math.min(97, Math.max(78, c.matchPercent)) : Math.min(90, Math.max(40, c.matchPercent))
    ),
  }));
  // ensure descending order after clamping
  top3.sort((a, b) => b.matchPercent - a.matchPercent);

  const soil = {
    phLevel: Math.round(phLevel * 10) / 10,
    phRating,
    clayPercent,
    sandPercent,
    siltPercent,
  };

  return {
    coordinates: coords,
    locationLabel,
    generatedAt: new Date().toISOString(),
    soil: { ...soil, organicMatterPercent: Math.round(1 + rand() * 4) },
    microclimate: {
      meanAnnualRainfallMm,
      meanTemperatureC,
      growingSeasonDays,
      elevationM,
    },
    crops: top3,
    advisory: buildAdvisory(top3[0], phLevel, meanAnnualRainfallMm),
  };
}

/** Small helper to await a fixed delay — used to pace the mock pipeline. */
export function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Forward geocoding via OpenStreetMap's Nominatim public API.
 * No API key required; respects Nominatim's usage policy (low volume,
 * identifying User-Agent is set by the browser automatically).
 */
export async function searchLocation(query: string): Promise<LocationResult[]> {
  if (!query.trim()) return [];
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&q=${encodeURIComponent(
    query
  )}`;
  const res = await fetch(url, {
    headers: { Accept: "application/json" },
  });
  if (!res.ok) throw new Error("Location search failed");
  const data: Array<{ display_name: string; lat: string; lon: string }> = await res.json();
  return data.map((d) => ({
    displayName: d.display_name,
    lat: parseFloat(d.lat),
    lng: parseFloat(d.lon),
  }));
}

export interface Coordinates {
  lat: number;
  lng: number;
}

export interface LocationResult {
  displayName: string;
  lat: number;
  lng: number;
}

export interface CropMatch {
  id: string;
  name: string;
  scientificName: string;
  matchPercent: number; // 0-100
  cycleDays: number;
  waterNeed: "low" | "moderate" | "high";
}

export interface SoilProfile {
  phLevel: number; // 0-14
  phRating: "acidic" | "neutral" | "alkaline";
  clayPercent: number;
  sandPercent: number;
  siltPercent: number;
  organicMatterPercent: number;
}

export interface MicroclimateProfile {
  meanAnnualRainfallMm: number;
  meanTemperatureC: number;
  growingSeasonDays: number;
  elevationM: number;
}

export interface AssessmentResult {
  coordinates: Coordinates;
  locationLabel: string;
  generatedAt: string;
  soil: SoilProfile;
  microclimate: MicroclimateProfile;
  crops: CropMatch[]; // sorted, best match first
  advisory: string; // markdown-ish plain text agronomic guidance
}

export type AnalysisStepId =
  | "extracting-vector"
  | "fetching-soil"
  | "running-similarity";

export interface AnalysisStep {
  id: AnalysisStepId;
  label: string;
}

export const ANALYSIS_STEPS: AnalysisStep[] = [
  { id: "extracting-vector", label: "Extracting satellite vector..." },
  { id: "fetching-soil", label: "Fetching soil profiles..." },
  { id: "running-similarity", label: "Running similarity engine..." },
];

from typing import List, Optional
from pydantic import BaseModel, Field

class AnalyzeRequest(BaseModel):
    lat: float = Field(..., description="Latitude of the farm parcel", example=-1.3733)
    lon: float = Field(..., description="Longitude of the farm parcel", example=36.8894)
    farm_name: Optional[str] = Field(None, description="Optional farm name", example="Green Valley Estate")
    year: Optional[int] = Field(2024, description="Target analysis year", example=2024)

class Coordinates(BaseModel):
    lat: float
    lon: float

class CropMatch(BaseModel):
    id: str
    name: str
    scientific_name: str
    match_percent: float = Field(..., description="Weighted suitability score (0-100%)")
    vector_similarity: float = Field(..., description="Cosine similarity score (0.0 to 1.0)")
    ph_match: float = Field(..., description="pH match score (0-100%)")
    rainfall_match: float = Field(..., description="Rainfall match score (0-100%)")
    water_need: str = Field(..., description="'low' | 'moderate' | 'high'")
    cycle_days: int
    recommendation_level: str = Field(..., description="'Optimal' | 'Favorable' | 'Marginal'")

class SoilSummary(BaseModel):
    ph_level: float
    ph_rating: str = Field(..., description="'acidic' | 'neutral' | 'alkaline'")
    clay_percent: float
    sand_percent: float
    silt_percent: float
    organic_matter_percent: float
    data_source: str = "ISRIC SoilGrids v2.0 REST API"

class ClimateSummary(BaseModel):
    mean_annual_rainfall_mm: float
    mean_temperature_c: float
    growing_season_days: int
    elevation_m: float
    data_source: str = "Open-Meteo Historical Climate API"

class AdvisoryNarrative(BaseModel):
    summary: str
    recommended_crops_summary: List[str]
    key_land_limitations: List[str]
    actionable_next_steps: List[str]

class AnalyzeResponse(BaseModel):
    coordinates: Coordinates
    farm_name: Optional[str] = None
    year: int
    top_crops: List[CropMatch]
    soil_summary: SoilSummary
    climate_summary: ClimateSummary
    advisory_narrative: AdvisoryNarrative

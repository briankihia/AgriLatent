import asyncio
import logging
from fastapi import APIRouter, HTTPException, status
from app.schemas import (
    AnalyzeRequest,
    AnalyzeResponse,
    Coordinates,
    CropMatch,
    SoilSummary,
    ClimateSummary,
    AdvisoryNarrative,
)
from app.services.gee_service import get_satellite_embedding
from app.services.soilgrids_service import fetch_soil_properties
from app.services.climate_service import fetch_climate_data
from app.services.scoring_engine import rank_crops
from app.services.llm_advisor import generate_advisory

logger = logging.getLogger(__name__)

router = APIRouter()

@router.post(
    "/analyze",
    response_model=AnalyzeResponse,
    status_code=status.HTTP_200_OK,
    summary="Analyze agricultural site suitability",
    description=(
        "Processes satellite embedding vectors (GEE), soil parameters (SoilGrids), "
        "and climate metrics (Open-Meteo) to compute spatio-thermal crop suitability "
        "scores and generate an LLM agronomic report."
    ),
)
async def analyze_site(payload: AnalyzeRequest):
    """
    Main analysis pipeline endpoint with spatio-thermal altitude conditioning.
    """
    try:
        lat = payload.lat
        lon = payload.lon
        year = payload.year or 2024

        logger.info("Starting site analysis for (%.4f, %.4f), farm: %s", lat, lon, payload.farm_name)

        # 1. Fetch SoilGrids & Climate Data first to extract surface temperature & elevation
        soil_task = fetch_soil_properties(lat, lon)
        climate_task = fetch_climate_data(lat, lon, year=year - 1 if year == 2024 else year)

        soil_data, climate_data = await asyncio.gather(soil_task, climate_task)

        ph_level = soil_data["ph_level"]
        rainfall_mm = climate_data["mean_annual_rainfall_mm"]
        temp_c = climate_data["mean_temperature_c"]
        elevation_m = climate_data["elevation_m"]

        # 2. Earth Engine Step: Query satellite embedding vector conditioned by temp & elevation
        embedding_vector, is_live_gee = await get_satellite_embedding(
            lat, lon, year, temp_c=temp_c, elevation_m=elevation_m
        )

        # 3. Spatio-Thermal Scoring Matrix: Cosine similarity + pH + Rainfall + Temp + Elevation
        ranked_crop_list = rank_crops(
            user_vector=embedding_vector,
            soil_ph=ph_level,
            rainfall_mm=rainfall_mm,
            temp_c=temp_c,
            elevation_m=elevation_m
        )

        # Build CropMatch Pydantic models for response
        top_crop_models = [
            CropMatch(
                id=c["id"],
                name=c["name"],
                scientific_name=c["scientific_name"],
                match_percent=c["match_percent"],
                vector_similarity=c["vector_similarity"],
                ph_match=c["ph_match"],
                rainfall_match=c["rainfall_match"],
                water_need=c["water_need"],
                cycle_days=c["cycle_days"],
                recommendation_level=c["recommendation_level"],
            )
            for c in ranked_crop_list
        ]

        # 4. LLM Synthesis Step: Convert raw data & scores into structured advisory report
        advisory_dict = await generate_advisory(
            top_crops=ranked_crop_list,
            soil=soil_data,
            climate=climate_data,
            farm_name=payload.farm_name,
        )

        advisory_narrative = AdvisoryNarrative(
            summary=advisory_dict.get("summary", ""),
            recommended_crops_summary=advisory_dict.get("recommended_crops_summary", []),
            key_land_limitations=advisory_dict.get("key_land_limitations", []),
            actionable_next_steps=advisory_dict.get("actionable_next_steps", []),
        )

        soil_summary = SoilSummary(
            ph_level=soil_data["ph_level"],
            ph_rating=soil_data["ph_rating"],
            clay_percent=soil_data["clay_percent"],
            sand_percent=soil_data["sand_percent"],
            silt_percent=soil_data["silt_percent"],
            organic_matter_percent=soil_data["organic_matter_percent"],
            data_source=soil_data["data_source"],
        )

        climate_summary = ClimateSummary(
            mean_annual_rainfall_mm=climate_data["mean_annual_rainfall_mm"],
            mean_temperature_c=climate_data["mean_temperature_c"],
            growing_season_days=climate_data["growing_season_days"],
            elevation_m=climate_data["elevation_m"],
            data_source=climate_data["data_source"],
        )

        return AnalyzeResponse(
            coordinates=Coordinates(lat=lat, lon=lon),
            farm_name=payload.farm_name,
            year=year,
            top_crops=top_crop_models,
            soil_summary=soil_summary,
            climate_summary=climate_summary,
            advisory_narrative=advisory_narrative,
        )

    except Exception as exc:
        logger.exception("Error processing site assessment: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to process site analysis: {str(exc)}",
        )

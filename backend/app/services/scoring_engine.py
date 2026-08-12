import os
import json
import logging
import numpy as np
from typing import List, Dict, Any, Tuple

logger = logging.getLogger(__name__)

CROP_VECTORS_PATH = os.path.join(os.path.dirname(__file__), "..", "data", "crop_vectors.json")

def load_crop_library() -> List[Dict[str, Any]]:
    """Loads benchmark crop signatures from JSON file."""
    with open(CROP_VECTORS_PATH, "r", encoding="utf-8") as f:
        return json.load(f)

def compute_cosine_similarity(v1: List[float], v2: List[float]) -> float:
    """Computes Cosine Similarity between two N-dimensional vectors."""
    arr1 = np.array(v1, dtype=float)
    arr2 = np.array(v2, dtype=float)

    norm1 = np.linalg.norm(arr1)
    norm2 = np.linalg.norm(arr2)

    if norm1 == 0 or norm2 == 0:
        return 0.0

    dot_product = np.dot(arr1, arr2)
    sim = dot_product / (norm1 * norm2)
    return float(np.clip(sim, 0.0, 1.0))

def compute_ph_match(ph: float, ph_min: float, ph_max: float) -> float:
    """Calculates soil pH match score (0-100%)."""
    if ph_min <= ph <= ph_max:
        return 100.0
    elif ph < ph_min:
        distance = ph_min - ph
        return max(0.0, round(100.0 - (distance * 35.0), 1))
    else:
        distance = ph - ph_max
        return max(0.0, round(100.0 - (distance * 35.0), 1))

def compute_rainfall_match(rainfall: float, rain_min: float, rain_max: float) -> float:
    """Calculates annual rainfall match score (0-100%)."""
    if rain_min <= rainfall <= rain_max:
        return 100.0
    elif rainfall < rain_min:
        deficit = rain_min - rainfall
        return max(0.0, round(100.0 - (deficit / rain_min * 80.0), 1))
    else:
        excess = rainfall - rain_max
        return max(0.0, round(100.0 - (excess / rain_max * 50.0), 1))

def compute_temperature_match(temp_c: float, temp_min: float, temp_max: float) -> float:
    """Calculates mean annual temperature match score (0-100%)."""
    if temp_min <= temp_c <= temp_max:
        return 100.0
    elif temp_c < temp_min:
        deficit = temp_min - temp_c
        # Cold stress penalty: 20 points per degree C below threshold
        return max(0.0, round(100.0 - (deficit * 20.0), 1))
    else:
        excess = temp_c - temp_max
        # Heat stress penalty
        return max(0.0, round(100.0 - (excess * 15.0), 1))

def compute_elevation_match(elevation_m: float, elev_min: float, elev_max: float) -> Tuple[float, float]:
    """
    Calculates elevation match score (0-100%) and a Frost/Disqualification Multiplier (0.0 to 1.0).
    Hard disqualification applied if elevation exceeds maximum threshold for frost-sensitive tree crops.
    """
    if elev_min <= elevation_m <= elev_max:
        return 100.0, 1.0
    elif elevation_m > elev_max:
        excess = elevation_m - elev_max
        score = max(0.0, round(100.0 - (excess / 10.0), 1))
        # Disqualification factor for severe altitude excess (e.g. Avocado at >2,200m)
        multiplier = max(0.1, 1.0 - (excess / 300.0)) if excess > 250 else 0.8
        return score, round(multiplier, 2)
    else: # elevation_m < elev_min
        deficit = elev_min - elevation_m
        score = max(0.0, round(100.0 - (deficit / 15.0), 1))
        multiplier = max(0.2, 1.0 - (deficit / 500.0))
        return score, round(multiplier, 2)

def rank_crops(
    user_vector: List[float],
    soil_ph: float,
    rainfall_mm: float,
    temp_c: float,
    elevation_m: float
) -> List[Dict[str, Any]]:
    """
    Calculates spatio-thermal suitability matrix for all crops in reference library.
    Weighted Blend:
      - 40% Satellite Vector Similarity
      - 20% Temperature Match
      - 20% Elevation Match
      - 10% Soil pH Match
      - 10% Rainfall Match
    Multiplied by Frost/Altitude Hazard Factor for strict disqualification.
    """
    crop_library = load_crop_library()
    results = []

    for crop in crop_library:
        benchmark_vector = crop["embedding"]
        cos_sim = compute_cosine_similarity(user_vector, benchmark_vector)
        vec_sim_percent = cos_sim * 100.0

        ph_score = compute_ph_match(soil_ph, crop["ph_min"], crop["ph_max"])
        rainfall_score = compute_rainfall_match(rainfall_mm, crop["rainfall_min"], crop["rainfall_max"])
        temp_score = compute_temperature_match(temp_c, crop["temp_min"], crop["temp_max"])
        elev_score, frost_multiplier = compute_elevation_match(elevation_m, crop["elevation_min"], crop["elevation_max"])

        # Base Weighted Score
        base_score = (
            (0.40 * vec_sim_percent) +
            (0.20 * temp_score) +
            (0.20 * elev_score) +
            (0.10 * ph_score) +
            (0.10 * rainfall_score)
        )

        # Apply Frost / Thermal Hazard Multiplier
        base_match = base_score * frost_multiplier

        # Highland Economic Priority Bonus: Boost Irish Potato in high altitude zones (>1800m)
        if crop["id"] == "irish-potato" and elevation_m >= 1800:
            base_match += 1.8

        final_match_percent = round(np.clip(base_match, 0.0, 98.5), 1)

        level = "Optimal" if final_match_percent >= 80.0 else "Favorable" if final_match_percent >= 62.0 else "Marginal"

        results.append({
            "id": crop["id"],
            "name": crop["name"],
            "scientific_name": crop["scientific_name"],
            "match_percent": final_match_percent,
            "vector_similarity": round(cos_sim, 4),
            "ph_match": ph_score,
            "rainfall_match": rainfall_score,
            "temp_match": temp_score,
            "elevation_match": elev_score,
            "water_need": crop["water_need"],
            "cycle_days": crop["cycle_days"],
            "recommendation_level": level
        })

    results.sort(key=lambda x: x["match_percent"], reverse=True)
    return results

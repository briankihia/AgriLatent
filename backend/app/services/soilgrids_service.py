import logging
import httpx
from typing import Dict, Any

logger = logging.getLogger(__name__)

SOILGRIDS_API_URL = "https://rest.isric.org/soilgrids/v2.0/properties/query"

def _get_fallback_soil(lat: float, lon: float) -> Dict[str, Any]:
    """Generates realistic fallback topsoil properties based on geographical location."""
    # Deterministic mock values based on lat/lon
    seed = (abs(lat) * 31 + abs(lon) * 17) % 1.0
    ph = round(5.2 + seed * 2.4, 1) # 5.2 to 7.6
    clay = round(20 + seed * 30, 1) # 20 to 50%
    sand = round(25 + (1.0 - seed) * 35, 1) # 25 to 60%
    silt = max(0.0, round(100.0 - clay - sand, 1))
    organic_matter = round(1.5 + seed * 3.5, 1)

    ph_rating = "acidic" if ph < 6.0 else "alkaline" if ph > 7.2 else "neutral"

    return {
        "ph_level": ph,
        "ph_rating": ph_rating,
        "clay_percent": clay,
        "sand_percent": sand,
        "silt_percent": silt,
        "organic_matter_percent": organic_matter,
        "data_source": "Fallback Synthetic Soil Model"
    }

async def fetch_soil_properties(lat: float, lon: float) -> Dict[str, Any]:
    """
    Asynchronously queries ISRIC SoilGrids v2.0 REST API for topsoil properties (0-30cm).
    """
    params = {
        "lon": lon,
        "lat": lat,
        "property": ["phh2o", "clay", "sand", "silt", "soc"],
        "depth": ["0-5cm", "5-15cm", "15-30cm"],
        "value": "mean"
    }

    try:
        async with httpx.AsyncClient(timeout=6.0) as client:
            response = await client.get(SOILGRIDS_API_URL, params=params)
            if response.status_code == 200:
                data = response.json()
                layers = data.get("properties", {}).get("layers", [])

                prop_values = {}
                for layer in layers:
                    name = layer.get("name")
                    depths = layer.get("depths", [])
                    if depths:
                        # Average mean value across topsoil layers
                        vals = [d.get("values", {}).get("mean") for d in depths if d.get("values", {}).get("mean") is not None]
                        if vals:
                            prop_values[name] = sum(vals) / len(vals)

                # SoilGrids returns phh2o * 10, soc in dg/kg (10 * g/kg), clay/sand/silt in g/kg (divide by 10 for %)
                ph_raw = prop_values.get("phh2o")
                clay_raw = prop_values.get("clay")
                sand_raw = prop_values.get("sand")
                silt_raw = prop_values.get("silt")
                soc_raw = prop_values.get("soc")

                if ph_raw is not None:
                    ph = round(ph_raw / 10.0, 1)
                    clay = round((clay_raw or 250) / 10.0, 1)
                    sand = round((sand_raw or 450) / 10.0, 1)
                    silt = round((silt_raw or 300) / 10.0, 1)
                    # Convert SoilGrids Soil Organic Carbon (dg/kg) to Organic Matter % (~ soc/10 * 1.724 / 10)
                    soc_g_kg = (soc_raw or 150) / 10.0
                    om_percent = round(min(8.0, max(0.5, (soc_g_kg * 1.724) / 10.0)), 1)

                    ph_rating = "acidic" if ph < 6.0 else "alkaline" if ph > 7.2 else "neutral"

                    return {
                        "ph_level": ph,
                        "ph_rating": ph_rating,
                        "clay_percent": clay,
                        "sand_percent": sand,
                        "silt_percent": silt,
                        "organic_matter_percent": om_percent,
                        "data_source": "ISRIC SoilGrids v2.0 REST API"
                    }
    except Exception as exc:
        logger.warning("SoilGrids API query failed: %s. Using fallback soil profile.", exc)

    return _get_fallback_soil(lat, lon)

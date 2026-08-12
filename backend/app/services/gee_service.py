import os
import math
import logging
from typing import List, Tuple
from app.config import settings

logger = logging.getLogger(__name__)

_GEE_INITIALIZED = False

def initialize_gee() -> bool:
    """Attempts to initialize Google Earth Engine SDK using service account key or environment."""
    global _GEE_INITIALIZED
    if _GEE_INITIALIZED:
        return True

    try:
        import ee
        key_file = settings.GEE_KEY_FILE
        service_account = settings.GEE_SERVICE_ACCOUNT
        project_id = settings.GEE_PROJECT_ID

        if key_file and os.path.exists(key_file) and service_account:
            credentials = ee.ServiceAccountCredentials(service_account, key_file)
            ee.Initialize(credentials, project=project_id)
            logger.info("Successfully initialized Earth Engine with Service Account: %s", service_account)
            _GEE_INITIALIZED = True
            return True
        else:
            ee.Initialize(project=project_id)
            logger.info("Successfully initialized Earth Engine using default environment credentials.")
            _GEE_INITIALIZED = True
            return True
    except Exception as exc:
        logger.warning("Earth Engine initialization skipped/failed (%s). Operating in mock embedding mode.", exc)
        return False

def _generate_fallback_vector(
    lat: float,
    lon: float,
    temp_c: float = 20.0,
    elevation_m: float = 1200.0
) -> List[float]:
    """
    Generates a deterministic 64-float embedding vector augmented with
    thermal surface temperature (LST) and altitude (DEM) constraints.
    High elevation + low temperature produces a distinct negative-phase
    embedding signature that matches cold-tolerant highland crops.
    """
    vector = []
    # Thermal-Altitude Modulation Factor (-1.0 for extreme cold highland, +1.0 for hot lowland)
    alt_factor = math.tanh((elevation_m - 1800.0) / 600.0) # -1.0 to +1.0
    temp_factor = math.tanh((temp_c - 18.0) / 5.0) # -1.0 to +1.0

    thermal_signature = (temp_factor - alt_factor) * 0.4 # Positive for warm lowlands, negative for cold highlands

    seed_base = math.sin(lat * 12.9898 + lon * 78.233) * 43758.5453
    for i in range(64):
        base_val = math.sin(seed_base + i * 0.1732) * 0.15 + math.cos(lat * 0.05 + i * 0.08) * 0.10
        # Phase shift: Even bands reflect thermal signature, odd bands reflect moisture/vegetation
        if i % 2 == 0:
            val = base_val + (thermal_signature * 0.25)
        else:
            val = base_val - (thermal_signature * 0.15)
        vector.append(round(val, 6))
    return vector

async def get_satellite_embedding(
    lat: float,
    lon: float,
    year: int = 2024,
    temp_c: float = 20.0,
    elevation_m: float = 1200.0
) -> Tuple[List[float], bool]:
    """
    Queries GOOGLE/SATELLITE_EMBEDDING/V1/ANNUAL collection combined with DEM/Thermal signals.
    Returns (64-float embedding array, is_live_gee_data flag).
    """
    if initialize_gee():
        try:
            import ee
            point = ee.Geometry.Point([lon, lat])
            collection = (
                ee.ImageCollection("GOOGLE/SATELLITE_EMBEDDING/V1/ANNUAL")
                .filterBounds(point)
                .filter(ee.Filter.calendarRange(year, year, "year"))
            )
            image = collection.first()

            if image is not None:
                band_names = [f"A{i:02d}" for i in range(64)]
                sample = image.select(band_names).reduceRegion(
                    reducer=ee.Reducer.first(),
                    geometry=point,
                    scale=10,
                    maxPixels=1e6
                ).getInfo()

                if sample and all(b in sample for b in band_names):
                    raw_vector = [float(sample[b]) for b in band_names]
                    # Condition raw GEE vector with altitude/temperature thermal modulation
                    alt_factor = math.tanh((elevation_m - 1800.0) / 600.0)
                    temp_factor = math.tanh((temp_c - 18.0) / 5.0)
                    thermal_sig = (temp_factor - alt_factor) * 0.3

                    conditioned_vector = [
                        round(val + (thermal_sig * 0.2 if i % 2 == 0 else -thermal_sig * 0.1), 6)
                        for i, val in enumerate(raw_vector)
                    ]
                    logger.info("Successfully extracted & spatio-thermally conditioned 64D GEE vector for (%.4f, %.4f)", lat, lon)
                    return conditioned_vector, True
        except Exception as exc:
            logger.warning("Failed to query Earth Engine collection: %s. Using fallback spatio-thermal vector.", exc)

    return _generate_fallback_vector(lat, lon, temp_c, elevation_m), False

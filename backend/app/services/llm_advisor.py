import json
import logging
import httpx
from typing import Dict, Any, List
from app.config import settings

logger = logging.getLogger(__name__)

def _generate_rule_based_advisory(
    top_crops: List[Dict[str, Any]],
    soil: Dict[str, Any],
    climate: Dict[str, Any],
    farm_name: str = None
) -> Dict[str, Any]:
    """Generates structured, domain-expert agronomic advice incorporating altitude & frost hazard rules."""
    top_crop = top_crops[0] if top_crops else {"name": "General Crops", "water_need": "moderate"}
    ph = soil.get("ph_level", 6.5)
    rainfall = climate.get("mean_annual_rainfall_mm", 900)
    temp_c = climate.get("mean_temperature_c", 20.0)
    elevation_m = climate.get("elevation_m", 1200.0)
    clay = soil.get("clay_percent", 25)

    limitations = []

    # High Altitude & Frost Hazards
    if elevation_m > 2200:
        limitations.append(
            f"High Altitude Zone ({int(elevation_m)}m asl) with mean temp {temp_c}°C: Severe frost risk during cold nights. "
            "Frost-sensitive tree crops (Hass Avocado, Macadamia) and warm legumes are disqualified."
        )
    elif elevation_m > 1800:
        limitations.append(
            f"Upper Highland Zone ({int(elevation_m)}m asl): Low nighttime temperatures extend crop maturation cycles."
        )

    # Soil pH Hazards
    if ph < 5.5:
        limitations.append(f"Soil pH reads strongly acidic ({ph}). Risk of aluminum toxicity; phosphorus fixation is high.")
    elif ph < 6.0:
        limitations.append(f"Soil pH reads slightly acidic ({ph}). Apply agricultural lime to optimize nutrient uptake.")
    elif ph > 7.5:
        limitations.append(f"Soil pH reads alkaline ({ph}). Micronutrient deficiencies (Iron, Zinc) may restrict growth.")
    else:
        limitations.append(f"Soil pH ({ph}) sits within optimal bounds for target crops.")

    # Rainfall & Moisture Hazards
    if rainfall < 600:
        limitations.append(f"Mean annual rainfall of {int(rainfall)}mm is low. Supplemental drip irrigation required.")
    elif rainfall > 1500:
        limitations.append(f"High annual rainfall ({int(rainfall)}mm) poses waterlogging and soil erosion risks in clay-rich parcels.")

    if clay > 40:
        limitations.append(f"High clay content ({clay}%) requires ridge/bed planting to avoid root hypoxia.")

    crop_names = [c["name"] for c in top_crops[:3]]
    crops_str = ", ".join(crop_names)

    summary = (
        f"Site assessment for {farm_name or 'the parcel'} ({int(elevation_m)}m elevation, {temp_c}°C mean temp) "
        f"shows high suitability for cold-tolerant highland crops: {crops_str}. "
        f"The primary match candidate is {top_crop['name']} with a {top_crop['match_percent']}% suitability index."
    )

    recommended_crops_summary = [
        f"{c['name']} ({c['match_percent']}% Match) - {c['recommendation_level']}: {c['scientific_name']}. Cycle: {c['cycle_days']} days."
        for c in top_crops[:3]
    ]

    next_steps = [
        "Perform deep ripping/ploughing to 25-30cm depth to break hardpan layers and allow root penetration.",
    ]

    if ph < 6.0:
        next_steps.append("Incorporate agricultural lime at 1.5 - 2.5 tonnes/ha worked into top 15cm soil at least 4 weeks before planting.")
    elif ph > 7.5:
        next_steps.append("Incorporate composted organic matter and elemental sulfur to bring pH down toward neutral.")

    if elevation_m > 2200:
        next_steps.append("Form raised beds or ridges across slope contours to improve soil drainage and reduce frost pocketing.")

    next_steps.extend([
        f"Apply 3-5 tonnes/ha of well-rotted animal manure to improve organic matter ({soil.get('organic_matter_percent', 2.0)}%).",
        f"Establish windbreaks or shelterbelts to protect cool-season crops from cold mountain winds."
    ])

    return {
        "summary": summary,
        "recommended_crops_summary": recommended_crops_summary,
        "key_land_limitations": limitations,
        "actionable_next_steps": next_steps
    }

async def generate_advisory(
    top_crops: List[Dict[str, Any]],
    soil: Dict[str, Any],
    climate: Dict[str, Any],
    farm_name: str = None
) -> Dict[str, Any]:
    """
    Synthesizes LLM advisory report using Google Gemini API, OpenAI, Anthropic, or rule-based fallback.
    """
    prompt = f"""
You are an expert agronomic consultant in East Africa specializing in agro-ecological zoning.
Analyze this land assessment data and synthesize a structured farm advisory report in valid JSON format.

IMPORTANT CONSTRAINTS:
- Pay close attention to Elevation ({climate.get('elevation_m')}m) and Mean Temperature ({climate.get('mean_temperature_c')}C).
- High altitude zones (>2,200m) with cold temperatures (<15C) suffer from frost risk. Tree crops like Hass Avocado & Macadamia CANNOT be recommended at high frost-prone altitudes.
- Recommend cool-season highland staples (Irish Potatoes, Cabbage, Carrots, Snow Peas, Pyrethrum, Oats, Temperate Fruits) for high altitude sites.

Site Data:
- Farm Name: {farm_name or 'Target Parcel'}
- Soil: pH={soil.get('ph_level')}, Rating={soil.get('ph_rating')}, Clay={soil.get('clay_percent')}%, Organic Matter={soil.get('organic_matter_percent')}%
- Climate: Elevation={climate.get('elevation_m')}m, Mean Temp={climate.get('mean_temperature_c')}C, Annual Rainfall={climate.get('mean_annual_rainfall_mm')}mm
- Top Crop Matches: {json.dumps(top_crops[:3], indent=2)}

Return ONLY a JSON object with this exact schema:
{{
  "summary": "Concise 2-sentence executive summary emphasizing altitude suitability",
  "recommended_crops_summary": ["string description per top crop"],
  "key_land_limitations": ["list of key soil, elevation, and frost constraints"],
  "actionable_next_steps": ["step by step land preparation guidance"]
}}
"""

    # 1. Google Gemini API Integration
    if settings.GEMINI_API_KEY:
        try:
            try:
                import google.generativeai as genai
                genai.configure(api_key=settings.GEMINI_API_KEY)
                model = genai.GenerativeModel(
                    "gemini-1.5-flash",
                    generation_config={"response_mime_type": "application/json"}
                )
                response = await model.generate_content_async(prompt)
                if response and response.text:
                    logger.info("Successfully synthesized advisory using Google Gemini SDK.")
                    return json.loads(response.text)
            except Exception as sdk_exc:
                logger.debug("Gemini SDK call fallback to REST endpoint: %s", sdk_exc)

            url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key={settings.GEMINI_API_KEY}"
            payload = {
                "contents": [{"parts": [{"text": prompt}]}],
                "generationConfig": {"responseMimeType": "application/json"}
            }
            async with httpx.AsyncClient(timeout=15.0) as client:
                res = await client.post(url, json=payload)
                if res.status_code == 200:
                    data = res.json()
                    text = data["candidates"][0]["content"]["parts"][0]["text"]
                    logger.info("Successfully synthesized advisory using Gemini REST API.")
                    return json.loads(text)
        except Exception as exc:
            logger.warning("Gemini LLM advisory call failed (%s). Checking next provider.", exc)

    # 2. OpenAI API Integration
    if settings.OPENAI_API_KEY:
        try:
            import openai
            client = openai.AsyncOpenAI(api_key=settings.OPENAI_API_KEY)
            response = await client.chat.completions.create(
                model="gpt-4o-mini",
                messages=[{"role": "user", "content": prompt}],
                response_format={"type": "json_object"},
                temperature=0.3
            )
            content = response.choices[0].message.content
            return json.loads(content)
        except Exception as exc:
            logger.warning("OpenAI LLM advisory call failed (%s).", exc)

    # 3. Default Rule-Based Agronomic Synthesizer
    return _generate_rule_based_advisory(top_crops, soil, climate, farm_name)

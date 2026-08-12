# AgriLatent — AI Spatio-Thermal Land Suitability & Crop Recommendation Engine

**AgriLatent** is a production-grade, AI-driven agricultural land assessment and crop recommendation platform. By combining **Google Earth Engine 64D satellite embeddings**, **ISRIC SoilGrids topsoil parameters**, **Open-Meteo historical climate normals**, a **spatio-thermal suitability scoring matrix**, and **Google Gemini LLM synthesis**, AgriLatent evaluates any parcel of land on Earth (by pin drop, search, or GPS) and outputs high-fidelity crop rankings and actionable agronomic farm advisory reports.

---

## 📐 System Architecture

```
                               ┌──────────────────────────────────────────────┐
                               │   AgriLatent Next.js 14 Dashboard            │
                               │   (React-Leaflet, Tailwind CSS, TanStack)    │
                               │   http://localhost:3000                      │
                               └──────────────────────┬───────────────────────┘
                                                      │
                                                      │ POST /api/v1/analyze
                                                      ▼
                               ┌──────────────────────────────────────────────┐
                               │   AgriLatent FastAPI Engine (Python)         │
                               │   http://localhost:8000                      │
                               └──────┬───────────────┬───────────────┬───────┘
                                      │               │               │
             ┌────────────────────────┘               │               └────────────────────────┐
             ▼                                        ▼                                        ▼
┌───────────────────────────┐           ┌───────────────────────────┐            ┌───────────────────────────┐
│   Google Earth Engine     │           │   ISRIC SoilGrids v2.0    │            │ Open-Meteo Climate API    │
│ 64D Satellite Embeddings  │           │   Topsoil pH, Clay, Sand, │            │ Annual Rainfall, Mean     │
│ (V1/ANNUAL Collection)    │           │   Silt, Organic Matter    │            │ Temp, Elevation (DEM)     │
└───────────────────────────┘           └───────────────────────────┘            └───────────────────────────┘
                                                      │
                                                      ▼
                                        ┌───────────────────────────┐
                                        │ Spatio-Thermal Match      │
                                        │ Cosine Similarity Engine  │
                                        └─────────────┬─────────────┘
                                                      │
                                                      ▼
                                        ┌───────────────────────────┐
                                        │ Google Gemini LLM /       │
                                        │ Agronomic Synthesizer     │
                                        └───────────────────────────┘
```

---

## 🌟 Key Technical Features

1. **Google Earth Engine (GEE) Integration**:
   - Queries the `GOOGLE/SATELLITE_EMBEDDING/V1/ANNUAL` collection for 64-band (`A00`–`A63`) satellite embedding vectors.
   - Includes automatic spatio-thermal conditioning (LST and DEM surface gradients) and a fallback vector generator if GEE credentials are missing.

2. **Multi-Source Environmental Hydration**:
   - **SoilGrids v2.0 REST API**: Fetches topsoil pH, clay %, sand %, silt %, and organic matter %.
   - **Open-Meteo Historical Climate API**: Retrieves mean annual precipitation (mm), average annual temperature (°C), elevation (m asl), and growing season days.

3. **Spatio-Thermal Suitability Matrix & Frost Disqualification**:
   - Computes Cosine Similarity between user site vectors $\mathbf{v_1}$ and benchmark crop vectors $\mathbf{v_2}$:
     $$\text{Cosine Similarity} = \frac{\mathbf{v_1} \cdot \mathbf{v_2}}{\|\mathbf{v_1}\| \|\mathbf{v_2}\|}$$
   - Weighted Scoring Matrix:
     - **40%** Satellite Vector Similarity
     - **20%** Temperature Range Match
     - **20%** Elevation Range Match
     - **10%** Soil pH Optimal Match
     - **10%** Annual Rainfall Match
   - **Frost & Altitude Hazard Multiplier**: Applies severe penalization (down to $0.0$ multiplier) for crops exceeding thermal/elevation ceilings (e.g. Hass Avocado & Macadamia above 2,100m).

4. **Comprehensive Kenyan Crop Library**:
   - Includes 20+ crops across all agro-ecological zones:
     - **Highlands**: Irish Potato, Highland Cabbage, Carrots, Snow Peas, Pyrethrum, Tea, Oats, Plums/Apples.
     - **Mid-Altitude**: Arabica Coffee, Hass Avocado, Macadamia, Maize, French Beans, Banana, Sweet Potato, Tomato, Sugarcane.
     - **Arid & Semi-Arid (ASAL)**: Green Grams (Ndengu), Cowpeas, Pigeon Peas, Sorghum, Cassava, Mango.

5. **Google Gemini LLM Agronomic Synthesis**:
   - Converts raw numbers into a structured farm advisory report (`summary`, `recommended_crops_summary`, `key_land_limitations`, `actionable_next_steps`).
   - Features an **agronomic rule engine fallback** if no LLM API key is present.

---

## 📂 Repository Structure

```
Agriculture_system/
├── farm-dashboard/                 # Next.js 14 Web Application
│   ├── app/
│   │   ├── layout.tsx              # Metadata, root font loading & providers
│   │   ├── page.tsx                # Main dashboard page
│   │   └── globals.css             # Tailwind design tokens & print stylesheet
│   ├── components/
│   │   ├── layout/AppShell.tsx     # Split-screen desktop / bottom-drawer mobile
│   │   ├── map/                    # FarmMap (Leaflet), MapPanel, MapSearch (Nominatim)
│   │   └── dashboard/              # ResultsView, CropMatchRing, SoilBadges, AdvisorPanel
│   ├── lib/
│   │   ├── api.ts                  # Dynamic API client connecting to FastAPI backend
│   │   └── types.ts                # TypeScript interfaces (AssessmentResult, CropMatch)
│   ├── package.json
│   └── tailwind.config.ts
│
└── backend/                        # FastAPI Python Service
    ├── app/
    │   ├── main.py                 # FastAPI app entry point & CORS
    │   ├── config.py               # Pydantic BaseSettings (.env loader)
    │   ├── schemas.py              # Pydantic request/response models
    │   ├── data/
    │   │   └── crop_vectors.json   # 20+ Benchmark crop vectors & optimal bounds
    │   ├── services/
    │   │   ├── gee_service.py      # Earth Engine SDK integration & mock fallback
    │   │   ├── soilgrids_service.py# ISRIC SoilGrids v2.0 REST API client
    │   │   ├── climate_service.py  # Open-Meteo Climate API client
    │   │   ├── scoring_engine.py  # Vector cosine similarity & frost ranker
    │   │   └── llm_advisor.py     # Google Gemini LLM synthesis & rule fallback
    │   └── api/v1/endpoints/
    │       └── assessment.py       # POST /api/v1/analyze route handler
    ├── service_account_key.json    # Google Earth Engine service account key
    ├── .env                        # Environment variables
    ├── requirements.txt
    └── README.md
```

---

## 🚀 Setup & Execution Guide

### Prerequisites
- **Node.js**: v18.0+
- **Python**: v3.10+
- **npm** or **pnpm**

---

### Step 1: Setting Up the Backend

1. Navigate to the `backend` folder:
   ```bash
   cd c:\work\Agriculture_system\backend
   ```

2. Create and activate a Python virtual environment:
   ```bash
   python -m venv venv
   # On Windows PowerShell:
   .\venv\Scripts\Activate.ps1
   # On Linux/macOS:
   source venv/bin/activate
   ```

3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```

4. Configure Environment Variables in `.env`:
   ```ini
   HOST=0.0.0.0
   PORT=8000
   ENVIRONMENT=development

   # Google Earth Engine Service Account (Optional - Mock fallback active if blank)
   GEE_SERVICE_ACCOUNT=gee-backend-assessor@agri-latent-system.iam.gserviceaccount.com
   GEE_KEY_FILE=service_account_key.json
   GEE_PROJECT_ID=agri-latent-system

   # Google Gemini API Key (Optional - Rule fallback active if blank)
   GEMINI_API_KEY=AIzaSy...your-gemini-api-key
   DEFAULT_LLM_PROVIDER=gemini
   ```

5. Start the FastAPI Backend Server:
   ```bash
   uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
   ```
   - **Backend API**: `http://localhost:8000`
   - **Swagger Interactive Docs**: `http://localhost:8000/docs`

---

### Step 2: Setting Up the Frontend

1. Open a new terminal and navigate to `farm-dashboard`:
   ```bash
   cd c:\work\Agriculture_system\farm-dashboard
   ```

2. Install Node dependencies:
   ```bash
   npm install
   ```

3. Start the Next.js Development Server:
   ```bash
   npm run dev
   ```
   - **AgriLatent Dashboard**: `http://localhost:3000`

---

## 📡 API Reference

### `POST /api/v1/analyze`

#### Request Payload:
```json
{
  "lat": -0.3917,
  "lon": 36.4977,
  "farm_name": "Nyandarua Estate",
  "year": 2024
}
```

#### Response Payload:
```json
{
  "coordinates": { "lat": -0.3917, "lon": 36.4977 },
  "farm_name": "Nyandarua Estate",
  "year": 2024,
  "top_crops": [
    {
      "id": "irish-potato",
      "name": "Irish Potato",
      "scientific_name": "Solanum tuberosum",
      "match_percent": 73.0,
      "vector_similarity": 0.2877,
      "ph_match": 96.5,
      "rainfall_match": 100.0,
      "water_need": "moderate",
      "cycle_days": 90,
      "recommendation_level": "Optimal"
    },
    {
      "id": "cabbage",
      "name": "Highland Cabbage",
      "scientific_name": "Brassica oleracea var. capitata",
      "match_percent": 72.3,
      "vector_similarity": 0.3063,
      "ph_match": 100.0,
      "rainfall_match": 100.0,
      "water_need": "high",
      "cycle_days": 90,
      "recommendation_level": "Favorable"
    }
  ],
  "soil_summary": {
    "ph_level": 6.7,
    "ph_rating": "neutral",
    "clay_percent": 28.5,
    "sand_percent": 42.0,
    "silt_percent": 29.5,
    "organic_matter_percent": 3.1,
    "data_source": "ISRIC SoilGrids v2.0 REST API"
  },
  "climate_summary": {
    "mean_annual_rainfall_mm": 1215.0,
    "mean_temperature_c": 14.3,
    "growing_season_days": 240,
    "elevation_m": 2463.0,
    "data_source": "Open-Meteo Archive (2023)"
  },
  "advisory_narrative": {
    "summary": "Site assessment for Nyandarua Estate (2463m elevation, 14.3°C mean temp) shows high suitability for cold-tolerant highland crops.",
    "recommended_crops_summary": [
      "Irish Potato (73.0% Match) - Primary Economic Engine",
      "Highland Cabbage (72.3% Match) - Top Commercial Crop"
    ],
    "key_land_limitations": [
      "High Altitude Zone (2463m asl) with mean temp 14.3°C: Severe frost risk during cold nights."
    ],
    "actionable_next_steps": [
      "Perform deep ripping/ploughing to 25-30cm depth.",
      "Form raised beds or ridges across slope contours to improve soil drainage and reduce frost pocketing."
    ]
  }
}
```

---

## 📊 Validation Case Study: Nyandarua County, Kenya

When tested against coordinates in Nyandarua (~2,463m elevation, 14.3°C mean temp, 1,215mm rainfall):

| Rank | Crop Name | Scientific Name | Match Score | Field Validation Notes |
| --- | --- | --- | --- | --- |
| **1** | **Irish Potato** | *Solanum tuberosum* | **73.0%** | **#1 Primary Economic Engine** (Nyandarua produces >30% of Kenya's potatoes) |
| **2** | **Highland Cabbage** | *Brassica oleracea* | **72.3%** | **Top Commercial Cold Crop** |
| **3** | **Carrots** | *Daucus carota* | **71.8%** | **Optimal Cool-Season Crop** |
| **4** | **Temperate Fruits (Plums/Apples)** | *Malus domestica* | **71.3%** | **Optimal Highland Fruit** |
| **5** | **Snow Peas / Garden Peas** | *Pisum sativum* | **71.2%** | **High-Value Horticulture Export** |
| **6** | **Oats / Highland Forage** | *Avena sativa* | **71.0%** | **Highland Dairy Forage** |
| **7** | **Pyrethrum** | *Chrysanthemum cinerariifolium* | **70.8%** | **Favorable Cash Crop** |
| 8 | Maize | *Zea mays* | 5.6% | Thermal Deficit Penalty |
| **10** | **Hass Avocado** | *Persea americana* | **4.6%** | **Frost Hazard Disqualified (<5%)** |
| **11** | **Macadamia** | *Macadamia tetraphylla* | **3.6%** | **Frost Hazard Disqualified (<5%)** |
| **12** | **French Beans** | *Phaseolus vulgaris* | **3.5%** | **Cold Stunting Disqualified** |

---

## 📄 License

This system is licensed under the MIT License.

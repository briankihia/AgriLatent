# Agricultural Site Assessment & Recommendation Backend

Production-ready asynchronous FastAPI backend service for satellite vector sampling, soil parameter retrieval, historical climate analysis, weighted crop suitability scoring, and agronomic LLM advisory synthesis.

---

## Technical Stack & Integrations

1. **FastAPI & Pydantic v2**: High-performance asynchronous web framework with automatic OpenAPI documentation.
2. **Google Earth Engine (GEE) Python SDK (`ee`)**: Queries `GOOGLE/SATELLITE_EMBEDDING/V1/ANNUAL` collection for 64-band (`A00`–`A63`) satellite embedding vectors.
3. **ISRIC SoilGrids REST API**: Asynchronously fetches topsoil properties (pH, organic carbon, clay/sand/silt percentages) for input coordinates.
4. **Open-Meteo Historical Climate API**: Retrieves mean annual rainfall (mm), average temperature (°C), growing season days, and elevation.
5. **Vector Cosine Similarity & Weighted Matrix Engine**:
   $$\text{Cosine Similarity} = \frac{\mathbf{v_1} \cdot \mathbf{v_2}}{\|\mathbf{v_1}\| \|\mathbf{v_2}\|}$$
   - **50%** Satellite Embedding Vector Similarity
   - **25%** Soil pH Optimal Match Score
   - **25%** Annual Rainfall Match Score
6. **LLM Agronomic Advisory Synthesizer**: Converts raw vector & environmental metrics into structured farm guidance (using OpenAI GPT-4o / Anthropic or an intelligent fallback agronomic rule engine).

---

## Directory Structure

```
backend/
├── app/
│   ├── __init__.py
│   ├── main.py                     # FastAPI main application & CORS
│   ├── config.py                   # Pydantic Settings & env configuration
│   ├── schemas.py                  # Pydantic input & output request/response models
│   ├── data/
│   │   └── crop_vectors.json       # Benchmark crop library & 64D embedding centroids
│   ├── services/
│   │   ├── gee_service.py          # Google Earth Engine SDK integration & mock fallback
│   │   ├── soilgrids_service.py    # ISRIC SoilGrids v2.0 REST API client
│   │   ├── climate_service.py      # Open-Meteo Climate API client
│   │   ├── scoring_engine.py      # Vector cosine similarity & weighted matrix ranker
│   │   └── llm_advisor.py         # LLM synthesis & agronomic rule engine
│   └── api/
│       └── v1/
│           └── endpoints/
│               └── assessment.py   # POST /api/v1/analyze route handler
├── .env.example                    # Environment configuration template
├── requirements.txt                # Python dependencies
└── README.md                       # Documentation & setup guide
```

---

## Setup Instructions

### 1. Prerequisites & Virtual Environment

Python 3.10+ is required.

```bash
# Navigate to the backend directory
cd c:\work\Agriculture_system\backend

# Create virtual environment
python -m venv venv

# Activate virtual environment
# On Windows PowerShell:
.\venv\Scripts\Activate.ps1
# On Linux/macOS:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt
```

---

### 2. Google Earth Engine (GEE) Service Account Setup

To use live Google Earth Engine satellite embeddings:

1. **Register GCP Project**: Go to [Google Cloud Console](https://console.cloud.google.com/) and enable the **Earth Engine API**.
2. **Create Service Account**:
   - Navigate to **IAM & Admin > Service Accounts**.
   - Click **Create Service Account** (e.g. `gee-sa-assessor@your-project.iam.gserviceaccount.com`).
   - Grant the role **Earth Engine Resource Viewer** or **Earth Engine Admin**.
3. **Generate Key File**:
   - Select the service account > **Keys** tab > **Add Key** > **Create new key** (JSON).
   - Save the downloaded JSON file into `c:\work\Agriculture_system\backend\` as `service_account_key.json`.
4. **Register Service Account with Earth Engine**:
   - Register your service account email on the [Earth Engine Signup Page](https://signup.earthengine.google.com/) or register it under your Earth Engine project in GCP.

> **Note**: If `service_account_key.json` or GEE credentials are not provided, the system automatically falls back to deterministic, high-fidelity mock vector sampling without interrupting server operations or API execution.

---

### 3. Environment Variables Configuration

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

Edit `.env`:

```ini
HOST=0.0.0.0
PORT=8000
ENVIRONMENT=development

# Google Earth Engine Service Account
GEE_SERVICE_ACCOUNT=gee-sa-assessor@your-project.iam.gserviceaccount.com
GEE_KEY_FILE=service_account_key.json
GEE_PROJECT_ID=your-project-id

# LLM Providers (Optional - Agronomic fallback engine activated if blank)
OPENAI_API_KEY=your-openai-api-key
ANTHROPIC_API_KEY=
```

---

### 4. Running the Development Server

Run the FastAPI application with Uvicorn:

```bash
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

Interactive API documentation will be available at:
- **Swagger UI**: [http://localhost:8000/docs](http://localhost:8000/docs)
- **ReDoc**: [http://localhost:8000/redoc](http://localhost:8000/redoc)
- **Health Check**: [http://localhost:8000/health](http://localhost:8000/health)

---

## API Documentation

### `POST /api/v1/analyze`

#### Request Body (`application/json`):
```json
{
  "lat": -1.3733,
  "lon": 36.8894,
  "farm_name": "Highland Agro Farm",
  "year": 2024
}
```

#### Response Payload (`application/json`):
```json
{
  "coordinates": {
    "lat": -1.3733,
    "lon": 36.8894
  },
  "farm_name": "Highland Agro Farm",
  "year": 2024,
  "top_crops": [
    {
      "id": "hass-avocado",
      "name": "Hass Avocado",
      "scientific_name": "Persea americana",
      "match_percent": 91.4,
      "vector_similarity": 0.9421,
      "ph_match": 100.0,
      "rainfall_match": 88.5,
      "water_need": "high",
      "cycle_days": 365,
      "recommendation_level": "Optimal"
    },
    {
      "id": "macadamia",
      "name": "Macadamia",
      "scientific_name": "Macadamia tetraphylla",
      "match_percent": 86.8,
      "vector_similarity": 0.9105,
      "ph_match": 95.0,
      "rainfall_match": 82.0,
      "water_need": "high",
      "cycle_days": 730,
      "recommendation_level": "Optimal"
    }
  ],
  "soil_summary": {
    "ph_level": 6.2,
    "ph_rating": "neutral",
    "clay_percent": 28.5,
    "sand_percent": 42.0,
    "silt_percent": 29.5,
    "organic_matter_percent": 3.1,
    "data_source": "ISRIC SoilGrids v2.0 REST API"
  },
  "climate_summary": {
    "mean_annual_rainfall_mm": 1150.0,
    "mean_temperature_c": 19.4,
    "growing_season_days": 240,
    "elevation_m": 1680.0,
    "data_source": "Open-Meteo Archive (2023)"
  },
  "advisory_narrative": {
    "summary": "Site assessment for Highland Agro Farm indicates strong potential for Hass Avocado, Macadamia. The primary match candidate is Hass Avocado with a 91.4% suitability index.",
    "recommended_crops_summary": [
      "Hass Avocado (91.4% Match) - Optimal: Persea americana. Cycle: 365 days.",
      "Macadamia (86.8% Match) - Optimal: Macadamia tetraphylla. Cycle: 730 days."
    ],
    "key_land_limitations": [
      "Soil pH (6.2) sits within optimal neutral bounds for most East African crops."
    ],
    "actionable_next_steps": [
      "Perform deep ripping/ploughing to 25-30cm depth to break any hardpan layer and settle the soil structure.",
      "Apply 3-5 tonnes/ha of well-rotted animal manure to improve organic matter (3.1%) and CEC.",
      "Construct contour ridges or drainage channels to optimize rain-use efficiency for annual rainfall (1150mm)."
    ]
  }
}
```

---

## Verification & Testing

### Test with `curl`:

```bash
curl -X POST "http://localhost:8000/api/v1/analyze" \
     -H "Content-Type: application/json" \
     -d '{"lat": -1.3733, "lon": 36.8894, "farm_name": "Test Farm"}'
```

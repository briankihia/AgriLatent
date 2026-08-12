# Terra Index — AI Agricultural Land Assessment Dashboard

A mobile-first Next.js 14 dashboard for assessing crop suitability of any
parcel on Earth: drop a pin, search a place, or use GPS, then run an
AI-styled pipeline that returns soil, microclimate, and ranked crop matches.

## Stack

- **Next.js 14** (App Router, TypeScript)
- **Tailwind CSS** + **lucide-react** + hand-rolled shadcn-style primitives
  (`components/ui`) — no CLI dependency, but same conventions (`cva`,
  `cn`, `Slot`-based `asChild`)
- **React-Leaflet** + OpenStreetMap raster tiles (no API key/token needed)
- **TanStack Query** (`useMutation`) for the analysis pipeline, staged with
  local step state so the UI can show which stage is active

## Getting started

```bash
npm install
npm run dev
```

Open http://localhost:3000. No environment variables or API keys are
required — location search calls OpenStreetMap's public Nominatim API
directly from the browser, and the assessment engine itself is mocked
(see "Swapping in a real backend" below).

## Project structure

```
app/
  layout.tsx            Root layout, font loading, providers
  page.tsx               Wires map + controls/results together, owns state
  providers.tsx           TanStack Query client
  globals.css             Design tokens usage, print stylesheet, base layer
components/
  layout/AppShell.tsx           Split-screen desktop / bottom-drawer mobile
  map/
    MapPanel.tsx                Dynamic (no-SSR) wrapper + search overlay
    FarmMap.tsx                 React-Leaflet map: click-to-pin, flyTo recenter
    MapSearch.tsx                Nominatim search + "My Location" GPS button
  dashboard/
    AssessmentControls.tsx       Coordinate inputs + Analyze CTA + progress
    ProgressSteps.tsx             3-step pipeline indicator
    ResultsView.tsx                Composes the full results screen
    CropMatchRing.tsx             Signature circular "core sample" match ring
    CropComparisonList.tsx        Top-3 crop progress bars
    SoilBadges.tsx                  Soil pH / clay-sand / rainfall / temp cards
    AdvisorPanel.tsx                 AI Farm Advisor markdown-lite box
  ui/                               button, card, badge, input, progress
lib/
  types.ts                Domain types (Coordinates, AssessmentResult, ...)
  api.ts                  Mock assessment engine + real Nominatim search
  hooks/useAssessment.ts   useMutation wrapper driving the staged pipeline
  utils.ts                 cn(), clamp(), formatCoord()
```

## Design notes

The visual language leans into the subject matter — a field-survey /
soil-core aesthetic rather than a generic SaaS dashboard: a cool lichen-paper
background (not the more common warm cream), a moss-green primary with an
ochre data accent, `Space Grotesk` for display type, `IBM Plex Mono` for
every coordinate/data readout (it should feel like reading an instrument),
and a topographic contour texture on the map and hero card. The signature
element is the match-percentage ring on the hero scorecard, drawn as a
soil-core cross-section (concentric layer lines behind the progress arc)
instead of a plain donut chart.

## Behavior notes

- **Map ⇄ form sync is bidirectional**: clicking the map, searching a
  place, using "My Location", or typing coordinates and blurring the field
  all funnel through the same `onCoordsChange`/`onSelect` path, so the map
  always `flyTo`s smoothly to match whatever last changed the coordinates.
- **Mobile drawer**: the map stays full-bleed and primary; the dashboard is
  a bottom sheet that snaps between a small peek (168px) and expanded
  (86dvh) on tap. On desktop it's a true 58/42 split-screen.
- **Progress steps** are driven by `useAssessment`'s local `activeStep`
  state, updated between the awaited stages of the pipeline — not just a
  spinner, so the user can see what's actually happening.
- **Export**: "Download PDF Report" currently uses the browser's native
  print-to-PDF (see `@media print` rules in `globals.css`, and the
  `#assessment-report` container in `ResultsView`). This keeps the app
  dependency-free; see below for swapping in a real PDF service.

## Swapping in a real backend

`lib/api.ts` has two functions to replace:

- `generateAssessment(coords, locationLabel)` — replace the seeded mock
  with a call to your inference endpoint (satellite vector extraction →
  soil grid lookup, e.g. ISRIC SoilGrids → crop similarity model). Keep the
  return shape matching `AssessmentResult` in `lib/types.ts` and the UI
  needs no changes.
- `searchLocation(query)` — already hits the real Nominatim API; swap for
  Mapbox Geocoding or Google Places if you need higher rate limits or need
  to switch the map itself to Mapbox GL JS.

For a branded, non-interactive PDF (rather than the browser print dialog),
add a `/api/report` route that renders `ResultsView`'s data via
`@react-pdf/renderer` or a headless-browser screenshot service, and point
the "Download PDF Report" button at it instead of `window.print()`.

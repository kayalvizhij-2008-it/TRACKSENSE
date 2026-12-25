# TrackSense — Architecture Note

TrackSense is a software-only concept by Team INNOVNEXA for Tech Expo 2027. It analyses existing railway
inspection data (ultrasonic testing and magnetic flux leakage) and presents a conceptual 3D railway digital twin.

The current repository is a **frontend-only** prototype with **synthetic demonstration data**. It has no backend,
database, authentication, trained model or live sensor connection.

## 1. Current frontend

- **React + TypeScript + Vite**, styled with Tailwind CSS and custom design tokens (`src/styles/globals.css`).
- **3D**: Three.js, React Three Fiber, Drei, postprocessing Bloom. The landing page and Digital Twin share
  `components/scene/RailwayScene.tsx`. Scenes are lazy-loaded through `SceneHost.tsx`.
- **Simulation state**: Zustand store (`store/simulationStore.ts`). The train position lives in a mutable runtime
  object (`simRuntime`) changed in `useFrame`; telemetry is mirrored to the store at ~10 Hz (`syncTelemetry`).
- **Motion**: GSAP ScrollTrigger (landing scroll camera, camera presets, defect focus) and Framer Motion (drawer,
  page transitions, guided demo overlay).
- **Charts**: Recharts for spectra/distributions, custom SVG/canvas for waveforms, scalogram, cutaways and gauges.
- **Audio-free, offline-capable**: only Google Fonts are loaded from the network. No 3D assets are fetched.

### Routes

| Route           | Component                       | Purpose                                                  |
| --------------- | ------------------------------- | -------------------------------------------------------- |
| `/`             | `components/landing/LandingPage`| Cinematic 3D landing + scroll-driven scene journey       |
| `/twin`         | `components/dashboard/DigitalTwinPage` | Full-viewport Digital Twin with HUD controls      |
| `/simulation`   | `pages/LiveSimulationPage`      | Inspection playback timeline using a headless clock      |
| `/inspection`   | `pages/InspectionPage`          | Conceptual four-stage inspection pipeline                |
| `/monitoring`   | `pages/DefectMonitoringPage`    | Four classes, cutaways, chainage heatmap, timeline       |
| `/signals`      | `pages/SignalAnalysisPage`      | Synthetic UT/MFL signals, FFT, scalogram, compare mode   |
| `/maintenance`  | `pages/MaintenancePage`         | Priority queue, section risk, trend, report export       |
| `/about`        | `pages/AboutPage`               | Problem, objectives, architecture, team, event           |

## 2. Data and service layer

The UI reads data through service modules, never directly from `src/data`:

- `services/inspectionService.ts` → `getInspectionEvents()`, `getInspectionEvent(id)`, `getPipelineStages()`
- `services/signalService.ts` → `getSignalData()`, `getSignalForDefect(id)`
- `services/maintenanceService.ts` → `getMaintenanceQueue()`, `getTrackSections()`, `getDemoMetrics()`,
  `getRiskTrend()`, `getInspectionHistory()`
- `services/demoDataProvider.ts` → implements `TrackSenseDataProvider` against local synthetic data.

All provider methods are asynchronous (Promise-based), so a future API client can implement the same
`TrackSenseDataProvider` interface and replace `demoDataProvider` in the three service modules without UI changes.

Shared types live in `src/types/index.ts`: `TrainState`, `TrackSection`, `InspectionEvent`, `DefectRecord`,
`SignalDataset`, `MaintenanceRecommendation`, `SimulationSettings`, `DemoMetrics`, `PipelineStage`.

The synthetic data generator (`src/data/demoSignals.ts`) uses seeded PRNGs, FFT and a Mexican-hat wavelet
transform in the browser. It is deterministic and illustrative, not measured data.

## 3. Planned future backend (not implemented)

Planned stack: **Python + FastAPI**, **NumPy + SciPy + PyWavelets** (signal processing), **TensorFlow + scikit-learn**
(1D-CNN classification), **PostgreSQL or MongoDB** (records).

Planned REST contract (`/api/v1`):

| Method & path                     | Purpose                                               |
| --------------------------------- | ----------------------------------------------------- |
| `POST /datasets`                  | Upload existing UT / MFL inspection files             |
| `GET  /datasets/{id}`             | Dataset metadata                                      |
| `POST /signals/ut/process`        | Denoise, normalise, FFT + wavelet features (UT)       |
| `POST /signals/mfl/process`       | Leakage channel processing and anomaly features (MFL) |
| `POST /classify`                  | 1D-CNN inference → four class scores                  |
| `GET  /inspections`               | Inspection records mapped to chainage and rail side   |
| `POST /risk`                      | Section risk assessment from classified events        |
| `GET  /maintenance/recommendations` | Priority queue                                     |
| `GET  /maintenance/report`        | Downloadable inspection report                        |

### Planned processing pipeline

1. **Data input** — existing UT A-scan files and MFL leakage channels.
2. **Preprocessing** — noise reduction, normalisation, segmentation per chainage interval.
3. **Feature extraction** — FFT spectrum, wavelet scalogram (PyWavelets), statistical features.
4. **Classification** — 1D-CNN (Conv1D → pooling → dense → softmax) over four classes: Healthy Rail,
   Normal Weld, Subsurface Void, Surface Spalling.
5. **Visualisation** — the same frontend consumes real records instead of synthetic events.
6. **Maintenance insights** — rules or a separate model turn classified events into priorities and actions.

### Migration steps

1. Implement `FastApiDataProvider` in `src/services/apiDataProvider.ts` against the endpoints above.
2. Map API DTOs to the existing TypeScript types.
3. Replace `demoDataProvider` imports in the three service modules with the API provider, keeping function names.
4. Move signal parsing/model inference to the backend; the frontend keeps rendering waveforms and charts from the
   returned arrays.
5. Keep the synthetic-data labels for demo mode, and add a clear mode flag so illustrative values are never shown
   as validated results.

## 4. Honesty and limitations

- The prototype contains **no trained model, no accuracy metrics and no measured signals**.
- The 3D scene is an explanatory visualisation: a 1.435 m standard-gauge assumption on a 3.2 km closed synthetic loop.
- Rail transparency, UT wave rings, MFL arcs, scan beam and cutaways are illustrative effects, not physical simulations.

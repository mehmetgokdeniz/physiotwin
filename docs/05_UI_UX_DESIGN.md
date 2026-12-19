# PhysioTwin — UI/UX Design System & 3D Digital Twin Spec

**Design Personality:** High-precision Industrial SCADA Control Room inspired by **Siemens Insights Hub**, **Grafana**, and **Linear** — dense, scannable data hierarchy with zero visual clutter.  
**Theme Strategy:** **Dual-Theme System** — **Dark Mode default** (optimal for control rooms & 3D thermal contrast) + **Light Mode toggle** (for corporate daylight workspaces & floor tablets, preventing firm-level UI friction).

---

## 1. Deterministic Design Tokens

### 1.1 Color Palette (CSS Custom Properties)

| Token Name | Dark Theme (Default) | Light Theme | Usage |
| :--- | :--- | :--- | :--- |
| `--pt-bg-canvas` | `#0B0F17` | `#F4F6F9` | Global page background |
| `--pt-bg-surface` | `#121826` | `#FFFFFF` | Cards, panels, tables, drawers |
| `--pt-bg-elevated` | `#1A2234` | `#EDF1F7` | Modals, dropdowns, hovered rows, 3D toolbar |
| `--pt-border-subtle` | `#243049` | `#D7DFEB` | Panel dividers, table gridlines |
| `--pt-border-strong` | `#334569` | `#B8C5D9` | Active inputs, focused cards |
| `--pt-text-primary` | `#F1F5F9` | `#0F172A` | Headings, KPI figures, table primary text |
| `--pt-text-secondary` | `#94A3B8` | `#475569` | Labels, metadata, axis ticks |
| `--pt-text-muted` | `#64748B` | `#64748B` | Disabled controls, timestamps |
| `--pt-brand-primary` | `#3B82F6` | `#2563EB` | Primary buttons, active nav rail, links (Electric Blue) |
| `--pt-brand-hover` | `#2563EB` | `#1D4ED8` | Primary button hover |
| `--pt-brand-soft` | `rgba(59,130,246,0.14)` | `rgba(37,99,235,0.10)` | Active badge/tab highlight tint |

#### Semantic Industrial Status Tokens (Consistent Across Both Themes & 3D Shaders)
| Token Name | Hex | Meaning | 3D Digital Twin Mesh Effect |
| :--- | :--- | :--- | :--- |
| `--pt-status-healthy` | `#10B981` | `HEALTHY` (Risk `0.00–0.49`) | Subtle emerald emissive rim |
| `--pt-status-warning` | `#F59E0B` | `WARNING` (Risk `0.50–0.79`) | Amber tint + gentle emissive glow |
| `--pt-status-critical` | `#EF4444` | `CRITICAL` (Risk `0.80–1.00`) | Red emissive + soft 1.5 Hz pulse |
| `--pt-status-drift` | `#8B5CF6` | `SENSOR_DRIFT` | Pulsing violet wireframe ring (never red!) |
| `--pt-status-maintenance` | `#06B6D4` | `MAINTENANCE` | Cool cyan matte highlight |
| `--pt-status-offline` | `#64748B` | `OFFLINE` | Desaturated slate wireframe |

### 1.2 Typography Scale
- **UI Sans Font:** `Inter`, system-ui, sans-serif (clean geometric readability at dense sizes).
- **Monospace Data Font:** `JetBrains Mono`, ui-monospace, monospace — **mandatory** for `predicted_rul`, sensor telemetry figures, timestamps, MQTT keys, error codes, and financial values (`font-variant-numeric: tabular-nums` to stop layout jitter during 10 Hz updates!).

| Style Token | Size / Line-Height | Weight | Usage |
| :--- | :--- | :---: | :--- |
| `display-kpi` | `28px / 32px` | `700` | Hero RUL / Fleet KPI numbers (Mono + tabular-nums) |
| `heading-page` | `20px / 28px` | `600` | Top page titles |
| `heading-panel` | `14px / 20px` | `600` | Card & drawer headers (uppercase tracked optional) |
| `body-ui` | `13px / 18px` | `400` | Tables, checklist markdown, descriptions |
| `body-strong` | `13px / 18px` | `500` | Interactive row titles, button labels |
| `label-micro` | `11px / 14px` | `500` | Axis ticks, status pills, badge tags |

### 1.3 Geometry, Spacing & Elevation
- **Base Unit:** `4px` grid (`4, 8, 12, 16, 20, 24, 32`).
- **Border Radius:** Cards `8px`, Buttons/Inputs `6px`, Status Pills `9999px`, Modals `12px`, 3D Floating HUD `10px`.
- **Density:** Compact industrial rows (`36px` table rows, `12px` card inner padding on dashboards, `16px` on detail views).
- **Elevation:**
  - Dark mode relies on crisp `1px solid var(--pt-border-subtle)` borders (no muddy drop shadows).
  - Light mode combines subtle border + `0 1px 2px rgba(15, 23, 42, 0.06)`.
- **Shell Layout:**
  - Fixed collapsible Left Sidebar: `220px` expanded / `60px` icon-rail collapsed.
  - Sticky Top Bar: `48px` height (breadcrumb, live WS connection dot, theme toggle, currency selector, alert bell, user menu).

---

## 2. Reusable Core Component Specifications

1. **`StatusBadge`**: Pill badge with `6px` status dot + exact uppercase enum text (`HEALTHY`, `WARNING`, `CRITICAL`, `SENSOR_DRIFT`, `MAINTENANCE`, `OFFLINE`). Never relies on color alone (WCAG accessibility).
2. **`KpiMetricCard`**: Compact card with micro label, tabular-nums mono figure, unit badge (`cycles`, `°C`, `g`, `USD`), delta trend indicator, and optional sparkline.
3. **`TelemetryLiveChart`** (Apache ECharts): Streaming line/area chart capped at 300 visible points for 60 FPS smoothness; horizontal dashed threshold bands (`warning` amber, `critical` red).
4. **`ShapWaterfallChart`** (Apache ECharts): Diverging horizontal bar chart showing positive risk drivers (red) vs. risk-reducing features (emerald).
5. **`TftAttentionHeatmap`**: Normalized horizontal stacked bars (`sum = 100%`) showing per-sensor and time-window contributions.
6. **`DigitalTwinCanvas`** (React Three Fiber):
   - OrbitControls with damping, HDR neutral studio lighting (adapts sky/floor tone to Dark/Light theme!), soft ground grid.
   - Smooth `Color.lerp` shading per `mesh_node_name` (`component_risk_json`).
   - Pointer hover outline + click raycasting opening the component inspector drawer.
   - Target frame budget: `>= 60 FPS` (auto-throttles shadows on low-end tablet GPUs).
   - Floating glass HUD overlay (Reset Camera, Exploded View toggle, Heatmap Legend, FPS/WS Latency badge).
7. **`HeatmapComparisonViewer`**: Side-by-side / slider comparison of raw RGB/thermal frame and PatchCore segmentation mask overlay with threshold score bar.
8. **`ChecklistMarkdownView`**: Sanitized Markdown renderer (`rehype-sanitize` — zero raw XSS HTML!) rendering GraphRAG steps with interactive checkbox state, amber safety warning callouts, required tools pills, and clickable PDF citation chips (`Manual p.14 §3.2`).
9. **Empty / Loading / Error States**: Every data panel MUST render skeleton shimmer during load, actionable icon + message on empty list, and structured `error.code` + `Retry` button on API error.

---

## 3. Screen-by-Screen Layout Blueprints

- **`SCR-02` Fleet Command Center (`/`):**
  - Top: 5-column KPI strip (`Active Machines`, `Critical`, `Sensor Drift`, `Lowest RUL`, `Open Tickets`).
  - Toolbar: Production Line pills, Status filter chips, Search input.
  - Main: Responsive 3-column (xl) / 2-column (md) Machine Card grid (mini status header, live temp/vib/RUL mono stats, sparkline, quick link to 3D Twin).
  - Bottom/Right collapsible strip: Real-time unacknowledged alert ticker.
- **`SCR-03` 3D Digital Twin Studio (`/machines/:id/twin`):**
  - 70% Left Stage: Full-height `DigitalTwinCanvas` with floating top-left machine status pill + bottom-left heatmap legend + bottom-right latency badge (`WS 142 ms`).
  - 30% Right Collapsible Inspector Drawer: Selected Component tab (live temp/vib/current ECharts, `FFT` peak badge, `TFT` attention bars, `SHAP` top 5 drivers, latest PatchCore thumbnail, active ticket quick CTA).
- **`SCR-04` Deep Diagnostics (`/machines/:id/analytics`):**
  - 2x2 Analytical Grid: (1) Multi-channel historical telemetry with brush zoom, (2) PINN RUL + 90% confidence band + physics residual subplot, (3) RSF Survival Probability Curve, (4) LightGBM 30-day Expected Cost Curve marking optimal window $t^*$ *(hidden for `FIELD_TECHNICIAN`)*.
- **`SCR-05` PatchCore Visual Lab (`/machines/:id/visual`):**
  - Top Upload Dropzone (`JPEG/PNG <= 10 MB`, optional component selector) + Live Score Gauge.
  - Main: `HeatmapComparisonViewer` side-by-side raw vs. mask.
  - Bottom: Inspection history thumbnail grid with score badges.
- **`SCR-08` Ticket Detail (`/tickets/:id`):**
  - Left (65%): Title, severity & status pills, AI root-cause summary, `ChecklistMarkdownView` with safety warnings & PDF page citations.
  - Right (35%): Sticky Action Panel enforcing INV-06 (`Claim`, `Submit Feedback + Notes → IN_REVIEW`, `Approve & Close` / `Reject with Reason`, timeline & audit history).

---

## 4. Accessibility, Responsiveness & Performance Rules

- **WCAG AA Contrast:** All text/background pairs meet `>= 4.5:1` contrast in both Dark and Light themes.
- **No Color-Only Encoding:** Every status combines Color + Icon/Dot + Text Label; `SENSOR_DRIFT` uses distinct Violet (`#8B5CF6`) + dashed ring so color-blind operators never confuse drift with mechanical red.
- **Touch Targets:** Minimum `40x40 px` interactive controls on tablet/mobile breakpoints (`< 1024px`) for gloved floor technicians.
- **Keyboard Navigation:** Full `Tab` / `Enter` / `Escape` support for modals, drawers, tables, and checklist items.
- **Reduced Motion:** Respect `prefers-reduced-motion: reduce` by disabling 3D pulse animations and transitions.
- **Theme Persistence:** Stored in `localStorage` (`pt-theme`) with instant zero-flash script in `index.html`, defaulting to `dark` when unset.

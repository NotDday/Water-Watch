# DESIGN.md — Cherthala Water Watch

## 1. Product Identity & Surface Mode

- **App:** Cherthala Water Watch (Mobile — iOS, Android, Expo Web preview)
- **Domain:** Smart Saline Water Intrusion Monitoring, 24-Hour AI Salinity Risk Forecasting, and Citizen Grievance Redressal for Cherthala Taluk, Kerala (Vembanad estuarine zone; ESP32 monitoring stations `ST-001`, `ST-002`, `ST-003`).
- **Impeccable Surface Mode:** `Operate` — Users are residents, farmers, and panchayat/water-authority field monitors checking live water safety in bright outdoor sunlight or low-light evening checks, and filing/tracking grievances quickly.
- **Aesthetic Direction:** **Hydrological Field Instrument** *(Apple Weather × IQAir × Linear Mobile)*
  - Calm, high-contrast, precision telemetry aesthetic.
  - Every pixel earns its place: clear hierarchy, real units, explicit safety verdicts, zero ornamental fluff.
  - Built for **60fps+ on mid-range Android devices** and **direct Kerala sunlight legibility**.

---

## 2. Hard Anti-Patterns (Strict Bans)

Never introduce or retain any of the following:
- **No glassmorphism or real-time blurs:** Remove `expo-blur` (`BlurView`), translucent frosted cards, and stacked `rgba()` backdrop tricks. Use solid surfaces with crisp `1px` borders.
- **No mixed React Native Paper visual overrides:** Do not wrap new screens in Paper `Surface`, `Card`, `Chip`, or `Button` styling overrides. Use the unified primitives in `src/components/ui/`.
- **No AI-slop tells:**
  - No purple/indigo/cyan decorative gradients or gradient text.
  - No thick colored left-border "side-tab" cards (`borderLeftWidth: 4`).
  - No pulsing or blinking status dots (`scale`/`opacity` infinite loops).
  - No nested cards inside cards (use subtle horizontal dividers or flat inset rows instead).
  - No generic marketing hero banners on operational screens.
- **No color-only status communication:** Every salinity severity state **must** pair color with an icon + short plain-English safety guidance.
- **No Caveman/shorthand phrasing in UI copy:** Keep agent chat responses concise if desired, but all user-facing strings, labels, empty states, alerts, and accessibility labels must be clear, grammatical, calm plain English.

---

## 3. Color System (WCAG AA Compliant)

All colors must be imported from `src/theme/tokens.ts`. Never hardcode hex values inside screens or feature components.

### 3.1 Core Surfaces & Ink

| Token | Light Mode (Sunlight-First) | Dark Mode (OLED-Clean) | Usage |
| :--- | :--- | :--- | :--- |
| `bgCanvas` | `#F4F6F8` | `#0A1118` | Screen background |
| `bgSurface` | `#FFFFFF` | `#121C27` | Primary cards, bottom tab bar, sheets |
| `bgSurfaceSubtle` | `#EDF1F5` | `#182432` | Segmented control tracks, bar tracks, inset strips |
| `borderDefault` | `#DCE3EA` | `#223040` | `1px` crisp card/input/bar hairlines |
| `borderStrong` | `#B8C5D2` | `#33475C` | Focused inputs, active hairline emphasis |
| `textPrimary` | `#0F172A` | `#F1F5F9` | Headings, telemetry values, primary body |
| `textSecondary` | `#475569` | `#94A3B8` | Labels, metadata, timestamps, descriptions |
| `textMuted` | `#526071` | `#8294A8` | Units, tertiary captions, inactive icons (≥4.5:1 AA) |
| `textInverse` | `#FFFFFF` | `#0A1118` | Text on solid brand buttons |

### 3.2 Brand Anchor (Vembanad Estuary Blue-Teal)

| Token | Light Mode | Dark Mode | Usage |
| :--- | :--- | :--- | :--- |
| `brandPrimary` | `#0B4F6C` | `#38BDF8` | Primary CTA, active tab, selected station pill, active stepper node |
| `brandPrimaryPressed` | `#083B52` | `#0EA5E9` | Pressed state for primary actions |
| `brandTint` | `#E6F1F6` | `#0F293A` | Subtle selected-state surface tint |

### 3.3 4-Tier Colorblind-Safe Salinity Severity

Always pair `fg` + `bg` + `border` + semantic icon + plain-English guidance:

| Severity | Light `fg` | Light `bg` | Dark `fg` | Dark `bg` | Icon (`Ionicons`) | Plain-English Guidance |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `low` (Safe) | `#0F7657` | `#E7F6F0` | `#34D399` | `#0B2A22` | `checkmark-circle` | *"Safe for drinking & irrigation"* |
| `moderate` (Watch) | `#B9770E` | `#FEF6E6` | `#FBBF24` | `#2B210B` | `alert-circle` | *"Monitor canal intake"* |
| `high` (Alert) | `#C84B2F` | `#FCEEEB` | `#FB923C` | `#2E1912` | `warning` | *"Brackish intrusion — avoid drinking"* |
| `critical` (Critical) | `#B91C1C` | `#FDECEC` | `#F87171` | `#2D1215` | `close-circle` | *"Severe salinity alert"* |

---

## 4. Typography & Telemetry Precision

- **Font Family:** Native platform system font (`System` — SF Pro on iOS, Roboto on Android) for maximum rendering speed, crisp hinting in sunlight, and zero font-loading layout shift.
- **Minimum Font Size:** Never render readable text smaller than `12px`.
- **Tabular Numerals Mandate:** Every live measurement, forecast score, timestamp, threshold value, and GPS coordinate **must** set:
  ```ts
  fontVariant: ['tabular-nums']
  ```
  so updating ESP32 telemetry never causes horizontal jitter.

### Type Scale

| Role | Size | Line Height | Weight | Notes |
| :--- | :--- | :--- | :--- | :--- |
| `heroMetric` | `40px` | `46px` | `700` | Risk Arc Gauge primary score (`tabular-nums`) |
| `screenTitle` | `24px` | `30px` | `700` | Screen headers (`letterSpacing: -0.4`) |
| `cardMetric` | `24px` | `28px` | `700` | Bento EC / TDS / pH / Temp readings (`tabular-nums`) |
| `sectionTitle` | `17px` | `22px` | `600` | Section headers (`letterSpacing: -0.2`) |
| `bodyStrong` | `15px` | `21px` | `600` | Safety verdict, button labels, complaint titles |
| `body` | `15px` | `22px` | `400` | Descriptions, guidance, form inputs |
| `caption` | `13px` | `18px` | `500` | Metric labels, station metadata, chip text |
| `micro` | `12px` | `16px` | `600` | Units (`µS/cm`, `mg/L`, `°C`), timestamps, step labels (`tabular-nums`) |

---

## 5. Layout, Spacing, Radii & Elevation

- **Spacing Grid:** Strict `4px` base scale: `4, 8, 12, 16, 20, 24, 32`.
  - Screen horizontal padding: `16px`.
  - Section vertical gap: `16px` (between cards) / `24px` (between major sections).
  - Card internal padding: `16px` (`14px` for compact 2×2 bento tiles).
- **Corner Radii:**
  - `sm`: `8px` (threshold bars, small tags, inner segments)
  - `md`: `12px` (buttons, inputs, segmented switcher track)
  - `lg`: `16px` (standard `SurfaceCard`, bottom sheets)
  - `full`: `9999px` (`SeverityBadge` pills, filter chips, stepper nodes)
- **Elevation Strategy (No Muddy Drop Shadows):**
  - Default cards rely on **surface contrast + `1px` hairline border** (`borderWidth: 1`, `borderColor: tokens.borderDefault`).
  - Only floating thumb-zone CTAs or bottom sheets may use a subtle shadow in Light mode (`shadowOpacity: 0.08`, `shadowRadius: 8`, `elevation: 3`), replaced by a slightly stronger `borderStrong` border in Dark mode.
- **Touch Targets:** Minimum `44 × 44px` hit area on every interactive control (`hitSlop` where visual height is smaller).

---

## 6. Core UI Primitives (`src/components/ui/`)

1. **`SurfaceCard`**: Solid card (`bgSurface`), `1px` `borderDefault`, `16px` radius, optional `padding` variant (`sm | md | lg`), optional pressable Reanimated `scale: 0.97` feedback.
2. **`SeverityBadge`**: Pill badge (`9999px`) pairing severity icon + uppercase/sentence label (`Safe`, `Watch`, `Alert`, `Critical`) + optional plain-English subtitle. Never color-only.
3. **`MetricTile`**: Compact telemetry tile for the 2×2 bento grid displaying parameter name, `tabular-nums` value + unit, status indicator, and embedded `ThresholdBar`.
4. **`ThresholdBar`**: Horizontal segmented or proportional progress bar showing current reading against BIS/WHO safe/watch/alert thresholds with clear tick markers and zero animation jank.
5. **`PrimaryButton`**: Full-width or compact thumb-zone CTA (`minHeight: 48px`, `12px` radius), Reanimated `scale: 0.97` press feedback, `expo-haptics` trigger, loading spinner state, and disabled state. Supports `primary | secondary | ghost | danger` variants.
6. **`LifecycleStepper`**: Horizontal 4-step progress tracker for Citizen Grievances:
   `Submitted → Under Investigation → Action Taken → Resolved`
   Clearly marks completed, active, and upcoming states with accessible labels and clean connecting tracks.

---

## 7. Domain Telemetry & BIS/WHO Reference Benchmarks

*(Always bind to existing threshold constants/helpers in the repository first if already defined; otherwise use these BIS IS 10500:2012 / WHO freshwater intrusion guidelines as UI reference ranges.)*

- **EC (Electrical Conductivity, `µS/cm`):** Safe `< 750` · Watch `750–1500` · Alert `1500–3000` · Critical `> 3000`
- **TDS (Total Dissolved Solids, `mg/L`):** Safe `< 500` (BIS Acceptable) · Watch `500–1000` · Alert `1000–2000` (BIS Permissible limit) · Critical `> 2000`
- **pH:** Safe `6.5–8.5` (BIS range) · Watch `6.0–6.4` or `8.6–9.0` · Alert/Critical `< 6.0` or `> 9.0`
- **Water Temp (`°C`):** Typical tropical estuary `24–32 °C` (flag thermal anomaly above `34 °C`)
- **Stations:** `ST-001`, `ST-002`, `ST-003` (always display station code in `tabular-nums` alongside its Cherthala location name from Supabase).

---

## 8. Motion, Haptics & Native Ergonomics

- **Motion Engine:** React Native Reanimated (UI-thread worklets only; never animate layout properties like `width`/`height` on JS thread when `transform` or SVG `strokeDashoffset` can run on UI thread).
- **Press Feedback:** Subtle tactile scale (`withSpring(0.97, { damping: 18, stiffness: 320 })`) on interactive cards, segmented pills, and buttons.
- **Risk Arc Gauge:** Semi-circular `react-native-svg` arc animating `strokeDashoffset` with `withTiming(..., { duration: 650, easing: Easing.out(Easing.cubic) })` on station change or refresh.
- **Reduced Motion:** Respect `useReducedMotion()` from `react-native-reanimated` — disable non-essential transitions when enabled.
- **Haptics (`expo-haptics`, gracefully no-op on Web):**
  - Station switch / filter chip select: `Haptics.selectionAsync()`
  - Standard button press: `Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)`
  - Grievance submitted / data refreshed: `Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)`
  - Validation or network error: `Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)`

---

## 9. UX Copy & Architecture Safety Rules

- **Copy Voice:** Direct, civic, reassuring, and actionable. Example: *"ST-002 · Updated 2 min ago"* or *"Brackish intrusion — avoid drinking"*. Never leak developer jargon or shorthand into the UI.
- **Backend Preservation (Non-Negotiable):**
  - Do **not** alter Supabase client initialization, table names, RPCs, RLS assumptions, auth session flows, realtime subscriptions, or payload schemas.
  - Keep all existing Expo Router route names, params, and deep-link paths intact.
  - Preserve existing loading, error, pull-to-refresh, and offline/empty states — upgrade their visual presentation only.
  ### Reference Craft Benchmarks
- **Hero Safety Verdict & Citizen Clarity:** IQAir AirVisual (plain-English safety verdict paired directly with live score)
- **2×2 Telemetry Bento & 24-Hr Strip:** Mercury Weather (clean solid tiles, horizontal range bars, scannable hourly forecast)
- **Instrument Precision & Dark Mode:** Flighty (tabular station IDs, `"Updated Xm ago"` metadata, crisp `1px` hairlines)
- **Risk Arc Gauge & BIS/WHO Bars:** WHOOP / Oura (semi-circular gauge with rounded stroke caps + horizontal threshold bars with limit markers)
- **Grievance Feed & 1-Thumb Reporting:** Linear Mobile × Swachhata (scannable bordered issue cards, 44px filter chips, 4-step lifecycle tracker, thumb-zone report CTA)
# Malam Gerah · Design & Engineering Specification

**Project:** Malam Gerah — The Arich Research  
**Research Question:** At 16:00 WIB after an ordinary night, how accurately can we identify whether tonight will initiate a humid-heat episode at Soekarno–Hatta, Tangerang?  
**Isolated App Directory:** `malam-gerah/dashboard`

---

## 1. Creative Direction: Interactive Monograph & Research Workbench

The interface combines two complementary reading modes inside one coherent editorial frame:

1. **Interactive Monograph (`Monograf` / `Monograph`)**  
   A structured five-chapter scientific narrative that walks readers through the 2026 source change, 180-night fixed-budget & probability metrics, 16:00 WIB daily decision simulations with paired case studies (`1 Oct 2026` vs `15 May 2026`), the 37-predictor Ridge THI selection process, and the allocation diagnostic separating model effects from target focusing.
2. **Research Workbench (`Workbench`)**  
   A four-tab interactive analytical workspace (`Night Explorer`, `Evaluation & Bootstrap`, `Predictors & Calibration`, `Source Audit & Verification`) allowing full filtering, paired comparison, uncertainty exploration, and inspection of all 334 calendar days.
3. **Cross-Cutting Night Inspector (`Slide-Over` on Desktop · `Bottom Sheet` on Mobile)**  
   Accessible from any case-study trigger, calendar/explorer row, or deep-linked URL (`?date=YYYY-MM-DD`). Renders `D-1` thermal context, 16:00 WIB T/Td inputs, an 8-hour (`22:00–05:00 WIB`) THI trajectory chart with **explicit uninterpolated gaps** for missing hourly slots, all model historical risk scores, daily threshold signals, and retrospective fixed-budget (`5% / 10% / 20%`) picks.

---

## 2. Visual Identity: Dusk-to-Paper Editorial

### Three Coordinated Surface Palettes (WCAG 2.1 AA Verified)
- **Dusk Hero (`#0F1722`)**: Deep twilight slate opening header (`#F4F1EA` archival ivory ink, `#94A3B8` muted slate, hairline borders) evoking late-afternoon 16:00 WIB decision timing before nightfall.
- **Archival Paper Light (`#F6F3EC`)**: Warm archival paper reading canvas (`#FDFBF7` elevated cards, `#ECE7DC` subtle wells, `#141C27` ink, `#3D4959` secondary ink, `#4F5C6E` muted ink).
- **Thermal Slate Dark (`#0C121B`)**: Low-glare nocturnal slate mode (`#131C29` elevated cards, `#1A2636` subtle wells, `#F2EFE9` ivory ink, `#C6D0DE` secondary ink, `#96A5B8` muted ink).

### Semantic Encoding
- **L2-Regularized Logistic Regression (`V1_B`)**: Deep Cobalt Blue (`#1D56B8` light / `#6BA6FF` dark)
- **Ridge Regression with Probability Calibration (`V2`)**: Burnt Terracotta (`#B84A14` light / `#FF8A4C` dark)
- **Onset-Refit L2 Logistic (`refit_B`)**: Slate Teal (`#0E6F6C` light / `#4FD1C5` dark)
- **Histogram Gradient Boosting (`V1_tree_B`)**: Plum (`#734296` light / `#C095EA` dark)
- **Verified Episode Onset**: Vermilion (`#B42318` light / `#F87171` dark)
- **False Alarm**: Ochre Amber (`#9A5B00` light / `#FBBF24` dark)
- **Missing / Unverified Data**: Neutral Slate (`#647080` light / `#8A99AD` dark)

---

## 3. Typography & Layout Architecture

- **Display & Editorial Narrative:** `Source Serif 4` (`400`, `400-italic`, `600`) via `@fontsource/source-serif-4`
- **UI Controls & Analytical Labels:** `IBM Plex Sans` (`400`, `500`, `600`) via `@fontsource/ibm-plex-sans`
- **Tabular Figures, Dates, Coefficients & Hashes:** `IBM Plex Mono` (`400`, `500`, `600`) via `@fontsource/ibm-plex-mono` with `.tabular-nums` (`font-variant-numeric: tabular-nums`)

### Persistent Navigation Shell
1. **MastheadNav**: Brand signature (`THE ARICH RESEARCH · Malam Gerah`), `Monograf ↔ Workbench` segmented control, `ID | EN` bilingual switcher, `Terang | Gelap` theme switcher, and explicit **Historical Research · Not Live Forecast** badge.
2. **StickyScopeRibbon (`44px`)**: Sticky directly beneath the masthead, switching between:
   - **Sensitivitas 413** (`180 malam · 40 awal episode` / `180 nights · 40 onsets`)
   - **Uji Utama Ketat** (`60 malam · 1 awal episode` / `60 nights · 1 onset`)
   Displays the evidence-status pill and explicit non-additivity warning (both scopes overlap and must never be summed).

---

## 4. Technical Stack & Data Integrity Pipeline

- **Runtime & Build:** React 19, Vite 6, TypeScript 5 (`strict: true`), Tailwind CSS v4 (`@tailwindcss/vite`)
- **Visualization:** Custom SVG + `d3-scale` + `d3-shape` (`curveLinear` with `.defined()` gap preservation)
- **Motion & Icons:** `framer-motion` (respecting `@media (prefers-reduced-motion: reduce)`) + `lucide-react`
- **Testing:** `vitest`
- **Verified Build-Time Sync (`scripts/sync-research-data.mjs`):**
  - Verifies SHA-256 and exact byte length of all 11 files in `../v2/dashboard_data/manifest.json` before bundling.
  - Preserves `null` for empty CSV fields (never coerces missingness to `0`).
  - Emits isolated JSON bundles under `public/data/`: `strict.json`, `sensitivity.json`, and `meta.json`.

---

## 5. Non-Negotiable Scientific & Accessibility Guardrails

1. **Zero Version Leakage:** Reader-facing copy, legends, tooltips, ARIA labels, and exports never expose internal version identifiers (`V1`, `V2`, `Version 1`, `Version 2`, `Model Lama`, `Model Baru`, `Old Model`, `New Model`). Technical model names are applied via `src/lib/modelLabels.ts`.
2. **Scope Isolation:** `strict.json` and `sensitivity.json` are never merged or summed; every figure displays its active scope via `ChartCard` and `StickyScopeRibbon`.
3. **Missingness Honesty:** Empty hourly slots (`22:00–05:00 WIB`) remain explicit breaks on the Night Inspector curve; unverified nights never become negative outcome labels.
4. **Statistical Boundaries:** Historical outdoor station observations (`IDU096749-1`, Soekarno–Hatta) do not measure indoor heat, sleep, or health; monthly filters do not recompute full-period retrospective rankings; regularized coefficients are non-causal associations.
5. **Accessibility:** WCAG 2.1 AA contrast across all three palettes, keyboard-accessible dialogs with `Escape` handling and focus restoration, and collapsible HTML `<table>` alternatives (`AccessibleDataToggle`) on every chart.

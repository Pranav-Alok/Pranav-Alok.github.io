# Internal Analytical Verification Note — FIFA 2026 Heat Risk Observatory

- **Project slug**: `fifa-2026-heat-risk-observatory`
- **Source repository**: <https://github.com/Pranav-Alok/Fifa_2026_Heat_Risk_observatory>
- **Portfolio status**: `Draft / Verification required`
- **Recorded on**: 2026-12-25
- **Audience**: Internal review only. **Do not publish disputed venue-level findings or numbers on the public portfolio until resolved.**

## Open Analytical Verification Flags

1. **Gillette Boston finding conflict**
   - The narrative finding reported for Gillette Stadium (Boston) conflicts with its corresponding pitch and concrete summary datasets inside the repository.
   - *Action required*: Re-derive and cross-check summary statistics from primary data before publishing any Boston-specific conclusion.

2. **Hard Rock Miami high-risk-hour discrepancies**
   - High-risk-hour totals for Hard Rock Stadium (Miami) differ across `data.ts`, `pitch_summary.ts`, and `concrete_summary.ts`.
   - *Action required*: Trace each calculation pipeline, identify the canonical dataset/definition, and reconcile all three files before quoting any Miami totals.

3. **Study period vs. 35-year baseline clarification**
   - The dashboard displays an hourly analysis window of **1 January 2024 – 28 May 2026**, while references to a 35-year baseline require clarification regarding which variables, climatological window, and venue series use which period.
   - *Action required*: Explicitly document both periods and verify whether baseline comparisons are actually computed or only referenced conceptually.

4. **Surface albedo parameters**
   - Surface albedo parameters used to distinguish grass/field-turf versus concrete WBGT scenarios need verification against documented literature values and the exact model inputs used.
   - *Action required*: Record cited albedo values, emissivity assumptions, and surface-type definitions in a reproducible methodology note.

5. **Missing raw datasets and extraction/processing scripts**
   - Raw climate datasets (ERA5 / NASA POWER downloads) and the data-extraction / Liljegren WBGT model-processing scripts are not present in the source repository.
   - *Action required*: Archive or link reproducible preprocessing and WBGT computation scripts (subject to data-licensing limits), and verify that dashboard summary files regenerate identically.

## Publication Controls Applied on `redesign-2027`

- `findings` is intentionally set to `null` in `data/projects.json`.
- No disputed venue numbers, risk-hour counts, or unverified conclusions are displayed on `index.html` or `projects/fifa-2026-heat-risk-observatory.html`.
- No institutional logos have been copied into the portfolio.
- The original `Fifa_2026_Heat_Risk_observatory` repository has not been modified.
- Approved genuine screenshots should be added under `assets/images/` only after confirmation of permission and visual consistency with reconciled data.

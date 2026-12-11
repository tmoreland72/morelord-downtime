# In-game regression testing


## One-hour recipe research — December 10, 2026

In verified Dev1 as GM, import `recipeResearchCheck` from `scripts/testing/recipe-research.mjs` and pass `recipeResearchCheck()` to Core's `runInGameTests`. The check creates only its own eligible Actor, temporary recipe, Project and hour pool. It verifies the Core Researcher selector and non-scrolling opaque footer in dark/light 680px/360px forms; 0.5 hours reveals nothing and the second 0.5 reveals exactly one recipe privately; a repeated completion returns the saved receipt; further effort is rejected; Project Details has exactly one View Recipe action. It preserves global visibility and restores the research setting, removes its fixtures, and does not consume inventory.

Core's `node tools/verify-shopping-research.mjs` runs the check with the related Marketplace/Craftworks regressions. Reports and inspected captures are in Core's `test/in-game-reports/2026-12-10-shopping-research.json` and `2026-12-10-research-*.png`. Downtime's 143 automated tests passed, including one-hour allocation, setting/source eligibility, partial time, and retained Drakkenheim behavior. The website guide covers every new field/action, setting dependency/default, and a GM API example is in Craftworks' guide. No module release was run.

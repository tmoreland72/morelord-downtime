# Integration Health regression

In verified Dev1 as GM, import `verifyDowntimeHealth` from the module's `scripts/testing/integration-health` file and pass its check(s) to Core's `runInGameTests`. The shared runner skips other worlds. Tests use disposable records and clean them up; they never repair existing campaign findings. Core's `IN-GAME-TESTING.md` describes the combined launcher and coverage.

December 4, 2026: passed on Foundry 14.371 / D&D5e 6.1.2. Evidence: `in-game-reports/2026-12-04-health-repairs.json`. Core owns the shared review, confirmation, report, and disabled-state UI. Website documentation source was updated; publication awaits approval to deploy.

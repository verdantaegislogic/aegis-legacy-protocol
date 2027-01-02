# Antigravity Task Queue — Aegis Legacy Protocol

- **Task 1 (Truth Engine Audit):** Inspect only the Truth Engine API route handler(s). Verify error handling, clean JSON responses matching `types/truth-engine.ts`, and confirm zero `NEXT_PUBLIC_` secret leaks.
- **Task 2 (Agent Wiring):** Confirm `VIGIL`, `VALIDATOR`, and `EXECUTIVE` agent handlers map cleanly to the Truth Engine response without duplicate fetch logic.
- **Task 3 (Mobile Globe Pass):** Verify the 3D textured Earth globe and toggleable overlays stay responsive on narrow mobile viewports without blocking touch controls.
- **Task 4 (Next.js Version Check):** Check `package.json` for `next` version—Next.js 15 security support ends January 31, 2027, so flag whether an upgrade to Next.js 16 is needed (do NOT upgrade automatically).

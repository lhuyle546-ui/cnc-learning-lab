# CNC Learning Lab

Open-source, offline-first CNC learning and simulation project. Designed for iPhone Safari and development from an iPhone wherever possible.

> **Safety:** This is an educational simulator only. It is not a machine controller and must never be connected to or used to control real CNC equipment.

## Current foundation

- React + TypeScript + Vite application shell.
- Vietnamese-first, mobile-first interface.
- Basic G-code parser for G0, G1, G90/G91, G20/G21 and X/Y/Z coordinates.
- Single-block stepping and live coordinate display.
- Unsupported G-codes are surfaced as warnings.
- PWA manifest and service worker for app-shell caching.
- MIT license; third-party dependencies retain their own licenses.

## Run locally

```sh
npm install
npm run dev
npm test
npm run build
```

## MVP roadmap

1. Stabilize parser semantics and add automated tests.
2. Add safe simulation boundaries, feed/rapid visualization and coordinate systems.
3. Build a 3D 3-axis milling scene with Three.js.
4. Add IndexedDB projects, saved lessons and offline persistence.
5. Expand carefully toward 4-axis, turning and Mill-Turn after validation.

## Principles

- **Mobile-first:** iPhone Safari, touch targets, safe areas and modest memory/thermal budgets.
- **Offline-first:** core parsing and simulation must not require network access.
- **Privacy:** no program upload, telemetry, paid API or backend by default.
- **Correctness:** document the supported G-code subset; warn or reject unsupported commands rather than guessing.
- **Safety:** simulation only; no machine-control output or hardware connection.

## Status

Foundation code is present. The first interactive 2D learning/simulation screen is in place; automated tests, 3D rendering and local project persistence remain planned work.

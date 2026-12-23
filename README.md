# CNC Learning Lab

Open-source, offline-first CNC learning and simulation project. Designed for iPhone Safari and development from an iPhone wherever possible.

> **Safety:** This is an educational simulator only. It is not a machine controller and must never be connected to or used to control real CNC equipment.

## Current foundation

- React + TypeScript + Vite application shell.
- Vietnamese-first, mobile-first interface.
- Modal G-code parser for G0/G1, G90/G91, G20/G21 and X/Y/Z coordinates, including incremental moves and inch-to-mm conversion.
- Safer handling for unsupported motion, malformed comments, duplicate axes and unrecognized syntax.
- Single-block stepping, live coordinates, and an XY toolpath preview (G0 rapid / G1 feed).
- Three editable 3-axis machine presets (Mini 3018, CNC 6040, generic 3-axis), with configurable travel, stock dimensions and work origin.
- Work-coordinate offset for absolute XYZ moves; relative moves remain incremental.
- Profile validation checks machine travel, stock fit and work-origin placement before stepping.
- Out-of-range moves are blocked and the last safe position is retained.
- Unsupported motion codes are warned and their movement is ignored.
- PWA manifest and service worker for app-shell caching.
- Automated parser tests with Vitest.
- MIT license; third-party dependencies retain their own licenses.

## Run locally

```sh
npm install
npm run dev
npm test
npm run build
```

## MVP roadmap

1. Continue expanding parser semantics and regression tests before adding more G-code families.
2. Add IndexedDB project persistence and saved machine profiles.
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

The interactive 2D learning screen includes a modal G-code engine, editable machine presets, stock/work-origin configuration, travel-limit blocking, XY toolpath preview and Vitest regression tests. 3D rendering and local project persistence remain planned work. GitHub Actions is configured to run build and tests; check the Actions result before treating a revision as verified.

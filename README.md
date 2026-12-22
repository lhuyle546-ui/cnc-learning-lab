# CNC Learning Lab

Open-source, offline-first CNC simulator for learning and experimentation. Designed to be developed and managed from an iPhone browser wherever possible.

> **Safety:** Educational simulator only. It is not a machine controller and must never be used to control real CNC equipment.

## Goals
- Learn CNC concepts through interactive visualization and G-code exercises.
- Start with Generic G-code and a 3-axis milling MVP; later expand to 4-axis, turning, and Mill-Turn.
- Work offline after installation/caching; keep programs and learning progress local by default.
- No mandatory paid APIs, cloud AI, or backend services.
- Review dependency licenses and attribution requirements before adoption.

## MVP
1. Parse a documented subset: G0, G1, G90/G91, G20/G21, and basic modal state.
2. Visualize a 3-axis milling scene, tool position, and coordinates.
3. Run, pause, reset, and single-block stepping.
4. Explain syntax and travel-limit warnings.
5. Add automated parser/interpreter tests before expanding the dialect.

## Proposed stack
- TypeScript; React + Vite.
- Three.js for 3D rendering.
- IndexedDB and PWA/service worker for local/offline use.
- Web Workers for CPU-heavy simulation when needed.
- Rust/WASM or CAD kernels only if profiling proves necessary.

## Principles
- Mobile-first: iPhone Safari, touch input, safe areas, and modest memory/thermal budgets.
- Offline-first: core parsing and simulation require no network.
- Privacy: no program upload or telemetry by default.
- Correctness: explicitly define supported G-code; reject unsupported commands rather than guessing.
- Safety: distinguish simulation from real machine operation.

## Status
Planning and repository bootstrap. Next: establish an iPhone-friendly edit/preview/test workflow, then build the smallest runnable application shell.

## License
Application source is intended to use the MIT License. Third-party dependencies and assets retain their own licenses; see their notices before redistribution.

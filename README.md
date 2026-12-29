# ResQ Mesh

Cinematic, scroll-controlled 3D disaster-response web experience and interactive off-grid mesh Command Center.

**Live Deployment:** https://resq-mesh-delta.vercel.app

## Overview

ResQ Mesh tells the story of a coastal storm surge disrupting conventional cellular and internet infrastructure, then restoring emergency connectivity through a self-healing peer-to-peer mesh network.

### Scroll-Controlled 3D Sequence
1. **Normal World** — Illuminated coastal skyline with active telecom towers and signal arcs.
2. **The Disaster** — Custom-GLSL 47m curling translucent ocean wave rising behind and above the city with layered refraction depth and crest-hugging sea spray particles.
3. **Connectivity Failure** — Rolling blackout across buildings synchronized with the wave front, failed red cellular towers, and outage alerts (`CELLULAR NETWORK UNAVAILABLE`, `INTERNET CONNECTION LOST`).
4. **ResQ Mesh Activation** — Transition into controlled cyan lighting as autonomous mesh nodes and multi-hop links emerge.
5. **Emergency SOS** — Glowing encrypted distress packet traversing **Victim Device → Relay → Relay → Gateway → Responder**.
6. **Command Center** — Smooth bridge into the standalone operational dashboard (`/#/command`).

### Standalone Command Center
- **Live Mesh Map** — Interactive topology map with real-time BFS shortest-path routing (`findBestRoute`). Toggle any relay offline/online to watch SOS paths dynamically heal around outages, or dispatch test SOS packets.
- **SOS Incidents** — Filterable emergency queue with acknowledge/dispatch/resolve actions and simulated incoming distress packets.
- **Responders** — Tactical roster with unit status controls and gateway telemetry.
- **Diagnostics** — Computed graph metrics, SNR chart, radio band allocation, and failover stress-test controls.

## Tech Stack
- **React 19 + TypeScript**
- **Three.js + React Three Fiber + Drei** (custom GLSL wave, sky, and foam shaders)
- **GSAP + ScrollTrigger**
- **Tailwind CSS v4**
- **Framer Motion**
- **Vite 8**

## Local Development

```bash
npm install
npm run dev
```

## Production Build

```bash
npm run build
npm run preview
```

## Performance & Accessibility
- Lazy-loaded Three.js bundle (`three-vendor` code-split)
- Proactive WebGL support detection with atmospheric fallback and `webglcontextlost` recovery
- Render loop pauses automatically (`frameloop="never"`) while the Command Center is open
- Adaptive DPR and geometry scaling for mobile and low-core devices
- Respects `prefers-reduced-motion`

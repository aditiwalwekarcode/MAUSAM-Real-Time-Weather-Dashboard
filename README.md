# Mausam 🌦️

Mausam is a premium, real-time simulated weather dashboard built entirely using vanilla frontend technologies (HTML5, CSS3, and modern JavaScript). It features a glassmorphic aesthetic, seasonal climate simulation models tailored to Indian patterns, background physics engine canvas overlays, and an image postcard sharing system.

---

## 🚀 Key Features

- **Dynamic Climate Simulation**: Localized climatic profiles for 13 major Indian cities (Delhi, Mumbai, Pune, Indore, Kochi, Hyderabad, etc.), executing an advanced 6-second random walk vector drift (affecting temperature, humidity, visibility, wind gusts, and pressure trends).
- **CPCB Air Quality Index**: Dynamically color-coded AQI tracking with 3D flip card support revealing fine particulate breakdowns ($\text{PM}_{2.5}$, $\text{PM}_{10}$, $\text{NO}_2$, and $\text{O}_3$).
- **Physics Canvas Overlays**: Fullscreen canvas background particle controllers rendering falling monsoonal raindrops, drifting dust particles/haze suspension, or twinkling night starfields depending on active state indices and day/night calculations.
- **Card Postcard Exporter**: Uses an offscreen Canvas API to draw sharing postcards dynamically incorporating locations, temperature, AQI categories inside color-coded pill badges, and background gradient glow effects.
- **Interactive Rain Radar**: Upgraded dynamic radar tracker featuring size-scaled pulsing storm target returns during monsoon profiles.
- **Premium Themes**: Supports automatic timezone theme transitioning as well as manual Light and Dark mode overrides.

---

## 📂 File Architecture

- [index.html](index.html): Semantic layout components, glassmorphism cards structure, and modal controls.
- [style.css](style.css): Custom property styling tokens, micro-animations, theme overrides, and card dimensions.
- [script.js](script.js): Simulation engines, particle physics math vectors, SVG sparkline calculations, and image compilers.

---

## 🛠️ How to Run Locally

Since this dashboard does not use any external frameworks or backend APIs, it is completely self-contained:
1. Clone or download the directory.
2. Double-click [index.html](index.html) to open the dashboard directly in any modern browser, or run a lightweight local server (e.g. `npx serve .` or VS Code Live Server).

---

Developed by **ADITI WALWEKAR** | *July 2026*

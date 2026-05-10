# 🌱 Veggie Tracker

A hackathon-ready food tracking app for vegetarians, built with React + Vite + TypeScript.

## Features

- **Onboarding** — diet type (vegan/lacto/ovo/pescatarian), allergens, health goal, auto-calculated macro targets
- **Nutrition Insights** — daily calorie bar, macro rings (protein/carbs/fat/fiber), vegetarian nutrient alerts (B12, iron, calcium), meal log
- **Food Scanner** — camera barcode scanner (EAN-13, UPC-A) + manual text search via [Open Food Facts](https://world.openfoodfacts.org/)
- **Cross-app events** — fires `iris-nutrition-logged` CustomEvent and writes to `mw_bridge_mindwave_harbor` localStorage for Oneiris/Mindwave Harbor integration

## Quick start

```bash
npm install
npm run dev
```

Then open http://localhost:5173

## Build for production

```bash
npm run build
npm run preview
```

## Pages

| Route | Page |
|---|---|
| `/` | Onboarding (dietary setup) |
| `/insights` | Nutrition dashboard |
| `/scan` | Barcode scanner + food search |

## Integration with Oneiris

When a meal is logged, the app:
1. Dispatches a `iris-nutrition-logged` CustomEvent on `window`
2. Appends a `nutrition_log` event to `localStorage['mw_bridge_mindwave_harbor']`

The payload matches the schema expected by `CarePage.tsx` in Mindwave Harbor.

## Data sources

- Food database: [Open Food Facts](https://world.openfoodfacts.org/) (open-source, no API key required)
- All data stored locally via Zustand + localStorage (no backend needed)

## Stack

- React 18 + TypeScript
- Vite 5
- React Router v6
- Zustand (state + persistence)
- html5-qrcode (camera barcode scanning)
- Open Food Facts API (free, no key)

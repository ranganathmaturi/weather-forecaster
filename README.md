# SkyCast — Weather Forecaster

A polished weather dashboard for **any location on Earth** — no API key required. Search a city, autocomplete from results, or use your current location.

## Features

- **Any location:** city search with live autocomplete, browser geolocation, and recent searches.
- **Current conditions:** temperature, feels-like, high/low, condition, weather icon, local time, sunrise/sunset arc.
- **Detailed metrics:** wind speed + direction, humidity, pressure, visibility, UV index, cloud cover, dew point, precipitation.
- **Air quality:** US EPA AQI (0–500) with category, health guidance and PM2.5, PM10, O₃, NO₂, SO₂, CO readings.
- **Forecasts:** 24-hour strip and 7-day outlook with a consistent high/low source, rain chance, UV and moon phase.
- **Alerts:** active National Weather Service alerts for US locations.
- **Unit toggle:** °C/°F and m/s or mph.
- **Adaptive design:** weather- and day/night-themed gradients, glassmorphism cards, skeleton loading, friendly errors, keyboard-accessible controls, responsive down to mobile.

## Data sources (all free, no keys)

- **[Open-Meteo](https://open-meteo.com/)** — current, hourly and 7-day forecasts using the ICON model, UV index, moon phase, and geocoding.
- **[Open-Meteo Air Quality](https://open-meteo.com/en/docs/air-quality-api)** — US AQI and pollutants from the Copernicus CAMS model.
- **[National Weather Service](https://www.weather.gov/documentation/services-web-api)** — active weather alerts for US coordinates.

All calls go through `/api/weather` so no secrets or third-party endpoints are exposed in the browser.

## Local development

```bash
npm install
npm run dev
```

The Vite dev server serves `/api/weather` locally with the same handler used in production.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Dev server with local weather API |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Preview the built app |
| `npm run lint` | ESLint |

## Deployment (Vercel)

The GitHub repo is connected to Vercel; pushes to `main` deploy automatically. No environment variables are needed. `vercel.json` gives the function a 30-second timeout.

## Project structure

```
api/weather.js              Vercel function
server/weatherHandler.js    Shared HTTP handler
server/weatherService.js    Open-Meteo / CAMS / NWS calls, caching, normalisation
src/App.jsx                 App state and layout
src/components/             Search, hero, metrics, AQI, hourly, daily, loading
src/lib/weather.js          Formatting and condition helpers
vite.config.js              Vite config + local /api/weather middleware
```

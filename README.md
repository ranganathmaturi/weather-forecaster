# SkyCast — Weather Forecaster

A polished weather dashboard for **any location on Earth**. Search a city, autocomplete from results, or use your current location. The API key stays on the server; the browser only calls `/api/weather`.

## Features

- **Any location:** city search with live autocomplete, browser geolocation, and recent searches.
- **Current conditions:** temperature, feels-like, high/low, description, weather icon, local time, sunrise/sunset arc.
- **Detailed metrics:** wind speed + direction, humidity, pressure, visibility, UV index, cloud cover, dew point, precipitation.
- **Air quality:** OpenWeatherMap AQI (1–6) with health guidance and PM2.5, PM10, O₃, NO₂, SO₂, CO readings.
- **Forecasts:** 24-hour strip (temperature, rain chance, conditions) and 7-day outlook (min/max range, rain, UV, moon phase).
- **Unit toggle:** °C/°F and m/s or mph.
- **Adaptive design:** weather- and day/night-themed gradients, glassmorphism cards, skeleton loading, friendly errors, keyboard-accessible controls, responsive down to mobile.

## Data sources

- [OpenWeatherMap](https://openweathermap.org/): geocoding, current weather, 5-day forecast, air pollution.
- [Open-Meteo](https://open-meteo.com/): UV index, hourly and 7-day details, moon phase (no key required).

## Local development

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create `.env` from `.env.example` and add your OpenWeatherMap key:

   ```env
   OPENWEATHER_API_KEY=your_key_here
   ```

   Do **not** use a `VITE_` prefix — that would expose the key in the browser bundle.

3. Start the dev server:

   ```bash
   npm run dev
   ```

   Vite serves `/api/weather` locally with the same handler used in production.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Dev server with local weather API |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Preview the built app |
| `npm run lint` | ESLint |

## Deployment (Vercel)

The GitHub repo is connected to Vercel. Set a private environment variable in the project:

- Name: `OPENWEATHER_API_KEY`
- Type: Secret
- Environments: Production, Preview, Development

```bash
vercel env add OPENWEATHER_API_KEY --environment production,preview,development --type secret
```

`api/weather.js` uses that secret server-side; no key is shipped to the browser. `vercel.json` gives the function a 30-second timeout.

## Project structure

```
api/weather.js              Vercel function
server/weatherHandler.js    Shared HTTP handler
server/weatherService.js    API calls, caching, normalisation
src/App.jsx                 App state and layout
src/components/             Search, hero, metrics, AQI, hourly, daily, loading
src/lib/weather.js          Formatting and condition helpers
vite.config.js              Vite config + local /api/weather middleware
```

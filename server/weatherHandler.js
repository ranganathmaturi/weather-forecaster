import { getWeather, findPlaces } from "./weatherService.js";

function send(res, status, payload) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(payload));
}

/** Shared handler for the Vercel function and the Vite dev middleware. */
export async function handleWeather(req, res) {
  const url = new URL(req.url || "/", "http://localhost");
  const params = url.searchParams;

  try {
    const options = {
      q: params.get("q"),
      lat: params.get("lat"),
      lon: params.get("lon"),
      label: params.get("label"),
      name: params.get("name"),
      country: params.get("country"),
      units: params.get("units") || "metric",
      geocodeOnly: params.get("geocode") === "1",
    };

    if (options.geocodeOnly) {
      if (!options.q || options.q.trim().length < 2) return send(res, 200, { places: [] });
      return send(res, 200, { places: await findPlaces(options.q.trim()) });
    }

    const data = await getWeather(options);
    return send(res, 200, data);
  } catch (err) {
    return send(res, err?.status || 500, {
      error: err?.message || "Unable to fetch weather data right now.",
    });
  }
}

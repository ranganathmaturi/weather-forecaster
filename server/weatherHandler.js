import { getWeather, findPlaces } from "./weatherService.js";

function send(res, status, payload) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(payload));
}

/** Shared handler for the Vercel function and the Vite dev middleware. */
export async function handleWeather(req, res, apiKeyOverride) {
  const url = new URL(req.url || "/", "http://localhost");
  const params = url.searchParams;
  const apiKey = apiKeyOverride || process.env.OPENWEATHER_API_KEY;

  if (!apiKey) {
    return send(res, 500, { error: "OPENWEATHER_API_KEY is not configured on the server." });
  }

  try {
    const options = {
      q: params.get("q"),
      lat: params.get("lat"),
      lon: params.get("lon"),
      units: params.get("units") || "metric",
      geocodeOnly: params.get("geocode") === "1",
    };

    if (options.geocodeOnly) {
      if (!options.q || options.q.trim().length < 2) return send(res, 200, { places: [] });
      return send(res, 200, { places: await findPlaces(options.q.trim(), apiKey) });
    }

    const data = await getWeather(options, apiKey);
    return send(res, 200, data);
  } catch (err) {
    return send(res, err?.status || 500, {
      error: err?.message || "Unable to fetch weather data right now.",
    });
  }
}

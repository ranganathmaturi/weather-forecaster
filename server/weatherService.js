const METEO = "https://api.open-meteo.com/v1/forecast";
const GEO = "https://geocoding-api.open-meteo.com/v1/search";
const AIR = "https://air-quality-api.open-meteo.com/v1/air-quality";
const NWS = "https://api.weather.gov/alerts/active?point=";
const NOMINATIM = "https://nominatim.openstreetmap.org/reverse";
const MODEL = "icon_seamless";
const USER_AGENT = "SkyCast/2.0 (+https://github.com/ranganathmaturi/weather-forecaster)";

const CACHE_TTL = 10 * 60 * 1000;
const cache = new Map();

async function cachedFetch(url, headers = {}) {
  const now = Date.now();
  const hit = cache.get(url);
  if (hit && now - hit.time < CACHE_TTL) return hit.data;

  const response = await fetch(url, { headers: { "User-Agent": USER_AGENT, ...headers } });
  if (!response.ok) {
    let message = `Upstream service returned ${response.status}`;
    try {
      const body = await response.json();
      if (body?.reason || body?.detail || body?.error) {
        message = body.reason || body.detail || body.error;
      }
    } catch {
      // Keep the generic message.
    }
    const error = new Error(message);
    error.status = response.status >= 500 ? 502 : response.status;
    throw error;
  }

  const data = await response.json();
  cache.set(url, { time: now, data });
  return data;
}

const WMO_CODES = {
  0: "Clear sky", 1: "Mainly clear", 2: "Partly cloudy", 3: "Overcast",
  45: "Fog", 48: "Depositing rime fog",
  51: "Light drizzle", 53: "Moderate drizzle", 55: "Dense drizzle",
  56: "Light freezing drizzle", 57: "Dense freezing drizzle",
  61: "Slight rain", 63: "Moderate rain", 65: "Heavy rain",
  66: "Light freezing rain", 67: "Heavy freezing rain",
  71: "Slight snow", 73: "Moderate snow", 75: "Heavy snow", 77: "Snow grains",
  80: "Slight rain showers", 81: "Moderate rain showers", 82: "Violent rain showers",
  85: "Slight snow showers", 86: "Heavy snow showers",
  95: "Thunderstorm", 96: "Thunderstorm with hail", 99: "Thunderstorm with heavy hail",
};

function wmoLabel(code) {
  return WMO_CODES[code] || "Unknown conditions";
}

function compass(deg) {
  if (typeof deg !== "number") return "—";
  const points = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  return points[Math.round(deg / 45) % 8];
}

function aqiCategory(value) {
  if (value === null || value === undefined) return null;
  if (value <= 50) return { step: 1, label: "Good", color: "#22c55e", advice: "Air quality is good — enjoy the outdoors." };
  if (value <= 100) return { step: 2, label: "Moderate", color: "#eab308", advice: "Acceptable for most people; sensitive groups should take care." };
  if (value <= 150) return { step: 3, label: "Unhealthy for sensitive groups", color: "#f97316", advice: "Children, older adults and people with breathing issues should limit outdoor activity." };
  if (value <= 200) return { step: 4, label: "Unhealthy", color: "#ef4444", advice: "Everyone should reduce prolonged outdoor exertion." };
  if (value <= 300) return { step: 5, label: "Very unhealthy", color: "#a855f7", advice: "Avoid outdoor activity and use air filtration." };
  return { step: 6, label: "Hazardous", color: "#7f1d1d", advice: "Stay indoors and keep windows closed." };
}

const toF = (c) => (c === null || c === undefined ? c : c * 9 / 5 + 32);
const toMph = (ms) => (ms === null || ms === undefined ? ms : ms * 2.236936);
const toMi = (metres) => (metres === null || metres === undefined ? metres : metres / 1609.344);
const round = (n, digits = 1) =>
  typeof n === "number" && Number.isFinite(n) ? Number(n.toFixed(digits)) : null;

async function reverseGeocode(latitude, longitude) {
  const key = `reverse:${latitude.toFixed(3)},${longitude.toFixed(3)}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.time < CACHE_TTL) return hit.data;

  try {
    const url = `${NOMINATIM}?format=jsonv2&lat=${latitude}&lon=${longitude}&zoom=8&addressdetails=1`;
    const response = await fetch(url, { headers: { "User-Agent": USER_AGENT } });
    if (!response.ok) return null;

    const data = await response.json();
    const address = data.address || {};
    const place = {
      name: address.city || address.town || address.village ||
            address.municipality || data.display_name?.split(",")[0]?.trim() || "Your location",
      state: address.state || "",
      country: address.country || "",
    };
    cache.set(key, { time: Date.now(), data: place });
    return place;
  } catch {
    return null;
  }
}

export async function findPlaces(query) {
  const url = `${GEO}?name=${encodeURIComponent(query)}&count=5&language=en&format=json`;
  const data = await cachedFetch(url);
  return (data.results || []).map((place) => ({
    name: place.name,
    state: place.admin1 || "",
    country: place.country || "",
    lat: place.latitude,
    lon: place.longitude,
    label: [place.name, place.admin1, place.country].filter(Boolean).join(", "),
  }));
}

export async function getWeather({ q, lat, lon, units, label, name, country }) {
  const imperial = units === "imperial";

  let latitude = Number(lat);
  let longitude = Number(lon);
  let resolved = null;

  if (q) {
    const places = await findPlaces(q.trim());
    if (!places.length) {
      const error = new Error(`No locations found for "${q}".`);
      error.status = 404;
      throw error;
    }
    resolved = places[0];
    latitude = resolved.lat;
    longitude = resolved.lon;
  }

  if (!Number.isFinite(latitude) || !Number.isFinite(longitude) ||
      Math.abs(latitude) > 90 || Math.abs(longitude) > 180) {
    const error = new Error("Valid coordinates (or a place name) are required.");
    error.status = 400;
    throw error;
  }

  const coords = `latitude=${latitude}&longitude=${longitude}`;
  const weatherUrl = `${METEO}?${coords}` +
    `&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,cloud_cover,wind_speed_10m,wind_direction_10m,wind_gusts_10m,pressure_msl,visibility,dew_point_2m` +
    `&hourly=temperature_2m,precipitation_probability,weather_code,uv_index,is_day` +
    `&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_probability_max,moon_phase` +
    `&timezone=auto&temperature_unit=celsius&wind_speed_unit=ms&forecast_days=7&models=${MODEL}`;
  const airUrl = `${AIR}?${coords}` +
    `&current=us_aqi,pm2_5,pm10,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone&timezone=auto`;
  const isUS = latitude >= 24 && latitude <= 50 && longitude >= -125 && longitude <= -66;
  const alertsUrl = isUS ? `${NWS}${latitude.toFixed(4)},${longitude.toFixed(4)}` : null;
  const needsReverse = !q && !name && !label;
  // ICON does not publish visibility or UV, so take those from Open-Meteo's
  // unrestricted best-match endpoint while keeping ICON for temperature.
  const extrasUrl = `${METEO}?${coords}&current=visibility&hourly=uv_index&daily=uv_index_max&timezone=auto&forecast_days=7`;

  const [weatherResult, extrasResult, airResult, alertResult, geoResult] = await Promise.allSettled([
    cachedFetch(weatherUrl),
    cachedFetch(extrasUrl),
    cachedFetch(airUrl),
    alertsUrl ? cachedFetch(alertsUrl) : Promise.resolve({ features: [] }),
    needsReverse ? reverseGeocode(latitude, longitude) : Promise.resolve(null),
  ]);

  if (weatherResult.status === "rejected") throw weatherResult.reason;

  const weather = weatherResult.value;
  const extras = extrasResult.status === "fulfilled" ? extrasResult.value : null;
  const air = airResult.status === "fulfilled" ? airResult.value : null;
  const alerts = alertResult.status === "fulfilled" ? alertResult.value : null;
  const geo = geoResult.status === "fulfilled" ? geoResult.value : null;

  const cur = weather.current || {};
  const daily = weather.daily || {};
  const hourly = weather.hourly || {};

  const startIndex = Math.max(0, hourly.time?.indexOf(cur.time) ?? 0);
  const hourlyList = (hourly.time || []).slice(startIndex, startIndex + 24).map((time, i) => {
    const offset = startIndex + i;
    const code = hourly.weather_code?.[offset] ?? null;
    return {
      time,
      temp: round(imperial ? toF(hourly.temperature_2m?.[offset]) : hourly.temperature_2m?.[offset]),
      precipProbability: hourly.precipitation_probability?.[offset] ?? null,
      uvIndex: extras?.hourly?.uv_index?.[offset] ?? hourly.uv_index?.[offset] ?? null,
      isDay: hourly.is_day?.[offset] === 1,
      code,
      label: wmoLabel(code),
    };
  });

  const dailyList = (daily.time || []).map((date, i) => {
    const code = daily.weather_code?.[i] ?? null;
    return {
      date,
      code,
      label: wmoLabel(code),
      tempMax: round(imperial ? toF(daily.temperature_2m_max?.[i]) : daily.temperature_2m_max?.[i]),
      tempMin: round(imperial ? toF(daily.temperature_2m_min?.[i]) : daily.temperature_2m_min?.[i]),
      precipProbability: daily.precipitation_probability_max?.[i] ?? null,
      uvIndex: extras?.daily?.uv_index_max?.[i] ?? daily.uv_index_max?.[i] ?? null,
      sunrise: daily.sunrise?.[i] || null,
      sunset: daily.sunset?.[i] || null,
      moonPhase: daily.moon_phase?.[i] ?? null,
    };
  });

  const code = cur.weather_code ?? daily.weather_code?.[0] ?? null;
  const condition = wmoLabel(code);
  const visibilityMetres = cur.visibility ?? extras?.current?.visibility ?? null;
  const aqiReading = air?.current || {};
  const category = aqiCategory(aqiReading.us_aqi);

  const convertTemp = (value) => (imperial ? round(toF(value)) : round(value));
  const convertWind = (value) => (imperial ? round(toMph(value)) : round(value));

  return {
    location: {
      name: resolved?.name || name || label || geo?.name || "Your location",
      state: resolved?.state || geo?.state || "",
      country: resolved?.country || country || geo?.country || "",
      lat: latitude,
      lon: longitude,
      timezone: weather.timezone || "auto",
      localTime: cur.time || null,
    },
    current: {
      temp: convertTemp(cur.temperature_2m),
      feelsLike: convertTemp(cur.apparent_temperature),
      tempMin: dailyList[0]?.tempMin ?? null,
      tempMax: dailyList[0]?.tempMax ?? null,
      humidity: cur.relative_humidity_2m ?? null,
      pressure: round(cur.pressure_msl),
      visibility: imperial
        ? round(toMi(visibilityMetres))
        : round(visibilityMetres === null ? null : visibilityMetres / 1000),
      windSpeed: convertWind(cur.wind_speed_10m),
      windGust: convertWind(cur.wind_gusts_10m),
      windDeg: cur.wind_direction_10m ?? null,
      windDirection: compass(cur.wind_direction_10m),
      clouds: cur.cloud_cover ?? null,
      uvIndex: hourlyList[0]?.uvIndex ?? dailyList[0]?.uvIndex ?? null,
      dewPoint: convertTemp(cur.dew_point_2m),
      precipitation: cur.precipitation ?? 0,
      sunrise: dailyList[0]?.sunrise || null,
      sunset: dailyList[0]?.sunset || null,
      isDay: cur.is_day === 1,
      condition,
      description: condition.toLowerCase(),
      code,
      updatedAt: cur.time || null,
    },
    hourly: hourlyList,
    daily: dailyList,
    aqi: category ? {
      value: aqiReading.us_aqi,
      step: category.step,
      label: category.label,
      color: category.color,
      advice: category.advice,
      components: {
        pm2_5: aqiReading.pm2_5 ?? null,
        pm10: aqiReading.pm10 ?? null,
        o3: aqiReading.ozone ?? null,
        no2: aqiReading.nitrogen_dioxide ?? null,
        so2: aqiReading.sulphur_dioxide ?? null,
        co: aqiReading.carbon_monoxide ?? null,
      },
      source: "Open-Meteo / CAMS",
    } : null,
    alerts: (alerts?.features || []).map((feature) => ({
      event: feature.properties?.event || "Weather alert",
      severity: feature.properties?.severity || "Unknown",
      headline: feature.properties?.headline || "",
      description: feature.properties?.description || "",
      ends: feature.properties?.ends || null,
    })),
    units: {
      temp: imperial ? "F" : "C",
      wind: imperial ? "mph" : "m/s",
      distance: imperial ? "mi" : "km",
    },
    sources: {
      weather: "Open-Meteo (ICON model)",
      air: "Open-Meteo Air Quality (CAMS)",
      alerts: isUS ? "National Weather Service" : null,
    },
  };
}

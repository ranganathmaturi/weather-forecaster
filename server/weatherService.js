const OWM = "https://api.openweathermap.org";
const METEO = "https://api.open-meteo.com/v1/forecast";

const CACHE_TTL = 10 * 60 * 1000;
const cache = new Map();

async function cachedFetch(url) {
  const now = Date.now();
  const hit = cache.get(url);
  if (hit && now - hit.time < CACHE_TTL) return hit.data;

  const response = await fetch(url);
  if (!response.ok) {
    let message = `Upstream service returned ${response.status}`;
    try {
      const body = await response.json();
      if (body?.message) message = body.message;
    } catch {
      // Keep the generic message.
    }
    const error = new Error(message);
    error.status = response.status === 401 || response.status === 403 ? 500 : response.status;
    throw error;
  }

  const data = await response.json();
  cache.set(url, { time: now, data });
  return data;
}

const AQI_LEVELS = [
  null,
  { label: "Good", color: "#22c55e", advice: "Air quality is excellent — enjoy the outdoors." },
  { label: "Fair", color: "#eab308", advice: "Air quality is acceptable for most people." },
  { label: "Moderate", color: "#f97316", advice: "Sensitive groups should limit prolonged outdoor activity." },
  { label: "Poor", color: "#ef4444", advice: "Everyone should reduce prolonged outdoor exertion." },
  { label: "Very poor", color: "#a855f7", advice: "Avoid outdoor activity and use air filtration." },
  { label: "Hazardous", color: "#7f1d1d", advice: "Stay indoors and keep windows closed." },
];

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

const toF = (c) => (c === null || c === undefined ? c : c * 9 / 5 + 32);
const toMph = (ms) => (ms === null || ms === undefined ? ms : ms * 2.236936);
const toMi = (metres) => (metres === null || metres === undefined ? metres : metres / 1609.344);
const round = (n, digits = 1) =>
  typeof n === "number" && Number.isFinite(n) ? Number(n.toFixed(digits)) : null;

function dewPoint(tempC, humidity) {
  if (typeof tempC !== "number" || typeof humidity !== "number") return null;
  const a = 17.62;
  const b = 243.12;
  const gamma = Math.log(humidity / 100) + (a * tempC) / (b + tempC);
  return round((b * gamma) / (a - gamma));
}

function wmoLabel(code) {
  return WMO_CODES[code] || "Unknown conditions";
}

function compass(deg) {
  if (typeof deg !== "number") return "—";
  const points = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  return points[Math.round(deg / 45) % 8];
}

export async function findPlaces(query, apiKey) {
  const url = `${OWM}/geo/1.0/direct?q=${encodeURIComponent(query)}&limit=5&appid=${apiKey}`;
  const results = await cachedFetch(url);
  return results.map((place) => ({
    name: place.name,
    state: place.state || "",
    country: place.country || "",
    lat: place.lat,
    lon: place.lon,
    label: [place.name, place.state, place.country].filter(Boolean).join(", "),
  }));
}

export async function getWeather({ q, lat, lon, units, geocodeOnly }, apiKey) {
  const imperial = units === "imperial";

  if (geocodeOnly) {
    if (!q || q.trim().length < 2) return { places: [] };
    return { places: await findPlaces(q.trim(), apiKey) };
  }

  let latitude = Number(lat);
  let longitude = Number(lon);
  let resolved = null;

  if (q) {
    const places = await findPlaces(q.trim(), apiKey);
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
    const error = new Error("Valid coordinates (or a city name) are required.");
    error.status = 400;
    throw error;
  }

  const common = `lat=${latitude}&lon=${longitude}`;
  const currentUrl = `${OWM}/data/2.5/weather?${common}&appid=${apiKey}&units=metric&lang=en`;
  const forecastUrl = `${OWM}/data/2.5/forecast?${common}&appid=${apiKey}&units=metric&lang=en`;
  const airUrl = `${OWM}/data/2.5/air_pollution?${common}&appid=${apiKey}`;
  const meteoUrl = `${METEO}?latitude=${latitude}&longitude=${longitude}` +
    `&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,cloud_cover,wind_speed_10m,wind_direction_10m,uv_index` +
    `&hourly=temperature_2m,precipitation_probability,weather_code,uv_index,is_day` +
    `&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_probability_max,moon_phase` +
    `&timezone=auto&temperature_unit=celsius&wind_speed_unit=ms&forecast_days=7`;

  const [currentResult, forecastResult, airResult, meteoResult] = await Promise.allSettled([
    cachedFetch(currentUrl),
    cachedFetch(forecastUrl),
    cachedFetch(airUrl),
    cachedFetch(meteoUrl),
  ]);

  if (currentResult.status === "rejected") throw currentResult.reason;
  if (forecastResult.status === "rejected") throw forecastResult.reason;

  const owm = currentResult.value;
  const forecast = forecastResult.value;
  const meteo = meteoResult.status === "fulfilled" ? meteoResult.value : null;
  const air = airResult.status === "fulfilled" ? airResult.value : null;

  const tempC = owm.main?.temp ?? meteo?.current?.temperature_2m ?? null;
  const feelsC = owm.main?.feels_like ?? meteo?.current?.apparent_temperature ?? null;
  const humidity = owm.main?.humidity ?? meteo?.current?.relative_humidity_2m ?? null;
  const windMs = owm.wind?.speed ?? meteo?.current?.wind_speed_10m ?? null;
  const windDeg = owm.wind?.deg ?? meteo?.current?.wind_direction_10m ?? null;
  const clouds = owm.clouds?.all ?? meteo?.current?.cloud_cover ?? null;
  const condition = owm.weather?.[0]?.main || wmoLabel(meteo?.current?.weather_code);
  const description = owm.weather?.[0]?.description || condition;
  const icon = owm.weather?.[0]?.icon || null;
  const uvIndex = meteo?.current?.uv_index ?? meteo?.daily?.uv_index_max?.[0] ?? null;
  const isDay = meteo?.current?.is_day === 1;

  const startIndex = meteo?.hourly?.time?.indexOf(meteo?.current?.time) ?? -1;
  const hourly = meteo?.hourly
    ? meteo.hourly.time.slice(Math.max(0, startIndex), Math.max(0, startIndex) + 24).map((time, i) => {
        const offset = Math.max(0, startIndex) + i;
        return {
          time,
          temp: round(imperial ? toF(meteo.hourly.temperature_2m[offset]) : meteo.hourly.temperature_2m[offset]),
          precipProbability: meteo.hourly.precipitation_probability?.[offset] ?? null,
          uvIndex: meteo.hourly.uv_index?.[offset] ?? null,
          isDay: meteo.hourly.is_day?.[offset] === 1,
          code: meteo.hourly.weather_code?.[offset] ?? null,
          label: wmoLabel(meteo.hourly.weather_code?.[offset]),
        };
      })
    : [];

  const daily = meteo?.daily
    ? meteo.daily.time.map((date, i) => ({
        date,
        code: meteo.daily.weather_code?.[i] ?? null,
        label: wmoLabel(meteo.daily.weather_code?.[i]),
        tempMax: round(imperial ? toF(meteo.daily.temperature_2m_max[i]) : meteo.daily.temperature_2m_max[i]),
        tempMin: round(imperial ? toF(meteo.daily.temperature_2m_min[i]) : meteo.daily.temperature_2m_min[i]),
        precipProbability: meteo.daily.precipitation_probability_max?.[i] ?? null,
        uvIndex: meteo.daily.uv_index_max?.[i] ?? null,
        sunrise: meteo.daily.sunrise?.[i] || null,
        sunset: meteo.daily.sunset?.[i] || null,
        moonPhase: meteo.daily.moon_phase?.[i] ?? null,
      }))
    : [];

  const reading = air?.list?.[0];
  const aqiLevel = reading?.main?.aqi;
  const aqi = reading
    ? {
        value: aqiLevel,
        ...AQI_LEVELS[aqiLevel],
        components: reading.components || {},
      }
    : null;

  const convertTemp = (value) => (imperial ? round(toF(value)) : round(value));
  const convertWind = (value) => (imperial ? round(toMph(value)) : round(value));

  return {
    location: {
      name: resolved?.name || owm.name || meteo?.current?.name || "Your location",
      state: resolved?.state || "",
      country: resolved?.country || owm.sys?.country || "",
      lat: latitude,
      lon: longitude,
      timezone: meteo?.timezone || owm.timezone,
      localTime: meteo?.current?.time || null,
    },
    current: {
      temp: convertTemp(tempC),
      feelsLike: convertTemp(feelsC),
      tempMin: convertTemp(owm.main?.temp_min),
      tempMax: convertTemp(owm.main?.temp_max),
      humidity,
      pressure: owm.main?.pressure ?? null,
      seaLevel: owm.main?.sea_level ?? null,
      visibility: imperial ? round(toMi(owm.visibility)) : round((owm.visibility ?? 0) / 1000),
      windSpeed: convertWind(windMs),
      windGust: convertWind(owm.wind?.gust),
      windDeg,
      windDirection: compass(windDeg),
      clouds,
      uvIndex: round(uvIndex, 1),
      dewPoint: convertTemp(dewPoint(tempC, humidity)),
      precipitation: owm.rain?.["1h"] ?? meteo?.current?.precipitation ?? 0,
      sunrise: daily[0]?.sunrise || (owm.sys?.sunrise ? new Date(owm.sys.sunrise * 1000).toISOString() : null),
      sunset: daily[0]?.sunset || (owm.sys?.sunset ? new Date(owm.sys.sunset * 1000).toISOString() : null),
      isDay,
      condition,
      description,
      icon,
      updatedAt: meteo?.current?.time || (owm.dt ? new Date(owm.dt * 1000).toISOString() : null),
    },
    hourly,
    daily,
    aqi,
    units: {
      temp: imperial ? "F" : "C",
      wind: imperial ? "mph" : "m/s",
      distance: imperial ? "mi" : "km",
    },
    forecastSummary: forecast?.list?.slice(0, 4).map((item) => ({
      time: item.dt_txt,
      temp: convertTemp(item.main?.temp),
      label: item.weather?.[0]?.description || "",
    })) || [],
  };
}

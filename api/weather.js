import { handleWeather } from "../server/weatherHandler.js";

// Vercel serverless function: the OpenWeatherMap key never reaches the browser.
export default async function handler(req, res) {
  await handleWeather(req, res);
}

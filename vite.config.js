import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { handleWeather } from './server/weatherHandler.js'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const apiKey = env.OPENWEATHER_API_KEY

  return {
    plugins: [
      react(),
      {
        name: 'local-weather-api',
        configureServer(server) {
          server.middlewares.use('/api/weather', (req, res) => {
            handleWeather(req, res, apiKey)
          })
        },
      },
    ],
  }
})

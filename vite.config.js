import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { handleWeather } from './server/weatherHandler.js'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    {
      // Same /api/weather endpoint as production, served locally by Vite.
      name: 'local-weather-api',
      configureServer(server) {
        server.middlewares.use('/api/weather', (req, res) => {
          handleWeather(req, res)
        })
      },
    },
  ],
})

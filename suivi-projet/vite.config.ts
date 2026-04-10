import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      // Proxy pour contourner les problèmes CORS en développement
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true,
        // Retire le '/api' du path avant d'envoyer au backend
        rewrite: (path) => path.replace(/^\/api/, '/api'),
      },
    },
  },
})

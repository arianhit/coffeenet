import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { manageLocalApi } from './scripts/local-api.mjs'

const localApi: Plugin = {
  name: 'coffeenet-local-api',
  async configureServer(server) {
    // SSR pre-rendering also creates a Vite server; it must never start the real API.
    if (server.config.server.middlewareMode) return
    const stop = await manageLocalApi(server.config.root, server.config.logger)
    server.httpServer?.once('close', stop)
  },
}

// The painting app has its own HTML entry in public/. Keep its browser routes
// out of Vite's default fallback to CoffeeNet's React entry.
const paintingPages: Plugin = {
  name: 'painting-pages',
  configureServer(server) {
    server.middlewares.use((incoming, _response, next) => {
      const request = incoming as typeof incoming & { url?: string; headers: { accept?: string } }
      const url = new URL(request.url || '/', 'http://localhost')
      const isPaintingPage = url.pathname === '/painting' || url.pathname.startsWith('/painting/')
      const lastSegment = url.pathname.split('/').pop() || ''
      if (isPaintingPage && !lastSegment.includes('.') && request.headers.accept?.includes('text/html')) {
        request.url = '/painting/index.html' + url.search
      }
      next()
    })
  },
}

export default defineConfig({
  plugins: [localApi, paintingPages, react(), tailwindcss()],
  server: { proxy: { '/api': 'http://localhost:5080' } },
})

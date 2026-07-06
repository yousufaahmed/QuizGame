import react from '@vitejs/plugin-react'
import path from 'path'
import { defineConfig } from 'vite'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],

  resolve: {
    alias: {
      // Allows `import Foo from '@/components/Foo'` anywhere in src/
      '@': path.resolve(__dirname, './src'),
    },
  },

  server: {
    host: '0.0.0.0',
    port: 5173,
    // Polling is required on Windows/Docker — inotify doesn't fire for bind-mounted files
    watch: {
      usePolling: true,
      interval: 300,
    },
    proxy: {
      // REST API calls
      '/api': {
        target: process.env.VITE_API_URL ?? 'http://localhost:8000',
        changeOrigin: true,
      },
      // socket.io WebSocket upgrade
      '/socket.io': {
        target: process.env.VITE_WS_URL ?? 'http://localhost:8000',
        changeOrigin: true,
        ws: true,
      },
    },
  },
})

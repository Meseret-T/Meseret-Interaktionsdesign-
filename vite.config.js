import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { tanstackRouter } from '@tanstack/router-plugin/vite'

export default defineConfig({
  base: process.env.VERCEL ? '/' : '/admin/',
  server: { proxy: { '/api': 'http://127.0.0.1:4174' } },
  plugins: [
    tanstackRouter({ target: 'react', disableTypes: true, generatedRouteTree: './src/routeTree.gen.js' }),
    react(),
  ],
})

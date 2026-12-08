import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/react/') || id.includes('node_modules/react-dom/')) {
            return 'vendor-react'
          }
          if (id.includes('/src/data/coffeesCore.ts')) {
            return 'data-coffees-core'
          }
          if (id.includes('/src/data/coffeesExpansion.ts')) {
            return 'data-coffees-expansion'
          }
          if (id.includes('/src/data/exhibitExtras.ts')) {
            return 'data-extras'
          }
          if (id.includes('/src/data/atlas.ts')) {
            return 'data-atlas'
          }
          if (id.includes('/src/components/BrewAnimation.tsx')) {
            return 'feature-brew-animation'
          }
          if (id.includes('/src/utils/exportCard.ts')) {
            return 'feature-export-card'
          }
          return undefined
        },
      },
    },
  },
  server: {
    host: '0.0.0.0',
    port: 5173,
    strictPort: true,
  },
  preview: {
    host: '0.0.0.0',
    port: 4173,
  },
})

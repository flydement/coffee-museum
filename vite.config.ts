import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    // Keep the first paint small: the entry only needs React + the 61 core exhibits, while the
    // 93 expansion exhibits, editorial extras and Atlas data stay behind dynamic imports.
    target: 'es2022',
    cssCodeSplit: true,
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
          // BrewAnimation / exportCard are only reachable from lazy halls, so letting the bundler
          // place them naturally avoids the duplicated React core that a forced manual chunk caused.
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

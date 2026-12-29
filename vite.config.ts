import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

/** Injects the hashed build files into dist/sw.js so every hall works offline after one visit. */
function precacheManifest(): Plugin {
  return {
    name: 'precache-manifest',
    apply: 'build',
    writeBundle(options, bundle) {
      const outDir = options.dir ?? 'dist'
      const files = Object.keys(bundle)
        .filter((file) => file === 'index.html' || file.startsWith('assets/'))
        .sort()
      const swPath = join(outDir, 'sw.js')
      const source = readFileSync(swPath, 'utf8')
      const hash = createHash('sha256').update(source)
      for (const file of files) hash.update(file).update(readFileSync(join(outDir, file)))
      const output = source
        .replace('__BUILD_ID__', hash.digest('hex').slice(0, 12))
        .replace('/* __BUILD_ASSETS__ */', files.map((file) => JSON.stringify(`./${file}`)).join(', '))
      if (output.includes('__BUILD_')) throw new Error('sw.js precache placeholders are missing')
      writeFileSync(swPath, output)
    },
  }
}

export default defineConfig({
  base: './',
  plugins: [react(), precacheManifest()],
  build: {
    // Keep the first paint small: the entry only needs React + the 61 core exhibits, while the
    // expansion exhibits, editorial extras and Atlas data stay behind dynamic imports.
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
          if (id.includes('/src/data/coffeesExpansion.ts') || id.includes('/src/data/newArrivals.ts')) {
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

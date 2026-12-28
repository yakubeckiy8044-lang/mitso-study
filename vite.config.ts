import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { generatePages } from './search-pages'

const githubPages = process.env.GITHUB_ACTIONS === 'true'

export default defineConfig({
  base: githubPages ? './' : '/',
  plugins: [
    react(),
    {
      name: 'study-pages',
      apply: 'build',
      writeBundle(options) {
        if (!githubPages && options.dir) generatePages(options.dir)
      },
    },
  ],
  build: { chunkSizeWarningLimit: 1200 },
})

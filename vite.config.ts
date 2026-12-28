import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

/** Fetch the headline font along with the script, so the name doesn't appear in one typeface and change to another. */
const preloadFont = (): Plugin => ({
  name: 'preload-font',
  transformIndexHtml: {
    order: 'post',
    handler(_html, { bundle }) {
      const font = Object.keys(bundle ?? {}).find((f) => /archivo-latin-wdth.*\.woff2$/.test(f))
      return font ? [{ tag: 'link', attrs: { rel: 'preload', as: 'font', type: 'font/woff2', crossorigin: true, href: `/${font}` }, injectTo: 'head' }] : []
    },
  },
})

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), preloadFont()],
})

import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/dg': {
        target: 'https://www.data.gouv.fr',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/dg/, ''),

        followRedirects: true,
      },
    },
  },
})

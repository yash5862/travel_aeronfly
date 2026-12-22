import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import adonisjs from '@adonisjs/vite/client'
import inertia from '@adonisjs/inertia/vite'

const projectRoot = import.meta.dirname

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    inertia({ ssr: { enabled: false, entrypoint: 'inertia/ssr.tsx' } }),
    adonisjs({
      entrypoints: ['inertia/app.tsx'],
      reload: ['resources/views/**/*.edge'],
    }),
  ],

  resolve: {
    alias: {
      '~/': `${import.meta.dirname}/inertia/`,
    },
  },

  server: {
    host: process.env.VITE_DEV_HOST ?? '127.0.0.1',
    fs: {
      strict: true,
      allow: [projectRoot],
      deny: ['.env', '.env.*', '**/.git/**'],
    },
    watch: {
      ignored: ['**/storage/**', '**/tmp/**', '**/.env*', '**/.git/**'],
    },
  },
})

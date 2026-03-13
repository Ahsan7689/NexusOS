import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { '@': '/src' }
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'react-core':   ['react', 'react-dom', 'react-router-dom'],
          'supabase':     ['@supabase/supabase-js'],
          'charts':       ['recharts'],
          'animations':   ['framer-motion', 'gsap', 'lenis'],
          'pdf':          ['jspdf', 'jspdf-autotable'],
          'ui':           ['@fortawesome/react-fontawesome', '@fortawesome/free-solid-svg-icons', 'react-hot-toast'],
          'state':        ['zustand'],
          'utils':        ['date-fns'],
        }
      }
    },
    chunkSizeWarningLimit: 600,
  }
})

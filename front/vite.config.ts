import { tanstackRouter } from '@tanstack/router-plugin/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite-plus';

// The API is served from the same origin in development so Better Auth's cookies need no CORS.
const apiServer = process.env['API_SERVER'] ?? 'http://localhost:3000';

export default defineConfig({
  plugins: [tanstackRouter({ target: 'react', autoCodeSplitting: true }), react()],
  server: {
    proxy: {
      '/api': apiServer,
      '/graphql': apiServer,
    },
  },
});

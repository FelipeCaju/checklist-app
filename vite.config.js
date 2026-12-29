import base44 from "@base44/vite-plugin"
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { fileURLToPath } from 'node:url'

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  define: {
    __APP_COMMIT_SHA__: JSON.stringify(process.env.APP_COMMIT_SHA || ''),
  },
  build: {
    target: 'esnext',
  },
  resolve: mode === 'local-test' ? { alias: [
    { find: '@/api/base44Client', replacement: fileURLToPath(new URL('./src/local-test/client.js', import.meta.url)) },
    { find: '@/lib/AuthContext', replacement: fileURLToPath(new URL('./src/local-test/AuthContext.jsx', import.meta.url)) },
    { find: '@/hooks/useCurrentUser', replacement: fileURLToPath(new URL('./src/local-test/useCurrentUser.js', import.meta.url)) },
    { find: '@/pages/Login', replacement: fileURLToPath(new URL('./src/local-test/Login.jsx', import.meta.url)) },
    { find: '@', replacement: fileURLToPath(new URL('./src', import.meta.url)) },
  ] } : undefined,
  plugins: [
    mode !== 'local-test' && base44({
      // Support for legacy code that imports the base44 SDK with @/integrations, @/entities, etc.
      // can be removed if the code has been updated to use the new SDK imports from @base44/sdk
      legacySDKImports: process.env.BASE44_LEGACY_SDK_IMPORTS === 'true',
      hmrNotifier: true,
      navigationNotifier: true,
      analyticsTracker: true,
      visualEditAgent: true
    }),
    react(),
    mode === 'local-test' && { name: 'local-test-entry', transformIndexHtml(html) {
      return html.replace('<head>', `<head><meta http-equiv="Content-Security-Policy" content="default-src 'self'; connect-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; font-src 'self' data:; object-src 'none'; form-action 'self'">`)
        .replace(/<script>\s*\(function \(\) \{[\s\S]*?<\/script>/, '')
        .replace('/src/main.jsx', '/src/local-test/main.jsx');
    } },
  ]
}));

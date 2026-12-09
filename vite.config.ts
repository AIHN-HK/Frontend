import { fileURLToPath, URL } from 'node:url';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { server } from './tooling/server.ts';
import { deploymentHeaders, pagesHeaders } from './tooling/deployment.ts';

export default defineConfig(({ command, mode }) => {
  const isDeploy = command === 'build' && (mode === 'deploy' || process.env.CF_PAGES === '1');
  return {
    define: isDeploy
      ? { 'import.meta.env.VITE_DISABLE_PREVIEW': JSON.stringify('true') }
      : undefined,
    plugins: [
      react(),
      isDeploy ? pagesHeaders(deploymentHeaders(loadEnv(mode, process.cwd()))) : null,
    ],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  server: {
    host: server.host,
    port: server.devPort,
    strictPort: true,
    fs: { deny: ['.env', '.env.*', '**/.git/**', '**/legacy/**', '**/design-reference/**', '**/.superpowers/**'] },
  },
  preview: { host: server.host, port: server.previewPort, strictPort: true },
  build: {
    manifest: true,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/react-dom') || id.includes('node_modules/react/') || id.includes('node_modules/react-router')) {
            return 'vendor-react';
          }
          if (id.includes('node_modules/@tanstack')) {
            return 'vendor-query';
          }
          if (id.includes('node_modules/antd') || id.includes('node_modules/@ant-design') || id.includes('node_modules/@rc-component')) {
            return 'vendor-antd';
          }
        },
      },
    },
  },
  };
});

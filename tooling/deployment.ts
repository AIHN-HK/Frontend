import type { Plugin } from 'vite';
import { readEnvironment } from '../src/shared/config/env';

export function deploymentHeaders(values: Record<string, string | undefined>): string {
  if (!values.VITE_API_ORIGIN) throw new Error('Deployment requires VITE_API_ORIGIN.');
  const { apiOrigin, socketOrigin } = readEnvironment(values);
  for (const origin of [apiOrigin, socketOrigin]) {
    const url = new URL(origin);
    const host = url.hostname.replace(/\.$/, '');
    if (url.protocol !== 'https:' || !host.includes('.') || host.endsWith('.localhost') ||
      /^127(?:\.\d{1,3}){3}$/.test(host) || host === '0.0.0.0') {
      throw new Error('Deployment requires HTTPS API and Socket.IO origins reachable by browsers.');
    }
  }

  const connections = [...new Set([apiOrigin, socketOrigin, socketOrigin.replace(/^https:/, 'wss:')])];
  const csp = [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "frame-ancestors 'none'",
    "form-action 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data:",
    `connect-src 'self' ${connections.join(' ')}`,
  ].join('; ');
  return [
    '/*',
    `  Content-Security-Policy: ${csp}`,
    '  X-Frame-Options: DENY',
    '  X-Content-Type-Options: nosniff',
    '  Referrer-Policy: strict-origin-when-cross-origin',
    '',
  ].join('\n');
}

export function pagesHeaders(headers: string): Plugin {
  return {
    name: 'aihn-pages-headers',
    apply: 'build',
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: '_headers', source: headers });
    },
  };
}

import { expect, it } from 'vitest';
import { deploymentHeaders } from '../../tooling/deployment';
import { formatVietnamDateTime } from '@/shared/format/vietnam-time';

it('requires HTTPS origins for deployed bundles and permits the configured transports', () => {
  for (const value of [undefined, 'http://api.example.test', 'https://localhost', 'https://127.0.0.1']) {
    expect(() => deploymentHeaders({ VITE_API_ORIGIN: value })).toThrow();
  }
  expect(() => deploymentHeaders({
    VITE_API_ORIGIN: 'https://api.example.test',
    VITE_SOCKET_ORIGIN: 'http://socket.example.test',
  })).toThrow();
  expect(deploymentHeaders({
    VITE_API_ORIGIN: 'https://api.example.test',
    VITE_SOCKET_ORIGIN: 'https://socket.example.test',
  })).toContain("connect-src 'self' https://api.example.test https://socket.example.test wss://socket.example.test");
  expect(deploymentHeaders({ VITE_API_ORIGIN: 'https://api.example.test/' }))
    .toContain("connect-src 'self' https://api.example.test wss://api.example.test");
  expect(deploymentHeaders({ VITE_API_ORIGIN: 'https://current-tunnel.trycloudflare.com' }))
    .toContain("connect-src 'self' https://current-tunnel.trycloudflare.com wss://current-tunnel.trycloudflare.com");
});

it('shows the Vietnamese date across midnight and preserves legacy dates', () => {
  expect(formatVietnamDateTime('2026-11-04T17:30:00.000Z')).toBe('5/11/2026, 00:30');
  expect(formatVietnamDateTime('04/11/2026')).toBe('04/11/2026');
});

import { expect, it } from 'vitest';
import { postLoginPath, withAuthReturn } from '@/modules/auth/model/post-login-path';

const user = { id: 71, role: 'USER' as const, fullname: 'Fixture' };

it('preserves protected student return paths across signup OTP and login without opening external destinations', () => {
  for (const target of ['/careers/11-1011.00', '/assessment', '/advisor?prompt=hello']) {
    const signup = withAuthReturn('/signup', `?returnTo=${encodeURIComponent(target)}`);
    const otp = withAuthReturn('/otp-verify', new URL(signup, 'https://aihn.invalid').search);
    const login = withAuthReturn('/login', new URL(otp, 'https://aihn.invalid').search);
    expect(postLoginPath(user, new URL(login, 'https://aihn.invalid').searchParams.get('returnTo'))).toBe(target);
  }
  for (const unsafe of ['//attacker.test', 'https://attacker.test', '/\\attacker.test', '/admin', '/dashboard', '/roadmap', '/assessment/claim', '/assessment/guest-result', '/assessment/not-a-route']) {
    expect(postLoginPath(user, unsafe)).toBe('/advisor');
  }
});

it('keeps existing auth URLs unchanged without a return intent and drops excessively long intents', () => {
  expect(withAuthReturn('/login', '')).toBe('/login');
  expect(withAuthReturn('/login', `?returnTo=${'a'.repeat(2049)}`)).toBe('/login');
});

it('returns to the latest Holland result or advisor after login', () => {
  expect(postLoginPath(user, '/assessment/results')).toBe('/assessment/results');
  expect(postLoginPath(user, '/advisor?prompt=hello')).toBe('/advisor?prompt=hello');
});

it('returns an admin to the knowledge page they asked for, and never sends a student there', () => {
  const admin = { ...user, role: 'ADMIN' as const };
  for (const target of ['/admin/knowledge', '/admin/knowledge/new', '/admin/knowledge/65f0c1']) {
    expect(postLoginPath(admin, target)).toBe(target);
    expect(postLoginPath(user, target)).toBe('/advisor');
  }
  expect(postLoginPath(admin, '/admin/knowledge/a/b')).toBe('/admin');
});

// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { signJWT, verifyJWT } from '@/lib/auth/jose';

describe('JWT helpers (jose)', () => {
  const originalSecret = process.env.JWT_SECRET;

  beforeEach(() => {
    process.env.JWT_SECRET = 'vitest-jwt-secret-key-for-unit-tests';
  });

  afterEach(() => {
    if (originalSecret === undefined) {
      delete process.env.JWT_SECRET;
    } else {
      process.env.JWT_SECRET = originalSecret;
    }
  });

  it('signs and verifies a JWT payload roundtrip', async () => {
    const token = await signJWT({ id: 'PO12345', phone: '01711112222', role: 'POSTER' }, '15m');
    expect(typeof token).toBe('string');

    const payload = await verifyJWT(token);
    expect(payload).not.toBeNull();
    expect(payload?.id).toBe('PO12345');
    expect(payload?.phone).toBe('01711112222');
    expect(payload?.role).toBe('POSTER');
  });

  it('returns null when verifying an invalid token', async () => {
    const payload = await verifyJWT('invalid.token.value');
    expect(payload).toBeNull();
  });

  it('uses dev fallback secret when JWT_SECRET is missing during signing', async () => {
    delete process.env.JWT_SECRET;
    const token = await signJWT({ id: 'PO12345' }, '15m');
    expect(typeof token).toBe('string');

    const payload = await verifyJWT(token);
    expect(payload).not.toBeNull();
    expect(payload?.id).toBe('PO12345');
  });
});

// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { generateSecureOtp, hashOtp, verifyOtpHash } from '@/lib/email/otp';

describe('Email OTP utilities', () => {
  it('generates a 6-digit numeric OTP in range 100000-999999', () => {
    for (let i = 0; i < 20; i++) {
      const otp = generateSecureOtp();
      expect(otp).toMatch(/^\d{6}$/);
      const num = Number(otp);
      expect(num).toBeGreaterThanOrEqual(100000);
      expect(num).toBeLessThanOrEqual(999999);
    }
  });

  it('hashes an OTP and verifies matching vs non-matching codes', async () => {
    const rawOtp = generateSecureOtp();
    const hashed = await hashOtp(rawOtp);

    expect(hashed).not.toBe(rawOtp);
    await expect(verifyOtpHash(rawOtp, hashed)).resolves.toBe(true);
    await expect(verifyOtpHash('000000', hashed)).resolves.toBe(rawOtp === '000000');
    await expect(verifyOtpHash('999999', hashed)).resolves.toBe(rawOtp === '999999');
  });
});

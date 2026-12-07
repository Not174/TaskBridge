import { describe, expect, it } from 'vitest';
import {
  emailStepSchema,
  otpStepSchema,
  registrationStepSchema,
  sendOtpRequestSchema,
  signupRequestSchema,
  verifyOtpRequestSchema,
} from '@/lib/validators/signup';

describe('Signup Zod validators', () => {
  it('validates emailStepSchema for valid and invalid inputs', () => {
    expect(emailStepSchema.safeParse({ email: 'user@example.com', role: 'POSTER' }).success).toBe(true);
    expect(emailStepSchema.safeParse({ email: 'not-an-email', role: 'POSTER' }).success).toBe(false);
    expect(emailStepSchema.safeParse({ email: 'user@example.com', role: 'ADMIN' }).success).toBe(false);
  });

  it('validates otpStepSchema requires 6 numeric digits', () => {
    expect(otpStepSchema.safeParse({ otpCode: '123456' }).success).toBe(true);
    expect(otpStepSchema.safeParse({ otpCode: '12345' }).success).toBe(false);
    expect(otpStepSchema.safeParse({ otpCode: '12ab56' }).success).toBe(false);
  });

  it('validates registrationStepSchema for Bangladeshi phone, password rules, and confirmation', () => {
    const valid = registrationStepSchema.safeParse({
      phone: '01712345678',
      password: 'Password1',
      confirmPassword: 'Password1',
    });
    expect(valid.success).toBe(true);

    expect(
      registrationStepSchema.safeParse({
        phone: '01212345678',
        password: 'Password1',
        confirmPassword: 'Password1',
      }).success
    ).toBe(false);

    expect(
      registrationStepSchema.safeParse({
        phone: '01712345678',
        password: 'password1',
        confirmPassword: 'password1',
      }).success
    ).toBe(false);

    expect(
      registrationStepSchema.safeParse({
        phone: '01712345678',
        password: 'Password',
        confirmPassword: 'Password',
      }).success
    ).toBe(false);

    expect(
      registrationStepSchema.safeParse({
        phone: '01712345678',
        password: 'Short1',
        confirmPassword: 'Short1',
      }).success
    ).toBe(false);

    const mismatch = registrationStepSchema.safeParse({
      phone: '01712345678',
      password: 'Password1',
      confirmPassword: 'Password2',
    });
    expect(mismatch.success).toBe(false);
  });

  it('validates server-side OTP and signup request schemas', () => {
    expect(sendOtpRequestSchema.safeParse({ email: 'a@b.com', role: 'SEEKER' }).success).toBe(true);
    expect(verifyOtpRequestSchema.safeParse({ email: 'a@b.com', otpCode: '654321' }).success).toBe(true);
    expect(
      signupRequestSchema.safeParse({
        tempToken: 'signed-jwt-token',
        phone: '01911223344',
        password: 'Password1',
        confirmPassword: 'Password1',
      }).success
    ).toBe(true);
    expect(
      signupRequestSchema.safeParse({
        tempToken: '',
        phone: '01911223344',
        password: 'Password1',
        confirmPassword: 'Password1',
      }).success
    ).toBe(false);
  });
});

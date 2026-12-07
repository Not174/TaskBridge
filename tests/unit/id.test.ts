// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { generateTaskId, generateUserUniqueId } from '@/lib/auth/id';

describe('ID generators', () => {
  it('generates deterministic user IDs with role-specific prefixes', () => {
    const poster1 = generateUserUniqueId('01711112222', 'POSTER');
    const poster2 = generateUserUniqueId('01711112222', 'POSTER');
    const seeker = generateUserUniqueId('01711112222', 'SEEKER');
    const admin = generateUserUniqueId('01711112222', 'ADMIN');

    expect(poster1).toBe(poster2);
    expect(poster1).toMatch(/^PO[A-Z0-9]{5}$/);
    expect(seeker).toMatch(/^SE[A-Z0-9]{5}$/);
    expect(admin).toMatch(/^AD[A-Z0-9]{5}$/);
  });

  it('produces distinct user IDs for different phone numbers', () => {
    const idA = generateUserUniqueId('01711112222', 'POSTER');
    const idB = generateUserUniqueId('01811112222', 'POSTER');

    expect(idA).not.toBe(idB);
  });

  it('generates task IDs matching TXXXXX format', () => {
    const taskId = generateTaskId();
    expect(taskId).toMatch(/^T[A-Z0-9]{5}$/);
  });
});

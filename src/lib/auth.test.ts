import { describe, expect, it } from 'vitest';
import { generateSalt, hashPasscode, verifyPasscode } from './auth';

describe('Admin Passcode Auth Security', () => {
  it('generates unique 32-char hex salts and hashes with PBKDF2-SHA256', async () => {
    const saltA = generateSalt();
    const saltB = generateSalt();
    expect(saltA).toHaveLength(32);
    expect(saltA).not.toBe(saltB);

    const hashA = await hashPasscode('kart2026', saltA);
    const hashB = await hashPasscode('kart2026', saltB);
    expect(hashA).toHaveLength(64);
    expect(hashA).not.toBe(hashB);
    expect(hashA).not.toContain('kart2026');
  });

  it('verifies correct passcode and rejects wrong passcodes', async () => {
    const salt = generateSalt();
    const hash = await hashPasscode('super-secret-pin', salt);

    expect(await verifyPasscode('super-secret-pin', salt, hash)).toBe(true);
    expect(await verifyPasscode('wrong-pin', salt, hash)).toBe(false);
    expect(await verifyPasscode('', salt, hash)).toBe(false);
  });
});

const ITERATIONS = 100_000;

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function hexToBytes(hex: string): Uint8Array {
  const clean = hex.trim();
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

export function generateSalt(byteLength = 16): string {
  const bytes = new Uint8Array(byteLength);
  globalThis.crypto.getRandomValues(bytes);
  return toHex(bytes);
}

/**
 * Derives a salted PBKDF2-HMAC-SHA256 hash of the Admin passcode.
 * Never stores plaintext passcodes.
 */
export async function hashPasscode(passcode: string, saltHex: string): Promise<string> {
  const subtle = globalThis.crypto?.subtle;
  const enc = new TextEncoder();

  if (!subtle) {
    throw new Error('Web Crypto SubtleCrypto is required for passcode hashing.');
  }

  const keyMaterial = await subtle.importKey(
    'raw',
    enc.encode(passcode),
    { name: 'PBKDF2' },
    false,
    ['deriveBits'],
  );

  const saltBytes = hexToBytes(saltHex);
  const derived = await subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltBytes.buffer as ArrayBuffer,
      iterations: ITERATIONS,
      hash: 'SHA-256',
    },
    keyMaterial,
    256,
  );

  return toHex(new Uint8Array(derived));
}

export async function verifyPasscode(
  passcode: string,
  saltHex: string,
  expectedHash: string,
): Promise<boolean> {
  const actual = await hashPasscode(passcode, saltHex);
  if (actual.length !== expectedHash.length) return false;
  let diff = 0;
  for (let i = 0; i < actual.length; i++) {
    diff |= actual.charCodeAt(i) ^ expectedHash.charCodeAt(i);
  }
  return diff === 0;
}

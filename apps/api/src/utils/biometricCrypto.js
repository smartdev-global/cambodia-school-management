import crypto from 'node:crypto';

let warnedDevFallback = false;

function getEncryptionKey() {
  const secret = process.env.BIOMETRIC_ENCRYPTION_KEY || process.env.JWT_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('BIOMETRIC_ENCRYPTION_KEY or JWT_SECRET must be set in production');
    }
    if (!warnedDevFallback) {
      warnedDevFallback = true;
      console.warn('[biometricCrypto] Using dev-only fallback key; set BIOMETRIC_ENCRYPTION_KEY in .env');
    }
    return crypto.createHash('sha256').update('dev-only-biometric-fallback-key-change-in-production').digest();
  }
  return crypto.createHash('sha256').update(String(secret)).digest(); // 32 bytes for AES-256
}

/**
 * Encrypt a 128-dimension numeric face descriptor using AES-256-GCM.
 * Returns "ivHex:authTagHex:cipherHex".
 */
export function encryptDescriptor(vector = []) {
  if (!Array.isArray(vector) || vector.length !== 128) {
    throw new Error('Face descriptor must be a 128-number array');
  }
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const plaintext = JSON.stringify(vector.map((n) => Number(n)));
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`;
}

/**
 * Decrypt an AES-256-GCM encrypted descriptor back into a 128-number array.
 */
export function decryptDescriptor(payload = '') {
  const [ivHex, tagHex, dataHex] = String(payload || '').split(':');
  if (!ivHex || !tagHex || !dataHex) {
    throw new Error('Invalid encrypted biometric payload');
  }
  const key = getEncryptionKey();
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(ivHex, 'hex'));
  decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(dataHex, 'hex')),
    decipher.final(),
  ]);
  const arr = JSON.parse(decrypted.toString('utf8'));
  if (!Array.isArray(arr) || arr.length !== 128) {
    throw new Error('Corrupted face descriptor length');
  }
  return arr;
}

/**
 * Standard Euclidean distance between two 128-d face embeddings.
 * Typical threshold: <= 0.48 matches reliably with low false positives.
 */
export function euclideanDistance(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return Infinity;
  let sum = 0;
  for (let i = 0; i < a.length; i += 1) {
    const diff = Number(a[i]) - Number(b[i]);
    sum += diff * diff;
  }
  return Math.sqrt(sum);
}

/**
 * Average multiple 128-d descriptors captured during enrollment for stronger accuracy.
 */
export function averageDescriptors(vectors = []) {
  const valid = vectors.filter((v) => Array.isArray(v) && v.length === 128);
  if (valid.length === 0) throw new Error('At least one valid 128-d face descriptor is required');
  const out = new Array(128).fill(0);
  for (const v of valid) {
    for (let i = 0; i < 128; i += 1) out[i] += Number(v[i]) || 0;
  }
  return out.map((x) => x / valid.length);
}

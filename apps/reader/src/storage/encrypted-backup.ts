// Version 1: magic (8 bytes), random salt (16), random nonce (12), AES-GCM ciphertext + tag (16).
// PBKDF2-SHA256 (600,000 iterations) derives the AES-256 key from the user's password.
const MAGIC = new TextEncoder().encode('WKRBK001');
const HEADER_BYTES = 36;
const TAG_BYTES = 16;
const ITERATIONS = 600_000;
export const MAX_ENCRYPTED_BACKUP_BYTES = 64 * 1024 * 1024;

function subtle(): SubtleCrypto {
  if (!globalThis.crypto?.subtle) throw new Error('Encrypted backup requires secure local cryptography on this device.');
  return globalThis.crypto.subtle;
}

async function derive(password: string, salt: Uint8Array<ArrayBuffer>): Promise<CryptoKey> {
  if (!password || password.length > 1024) throw new Error('Enter a backup password of 1 to 1024 characters.');
  const bytes = new TextEncoder().encode(password);
  try {
    const material = await subtle().importKey('raw', bytes, 'PBKDF2', false, ['deriveKey']);
    return await subtle().deriveKey({ name: 'PBKDF2', salt, iterations: ITERATIONS, hash: 'SHA-256' }, material,
      { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  } finally { bytes.fill(0); }
}

export async function isEncryptedBackup(blob: Blob): Promise<boolean> {
  const prefix = new Uint8Array(await blob.slice(0, MAGIC.length).arrayBuffer());
  return prefix.length === MAGIC.length && MAGIC.every((byte, i) => prefix[i] === byte);
}

export async function encryptBackup(zip: Blob, password: string): Promise<Blob> {
  if (password.length < 12) throw new Error('Choose a backup password with at least 12 characters.');
  if (zip.size === 0 || zip.size > MAX_ENCRYPTED_BACKUP_BYTES) throw new Error('Encrypted backups are limited to 64 MiB in this version.');
  const header = new Uint8Array(HEADER_BYTES);
  header.set(MAGIC);
  crypto.getRandomValues(header.subarray(8, 24));
  crypto.getRandomValues(header.subarray(24, 36));
  const key = await derive(password, header.slice(8, 24));
  const plain = new Uint8Array(await zip.arrayBuffer());
  try {
    const encrypted = await subtle().encrypt({ name: 'AES-GCM', iv: header.slice(24), additionalData: header, tagLength: 128 }, key, plain);
    return new Blob([header, encrypted], { type: 'application/octet-stream' });
  } finally { plain.fill(0); }
}

export async function decryptBackup(blob: Blob, password: string): Promise<Blob> {
  if (blob.size <= HEADER_BYTES + TAG_BYTES || blob.size > MAX_ENCRYPTED_BACKUP_BYTES + HEADER_BYTES + TAG_BYTES || !(await isEncryptedBackup(blob))) {
    throw new Error('Invalid or unsupported encrypted backup.');
  }
  const header = new Uint8Array(await blob.slice(0, HEADER_BYTES).arrayBuffer());
  const key = await derive(password, header.slice(8, 24));
  const encrypted = await blob.slice(HEADER_BYTES).arrayBuffer();
  try {
    const decrypted = await subtle().decrypt({ name: 'AES-GCM', iv: header.slice(24), additionalData: header, tagLength: 128 }, key, encrypted);
    return new Blob([decrypted], { type: 'application/zip' });
  } catch { throw new Error('Incorrect password or damaged encrypted backup.'); }
}

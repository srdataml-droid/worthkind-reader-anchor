import test from 'node:test';
import assert from 'node:assert/strict';
import { encryptBackup, decryptBackup, isEncryptedBackup, MAX_ENCRYPTED_BACKUP_BYTES } from '../src/storage/encrypted-backup.ts';

const password = 'a long unique test password';
const input = new Blob([new Uint8Array([80, 75, 3, 4, 42, 0, 255]), 'private book metadata']);
const encrypted = await encryptBackup(input, password);

test('authenticated encryption round trips exact bytes', async () => {
  assert.equal(await isEncryptedBackup(encrypted), true);
  const restored = await decryptBackup(encrypted, password);
  assert.deepEqual(new Uint8Array(await restored.arrayBuffer()), new Uint8Array(await input.arrayBuffer()));
});
test('same password and input produce different ciphertext', async () => {
  const second = await encryptBackup(input, password);
  assert.notDeepEqual(new Uint8Array(await encrypted.arrayBuffer()), new Uint8Array(await second.arrayBuffer()));
});
test('wrong password and tampered ciphertext cannot be decrypted', async () => {
  await assert.rejects(decryptBackup(encrypted, 'wrong password'), /Incorrect password or damaged/);
  const modified = new Uint8Array(await encrypted.arrayBuffer());
  modified[modified.length - 1] ^= 1;
  await assert.rejects(decryptBackup(new Blob([modified]), password), /Incorrect password or damaged/);
});
test('header tampering is rejected', async () => {
  const modified = new Uint8Array(await encrypted.arrayBuffer());
  modified[8] ^= 1;
  await assert.rejects(decryptBackup(new Blob([modified]), password), /Incorrect password or damaged/);
});
test('legacy ZIP, truncated header and unsupported versions are distinguished', async () => {
  assert.equal(await isEncryptedBackup(input), false);
  await assert.rejects(decryptBackup(input, password), /Invalid or unsupported/);
  await assert.rejects(decryptBackup(encrypted.slice(0, 20), password), /Invalid or unsupported/);
  const wrongVersion = new Uint8Array(await encrypted.arrayBuffer());
  wrongVersion[7] = 50;
  await assert.rejects(decryptBackup(new Blob([wrongVersion]), password), /Invalid or unsupported/);
});
test('short passwords, empty archives and oversized inputs are rejected', async () => {
  await assert.rejects(encryptBackup(input, 'short'), /12 characters/);
  await assert.rejects(encryptBackup(new Blob([]), password), /64 MiB/);
  await assert.rejects(encryptBackup({ size: MAX_ENCRYPTED_BACKUP_BYTES + 1 }, password), /64 MiB/);
});

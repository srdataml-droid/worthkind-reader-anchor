import test from 'node:test';
import assert from 'node:assert/strict';
import { CapabilityRegistry } from '../src/core/capability-registry.ts';

const entry = (id, load) => ({ id, apiVersion: 1, load });
test('registry loads only the requested provider', async () => {
  const calls = [];
  const registry = new CapabilityRegistry([
    entry('pdf', () => { calls.push('pdf'); return 'pdf-provider'; }),
    entry('epub', async () => { calls.push('epub'); return 'epub-provider'; }),
  ]);
  assert.deepEqual(calls, []);
  assert.equal(await registry.load('epub'), 'epub-provider');
  assert.deepEqual(calls, ['epub']);
});
test('unknown IDs fail closed, including prototype-like keys', async () => {
  const registry = new CapabilityRegistry([entry('piper', () => 'voice')]);
  await assert.rejects(registry.load('missing'), /Unsupported capability/);
  await assert.rejects(registry.load('__proto__'), /Unsupported capability/);
  assert.equal(registry.has('missing'), false);
});
test('duplicates and unsupported API versions fail at initialization', () => {
  assert.throws(() => new CapabilityRegistry([entry('pdf', () => 1), entry('pdf', () => 2)]), /Duplicate/);
  assert.throws(() => new CapabilityRegistry([{ id: 'pdf', apiVersion: 2, load: () => 1 }]), /Invalid/);
});
test('registry copies descriptors and exposes immutable ID snapshots', async () => {
  const descriptor = entry('piper', () => 'original');
  const registry = new CapabilityRegistry([descriptor]);
  descriptor.load = () => 'changed';
  assert.equal(await registry.load('piper'), 'original');
  assert.throws(() => registry.ids().push('other'), TypeError);
  assert.deepEqual(registry.ids(), ['piper']);
});
test('provider failures propagate without falling back to another provider', async () => {
  const registry = new CapabilityRegistry([entry('piper', () => { throw new Error('missing voice'); }), entry('kokoro', () => 'wrong')]);
  await assert.rejects(registry.load('piper'), /missing voice/);
});
test('a voice engine factory produces a fresh engine on every load', async () => {
  const registry = new CapabilityRegistry([entry('piper', () => ({ dispose() {} }))]);
  assert.notEqual(await registry.load('piper'), await registry.load('piper'));
});

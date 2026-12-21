import { CapabilityRegistry } from '../core/capability-registry';
import type { ModelId } from './catalog';
import type { SpeechEngine } from './speech-engine';

const voices = new CapabilityRegistry<ModelId, SpeechEngine>([
  { id: 'piper', apiVersion: 1, load: async () => new (await import('./piper-engine')).PiperEngine() },
  { id: 'kokoro', apiVersion: 1, load: async () => new (await import('./kokoro-engine')).KokoroEngine() },
  { id: 'kitten-nano', apiVersion: 1, load: async () => new (await import('./kitten-engine')).KittenEngine() },
]);

export async function createSpeechEngine(model: ModelId): Promise<SpeechEngine> {
  const engine = await voices.load(model);
  if (engine.model !== model) {
    await engine.dispose();
    throw new Error('The speech provider returned an incompatible engine.');
  }
  return engine;
}

/** A closed registry of application-bundled capabilities. It never loads arbitrary code. */
export type Capability<Id extends string, Provider> = {
  readonly id: Id;
  readonly apiVersion: 1;
  readonly load: () => Provider | Promise<Provider>;
};

export class CapabilityRegistry<Id extends string, Provider> {
  readonly #entries = new Map<Id, Capability<Id, Provider>>();

  constructor(capabilities: readonly Capability<Id, Provider>[]) {
    for (const capability of capabilities) {
      if (!capability.id || capability.apiVersion !== 1 || typeof capability.load !== 'function') {
        throw new Error('Invalid built-in capability.');
      }
      if (this.#entries.has(capability.id)) throw new Error('Duplicate capability: ' + capability.id);
      this.#entries.set(capability.id, Object.freeze({ ...capability }));
    }
  }

  has(id: string): id is Id { return this.#entries.has(id as Id); }
  ids(): readonly Id[] { return Object.freeze([...this.#entries.keys()]); }

  async load(id: Id): Promise<Provider> {
    const capability = this.#entries.get(id);
    if (!capability) throw new Error('Unsupported capability: ' + id);
    return capability.load();
  }
}

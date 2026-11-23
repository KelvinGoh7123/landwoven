import { Group, Mesh } from 'three';
import { describe, expect, it, vi } from 'vitest';
import {
  findTargets,
  PREPARE_KEY,
  startPreparation,
  type PreparationDeps,
  type PreparationTarget,
} from './chapterPreparation.ts';

const tagged = (id: string, visible = false) => {
  const group = new Group();
  group.visible = visible;
  group.userData[PREPARE_KEY] = id;
  return group;
};

/** A manual scheduler: each `run()` executes the pending idle callback. */
function harness(targets: PreparationTarget[], busy = () => false) {
  let pending: (() => void) | null = null;
  const compiled: string[] = [];
  const resolvers: (() => void)[] = [];
  const deps: PreparationDeps = {
    targets: () => targets,
    isBusy: busy,
    compile: (object) =>
      new Promise<void>((resolve) => {
        compiled.push(object.userData[PREPARE_KEY] as string);
        resolvers.push(resolve);
      }),
    schedule: (callback) => {
      pending = callback;
      return () => {
        pending = null;
      };
    },
  };
  return {
    deps,
    compiled,
    run: () => {
      const callback = pending;
      pending = null;
      callback?.();
    },
    finishCompile: async () => {
      resolvers.shift()?.();
      await Promise.resolve();
      await Promise.resolve();
    },
    hasPending: () => pending !== null,
  };
}

describe('findTargets', () => {
  it('finds the tagged roots in journey order', () => {
    const root = new Group();
    root.add(tagged('perak'), tagged('shared'), new Mesh(), tagged('penang'), tagged('unknown'));
    expect(findTargets(root).map((t) => t.id)).toEqual(['shared', 'penang', 'perak']);
  });
});

describe('startPreparation', () => {
  const all = () =>
    ['shared', 'penang', 'perak', 'kuala-lumpur'].map((id) => ({
      id: id as PreparationTarget['id'],
      object: tagged(id),
    }));

  it('prepares one target per idle period, in order, waiting for each compile', async () => {
    const h = harness(all());
    startPreparation(h.deps);
    h.run();
    expect(h.compiled).toEqual(['shared']);
    expect(h.hasPending()).toBe(false); // nothing more until the compile resolves
    await h.finishCompile();
    h.run();
    expect(h.compiled).toEqual(['shared', 'penang']);
    for (let i = 0; i < 2; i += 1) {
      await h.finishCompile();
      h.run();
    }
    expect(h.compiled).toEqual(['shared', 'penang', 'perak', 'kuala-lumpur']);
    await h.finishCompile();
    h.run();
    expect(h.hasPending()).toBe(false); // finished: stops scheduling
  });

  it('waits while busy (the opening playing, a handover in progress)', async () => {
    let busy = true;
    const h = harness(all(), () => busy);
    startPreparation(h.deps);
    h.run();
    h.run();
    expect(h.compiled).toEqual([]);
    expect(h.hasPending()).toBe(true);
    busy = false;
    h.run();
    expect(h.compiled).toEqual(['shared']);
  });

  it('skips anything already shown (drawn on arrival) and waits for chunks still loading', async () => {
    const targets = all().slice(0, 2);
    (targets[1] as PreparationTarget).object.visible = true; // Penang already on screen
    const h = harness(targets);
    startPreparation(h.deps);
    h.run();
    await h.finishCompile();
    h.run();
    expect(h.compiled).toEqual(['shared']);
    expect(h.hasPending()).toBe(true); // Perak and Kuala Lumpur not mounted yet
    targets.push({ id: 'perak', object: tagged('perak') });
    h.run();
    expect(h.compiled).toEqual(['shared', 'perak']);
  });

  it('carries on after a failed compile', async () => {
    const h = harness(all());
    h.deps.compile = vi.fn(() => Promise.reject(new Error('lost')));
    startPreparation(h.deps);
    h.run();
    await Promise.resolve();
    await Promise.resolve();
    expect(h.hasPending()).toBe(true);
  });

  it('stops at once and cancels the pending idle callback', () => {
    const h = harness(all());
    const stop = startPreparation(h.deps);
    stop();
    expect(h.hasPending()).toBe(false);
    h.run();
    expect(h.compiled).toEqual([]);
  });
});

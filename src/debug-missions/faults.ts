import { createHash } from 'node:crypto';
import type { SaveData, SavedWire } from '../saves/save.entity';

/** Parts that can be broken: those whose function the game simulates. */
export const BREAKABLE = new Set(
  (
    'main mcb psu fuse cpu di dq cont rel pb pbs estop sel limit prox photo lvl ' +
    'lampG lampR valve motor conv pump'
  ).split(' '),
);

/** Identifies a machine's parts, wiring and program, ignoring settings that move by themselves (tank levels). */
export function versionOf(d: SaveData) {
  const essence = [
    d.items.map((i) => [i.id, i.t, i.x, i.y]),
    d.wires.map((w) => [w.a, w.b]),
    d.prog,
  ];
  return createHash('sha256').update(JSON.stringify(essence)).digest('hex');
}

/** Wires to parts that are not there, or two on one screw, cannot be built in the game. */
export function wiresFit(d: Pick<SaveData, 'items'>, wires: SavedWire[]) {
  const ids = new Set(d.items.map((i) => String(i.id)));
  const ends = wires.flatMap((w) => [w.a, w.b]);
  return (
    ends.every((e) => ids.has(e.split('.')[0])) &&
    new Set(ends).size === ends.length
  );
}

/**
 * The source machine with the author's faults applied. Only broken parts and
 * the wiring are taken from the author's copy; everything else stays as it was.
 */
export function applyFaults(
  source: SaveData,
  made: Pick<SaveData, 'items' | 'wires'>,
): SaveData {
  const broken = new Set(made.items.filter((i) => i.broken).map((i) => i.id));
  return {
    items: source.items.map((i) =>
      broken.has(i.id) && BREAKABLE.has(i.t) ? { ...i, broken: true } : i,
    ),
    wires: made.wires,
    prog: source.prog,
    run: true,
  };
}

/** Broken parts + burnt wires + wiring changes, where a moved wire is one change. */
export function countFaults(source: SaveData, data: SaveData) {
  const key = (w: SavedWire) => [w.a, w.b].sort().join('|');
  const was = new Set(source.wires.map(key));
  const is = new Set(data.wires.map(key));
  const removed = [...was].filter((k) => !is.has(k)).length;
  const added = [...is].filter((k) => !was.has(k)).length;
  return (
    data.items.filter((i) => i.broken).length +
    data.wires.filter((w) => w.burnt).length +
    Math.max(removed, added)
  );
}

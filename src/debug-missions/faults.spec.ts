import type { SaveData } from '../saves/save.entity';
import { applyFaults, countFaults, versionOf, wiresFit } from './faults';

const source: SaveData = {
  items: [
    { id: 1, t: 'pb', x: 0, y: 0 },
    { id: 2, t: 'di', x: 0, y: 500 },
    { id: 3, t: 'tank', x: 200, y: 0, o: { lv: 50 } },
  ],
  wires: [
    { id: 1, a: '1.13', b: '2.c0', c: 1 },
    { id: 2, a: '1.14', b: '2.c1', c: 1 },
  ],
  prog: 'Q0.0 = I0.0',
  run: false,
};

describe('debugging mission faults', () => {
  it('takes only broken parts and wiring from the author', () => {
    const made = {
      items: [
        { id: 1, t: 'motor', x: 9, y: 9, broken: true },
        { id: 3, t: 'tank', x: 0, y: 0, broken: true },
        { id: 7, t: 'cpu', x: 0, y: 0 },
      ],
      wires: [{ id: 1, a: '1.13', b: '2.c0', c: 1, burnt: true }],
    };
    const data = applyFaults(source, made);
    expect(data.items).toEqual([
      { ...source.items[0], broken: true },
      source.items[1],
      source.items[2], // a tank cannot be broken
    ]);
    expect(data).toMatchObject({ prog: source.prog, run: true });
    expect(countFaults(source, data)).toBe(3); // broken, burnt, removed
  });

  it('counts a moved wire once and an untouched machine as none', () => {
    const moved = [source.wires[0], { id: 5, a: '2.c4', b: '1.14', c: 1 }];
    expect(countFaults(source, { ...source, wires: moved })).toBe(1);
    const turned = source.wires.map((w) => ({ ...w, a: w.b, b: w.a }));
    expect(countFaults(source, { ...source, wires: turned })).toBe(0);
  });

  it('refuses wires to missing parts and two on one screw', () => {
    const w = (a: string, b: string) => ({ id: 9, a, b, c: 1 });
    expect(wiresFit(source, source.wires)).toBe(true);
    expect(wiresFit(source, [w('1.13', '8.c0')])).toBe(false);
    expect(wiresFit(source, [w('1.13', '2.c0'), w('1.13', '2.c1')])).toBe(
      false,
    );
  });

  it('keeps the version when only a tank level moved', () => {
    const later = structuredClone(source);
    later.items[2].o = { lv: 12 };
    expect(versionOf(later)).toBe(versionOf(source));
    later.wires.pop();
    expect(versionOf(later)).not.toBe(versionOf(source));
  });
});

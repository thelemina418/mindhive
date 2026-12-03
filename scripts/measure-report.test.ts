import { describe, expect, it } from 'vitest';
import { report, type Raw } from './measure-report';

const box = (x: number, y: number, width: number, height: number) => ({ x, y, width, height });

const raw = (over: Partial<Raw> = {}): Raw => ({
  viewport: { width: 800, height: 600 },
  scroll: { scrollWidth: 800, clientWidth: 800, scrollHeight: 600, clientHeight: 600 },
  regions: { map: box(0, 0, 400, 400), mapToolbar: box(0, 360, 400, 40), side: null },
  cells: [],
  ...over,
});

describe('a measurement’s report (#147)', () => {
  it('passes the viewport and regions through, a region not on screen null', () => {
    const r = report(raw());
    expect(r.viewport).toEqual({ width: 800, height: 600 });
    expect(r.regions).toEqual({ map: box(0, 0, 400, 400), mapToolbar: box(0, 360, 400, 40), side: null });
  });

  it('says which way the document scrolls', () => {
    expect(report(raw()).scrolls).toEqual({ x: false, y: false });
    expect(report(raw({ scroll: { scrollWidth: 801, clientWidth: 800, scrollHeight: 900, clientHeight: 600 } })).scrolls).toEqual({ x: true, y: true });
  });

  it('lists every cell whose box crosses the toolbar’s, with the area they share, and none that only touch it', () => {
    const cells = [
      { cell: '0,0', box: box(100, 100, 20, 20) },
      { cell: '0,4', box: box(100, 350, 20, 20) },
      { cell: '1,4', box: box(390, 390, 20, 20) },
      { cell: '2,4', box: box(200, 340, 20, 20) },
    ];
    // 0,4 shares 20×10, and 1,4 the 10×10 inside the map; 2,4 ends where the toolbar starts.
    expect(report(raw({ cells })).overlaps).toEqual([
      { a: 'map-toolbar', b: '0,4', area: 200 },
      { a: 'map-toolbar', b: '1,4', area: 100 },
    ]);
  });

  it('counts only the part of a cell the map shows: what lies past the map’s box is clipped away', () => {
    const cells = [{ cell: '0,5', box: box(100, 390, 20, 30) }];
    // The map ends at 400, so of the cell's 390–420 only 390–400 shows.
    expect(report(raw({ cells })).overlaps).toEqual([{ a: 'map-toolbar', b: '0,5', area: 200 }]);
  });

  it('finds no overlaps when there is no toolbar or no map', () => {
    const cells = [{ cell: '0,4', box: box(100, 350, 20, 20) }];
    expect(report(raw({ cells, regions: { map: box(0, 0, 400, 400), mapToolbar: null } })).overlaps).toEqual([]);
    expect(report(raw({ cells, regions: { map: null, mapToolbar: box(0, 360, 400, 40) } })).overlaps).toEqual([]);
  });
});

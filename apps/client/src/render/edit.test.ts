import { createLayer, type DataLayer, type Layer, type LayerKind } from '@watchface/face';
import { describe, expect, it, vi } from 'vitest';
import { align, extent, handleAt, handles, resize, snap } from './edit';

vi.mock('./bounds', async (original) => {
  const real = await original<typeof import('./bounds')>();
  // Text is measured with a canvas, which jsdom lacks: every text layer is 100 by 40.
  const text = new Set(['text', 'date', 'digitalTime']);
  return { ...real, layerSize: (l: Layer) => (text.has(l.kind) ? { w: 100, h: 40 } : real.layerSize(l)) };
});

const make = <T extends Layer = Layer>(kind: LayerKind, over: object = {}) => ({ ...createLayer(kind), x: 225, y: 225, ...over }) as T;
const box = (over: object = {}) => make('shape', { shape: 'rect', width: 100, height: 60, ...over });
const at = (l: Layer, id: string) => handles(l).find((h) => h.id === id)!;

describe('handles', () => {
  it('gives shapes sides, other layers corners, and backgrounds and locked layers none', () => {
    expect(handles(box())).toHaveLength(8);
    expect(handles(make('text'))).toHaveLength(4);
    expect(handles(make('background'))).toHaveLength(0);
    expect(handles(box({ locked: true }))).toHaveLength(0);
  });
  it('turns with the layer', () => {
    const e = at(box({ rotation: 90 }), 'e');
    expect(e.x).toBeCloseTo(225);
    expect(e.y).toBeCloseTo(225 + 54);
  });
  it('keeps them on the round screen', () => {
    for (const h of handles(box({ width: 450, height: 450, x: 300 }))) expect(Math.hypot(h.x - 225, h.y - 225)).toBeLessThanOrEqual(214.01);
  });
  it('finds the one being held, and leaves the middle of a small layer free', () => {
    const l = box();
    expect(handleAt(l, { x: 225 + 57, y: 225 + 30 }, 12)).toBe('se');
    expect(handleAt(l, { x: 225, y: 225 }, 12)).toBeNull();
    expect(handleAt(box({ width: 20, height: 20 }), { x: 225, y: 225 }, 30)).toBeNull();
  });
});

describe('resize', () => {
  const drag = (l: Layer, id: 'se' | 'e' | 'n', dx: number, dy: number) => {
    const h = at(l, id);
    return resize(l, id, h, { x: h.x + dx, y: h.y + dy });
  };
  it('keeps proportions at a corner and stops at the face', () => {
    const h = at(box(), 'se');
    expect(resize(box(), 'se', h, { x: 225 + 2 * (h.x - 225), y: 225 + 2 * (h.y - 225) })).toEqual({ width: 200, height: 120 });
    expect(drag(box(), 'se', 2000, 2000)).toEqual({ width: 450, height: 270 });
  });
  it('changes one side from the side', () => {
    expect(drag(box(), 'e', 54, 0)).toEqual({ width: 200 });
    expect(drag(box(), 'n', 0, -34)).toEqual({ height: 120 });
  });
  it('changes what each kind measures itself by, within its limits', () => {
    expect(drag(make('text', { size: 22 }), 'se', 54, 24)).toEqual({ size: 44 });
    expect(drag(make('complication', { size: 84 }), 'se', 900, 900)).toEqual({ size: 220 });
    expect(drag(make('indices'), 'se', -400, -400)).toEqual({ scale: 0.1 });
    expect(drag(make<DataLayer>('data', { width: 96 }), 'se', 900, 900)).toEqual({ width: 450 });
    expect(drag(make<DataLayer>('data', { view: 'bar', width: 100, height: 10 }), 'e', 54, 0)).toEqual({ width: 200 });
    expect(resize(make('background'), 'se', { x: 0, y: 0 }, { x: 9, y: 9 })).toEqual({});
  });
  it('never turns a layer inside out', () => {
    expect(drag(box(), 'e', -500, 0)).toEqual({ width: 2 });
  });
});

describe('snap', () => {
  it('catches the middle of the face and shows the line', () => {
    expect(snap(box(), { x: 229, y: 100 }, [])).toEqual({ x: 225, y: 100, guides: { x: 225, y: null } });
  });
  it('catches another layer by its centre and by its edges', () => {
    const other = box({ x: 100, y: 120, width: 40, height: 40 });
    expect(snap(box(), { x: 103, y: 300 }, [other])).toMatchObject({ x: 100, guides: { x: 100 } });
    // Left edges: the other's is at 80, so a layer 100 wide sits at 130.
    expect(snap(box(), { x: 132, y: 300 }, [other])).toMatchObject({ x: 130, guides: { x: 80 } });
  });
  it('ignores itself, hidden layers and backgrounds', () => {
    const me = box({ x: 60 });
    const others = [me, box({ x: 62, visible: false }), make('background', { x: 62 })];
    expect(snap(me, { x: 61, y: 300 }, others).guides).toEqual({ x: null, y: null });
  });
});

describe('align', () => {
  it('centres', () => {
    expect(align(box({ x: 10 }), 'centre')).toEqual({ x: 225 });
    expect(align(box({ y: 10 }), 'middle')).toEqual({ y: 225 });
  });
  it('stops where the corners meet the round edge', () => {
    const l = box({ y: 120 });
    const { x } = align(l, 'left');
    const e = extent(l);
    expect(Math.hypot(x! - e.x - 225, 120 - e.y - 225)).toBeCloseTo(215, -0.5);
  });
  it('takes a round layer to the edge by its rim', () => {
    expect(align(make('complication', { size: 80 }), 'bottom')).toEqual({ y: 225 + 215 - 40 });
  });
});

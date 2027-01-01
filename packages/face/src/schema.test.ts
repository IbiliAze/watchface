import { describe, expect, it } from 'vitest';
import { createDoc, createLayer, LAYER_LABELS } from './defaults';
import { newPackageId, PACKAGE_ID, packageIdFrom } from './identity';
import { parseDoc } from './schema';
import { TEMPLATES } from './templates';
import { HOURS, type Layer, type LayerKind } from './types';

const saved = (doc: unknown) => JSON.parse(JSON.stringify(doc));
const v1 = () => {
  const { packageId: _, ...rest } = saved(createDoc('Old face'));
  return { ...rest, version: 1 };
};

describe('parseDoc', () => {
  it('reads back every template and every kind of layer unchanged', () => {
    const all = createDoc('All', (Object.keys(LAYER_LABELS) as LayerKind[]).map(createLayer));
    for (const doc of [all, ...TEMPLATES.map((t) => t.build())]) expect(parseDoc(saved(doc))).toEqual(doc);
  });

  it('opens a version 1 face with everything it had, and gives it an application id', () => {
    const old = v1();
    const doc = parseDoc(old);
    expect(doc).toEqual({ ...old, version: 2, packageId: packageIdFrom(old.id) });
    expect(doc.packageId).toMatch(PACKAGE_ID);
  });

  it('gives a version 1 face the same application id every time it is opened', () => {
    const old = v1();
    expect(parseDoc(old).packageId).toBe(parseDoc(saved(old)).packageId);
  });

  /** A face of today without the fields that releases since 0.2.0 added to its layers. */
  const before = (kind: LayerKind, ...added: string[]) => {
    const doc = saved(createDoc('Older', [createLayer(kind)]));
    for (const field of added) delete doc.layers[0][field];
    return doc;
  };

  it('opens a complication from before titles could be hidden, with its title', () => {
    expect(parseDoc(before('complication', 'showTitle')).layers[0]).toMatchObject({ showTitle: true });
  });

  it('opens a shape from before outlines, filled', () => {
    expect(parseDoc(before('shape', 'outline')).layers[0]).toMatchObject({ outline: false });
  });

  it('opens indices from before hours could be chosen, with all twelve and round ends', () => {
    const [layer] = parseDoc(before('indices', 'hours', 'otherLength', 'roundness')).layers;
    expect(layer).toMatchObject({ hours: HOURS, roundness: 1 });
  });
  it('refuses an hour that is not on the dial', () => {
    expect(() => parseDoc(createDoc('T', [{ ...createLayer('indices'), hours: [13] } as Layer]))).toThrow();
  });

  it('opens hands from before ticking could be fine, as smooth as they were', () => {
    const doc = before('analogHands', 'sweepRate');
    expect(parseDoc(doc).layers[0]).toEqual({ ...doc.layers[0], sweepRate: 15 });
  });

  it.each([[null], ['a face'], [{}], [{ ...createDoc(), version: 99 }], [{ ...createDoc(), packageId: 'com.bank.app' }]])(
    'refuses %j',
    (input) => {
      expect(() => parseDoc(input)).toThrow();
    },
  );

  it('refuses a number too large to draw, which JSON reads as infinite', () => {
    const text = JSON.stringify(TEMPLATES[0].build()).replace(/"rotation":0/, '"rotation":1e999');
    expect(JSON.parse(text).layers[0].rotation).toBe(Infinity);
    expect(() => parseDoc(JSON.parse(text))).toThrow();
  });

  it('refuses a colour it cannot draw', () => {
    expect(() => parseDoc({ ...createDoc(), strapColor: 'red' })).toThrow();
  });
});

describe('application ids', () => {
  it('are valid and never shared by two new faces, whatever they are called', () => {
    const ids = Array.from({ length: 500 }, () => createDoc('Untitled face').packageId);
    expect(new Set(ids).size).toBe(500);
    expect(newPackageId()).toMatch(PACKAGE_ID);
  });
  it('differ between two old faces', () => {
    const ids = Array.from({ length: 500 }, (_, i) => packageIdFrom(`face-${i}`));
    expect(new Set(ids).size).toBe(500);
    ids.forEach((id) => expect(id).toMatch(PACKAGE_ID));
  });
});

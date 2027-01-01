import { newPackageId, uid } from './identity';
import { CENTER, HOURS, type Layer, type LayerKind, type WatchFaceDoc, ACCENT } from './types';

const base = (name: string, over: Partial<Layer> = {}) => ({
  id: uid(),
  name,
  visible: true,
  locked: false,
  x: CENTER,
  y: CENTER,
  rotation: 0,
  scale: 1,
  opacity: 1,
  ambientVisible: true,
  ...over,
});

export const LAYER_LABELS: Record<LayerKind, string> = {
  background: 'Background',
  analogHands: 'Analog hands',
  indices: 'Indices',
  digitalTime: 'Digital time',
  date: 'Date',
  complication: 'Complication',
  text: 'Text',
  shape: 'Shape',
  image: 'Image',
  data: 'Live data',
};

export function createLayer(kind: LayerKind): Layer {
  const name = LAYER_LABELS[kind];
  switch (kind) {
    case 'background':
      return {
        ...base(name, { ambientVisible: false }),
        kind,
        fill: {
          type: 'radial',
          stops: [
            { offset: 0, color: '#1d2340' },
            { offset: 1, color: '#05060b' },
          ],
        },
      };
    case 'analogHands':
      return {
        ...base(name),
        kind,
        hour: { shape: 'dauphine', color: '#f4f4f6', length: 110, width: 14, tail: 18 },
        minute: { shape: 'dauphine', color: '#f4f4f6', length: 170, width: 11, tail: 22 },
        second: { shape: 'needle', color: ACCENT, length: 190, width: 3, tail: 40, enabled: true },
        sweep: true,
        sweepRate: 15,
        capColor: ACCENT,
        capSize: 12,
      };
    case 'indices':
      return {
        ...base(name),
        kind,
        style: 'ticks',
        radius: 214,
        length: 26,
        hours: [...HOURS],
        otherLength: 14,
        roundness: 1,
        width: 6,
        color: '#e9e9ef',
        showMinor: true,
        minorColor: '#6b6f80',
        font: 'space_grotesk',
      };
    case 'digitalTime':
      return {
        ...base(name),
        kind,
        font: 'space_grotesk',
        size: 96,
        color: '#ffffff',
        hour24: true,
        showSeconds: false,
        weight: 500,
      };
    case 'date':
      return {
        ...base(name, { y: 300 }),
        kind,
        format: 'EEE d',
        font: 'inter',
        size: 26,
        color: ACCENT,
        weight: 600,
      };
    case 'complication':
      return {
        ...base(name, { x: CENTER, y: 320 }),
        kind,
        provider: 'battery',
        size: 84,
        style: 'ring',
        showTitle: true,
        ringColor: ACCENT,
        trackColor: '#ffffff22',
        textColor: '#ffffff',
        font: 'inter',
      };
    case 'text':
      return {
        ...base(name, { y: 150 }),
        kind,
        text: 'Your text',
        font: 'space_grotesk',
        size: 22,
        color: '#ffffffcc',
        weight: 500,
      };
    case 'shape':
      return {
        ...base(name),
        kind,
        shape: 'ring',
        outline: false,
        width: 400,
        height: 400,
        strokeWidth: 4,
        color: ACCENT,
        startAngle: -60,
        sweepAngle: 120,
        cornerRadius: 16,
      };
    case 'image':
      return { ...base(name), kind, src: '', width: 200, height: 200 };
    case 'data':
      return {
        ...base(name, { y: 320 }),
        kind,
        source: 'steps',
        view: 'ring',
        color: ACCENT,
        trackColor: '#ffffff22',
        font: 'inter',
        size: 26,
        weight: 600,
        width: 96,
        height: 10,
        thickness: 8,
        showValue: true,
        caption: 'STEPS',
        textColor: '#ffffff',
      };
  }
}

export const DEFAULT_ACCENTS = ['#7c9cff', '#ff7a59', '#4ce0b3', '#f5c84c', '#ff5c8a'];

export function createDoc(name = 'Untitled face', layers?: Layer[]): WatchFaceDoc {
  return {
    version: 2,
    id: uid(),
    packageId: newPackageId(),
    name,
    device: 'round44',
    finish: 'graphite',
    strap: 'sport',
    strapColor: '#1c1d24',
    accents: [...DEFAULT_ACCENTS],
    layers: layers ?? [createLayer('background'), createLayer('indices'), createLayer('analogHands')],
    updatedAt: Date.now(),
  };
}

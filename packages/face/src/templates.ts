import { createDoc, createLayer } from './defaults';
import { ACCENT, CENTER, type Layer, type LayerKind, type WatchFaceDoc } from './types';

function L<K extends LayerKind>(kind: K, over: Partial<Extract<Layer, { kind: K }>> = {}) {
  return { ...createLayer(kind), ...over } as Extract<Layer, { kind: K }>;
}

export interface Template {
  id: string;
  name: string;
  blurb: string;
  build: () => WatchFaceDoc;
}

export const TEMPLATES: Template[] = [
  {
    id: 'minimal-analog',
    name: 'Meridian',
    blurb: 'Minimal analog, quiet ticks',
    build: () => {
      const d = createDoc('Meridian', [
        L('background', {
          fill: {
            type: 'radial',
            stops: [
              { offset: 0, color: '#1b2036' },
              { offset: 1, color: '#05060a' },
            ],
          },
        }),
        L('indices', { style: 'ticks', radius: 212, length: 22, width: 5, showMinor: true }),
        L('date', { y: 300, format: 'EEE d', size: 22 }),
        L('analogHands'),
      ]);
      return { ...d, accents: ['#7c9cff', '#ff7a59', '#4ce0b3', '#f5c84c'] };
    },
  },
  {
    id: 'sport-digital',
    name: 'Pulse',
    blurb: 'Sport digital with rings',
    build: () => {
      const d = createDoc('Pulse', [
        L('background', { fill: { type: 'solid', color: '#06070a' } }),
        L('shape', {
          name: 'Outer arc',
          ambientVisible: false,
          shape: 'arc',
          width: 420,
          height: 420,
          strokeWidth: 10,
          startAngle: -140,
          sweepAngle: 100,
        }),
        L('date', { y: 140, format: 'EEE d MMM', size: 24, font: 'inter', color: '#ffffffaa' }),
        L('digitalTime', { y: 228, font: 'orbitron', size: 92, weight: 600 }),
        L('data', { name: 'Steps', x: 150, y: 330, width: 78, thickness: 6 }),
        L('complication', { name: 'Battery', x: 300, y: 330, provider: 'battery', size: 78 }),
      ]);
      return { ...d, accents: ['#4ce0b3', '#ff5c8a', '#f5c84c', '#7c9cff'], finish: 'titanium', device: 'cushion' };
    },
  },
  {
    id: 'classic',
    name: 'Atelier',
    blurb: 'Classic numerals, serif accents',
    build: () => {
      const d = createDoc('Atelier', [
        L('background', {
          fill: {
            type: 'radial',
            stops: [
              { offset: 0, color: '#f3ede2' },
              { offset: 1, color: '#cdbfa6' },
            ],
          },
        }),
        L('indices', {
          name: 'Minute track',
          style: 'ticks',
          radius: 214,
          length: 12,
          width: 3,
          color: '#2a2622',
          minorColor: '#2a262299',
          showMinor: true,
        }),
        L('indices', { name: 'Numerals', style: 'roman', radius: 180, length: 34, color: '#2a2622', font: 'dm_serif', showMinor: false }),
        L('text', { y: 140, text: 'A T E L I E R', font: 'dm_serif', size: 18, color: '#2a2622cc' }),
        L('complication', { x: 225, y: 318, provider: 'date', style: 'plain', size: 70, textColor: '#2a2622', font: 'dm_serif' }),
        L('analogHands', {
          hour: { shape: 'sword', color: '#1a1714', length: 105, width: 14, tail: 16 },
          minute: { shape: 'sword', color: '#1a1714', length: 165, width: 10, tail: 20 },
          second: { shape: 'needle', color: '#b3261e', length: 185, width: 2, tail: 40, enabled: true },
          capColor: '#1a1714',
        }),
      ]);
      return {
        ...d,
        finish: 'gold',
        strap: 'leather',
        strapColor: '#5a3a22',
        device: 'classic',
        accents: ['#b3261e', '#1f4fb3', '#2a2622'],
      };
    },
  },
  {
    id: 'bold-numerals',
    name: 'Bold',
    blurb: 'Huge numerals, high contrast',
    build: () => {
      const d = createDoc('Bold', [
        L('background', { fill: { type: 'solid', color: '#000000' } }),
        L('indices', { style: 'numerals', radius: 190, length: 52, color: '#ffffff', font: 'space_grotesk', showMinor: false }),
        L('indices', { name: 'Dots', style: 'dots', radius: 218, length: 6, color: 'accent', showMinor: false }),
        L('analogHands', {
          hour: { shape: 'baton', color: '#ffffff', length: 110, width: 16, tail: 0 },
          minute: { shape: 'baton', color: '#ffffff', length: 170, width: 12, tail: 0 },
          second: { shape: 'needle', color: 'accent', length: 190, width: 4, tail: 30, enabled: true },
        }),
      ]);
      return { ...d, accents: ['#f5c84c', '#ff5c8a', '#4ce0b3'], finish: 'silver' };
    },
  },
  {
    id: 'gradient-minimal',
    name: 'Aurora',
    blurb: 'Gradient wash, digital minimal',
    build: () => {
      const d = createDoc('Aurora', [
        L('background', {
          fill: {
            type: 'linear',
            angle: 135,
            stops: [
              { offset: 0, color: '#5b2bff' },
              { offset: 0.55, color: '#ff4f8b' },
              { offset: 1, color: '#ffb36b' },
            ],
          },
        }),
        L('digitalTime', { y: 215, font: 'inter', size: 104, weight: 300 }),
        L('date', { y: 290, format: 'EEEE', size: 24, color: '#ffffffcc', weight: 500 }),
      ]);
      return { ...d, accents: ['#ffffff', '#1a1033'] };
    },
  },
  {
    id: 'sport-rings',
    name: 'Stride',
    blurb: 'Steps and battery around the time',
    build: () => {
      // Both rings rest in Always-On: with them the face would light twice what a watch allows.
      const ring = { x: CENTER, y: CENTER, ambientVisible: false, showValue: false, caption: '', trackColor: '#ffffff1a' } as const;
      const d = createDoc('Stride', [
        L('background', { fill: { type: 'solid', color: '#000000' } }),
        L('data', { ...ring, name: 'Steps ring', source: 'steps', width: 430, thickness: 16 }),
        L('data', { ...ring, name: 'Battery ring', source: 'battery', width: 388, thickness: 10, color: '#e9e9ef' }),
        L('date', { y: 132, format: 'EEE d MMM', size: 24, color: '#ffffffb3' }),
        L('digitalTime', { y: 220, font: 'space_grotesk', size: 116, weight: 700 }),
        L('data', { name: 'Steps', view: 'text', source: 'steps', x: 170, y: 312, size: 32 }),
        L('data', { name: 'Battery', view: 'text', source: 'battery', x: 284, y: 312, size: 32, color: '#e9e9ef' }),
      ]);
      return { ...d, accents: ['#ff7a59', '#c9f25c', '#3fc3ff', '#ff5c8a'], finish: 'graphite', device: 'round44' };
    },
  },
  {
    id: 'moon-analog',
    name: 'Luna',
    blurb: 'Analog with the phase of the moon',
    build: () => {
      const d = createDoc('Luna', [
        L('background', {
          fill: {
            type: 'radial',
            stops: [
              { offset: 0, color: '#142238' },
              { offset: 1, color: '#050a14' },
            ],
          },
        }),
        L('indices', { style: 'ticks', radius: 214, length: 18, width: 3, color: '#dfe5ee', minorColor: '#51607a' }),
        L('data', { name: 'Moon', source: 'moon', view: 'picture', y: 316, width: 84, color: '#f1ead8', trackColor: '#24344f' }),
        L('date', { y: 128, format: 'EEE d MMM', font: 'dm_serif', size: 24, weight: 400, color: '#dfe5ee' }),
        L('analogHands', {
          hour: { shape: 'sword', color: '#f4f4f6', length: 108, width: 13, tail: 18 },
          minute: { shape: 'sword', color: '#f4f4f6', length: 172, width: 10, tail: 22 },
          second: { shape: 'needle', color: ACCENT, length: 188, width: 2, tail: 40, enabled: true },
        }),
      ]);
      return { ...d, accents: ['#d9b779', '#7c9cff', '#ff7a59'], finish: 'silver', strap: 'leather', strapColor: '#1f2b3d' };
    },
  },
];

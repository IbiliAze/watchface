import { z } from 'zod';
import { SOURCES } from './data';
import { PACKAGE_ID, packageIdFrom } from './identity';
import { HOURS, type WatchFaceDoc } from './types';

const color = z.string().regex(/^(#[0-9a-fA-F]{6}([0-9a-fA-F]{2})?|accent)$/);
const hex = z.string().regex(/^#[0-9a-fA-F]{6}([0-9a-fA-F]{2})?$/);
const font = z.enum(['inter', 'space_grotesk', 'jetbrains_mono', 'orbitron', 'dm_serif']);
const stop = z.object({ offset: z.number().min(0).max(1), color: hex });

const base = {
  id: z.string(),
  name: z.string(),
  visible: z.boolean(),
  locked: z.boolean(),
  x: z.number(),
  y: z.number(),
  rotation: z.number(),
  scale: z.number().positive(),
  opacity: z.number().min(0).max(1),
  ambientVisible: z.boolean(),
};

const hand = z.object({
  shape: z.enum(['baton', 'dauphine', 'sword', 'needle', 'leaf', 'pencil', 'arrow', 'pomme', 'skeleton']),
  color,
  length: z.number(),
  width: z.number(),
  tail: z.number(),
  tailColor: color.optional(),
  corner: z.number().min(0).max(15).optional(),
});

const fill = z.discriminatedUnion('type', [
  z.object({ type: z.literal('solid'), color }),
  z.object({ type: z.literal('linear'), angle: z.number(), stops: z.array(stop).min(2) }),
  z.object({ type: z.literal('radial'), stops: z.array(stop).min(2) }),
  z.object({ type: z.literal('image'), src: z.string() }),
]);

// A field with a default was added after 0.2.0. The default is how faces saved before it were drawn.
const layer = z
  .discriminatedUnion('kind', [
    z.object({ ...base, kind: z.literal('background'), fill }),
    z.object({
      ...base,
      kind: z.literal('analogHands'),
      hour: hand,
      minute: hand,
      second: hand.extend({ enabled: z.boolean() }),
      sweep: z.boolean(),
      sweepRate: z.union([z.literal(5), z.literal(15)]).default(15),
      capColor: color,
      capSize: z.number(),
    }),
    z.object({
      ...base,
      kind: z.literal('indices'),
      style: z.enum(['ticks', 'dots', 'numerals', 'roman']),
      radius: z.number(),
      length: z.number(),
      hours: z
        .array(z.number().int().min(1).max(12))
        .max(12)
        .default(() => [...HOURS]),
      otherLength: z.number().min(0).default(14),
      roundness: z.number().min(0).max(1).default(1),
      width: z.number(),
      color,
      showMinor: z.boolean(),
      minorColor: color,
      font,
    }),
    z.object({
      ...base,
      kind: z.literal('digitalTime'),
      font,
      size: z.number(),
      color,
      hour24: z.boolean(),
      showSeconds: z.boolean(),
      weight: z.number(),
    }),
    z.object({
      ...base,
      kind: z.literal('date'),
      format: z.enum(['d', 'EEE d', 'EEEE', 'd MMM', 'MMM d', 'EEE d MMM']),
      font,
      size: z.number(),
      color,
      weight: z.number(),
    }),
    z.object({
      ...base,
      kind: z.literal('complication'),
      provider: z.enum(['steps', 'battery', 'date', 'nextEvent', 'sunrise', 'heartRate']),
      size: z.number(),
      style: z.enum(['ring', 'plain']),
      showTitle: z.boolean().default(true),
      ringColor: color,
      trackColor: hex,
      textColor: color,
      font,
    }),
    z.object({
      ...base,
      kind: z.literal('text'),
      text: z.string(),
      font,
      size: z.number(),
      color,
      weight: z.number(),
    }),
    z.object({
      ...base,
      kind: z.literal('shape'),
      shape: z.enum(['circle', 'ring', 'arc', 'rect']),
      outline: z.boolean().default(false),
      width: z.number(),
      height: z.number(),
      strokeWidth: z.number(),
      color,
      startAngle: z.number(),
      sweepAngle: z.number(),
      cornerRadius: z.number(),
    }),
    z.object({ ...base, kind: z.literal('image'), src: z.string(), width: z.number(), height: z.number() }),
    z.object({
      ...base,
      kind: z.literal('data'),
      source: z.enum(['steps', 'stepGoal', 'battery', 'notifications', 'moon', 'ampm', 'temperature', 'weather']),
      view: z.enum(['text', 'ring', 'bar', 'picture']),
      color,
      trackColor: hex,
      font,
      size: z.number(),
      weight: z.number(),
      width: z.number(),
      height: z.number(),
      thickness: z.number(),
      showValue: z.boolean(),
      caption: z.string(),
      textColor: color,
    }),
  ])
  .superRefine((l, ctx) => {
    if (l.kind === 'data' && !SOURCES[l.source].views.includes(l.view))
      ctx.addIssue({ code: 'custom', message: `${SOURCES[l.source].label} cannot be shown as ${l.view}` });
  });

export const docSchema = z.object({
  version: z.literal(2),
  id: z.string(),
  packageId: z.string().regex(PACKAGE_ID),
  name: z.string(),
  device: z.enum(['round44', 'round40', 'classic', 'cushion']),
  finish: z.enum(['graphite', 'silver', 'gold', 'titanium']),
  strap: z.enum(['sport', 'leather']),
  strapColor: hex,
  accents: z.array(hex).min(1).max(10),
  layers: z.array(layer).max(64),
  updatedAt: z.number(),
});

/** Brings a document saved by an older release up to the current version. Each step takes one version to the next. */
export function migrate(input: unknown): unknown {
  if (typeof input !== 'object' || input === null) return input;
  let doc = input as Record<string, unknown>;
  // Version 2 gave each face its own application id.
  if (doc.version === 1) doc = { ...doc, version: 2, packageId: packageIdFrom(String(doc.id)) };
  return doc;
}

/** Reads a saved face or a design file of any version. Throws when it is not one. */
export function parseDoc(input: unknown): WatchFaceDoc {
  return docSchema.parse(migrate(input)) as WatchFaceDoc;
}

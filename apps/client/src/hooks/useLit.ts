import type { WatchFaceDoc } from '@watchface/face';
import { useEffect, useState } from 'react';
import { LIT_LIMIT, LIT_NEAR, litPixels, type Lit } from '../render/lit';
import { useDesign } from '../store/designStore';

/** Long enough that dragging does not measure every step. */
const SETTLE_MS = 250;

export function useLit(): Lit | null {
  const doc = useDesign((s) => s.doc);
  const [lit, setLit] = useState<Lit | null>(null);
  useEffect(() => {
    const t = setTimeout(() => setLit(litPixels(doc)), SETTLE_MS);
    return () => clearTimeout(t);
  }, [doc]);
  return lit;
}

export type LitLevel = 'fine' | 'near' | 'over';

/** Judged on the number shown, so 15% never reads as over 15%. */
export function describeLit(lit: Lit, doc: WatchFaceDoc): { percent: number; level: LitLevel; text: string } {
  const percent = Math.round(lit.percent);
  const level = percent > LIT_LIMIT ? 'over' : percent >= LIT_NEAR ? 'near' : 'fine';
  const lights = `Always-On lights about ${percent}% of the screen`;
  const most = lit.most && doc.layers.length > 1 ? `, most of it “${lit.most.name}”` : '';
  const text = level === 'over' ? `${lights}${most}. Watches allow ${LIT_LIMIT}%.` : `${lights}. Watches allow ${LIT_LIMIT}%.`;
  return { percent, level, text };
}

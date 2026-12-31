import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { onAssetLoaded } from '../render/assets';
import { drawGuides, drawSelection } from '../render/selection';
import { renderFace } from '../render/faceRenderer';
import { CANVAS, type WatchFaceDoc } from '@watchface/face';
import { useDesign } from '../store/designStore';
import { useUI } from '../store/uiStore';

export const previewDate = () => new Date(useUI.getState().previewTime ?? Date.now());

const needsContinuous = (doc: WatchFaceDoc) => doc.layers.some((l) => l.visible && l.kind === 'analogHands' && l.second.enabled && l.sweep);

function makeTexture(size: number) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  return { canvas, ctx: canvas.getContext('2d')!, tex };
}

/**
 * The live face texture. It only repaints when something visible changed:
 * the document, selection, AOD, accent, the displayed second, or every frame
 * (throttled to ~30 fps) while a sweeping second hand is on screen.
 */
export function useFaceTexture(size = 1024) {
  const t = useMemo(() => makeTexture(size), [size]);
  const last = useRef({ key: '', sec: -1, at: 0 });
  const dirty = useRef(true);

  useEffect(() => {
    const off = onAssetLoaded(() => void (dirty.current = true));
    return () => void off();
  }, []);
  useEffect(() => () => t.tex.dispose(), [t]);

  useFrame((state) => {
    const doc = useDesign.getState().doc;
    const ui = useUI.getState();
    const date = previewDate();
    const sel = ui.exploded || ui.ambient ? null : ui.selectedId;
    const hov = ui.exploded || ui.ambient ? null : ui.hoverId;
    const key = `${doc.updatedAt}|${doc.layers.length}|${sel}|${hov}|${ui.ambient}|${ui.accentIndex}|${ui.previewTime ?? ''}|${Object.values(ui.sample)}|${ui.guides.x},${ui.guides.y}`;
    const sec = Math.floor(date.getTime() / 1000);
    const now = state.clock.elapsedTime;
    const continuous = !ui.ambient && needsContinuous(doc) && now - last.current.at > 1 / 30;
    const changed = dirty.current || key !== last.current.key || sec !== last.current.sec || continuous;
    if (!changed) return;

    renderFace(t.ctx, doc, date, {
      ambient: ui.ambient,
      accent: doc.accents[ui.accentIndex] ?? doc.accents[0],
      sample: ui.sample,
    });
    const scale = size / CANVAS;
    if (hov && hov !== sel) {
      const l = doc.layers.find((x) => x.id === hov);
      if (l) drawSelection(t.ctx, l, scale, true);
    }
    if (sel) {
      const l = doc.layers.find((x) => x.id === sel);
      if (l) drawSelection(t.ctx, l, scale);
    }
    if (sel) drawGuides(t.ctx, ui.guides, scale);
    t.tex.needsUpdate = true;
    dirty.current = false;
    last.current = { key, sec, at: now };
  });

  return t.tex;
}

/** One transparent texture per layer, for the exploded view. */
export function useLayerTexture(layerId: string, size = 512) {
  const t = useMemo(() => makeTexture(size), [size]);
  const last = useRef({ key: '', sec: -1 });
  useEffect(() => () => t.tex.dispose(), [t]);
  useFrame(() => {
    const doc = useDesign.getState().doc;
    const ui = useUI.getState();
    const date = previewDate();
    const key = `${doc.updatedAt}|${ui.accentIndex}|${ui.ambient}|${Object.values(ui.sample)}`;
    const sec = Math.floor(date.getTime() / 250);
    if (key === last.current.key && sec === last.current.sec) return;
    renderFace(t.ctx, doc, date, {
      onlyLayerId: layerId,
      transparent: true,
      ambient: ui.ambient,
      accent: doc.accents[ui.accentIndex] ?? doc.accents[0],
      sample: ui.sample,
    });
    t.tex.needsUpdate = true;
    last.current = { key, sec };
  });
  return t.tex;
}

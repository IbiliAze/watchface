import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { useRef } from 'react';
import * as THREE from 'three';
import { pickLayer } from '../render/bounds';
import { CANVAS, CENTER, type Layer } from '@watchface/face';
import { handleAt, NO_GUIDES, resize, snap, type HandleId } from '../render/edit';
import { useDesign } from '../store/designStore';
import { useUI } from '../store/uiStore';
import { FACE_R } from './geometry';
import { useFaceTexture } from './useFaceTexture';

type Controls = { enabled: boolean } | null;

/** How near a handle counts as holding it, in face pixels. A finger covers more than a pointer. */
const reach = (e: { pointerType?: string }) => (e.pointerType === 'touch' ? 26 : 12);
const CURSORS: Record<HandleId, string> = {
  nw: 'nwse-resize',
  se: 'nwse-resize',
  ne: 'nesw-resize',
  sw: 'nesw-resize',
  n: 'ns-resize',
  s: 'ns-resize',
  e: 'ew-resize',
  w: 'ew-resize',
};
const selectedLayer = () => {
  const id = useUI.getState().selectedId;
  return useDesign.getState().doc.layers.find((l) => l.id === id && l.visible && !l.locked);
};
const plane = new THREE.Plane();
const hit = new THREE.Vector3();
const normal = new THREE.Vector3();

/**
 * The live display. Pointer input is converted from the 3D ray to face pixels,
 * so layers can be dragged directly on the watch from any viewing angle.
 * Drag = move (snaps to the face and to other layers; Alt lets go), Shift+drag = rotate, a handle = resize.
 */
export function FaceScreen() {
  const tex = useFaceTexture();
  const mesh = useRef<THREE.Mesh>(null);
  const mat = useRef<THREE.MeshBasicMaterial>(null);
  const controls = useThree((s) => s.controls) as Controls;
  const canvas = useThree((s) => s.gl.domElement);
  const drag = useRef<{
    id: string;
    mode: 'move' | 'rotate' | HandleId;
    start: { x: number; y: number };
    orig: Layer;
    moved: boolean;
  } | null>(null);

  /** World ray → face px via the face plane (works even off the mesh while dragging). */
  const toFace = (ray: THREE.Ray) => {
    const m = mesh.current!;
    normal.set(0, 0, 1).transformDirection(m.matrixWorld);
    plane.setFromNormalAndCoplanarPoint(normal, hit.setFromMatrixPosition(m.matrixWorld));
    if (!ray.intersectPlane(plane, hit)) return null;
    m.worldToLocal(hit);
    return { x: CENTER + (hit.x / FACE_R) * CENTER, y: CENTER - (hit.y / FACE_R) * CENTER };
  };

  const onDown = (e: ThreeEvent<PointerEvent>) => {
    const ui = useUI.getState();
    if (ui.exploded || ui.ambient || e.button !== 0) return;
    const p = toFace(e.ray);
    if (!p) return;
    const doc = useDesign.getState().doc;
    const held = selectedLayer();
    const handle = held ? handleAt(held, p, reach(e)) : null;
    const layer = handle ? held! : pickLayer(doc, p.x, p.y);
    e.stopPropagation();
    ui.select(layer?.id ?? null);
    // Full-face backgrounds select on click but let the drag orbit the camera.
    if (!layer || layer.kind === 'background') return;
    if (controls) controls.enabled = false;
    (e.target as Element).setPointerCapture?.(e.pointerId);
    drag.current = {
      id: layer.id,
      mode: handle ?? (e.shiftKey ? 'rotate' : 'move'),
      start: p,
      orig: layer,
      moved: false,
    };
  };

  const onMove = (e: ThreeEvent<PointerEvent>) => {
    const p = toFace(e.ray);
    if (!p) return;
    const d = drag.current;
    if (!d) {
      const ui = useUI.getState();
      if (ui.exploded || ui.ambient) return;
      const held = selectedLayer();
      const handle = held ? handleAt(held, p, reach(e)) : null;
      const l = handle ? held! : pickLayer(useDesign.getState().doc, p.x, p.y);
      const id = l && l.kind !== 'background' ? l.id : null;
      canvas.style.cursor = handle ? CURSORS[handle] : id ? 'move' : '';
      if (id !== ui.hoverId) ui.set({ hoverId: id });
      return;
    }
    e.stopPropagation();
    if (!d.moved) {
      if (Math.hypot(p.x - d.start.x, p.y - d.start.y) < 2) return;
      d.moved = true;
      useUI.getState().set({ editing: true });
    }
    const { updateLayer } = useDesign.getState();
    if (d.mode !== 'rotate' && d.mode !== 'move') {
      const size = resize(d.orig, d.mode, d.start, p);
      updateLayer(d.id, (l) => void Object.assign(l, size), `drag:${d.id}`);
    } else if (d.mode === 'rotate') {
      const a0 = Math.atan2(d.start.y - d.orig.y, d.start.x - d.orig.x);
      const a1 = Math.atan2(p.y - d.orig.y, p.x - d.orig.x);
      let rot = d.orig.rotation + ((a1 - a0) * 180) / Math.PI;
      if (e.altKey) rot = Math.round(rot / 15) * 15;
      updateLayer(d.id, (l) => void (l.rotation = Math.round(rot * 10) / 10), `drag:${d.id}`);
    } else {
      let x = d.orig.x + (p.x - d.start.x);
      let y = d.orig.y + (p.y - d.start.y);
      const caught = e.altKey ? null : snap(d.orig, { x, y }, useDesign.getState().doc.layers);
      if (caught) ({ x, y } = caught);
      useUI.getState().set({ guides: caught?.guides ?? NO_GUIDES });
      x = Math.max(0, Math.min(CANVAS, Math.round(x)));
      y = Math.max(0, Math.min(CANVAS, Math.round(y)));
      updateLayer(
        d.id,
        (l) => {
          l.x = x;
          l.y = y;
        },
        `drag:${d.id}`,
      );
    }
  };

  const end = (e: ThreeEvent<PointerEvent>) => {
    if (!drag.current) return;
    (e.target as Element).releasePointerCapture?.(e.pointerId);
    drag.current = null;
    if (controls) controls.enabled = true;
    useUI.getState().set({ editing: false, guides: NO_GUIDES });
  };

  // Dim the panel when the exploded view takes over, and slightly in AOD.
  useFrame((_, dt) => {
    if (!mat.current) return;
    const ui = useUI.getState();
    const target = ui.exploded ? 0.0 : 1;
    const c = mat.current.color;
    const v = THREE.MathUtils.lerp(c.r, target, 1 - Math.exp(-dt * 7));
    c.setScalar(v);
  });

  return (
    <mesh
      ref={mesh}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={end}
      onPointerCancel={end}
      onPointerLeave={() => {
        if (drag.current) return;
        canvas.style.cursor = '';
        useUI.getState().set({ hoverId: null });
      }}
    >
      <circleGeometry args={[FACE_R, 128]} />
      <meshBasicMaterial ref={mat} map={tex} toneMapped={false} />
    </mesh>
  );
}

import { Html } from '@react-three/drei';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import type { Layer } from '@watchface/face';
import { useDesign } from '../store/designStore';
import { useUI } from '../store/uiStore';
import { cx } from '../components/common/controls';
import css from './ExplodedLayers.module.css';
import { FACE_R } from './geometry';
import { useLayerTexture } from './useFaceTexture';

const SPACING = 0.42;

function LayerPlane({ layer, index }: { layer: Layer; index: number }) {
  const tex = useLayerTexture(layer.id);
  const group = useRef<THREE.Group>(null);
  const ring = useRef<THREE.MeshBasicMaterial>(null);
  const face = useRef<THREE.MeshBasicMaterial>(null);
  const glass = useRef<THREE.MeshPhysicalMaterial>(null);
  const [hover, setHover] = useState(false);
  const selected = useUI((s) => s.selectedId === layer.id);
  const label = useRef<HTMLDivElement>(null);

  useFrame((_, dt) => {
    const g = group.current;
    if (!g) return;
    const exploded = useUI.getState().exploded;
    const k = 1 - Math.exp(-dt * 6);
    // Stagger so planes peel off one after another.
    const stagger = 1 - Math.exp(-dt * (6 - Math.min(index, 8) * 0.35));
    const targetZ = exploded ? 0.12 + index * SPACING + (hover ? 0.12 : 0) : 0;
    g.position.z = THREE.MathUtils.lerp(g.position.z, targetZ, stagger);
    const vis = exploded ? 1 : 0;
    const o = THREE.MathUtils.lerp(face.current!.opacity, vis, k);
    face.current!.opacity = o;
    glass.current!.opacity = o * (selected ? 0.16 : hover ? 0.12 : 0.07);
    ring.current!.opacity = o * (selected ? 0.95 : hover ? 0.7 : 0.28);
    g.visible = o > 0.01;
    if (label.current) label.current.style.opacity = String(o);
  });

  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    useUI.getState().select(layer.id);
  };

  return (
    <group ref={group} visible={false}>
      <mesh
        onClick={onClick}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHover(true);
        }}
        onPointerOut={() => setHover(false)}
        renderOrder={20 + index}
      >
        <circleGeometry args={[FACE_R, 96]} />
        <meshPhysicalMaterial ref={glass} transparent color="#c8d4ff" roughness={0.2} metalness={0} depthWrite={false} opacity={0} />
      </mesh>
      <mesh renderOrder={21 + index} raycast={() => null}>
        <circleGeometry args={[FACE_R, 96]} />
        <meshBasicMaterial ref={face} map={tex} transparent depthWrite={false} toneMapped={false} opacity={0} />
      </mesh>
      <mesh renderOrder={22 + index} raycast={() => null}>
        <ringGeometry args={[FACE_R, FACE_R + 0.012, 128]} />
        <meshBasicMaterial ref={ring} color={selected ? '#86a8ff' : '#ffffff'} transparent depthWrite={false} opacity={0} />
      </mesh>
      {/* Index chip on the rim; the name expands only for the hovered/selected plane so labels never pile up. */}
      <Html position={[-FACE_R * 0.72, FACE_R * 0.72, 0]} center style={{ pointerEvents: 'none' }} zIndexRange={[20 + index, 0]}>
        <div ref={label} className={cx(css.label, selected && css.selected, (selected || hover) && css.open)} style={{ opacity: 0 }}>
          {index + 1}
          <span className={css.name}>{layer.name}</span>
        </div>
      </Html>
    </group>
  );
}

/** Each visible layer lifts out of the display onto its own glass plane. */
export function ExplodedLayers() {
  const layers = useDesign((s) => s.doc.layers);
  const exploded = useUI((s) => s.exploded);
  const [mounted, setMounted] = useState(exploded);
  // Keep planes mounted briefly after collapsing so they can animate back in.
  useEffect(() => {
    if (exploded) {
      setMounted(true);
      return;
    }
    const t = setTimeout(() => setMounted(false), 900);
    return () => clearTimeout(t);
  }, [exploded]);
  if (!mounted) return null;
  const visible = layers.filter((l) => l.visible);
  return (
    <group position={[0, 0, 0.005]}>
      {visible.map((l, i) => (
        <LayerPlane key={l.id} layer={l} index={i} />
      ))}
    </group>
  );
}

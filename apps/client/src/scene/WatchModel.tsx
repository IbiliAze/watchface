import { RoundedBox } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import * as THREE from 'three';
import type { CaseFinish, DeviceId, StrapStyle } from '@watchface/face';
import { bezelGeometry, cushionCaseGeometry, roundCaseGeometry, strapGeometry, wristCurve } from './geometry';

/**
 * Procedural, generic watch bodies (no brand assets): round, classic with a
 * knurled rotating bezel, and a cushion ("squircle") case.
 */
interface Spec {
  outerR: number;
  bezelInnerR: number;
  lugY: number;
  lugs: boolean;
  bezel: boolean;
  cushion: boolean;
  glassZ: number;
}

export const DEVICES: Record<DeviceId, Spec & { label: string }> = {
  round44: { label: 'Round 44', outerR: 1.2, bezelInnerR: 1.045, lugY: 1.22, lugs: true, bezel: false, cushion: false, glassZ: 0.115 },
  round40: { label: 'Round 40', outerR: 1.13, bezelInnerR: 1.035, lugY: 1.16, lugs: true, bezel: false, cushion: false, glassZ: 0.115 },
  classic: { label: 'Classic', outerR: 1.2, bezelInnerR: 1.045, lugY: 1.22, lugs: true, bezel: true, cushion: false, glassZ: 0.12 },
  cushion: { label: 'Cushion', outerR: 1.3, bezelInnerR: 1.06, lugY: 1.28, lugs: false, bezel: true, cushion: true, glassZ: 0.13 },
};

export const FINISHES: Record<CaseFinish, { label: string; color: string; roughness: number }> = {
  graphite: { label: 'Graphite', color: '#2e2f35', roughness: 0.3 },
  silver: { label: 'Silver', color: '#d7dade', roughness: 0.2 },
  gold: { label: 'Gold', color: '#d9b779', roughness: 0.24 },
  titanium: { label: 'Titanium', color: '#8f8b84', roughness: 0.4 },
};

/** Animates material colour/roughness toward a target so finish swaps glide. */
function useDampedMetal(finish: CaseFinish) {
  const mat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        metalness: 1,
        roughness: FINISHES[finish].roughness,
        color: FINISHES[finish].color,
        clearcoat: 0.35,
        clearcoatRoughness: 0.25,
        anisotropy: 0.45,
        side: THREE.DoubleSide,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  const target = useMemo(() => new THREE.Color(), []);
  useFrame((_, dt) => {
    const f = FINISHES[finish];
    const k = 1 - Math.exp(-dt * 6);
    mat.color.lerp(target.set(f.color), k);
    mat.roughness = THREE.MathUtils.lerp(mat.roughness, f.roughness, k);
  });
  useEffect(() => () => mat.dispose(), [mat]);
  return mat;
}

function leatherGrain() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(256, 256);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 128 + (Math.random() - 0.5) * 90;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2, 4);
  return t;
}

function Strap({ spec, style, color }: { spec: Spec; style: StrapStyle; color: string }) {
  const geo = useMemo(
    () => strapGeometry(wristCurve(spec.lugY), spec.cushion ? 1.02 : 0.86, style === 'leather' ? 0.07 : 0.1),
    [spec, style],
  );
  const grain = useMemo(() => (style === 'leather' ? leatherGrain() : null), [style]);
  const mat = useRef<THREE.MeshPhysicalMaterial>(null);
  const target = useMemo(() => new THREE.Color(color), [color]);
  useFrame((_, dt) => mat.current?.color.lerp(target, 1 - Math.exp(-dt * 6)));
  useEffect(() => () => geo.dispose(), [geo]);
  return (
    <mesh geometry={geo} castShadow>
      <meshPhysicalMaterial
        ref={mat}
        roughness={style === 'leather' ? 0.72 : 0.5}
        sheen={style === 'sport' ? 0.6 : 0.2}
        sheenRoughness={0.6}
        clearcoat={style === 'leather' ? 0.15 : 0}
        bumpMap={grain ?? undefined}
        bumpScale={grain ? 0.6 : 0}
      />
    </mesh>
  );
}

function ClassicBezel({ spec, metal }: { spec: Spec; metal: THREE.Material }) {
  const inner = spec.bezelInnerR - 0.005;
  const outer = spec.outerR + 0.05;
  const geo = useMemo(() => bezelGeometry(inner, outer), [inner, outer]);
  const knurls = useRef<THREE.InstancedMesh>(null);
  const marks = useRef<THREE.InstancedMesh>(null);
  const COUNT = 120;

  useEffect(() => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const s = new THREE.Vector3(1, 1, 1);
    for (let i = 0; i < COUNT; i++) {
      const a = (i / COUNT) * Math.PI * 2;
      q.setFromAxisAngle(new THREE.Vector3(0, 0, 1), a);
      m.compose(new THREE.Vector3(Math.cos(a) * outer, Math.sin(a) * outer, 0.15), q, s);
      knurls.current?.setMatrixAt(i, m);
    }
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * Math.PI * 2;
      const r = (inner + outer) / 2 - 0.01;
      q.setFromAxisAngle(new THREE.Vector3(0, 0, 1), a - Math.PI / 2);
      const major = i % 5 === 0;
      s.set(major ? 1.6 : 0.7, major ? 1 : 0.6, 1);
      m.compose(new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, 0.201), q, s);
      marks.current?.setMatrixAt(i, m);
    }
    if (knurls.current) knurls.current.instanceMatrix.needsUpdate = true;
    if (marks.current) marks.current.instanceMatrix.needsUpdate = true;
  }, [inner, outer]);

  return (
    <group>
      <mesh geometry={geo} material={metal} />
      <instancedMesh ref={knurls} args={[undefined, undefined, COUNT]} material={metal}>
        <boxGeometry args={[0.03, 0.022, 0.085]} />
      </instancedMesh>
      <instancedMesh ref={marks} args={[undefined, undefined, 60]}>
        <boxGeometry args={[0.012, 0.09, 0.004]} />
        <meshStandardMaterial color="#0b0b0e" roughness={0.6} />
      </instancedMesh>
    </group>
  );
}

export function WatchModel({
  device,
  finish,
  strap,
  strapColor,
  children,
}: {
  device: DeviceId;
  finish: CaseFinish;
  strap: StrapStyle;
  strapColor: string;
  children?: ReactNode;
}) {
  const spec = DEVICES[device];
  const metal = useDampedMetal(finish);
  const caseGeo = useMemo(
    () => (spec.cushion ? cushionCaseGeometry(spec.outerR, spec.bezelInnerR) : roundCaseGeometry(spec.outerR, spec.bezelInnerR)),
    [spec],
  );
  useEffect(() => () => caseGeo.dispose(), [caseGeo]);
  const sideX = spec.cushion ? spec.outerR + 0.05 : spec.outerR + 0.02;

  return (
    <group>
      <mesh geometry={caseGeo} material={metal} castShadow />
      {spec.bezel && <ClassicBezel spec={spec} metal={metal} />}

      {/* Back plate (sensor window) */}
      <mesh position={[0, 0, spec.cushion ? -0.255 : -0.285]} rotation={[Math.PI, 0, 0]}>
        <circleGeometry args={[0.7, 64]} />
        <meshPhysicalMaterial color="#111216" roughness={0.15} clearcoat={1} />
      </mesh>

      {spec.lugs &&
        [-1, 1].map((sy) =>
          [-1, 1].map((sx) => (
            <RoundedBox
              key={`${sx}${sy}`}
              args={[0.13, 0.3, 0.2]}
              radius={0.055}
              smoothness={4}
              position={[sx * 0.49, sy * (spec.outerR - 0.04), -0.11]}
              rotation={[sy * 0.32, 0, 0]}
              material={metal}
            />
          )),
        )}

      {/* Side buttons */}
      {[0.34, -0.34].map((y) => (
        <RoundedBox key={y} args={[0.1, 0.26, 0.13]} radius={0.04} smoothness={4} position={[sideX, y, -0.07]} material={metal} />
      ))}

      <Strap spec={spec} style={strap} color={strapColor} />

      {/* Display stack: black panel border, face content (children), sapphire glass */}
      <mesh position={[0, 0, 0.02]}>
        <circleGeometry args={[spec.bezelInnerR + 0.01, 96]} />
        <meshStandardMaterial color="#020203" roughness={0.4} />
      </mesh>
      <group position={[0, 0, 0.03]}>{children}</group>
      <mesh position={[0, 0, spec.glassZ]} renderOrder={10}>
        <circleGeometry args={[spec.bezelInnerR + 0.005, 96]} />
        {/* Black + additive blending = only the specular reflections show: a sapphire sheen. */}
        <meshPhysicalMaterial
          transparent
          blending={THREE.AdditiveBlending}
          color="#000000"
          roughness={0.04}
          metalness={0}
          clearcoat={1}
          clearcoatRoughness={0.02}
          envMapIntensity={2.5}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

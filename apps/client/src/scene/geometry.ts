import * as THREE from 'three';

/** Scene units: the display (face) has radius 1. */
export const FACE_R = 1;

/** Revolve a 2D profile (r, z) around the z axis (the watch's face normal). */
export function latheZ(profile: [number, number][], segments = 160) {
  const g = new THREE.LatheGeometry(
    profile.map(([r, z]) => new THREE.Vector2(r, z)),
    segments,
  );
  g.rotateX(Math.PI / 2); // lathe axis Y -> Z
  g.computeVertexNormals();
  return g;
}

/** Quarter-circle helper for smooth rounded profile corners. */
function corner(cx: number, cz: number, r: number, a0: number, a1: number, steps = 8): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i <= steps; i++) {
    const a = a0 + ((a1 - a0) * i) / steps;
    out.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]);
  }
  return out;
}

/** Round case: back plate → rounded flank → bezel lip around the glass. */
export function roundCaseGeometry(outerR: number, bezelInnerR: number) {
  const back = -0.26;
  const top = 0.13;
  const p: [number, number][] = [
    [0.0, back - 0.02],
    [outerR - 0.22, back - 0.02],
    ...corner(outerR - 0.12, back + 0.08, 0.12, -Math.PI / 2, 0),
    [outerR, top - 0.08],
    ...corner(outerR - 0.06, top - 0.06, 0.06, 0, Math.PI / 2),
    [bezelInnerR + 0.02, top],
    ...corner(bezelInnerR + 0.02, top - 0.02, 0.02, Math.PI / 2, Math.PI),
    [bezelInnerR, 0.02],
  ];
  return latheZ(p);
}

/** Rotating bezel ring for the Classic case. */
export function bezelGeometry(innerR: number, outerR: number) {
  const z0 = 0.1;
  const z1 = 0.2;
  const p: [number, number][] = [
    [innerR, z0],
    [innerR, z1 - 0.02],
    ...corner(innerR + 0.02, z1 - 0.02, 0.02, Math.PI, Math.PI / 2),
    [outerR - 0.035, z1],
    ...corner(outerR - 0.035, z1 - 0.035, 0.035, Math.PI / 2, 0),
    [outerR, z0],
  ];
  return latheZ(p);
}

/** Superellipse ("squircle") outline for the cushion case. */
export function squircleShape(half: number, n = 4.2, steps = 160) {
  const s = new THREE.Shape();
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * Math.PI * 2;
    const c = Math.cos(t);
    const sn = Math.sin(t);
    const x = half * Math.sign(c) * Math.pow(Math.abs(c), 2 / n);
    const y = half * Math.sign(sn) * Math.pow(Math.abs(sn), 2 / n);
    if (i === 0) s.moveTo(x, y);
    else s.lineTo(x, y);
  }
  return s;
}

export function cushionCaseGeometry(half: number, faceHoleR: number) {
  const shape = squircleShape(half);
  const hole = new THREE.Path();
  hole.absarc(0, 0, faceHoleR, 0, Math.PI * 2, true);
  shape.holes.push(hole);
  const depth = 0.3;
  const g = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.07,
    bevelSegments: 8,
    curveSegments: 96,
  });
  g.translate(0, 0, -depth / 2 - 0.04);
  g.computeVertexNormals();
  return g;
}

/**
 * Strap: sweeps a rounded-rectangle cross-section along a curve in the YZ plane
 * (the wrist loop). Built by hand so the profile never twists.
 */
export function strapGeometry(curve: THREE.Curve<THREE.Vector3>, width: number, thick: number, samples = 160, ring = 28) {
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const t = new THREE.Vector3();
  const n = new THREE.Vector3();
  // Superellipse cross-section: x across the strap, y through its thickness.
  const section: [number, number][] = [];
  for (let j = 0; j < ring; j++) {
    const a = (j / ring) * Math.PI * 2;
    const c = Math.cos(a);
    const s = Math.sin(a);
    section.push([(width / 2) * Math.sign(c) * Math.pow(Math.abs(c), 0.25), (thick / 2) * Math.sign(s) * Math.pow(Math.abs(s), 0.6)]);
  }
  for (let i = 0; i <= samples; i++) {
    const u = i / samples;
    const p = curve.getPointAt(u);
    curve.getTangentAt(u, t);
    // In-plane normal (YZ), perpendicular to the tangent.
    n.set(0, -t.z, t.y).normalize();
    for (let j = 0; j < ring; j++) {
      const [sx, sy] = section[j];
      pos.push(p.x + sx, p.y + n.y * sy, p.z + n.z * sy);
      uv.push(j / ring, u * 6);
    }
  }
  for (let i = 0; i < samples; i++) {
    for (let j = 0; j < ring; j++) {
      const a = i * ring + j;
      const b = i * ring + ((j + 1) % ring);
      const c = (i + 1) * ring + j;
      const d = (i + 1) * ring + ((j + 1) % ring);
      idx.push(a, c, b, b, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Wrist loop: leaves the top lug, wraps behind, returns to the bottom lug. */
export function wristCurve(lugY: number) {
  return new THREE.CatmullRomCurve3(
    [
      [0, lugY - 0.12, -0.12],
      [0, lugY + 0.28, -0.32],
      [0, lugY + 0.52, -0.95],
      [0, lugY + 0.4, -1.75],
      [0, lugY - 0.1, -2.35],
      [0, 0, -2.62],
      [0, -lugY + 0.1, -2.35],
      [0, -lugY - 0.4, -1.75],
      [0, -lugY - 0.52, -0.95],
      [0, -lugY - 0.28, -0.32],
      [0, -lugY + 0.12, -0.12],
    ].map(([x, y, z]) => new THREE.Vector3(x, y, z)),
    false,
    'centripetal',
  );
}

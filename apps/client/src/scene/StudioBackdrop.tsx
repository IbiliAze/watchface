import { SCHEMES } from '@watchface/tokens';
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useUI } from '../store/uiStore';

/**
 * The studio behind the watch: a grey sweep with one soft pool of light, so the watch is the only colour on screen.
 * Drawn inside WebGL so the bloom has an opaque canvas to work on.
 */
const vert = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.9999, 1.0); }
`;

const frag = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform float uAspect;
  uniform float uDim;
  uniform vec3 uEdge, uLight;

  // Interleaved gradient noise to kill banding in the soft gradient.
  float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }

  void main() {
    vec2 p = vUv - vec2(0.5, 0.56);
    p.x *= uAspect;
    vec3 col = mix(uLight, uEdge, smoothstep(0.0, 0.78, length(p))) * uDim;
    col += (ign(gl_FragCoord.xy) - 0.5) / 255.0;
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`;

const COLOURS = {
  dark: { edge: new THREE.Color(SCHEMES.dark.stage), light: new THREE.Color(SCHEMES.dark.stageLight) },
  light: { edge: new THREE.Color(SCHEMES.light.stage), light: new THREE.Color(SCHEMES.light.stageLight) },
};

export function StudioBackdrop() {
  const ref = useRef<THREE.ShaderMaterial>(null);
  const uniforms = useMemo(() => {
    const { edge, light } = COLOURS[useUI.getState().theme];
    return { uAspect: { value: 1 }, uDim: { value: 1 }, uEdge: { value: edge.clone() }, uLight: { value: light.clone() } };
  }, []);

  useFrame((state, dt) => {
    const m = ref.current;
    if (!m) return;
    const { theme, ambient } = useUI.getState();
    const k = 1 - Math.exp(-dt * 6);
    m.uniforms.uAspect.value = state.size.width / state.size.height;
    m.uniforms.uEdge.value.lerp(COLOURS[theme].edge, k);
    m.uniforms.uLight.value.lerp(COLOURS[theme].light, k);
    // The room goes dark with the watch in Always-On.
    m.uniforms.uDim.value = THREE.MathUtils.lerp(m.uniforms.uDim.value, ambient ? (theme === 'dark' ? 0.25 : 0.5) : 1, k);
  });

  return (
    <mesh frustumCulled={false} renderOrder={-1000}>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial ref={ref} vertexShader={vert} fragmentShader={frag} uniforms={uniforms} depthWrite={false} depthTest={false} />
    </mesh>
  );
}

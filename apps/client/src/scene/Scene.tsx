import { CameraControls, ContactShadows, Environment, Lightformer } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing';
import { Suspense, useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useDesign } from '../store/designStore';
import { prefersReducedMotion, useUI } from '../store/uiStore';
import { FOV, fitDistance } from './camera';
import { ExplodedLayers } from './ExplodedLayers';
import { FaceScreen } from './FaceScreen';
import { StudioBackdrop } from './StudioBackdrop';
import { WatchModel } from './WatchModel';

/** Studio lighting from soft light panels: crisp edge highlights on polished metal. */
function Studio() {
  const ambient = useUI((s) => s.ambient);
  return (
    <>
      <ambientLight intensity={ambient ? 0.05 : 0.25} />
      <directionalLight position={[3, 4, 5]} intensity={ambient ? 0.2 : 1.1} />
      <Environment resolution={256} frames={1}>
        <group rotation={[-Math.PI / 3, 0, 1]}>
          <Lightformer form="circle" intensity={ambient ? 1 : 4} rotation-x={Math.PI / 2} position={[0, 5, -9]} scale={2} />
          <Lightformer form="circle" intensity={ambient ? 0.5 : 2} rotation-y={Math.PI / 2} position={[-5, 1, -1]} scale={2} />
          <Lightformer form="circle" intensity={ambient ? 0.5 : 2} rotation-y={Math.PI / 2} position={[-5, -1, -1]} scale={2} />
          <Lightformer form="circle" intensity={ambient ? 0.5 : 2} rotation-y={-Math.PI / 2} position={[10, 1, 0]} scale={8} />
          <Lightformer
            form="ring"
            color="#8fa8ff"
            intensity={ambient ? 2 : 6}
            onUpdate={(self) => self.lookAt(0, 0, 0)}
            position={[10, 10, 0]}
            scale={10}
          />
        </group>
      </Environment>
    </>
  );
}

/**
 * Pose for the watch itself: an idle float plus a gentle pointer parallax, and a
 * three-quarter turn when the exploded layer view opens. Motion fades out while
 * dragging on the face so edits stay precise.
 */
function WatchRig() {
  const ref = useRef<THREE.Group>(null);
  const doc = useDesign((s) => s.doc);
  const reduced = useRef(prefersReducedMotion());
  const motion = useRef(1);

  useFrame((state, dt) => {
    const g = ref.current;
    if (!g) return;
    const { exploded, editing } = useUI.getState();
    const k = 1 - Math.exp(-dt * 4);
    motion.current = THREE.MathUtils.lerp(motion.current, editing || reduced.current ? 0 : 1, k);
    const t = state.clock.elapsedTime;
    const m = motion.current;
    const px = exploded ? 0 : state.pointer.x * m;
    const py = exploded ? 0 : state.pointer.y * m;
    const targetRY = exploded ? -0.62 : px * 0.12 + Math.sin(t * 0.5) * 0.03 * m;
    const targetRX = exploded ? 0.22 : -py * 0.09 + Math.sin(t * 0.7) * 0.02 * m;
    g.rotation.y = THREE.MathUtils.lerp(g.rotation.y, targetRY, k);
    g.rotation.x = THREE.MathUtils.lerp(g.rotation.x, targetRX, k);
    g.position.y = THREE.MathUtils.lerp(g.position.y, Math.sin(t * 0.9) * 0.045 * m, k);
    g.position.x = THREE.MathUtils.lerp(g.position.x, exploded ? 0.55 : 0, k);
  });

  return (
    <group ref={ref}>
      <WatchModel device={doc.device} finish={doc.finish} strap={doc.strap} strapColor={doc.strapColor}>
        <FaceScreen />
        <ExplodedLayers />
      </WatchModel>
    </group>
  );
}

function CameraRig() {
  const controls = useRef<CameraControls>(null);
  const reset = useUI((s) => s.cameraReset);
  const exploded = useUI((s) => s.exploded);
  const size = useThree((s) => s.size);

  const dist = fitDistance(size.width / size.height);

  useEffect(() => {
    const c = controls.current;
    if (!c) return;
    const smooth = !prefersReducedMotion();
    c.setLookAt(0, 0.1, exploded ? dist * 1.2 : dist, 0, 0, 0, smooth);
  }, [reset, exploded, dist]);

  return (
    <CameraControls
      ref={controls}
      makeDefault
      minDistance={4.2}
      maxDistance={24}
      minPolarAngle={Math.PI * 0.18}
      maxPolarAngle={Math.PI * 0.78}
      minAzimuthAngle={-Math.PI * 0.6}
      maxAzimuthAngle={Math.PI * 0.6}
      smoothTime={0.35}
      draggingSmoothTime={0.12}
      truckSpeed={0}
    />
  );
}

export function Scene() {
  const select = useUI((s) => s.select);
  const bumpReset = () => useUI.setState((s) => ({ cameraReset: s.cameraReset + 1 }));
  return (
    <Canvas
      style={{ position: 'absolute', inset: 0, touchAction: 'none' }}
      dpr={[1, 2]}
      shadows={false}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      camera={{ position: [0, 0.1, fitDistance(1)], fov: FOV, near: 0.1, far: 100 }}
      onPointerMissed={(e) => e.type === 'click' && select(null)}
      onDoubleClick={bumpReset}
    >
      <StudioBackdrop />
      <Suspense fallback={null}>
        <Studio />
        <WatchRig />
        <ContactShadows position={[0, -2.05, -1.2]} scale={7} blur={2.6} far={3.5} opacity={0.45} resolution={512} color="#000010" />
      </Suspense>
      <CameraRig />
      <EffectComposer multisampling={4}>
        <Bloom mipmapBlur intensity={0.35} luminanceThreshold={0.82} luminanceSmoothing={0.2} />
        <Vignette offset={0.3} darkness={0.35} />
      </EffectComposer>
    </Canvas>
  );
}

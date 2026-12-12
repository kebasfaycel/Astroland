'use client';

/**
 * A miniature live 3D planet for the left-hand card images — same
 * Solar System Scope maps, lighting and (for the ice giants) streak
 * relief as the main flight scene, slowly rotating. Rendering pauses
 * while the card is off-screen (IntersectionObserver).
 */

import { Component, Suspense, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { Canvas, useFrame, useLoader } from '@react-three/fiber';
import * as THREE from 'three';
import { makeStreakTexture } from './PlanetCanvasInner';

export type PlanetKind = 'mars' | 'jupiter' | 'uranus' | 'neptune' | 'moon' | 'saturn';

const TEX: Record<PlanetKind, string> = {
  mars: '/textures/2k_mars.jpg',
  jupiter: '/textures/2k_jupiter.jpg',
  uranus: '/textures/2k_uranus.jpg',
  neptune: '/textures/2k_neptune.jpg',
  moon: '/textures/2k_moon.jpg',
  saturn: '/textures/2k_saturn.jpg',
};

/* Same detail seeds as the main scene, so card and sky match. */
const DETAIL: Record<PlanetKind, { seed: number; bumpScale: number } | null> = {
  mars: null,
  jupiter: null,
  uranus: { seed: 71, bumpScale: 0.18 },
  neptune: { seed: 97, bumpScale: 0.3 },
  moon: null,
  saturn: null,
};

/* Saturn miniature: spinning globe + Cassini ring strip, ring UVs
   remapped radially exactly as in the main scene. */
/* Shared drag-to-spin state between the view handlers and the
   planet's frame loop: dragging rotates directly, releasing flings
   with decaying inertia on top of the cruise spin. */
interface DragState {
  dragging: boolean;
  lastX: number;
  delta: number;
  vel: number;
}

function spinWithDrag(mesh: THREE.Mesh | null, drag: DragState, dt: number) {
  if (!mesh) return;
  if (drag.dragging) {
    mesh.rotation.y += drag.delta;
    drag.delta = 0;
  } else {
    mesh.rotation.y += (0.18 + drag.vel) * dt;
    drag.vel *= Math.exp(-2.4 * dt);
    if (Math.abs(drag.vel) < 0.02) drag.vel = 0;
  }
}

function SaturnMini({ offsetX, radius, drag }: { offsetX: number; radius: number; drag: DragState }) {
  const [tex, ringTex] = useLoader(THREE.TextureLoader, [
    '/textures/2k_saturn.jpg',
    '/textures/2k_saturn_ring_alpha.png',
  ]);
  const meshRef = useRef<THREE.Mesh>(null);

  useMemo(() => {
    [tex, ringTex].forEach((t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
    });
  }, [tex, ringTex]);

  const ringGeo = useMemo(() => {
    const inner = radius * (9.2 / 7);
    const outer = radius * (14.8 / 7);
    const geo = new THREE.RingGeometry(inner, outer, 128, 1);
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    const v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      const t = (v.length() - inner) / (outer - inner);
      uv.setXY(i, 0.0557 + t * (0.9951 - 0.0557), 0.5);
    }
    return geo;
  }, [radius]);

  useEffect(() => {
    return () => ringGeo.dispose();
  }, [ringGeo]);

  useFrame((_, delta) => {
    spinWithDrag(meshRef.current, drag, delta);
  });

  return (
    <group position={[offsetX, 0, 0]}>
      <group rotation={[0, 0, 0.42]}>
        <mesh ref={meshRef}>
          <sphereGeometry args={[radius, 64, 48]} />
          <meshStandardMaterial map={tex} roughness={0.9} metalness={0} />
        </mesh>
        <mesh geometry={ringGeo} rotation={[-Math.PI / 2 + 0.12, 0, 0]}>
          <meshBasicMaterial map={ringTex} transparent side={THREE.DoubleSide} depthWrite={false} />
        </mesh>
      </group>
    </group>
  );
}

function MiniPlanet({ planet, offsetX, radius, drag }: { planet: PlanetKind; offsetX: number; radius: number; drag: DragState }) {
  const tex = useLoader(THREE.TextureLoader, TEX[planet]);
  const meshRef = useRef<THREE.Mesh>(null);

  useMemo(() => {
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
  }, [tex]);

  const detail = DETAIL[planet];
  const detailTex = useMemo(() => (detail ? makeStreakTexture(detail.seed) : null), [detail]);
  useEffect(() => {
    return () => {
      detailTex?.dispose();
    };
  }, [detailTex]);

  useFrame((_, delta) => {
    spinWithDrag(meshRef.current, drag, delta);
  });

  const mesh = (
    <mesh ref={meshRef}>
      <sphereGeometry args={[radius, 64, 48]} />
      {planet === 'mars' || planet === 'moon' ? (
        <meshStandardMaterial
          map={tex}
          bumpMap={tex}
          bumpScale={planet === 'moon' ? 0.6 : 0.4}
          roughness={0.95}
          metalness={0}
        />
      ) : (
        <meshStandardMaterial
          map={tex}
          bumpMap={detailTex ?? undefined}
          bumpScale={detail?.bumpScale ?? 0}
          roughness={0.85}
          metalness={0}
        />
      )}
    </mesh>
  );

  return (
    <group position={[offsetX, 0, 0]}>
      {planet === 'uranus' ? <group rotation={[0, 0, 1.15]}>{mesh}</group> : mesh}
    </group>
  );
}

/* Static sphere gradients used when WebGL is unavailable, fails, or
   the device is a phone: the page creates two long-lived WebGL
   canvases (particle sky + main scene) plus one per mini planet, and
   mobile browsers cap simultaneous contexts low enough that the
   extra six can get every context force-lost — or the tab killed.
   Phones/coarse pointers get the gradient sphere instead: zero
   extra contexts, same card composition. */
const FALLBACK_BG: Record<PlanetKind, string> = {
  moon:
    'radial-gradient(circle at 35% 32%, #e8edf0 0%, #aab4bc 42%, #5d6871 72%, #1c2229 100%)',
  mars: 'radial-gradient(circle at 35% 32%, #e8a06a 0%, #c96f3f 45%, #7a3b22 78%, #2b140d 100%)',
  jupiter:
    'radial-gradient(circle at 35% 32%, #e8d3ae 0%, #c9a06c 45%, #8a6844 75%, #241a12 100%)',
  saturn:
    'radial-gradient(circle at 35% 32%, #e8d9b0 0%, #cbb489 50%, #8a764f 78%, #221a10 100%)',
  uranus:
    'radial-gradient(circle at 35% 32%, #bfe8ea 0%, #7fc4cc 50%, #3d7d8c 80%, #0f242e 100%)',
  neptune:
    'radial-gradient(circle at 35% 32%, #8fb8f2 0%, #4a76c9 50%, #27407e 80%, #0a1526 100%)',
};

const SMALL_MQ = '(pointer: coarse), (max-width: 720px)';
function subscribeSmall(cb: () => void) {
  const mq = window.matchMedia(SMALL_MQ);
  mq.addEventListener('change', cb);
  return () => mq.removeEventListener('change', cb);
}
function useSmallDevice() {
  return useSyncExternalStore(
    subscribeSmall,
    () => window.matchMedia(SMALL_MQ).matches,
    () => false,
  );
}

class PlanetErrorBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

export default function PlanetView({
  planet,
  offsetX = 0,
  radius = 1.25,
}: {
  planet: PlanetKind;
  offsetX?: number;
  radius?: number;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(true);
  const dragRef = useRef<DragState>({ dragging: false, lastX: 0, delta: 0, vel: 0 });

  const dragDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const d = dragRef.current;
    d.dragging = true;
    d.lastX = e.clientX;
    d.vel = 0;
    d.delta = 0;
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const dragMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d.dragging) return;
    const dx = e.clientX - d.lastX;
    d.lastX = e.clientX;
    const rad = dx * 0.008;
    d.delta += rad;
    d.vel = d.vel * 0.65 + (rad / 0.016) * 0.35;
  };

  const dragUp = () => {
    dragRef.current.dragging = false;
  };

  const smallDevice = useSmallDevice();
  const fallback = (
    <div className="planet-view-fallback" style={{ backgroundImage: FALLBACK_BG[planet] }}>
      {planet === 'saturn' ? <span className="pv-fallback-ring" aria-hidden="true" /> : null}
    </div>
  );

  useEffect(() => {
    const el = rootRef.current;
    if (!el || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(
      (entries) => setActive(entries.some((e) => e.isIntersecting)),
      { threshold: 0.05 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div
      ref={rootRef}
      className="planet-view"
      aria-hidden="true"
      onPointerDown={dragDown}
      onPointerMove={dragMove}
      onPointerUp={dragUp}
      onPointerCancel={dragUp}
    >
      {smallDevice ? (
        fallback
      ) : (
      <PlanetErrorBoundary fallback={fallback}>
      <Canvas
        frameloop={active ? 'always' : 'never'}
        dpr={[1, 2]}
        gl={{ antialias: true, alpha: true }}
        camera={{ fov: 38, near: 0.1, far: 100, position: [0, 0, 4.4] }}
        onCreated={({ gl }) => {
          gl.setClearColor(0x000000, 0);
          gl.toneMappingExposure = 1.12;
        }}
      >
        <ambientLight intensity={0.25} color="#8899bb" />
        <directionalLight intensity={3} color="#fff1dd" position={[3, -1, 4]} />
        <hemisphereLight intensity={0.3} color="#2a425e" groundColor="#05070a" />
        <Suspense fallback={null}>
          {planet === 'saturn' ? (
            <SaturnMini offsetX={offsetX} radius={radius} drag={dragRef.current} />
          ) : (
            <MiniPlanet planet={planet} offsetX={offsetX} radius={radius} drag={dragRef.current} />
          )}
        </Suspense>
      </Canvas>
      </PlanetErrorBoundary>
      )}
    </div>
  );
}

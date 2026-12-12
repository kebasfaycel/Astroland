'use client';

/**
 * The planet scene — Three.js via React Three Fiber.
 *
 * A transparent WebGL canvas fixed behind the page. Scrolling flies
 * the camera from world to world: Earth → Moon → Mars → Jupiter →
 * Saturn → Uranus → Neptune. If
 * WebGL is unavailable (or calm mode is on) the page simply rests
 * over the React Bits particle background — content never depends
 * on this scene. (The starfield itself now lives in the React Bits
 * Particles layer; see BackgroundSky.)
 *
 * Planet surfaces are real equirectangular maps from Solar System
 * Scope (NASA-derived, CC BY 4.0) in public/textures/: Earth day /
 * night-lights / clouds / normal / roughness (converted from the
 * specular TIFF by inverting it, so oceans are smooth and land is
 * rough), Moon, Mars, Jupiter, Saturn + ring strip, Uranus, Neptune.
 */

import { Suspense, useEffect, useMemo, useRef, type RefObject } from 'react';
import { Canvas, useFrame, useLoader } from '@react-three/fiber';
import * as THREE from 'three';
import { dismissIntro } from '@/lib/intro';

/* ---------------- Maps (public/textures, Solar System Scope, CC BY 4.0) ---------------- */
const TEX = {
  earthDay: '/textures/2k_earth_daymap.jpg',
  earthNight: '/textures/2k_earth_nightmap.jpg',
  earthClouds: '/textures/2k_earth_clouds.jpg',
  earthNormal: '/textures/earth_normal.jpg',
  earthRoughness: '/textures/earth_roughness.jpg',
  moon: '/textures/2k_moon.jpg',
  mars: '/textures/2k_mars.jpg',
  jupiter: '/textures/2k_jupiter.jpg',
  saturn: '/textures/2k_saturn.jpg',
  saturnRing: '/textures/2k_saturn_ring_alpha.png',
  uranus: '/textures/2k_uranus.jpg',
  neptune: '/textures/2k_neptune.jpg',
} as const;

/* The ring strip's painted band spans u ≈ 0.056–0.995 (measured from
   the alpha channel); RingGeometry UVs are remapped radially onto it. */
const RING_U0 = 0.0557;
const RING_U1 = 0.9951;

/* Cloud-streak relief for the ice giants: Solar System Scope only
   publishes 2K maps for Uranus/Neptune and both are nearly featureless
   at disc scale, so a generated streak field (stretched horizontally,
   seeded per planet) gives their close stops real limb detail under
   the sun as bump relief. */
export function makeStreakTexture(seed: number): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  let s = seed >>> 0;
  const rnd = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) {
    const y = rnd() * h;
    const len = 40 + rnd() * 260;
    const x = rnd() * w;
    const light = rnd() > 0.5;
    ctx.globalAlpha = 0.05 + rnd() * 0.16;
    ctx.fillStyle = light ? '#c8c8c8' : '#484848';
    ctx.beginPath();
    ctx.ellipse(x, y, len, 0.6 + rnd() * 2.4, (rnd() - 0.5) * 0.04, 0, Math.PI * 2);
    ctx.fill();
    /* wrap the seam */
    ctx.beginPath();
    ctx.ellipse(x - w, y, len, 1.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 2600; i++) {
    ctx.globalAlpha = 0.04 + rnd() * 0.1;
    ctx.fillStyle = rnd() > 0.5 ? '#b4b4b4' : '#5a5a5a';
    ctx.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 14, 1);
  }
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

function makeGlowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.25, 'rgba(255,255,255,0.45)');
  g.addColorStop(0.6, 'rgba(255,255,255,0.12)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* ---------------- Positions + camera keyframes ---------------- */
const V3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/* Positions along the flight path: widely spaced and bending left/right
   in plan view, so from any stop the next world is a small, fogged
   teaser — never a giant behind the text. */
const POS = {
  earth: V3(0, 0, 0),
  moon: V3(20, 3, -60),
  mars: V3(40, -5, -140),
  jupiter: V3(-24, 3, -222),
  saturn: V3(-14, 5, -318),
  uranus: V3(26, -3, -412),
  neptune: V3(-24, -1, -500),
};

interface CamKey {
  cam: THREE.Vector3;
  tgt: THREE.Vector3;
  /* world this stop frames (used for portrait placement) */
  p: THREE.Vector3;
}

const KEYS: CamKey[] = [
  /* Earth hero — planet extreme right, clear of the left-hand text
     column. Pulled back so it sits smaller in frame (centre ≈ 78% of
     width, ≈54% of height) with its limb inside the frame. */
  { cam: V3(14.5, 5.1, 26.1), tgt: V3(-7.7, -0.6, 6.3), p: POS.earth },
  /* Moon — close three-quarter phase, right of the transmissions column */
  { cam: V3(16, 4.5, -51), tgt: V3(17.7, 2.5, -60.6), p: POS.moon },
  /* Mars */
  { cam: V3(32.5, -1.7, -125), tgt: V3(36.1, -5.7, -141.2), p: POS.mars },
  /* Jupiter — the largest world, framed wide enough that the banded
     disc and its storms fill the backdrop clear of the text */
  { cam: V3(-44, 10, -182), tgt: V3(-32, 1, -224), p: POS.jupiter },
  /* Saturn — close enough that the rings span the frame, as in the
     reference imagery; planet still clears the timeline text */
  { cam: V3(-33.7, 11.6, -288.5), tgt: V3(-22, 3.1, -321.5), p: POS.saturn },
  /* Uranus — detailed close stop */
  { cam: V3(17, 0, -394), tgt: V3(20.4, -3.8, -413.7), p: POS.uranus },
  /* Neptune — the last stop */
  { cam: V3(-33, 2, -482), tgt: V3(-29.6, -1.8, -501.7), p: POS.neptune },
];

const INTRO_CAM = V3(34, 16, 52);
const INTRO_TGT = V3(-4, 2, -4);
const FINALE_KEY = KEYS[KEYS.length - 1];

const smoothstep = (t: number) => t * t * (3 - 2 * t);
const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

/* ---------------- Atmosphere (fresnel glow, manual fog) ---------------- */
const atmosphereMats = new Set<THREE.ShaderMaterial>();

function Atmosphere({ radius, color, intensity = 0.55 }: { radius: number; color: string; intensity?: number }) {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          c: { value: new THREE.Color(color) },
          uFogColor: { value: new THREE.Color(0x000000) },
          uFogNear: { value: 35 },
          uFogFar: { value: 215 },
          uIntensity: { value: intensity },
        },
        vertexShader: `
          varying vec3 vNormal;
          varying float vDepth;
          void main() {
            vNormal = normalize(normalMatrix * normal);
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            vDepth = -mv.z;
            gl_Position = projectionMatrix * mv;
          }`,
        fragmentShader: `
          uniform vec3 c;
          uniform vec3 uFogColor;
          uniform float uFogNear;
          uniform float uFogFar;
          uniform float uIntensity;
          varying vec3 vNormal;
          varying float vDepth;
          void main() {
            float intensity = pow(max(0.0, 0.68 - dot(vNormal, vec3(0.0, 0.0, 1.0))), 3.0) * uIntensity;
            /* manual fog: distant atmospheres fade out instead of glowing
               through the scene fog like stray rings */
            float f = smoothstep(uFogNear, uFogFar, vDepth);
            gl_FragColor = vec4(mix(c, uFogColor, f), 1.0) * intensity * (1.0 - f);
          }`,
        blending: THREE.AdditiveBlending,
        side: THREE.BackSide,
        transparent: true,
        depthWrite: false,
      }),
    [color, intensity],
  );

  useEffect(() => {
    atmosphereMats.add(mat);
    return () => {
      atmosphereMats.delete(mat);
      mat.dispose();
    };
  }, [mat]);

  return (
    <mesh material={mat}>
      <sphereGeometry args={[radius * 1.15, 48, 32]} />
    </mesh>
  );
}

/* Soft additive nebula glows behind the flight path (the particle
   starfield itself is the React Bits layer underneath). */
const NEBULAE: Array<{ pos: [number, number, number]; scale: number; color: string; opacity: number }> = [
  { pos: [-140, 60, -260], scale: 340, color: '#1d4d5a', opacity: 0.16 },
  { pos: [120, -40, -420], scale: 420, color: '#24365e', opacity: 0.14 },
  { pos: [30, 90, -620], scale: 480, color: '#2c3a5c', opacity: 0.1 },
];

/* ---------------- Scroll anchors + desired camera pose ---------------- */
const _portraitDir = new THREE.Vector3();
const _planetPos = new THREE.Vector3();
const _placedDir = new THREE.Vector3();
const _placedTgt = new THREE.Vector3();
const _right = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);

function desiredAt(
  anchorList: number[],
  scrollY: number,
  cameraFov: number,
  outPos: THREE.Vector3,
  outTgt: THREE.Vector3,
): number {
  const list = anchorList;
  let idx = 0;
  for (let i = 0; i < list.length; i++) if (scrollY >= list[i]) idx = i;
  const next = list[idx + 1] != null ? list[idx + 1] : scrollY + 1;
  const rawT = Math.min(1, Math.max(0, (scrollY - list[idx]) / Math.max(1, next - list[idx])));
  const t = smoothstep(rawT);
  const a = KEYS[Math.min(idx, KEYS.length - 1)];
  const b = KEYS[Math.min(idx + 1, KEYS.length - 1)];
  outPos.lerpVectors(a.cam, b.cam, t);
  outTgt.lerpVectors(a.tgt, b.tgt, t);

  /* Portrait phones: hfov collapses to ~20°, so (1) pull the camera back
     along the view axis until planets fit the width again, then
     (2) re-aim by rotating the view direction so the framed world lands
     at a chosen screen position (right of centre, lower half — the
     text column reads at the top on mobile, the planet sits below it)
     instead of trusting the landscape target offset. */
  const aspect = window.innerWidth / Math.max(1, window.innerHeight);
  if (aspect < 1) {
    const k = 1 - aspect;
    _portraitDir.subVectors(outPos, outTgt);
    const len = _portraitDir.length();
    if (len > 0) {
      /* Gentle pull-back (was 2.2×): planets render much larger on
         phones, filling the lower frame instead of shrinking away */
      _portraitDir.normalize().multiplyScalar(len * (1 + k * 1.0));
      outPos.copy(outTgt).add(_portraitDir);
    }
    /* Screen placement: framed world lands right-of-centre, lower half */
    {
      const vfov = THREE.MathUtils.degToRad(cameraFov);
      const hfov = 2 * Math.atan(Math.tan(vfov / 2) * aspect);
      _planetPos.lerpVectors(a.p, b.p, t);
      _placedDir.subVectors(_planetPos, outPos).normalize();
      /* yaw left + pitch up by fractions of the fov → planet sits
         right-of-centre and below middle, under the top-anchored text */
      _placedDir.applyAxisAngle(_up, 0.12 * hfov);
      _right.crossVectors(_placedDir, _up).normalize();
      _placedDir.applyAxisAngle(_right, 0.27 * vfov);
      _placedTgt.copy(outPos).addScaledVector(_placedDir, outPos.distanceTo(outTgt));
      outTgt.copy(_placedTgt);
    }
  }
  return idx + rawT;
}

/* ---------------- World: textured planets (suspends until maps load) ---------------- */
interface WorldProps {
  earthRef: RefObject<THREE.Mesh | null>;
  cloudsRef: RefObject<THREE.Mesh | null>;
  moonRef: RefObject<THREE.Mesh | null>;
  marsRef: RefObject<THREE.Mesh | null>;
  jupiterRef: RefObject<THREE.Mesh | null>;
  saturnRef: RefObject<THREE.Mesh | null>;
  uranusRef: RefObject<THREE.Mesh | null>;
  neptuneRef: RefObject<THREE.Mesh | null>;
}

function World({
  earthRef,
  cloudsRef,
  moonRef,
  marsRef,
  jupiterRef,
  saturnRef,
  uranusRef,
  neptuneRef,
}: WorldProps) {
  const [
    earthDay,
    earthNight,
    earthClouds,
    earthNormal,
    earthRoughness,
    moon,
    mars,
    jupiter,
    saturn,
    ring,
    uranus,
    neptune,
  ] = useLoader(THREE.TextureLoader, [
    TEX.earthDay,
    TEX.earthNight,
    TEX.earthClouds,
    TEX.earthNormal,
    TEX.earthRoughness,
    TEX.moon,
    TEX.mars,
    TEX.jupiter,
    TEX.saturn,
    TEX.saturnRing,
    TEX.uranus,
    TEX.neptune,
  ]);

  /* Colour maps are sRGB; data maps (clouds alpha, normal, roughness)
     stay linear. Anisotropy keeps surfaces sharp at grazing angles
     while the camera flies past. */
  useMemo(() => {
    const srgb = [earthDay, earthNight, moon, mars, jupiter, saturn, ring, uranus, neptune];
    srgb.forEach((t) => {
      t.colorSpace = THREE.SRGBColorSpace;
    });
    [
      earthDay,
      earthNight,
      earthClouds,
      earthNormal,
      earthRoughness,
      moon,
      mars,
      jupiter,
      saturn,
      ring,
      uranus,
      neptune,
    ].forEach((t) => {
      t.anisotropy = 8;
    });
  }, [
    earthDay,
    earthNight,
    earthClouds,
    earthNormal,
    earthRoughness,
    moon,
    mars,
    jupiter,
    saturn,
    ring,
    uranus,
    neptune,
  ]);

  const glow = useMemo(() => makeGlowTexture(), []);
  const uranusDetail = useMemo(() => makeStreakTexture(71), []);
  const neptuneDetail = useMemo(() => makeStreakTexture(97), []);

  const ringGeo = useMemo(() => {
    const inner = 9.2;
    const outer = 14.8;
    const geo = new THREE.RingGeometry(inner, outer, 160, 1);
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    const v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      const t = (v.length() - inner) / (outer - inner);
      uv.setXY(i, RING_U0 + t * (RING_U1 - RING_U0), 0.5);
    }
    return geo;
  }, []);

  useEffect(() => {
    return () => {
      ringGeo.dispose();
      glow.dispose();
      uranusDetail.dispose();
      neptuneDetail.dispose();
    };
  }, [ringGeo, glow, uranusDetail, neptuneDetail]);

  return (
    <>
      {/* Earth: day map + night lights + terrain normal + ocean
          roughness. The inner group carries Earth's real 23.4° axial
          tilt, so the rig's spin (mesh-local Y) turns the planet
          around its own tilted axis, poles leaning like the real
          world, instead of upright. */}
      <group position={POS.earth}>
        <group rotation={[0, 0, 0.409]}>
          <mesh ref={earthRef}>
            <sphereGeometry args={[6, 64, 48]} />
            <meshStandardMaterial
              map={earthDay}
              normalMap={earthNormal}
              normalScale={[0.8, 0.8]}
              roughnessMap={earthRoughness}
              roughness={1}
              metalness={0}
              emissiveMap={earthNight}
              emissive="#ffffff"
              emissiveIntensity={0.9}
            />
          </mesh>
          <mesh ref={cloudsRef}>
            <sphereGeometry args={[6.09, 64, 48]} />
            <meshLambertMaterial color="#ffffff" alphaMap={earthClouds} transparent opacity={0.5} depthWrite={false} />
          </mesh>
        </group>
      </group>

      {/* Moon */}
      <group position={POS.moon}>
        <mesh ref={moonRef}>
          <sphereGeometry args={[1.7, 64, 48]} />
          <meshStandardMaterial map={moon} bumpMap={moon} bumpScale={0.6} roughness={1} metalness={0} />
        </mesh>
      </group>

      {/* Mars */}
      <group position={POS.mars}>
        <mesh ref={marsRef}>
          <sphereGeometry args={[3.4, 64, 48]} />
          <meshStandardMaterial map={mars} bumpMap={mars} bumpScale={0.4} roughness={0.95} metalness={0} />
        </mesh>
      </group>

      {/* Jupiter — the largest world; a whisper of axial tilt keeps
          the banding from reading as a perfect disc */}
      <group position={POS.jupiter} rotation={[0, 0, 0.05]}>
        <mesh ref={jupiterRef}>
          <sphereGeometry args={[9.5, 96, 64]} />
          <meshStandardMaterial map={jupiter} roughness={0.85} metalness={0} />
        </mesh>
      </group>

      {/* Saturn + rings */}
      <group position={POS.saturn} rotation={[0, 0, 0.42]}>
        <mesh ref={saturnRef}>
          <sphereGeometry args={[7, 64, 48]} />
          <meshStandardMaterial map={saturn} roughness={0.9} metalness={0} />
        </mesh>
        <mesh geometry={ringGeo} rotation={[-Math.PI / 2 + 0.12, 0, 0]}>
          <meshBasicMaterial map={ring} transparent side={THREE.DoubleSide} depthWrite={false} />
        </mesh>
      </group>

      {/* Uranus — tipped right over on its side; streak relief carries
          the detail at its close stop */}
      <group position={POS.uranus} rotation={[0, 0, 1.15]}>
        <mesh ref={uranusRef}>
          <sphereGeometry args={[4.6, 96, 64]} />
          <meshStandardMaterial map={uranus} bumpMap={uranusDetail} bumpScale={0.18} roughness={0.82} metalness={0} />
        </mesh>
      </group>

      {/* Neptune */}
      <group position={POS.neptune}>
        <mesh ref={neptuneRef}>
          <sphereGeometry args={[4.4, 96, 64]} />
          <meshStandardMaterial map={neptune} bumpMap={neptuneDetail} bumpScale={0.3} roughness={0.82} metalness={0} />
        </mesh>
      </group>

      {/* No visible sun mesh: the star stays off-stage (its light does the
          work), so it never looms as a stray ball at the frame's edge. */}

      {NEBULAE.map((n, i) => (
        <sprite key={i} position={n.pos} scale={n.scale}>
          <spriteMaterial
            map={glow}
            color={n.color}
            transparent
            opacity={n.opacity}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            fog={false}
          />
        </sprite>
      ))}
    </>
  );
}

/* ---------------- Rig: camera flight ---------------- */
function PlanetRig({ calm }: { calm: boolean }) {
  const earthRef = useRef<THREE.Mesh>(null);
  const cloudsRef = useRef<THREE.Mesh>(null);
  const moonRef = useRef<THREE.Mesh>(null);
  const marsRef = useRef<THREE.Mesh>(null);
  const jupiterRef = useRef<THREE.Mesh>(null);
  const saturnRef = useRef<THREE.Mesh>(null);
  const uranusRef = useRef<THREE.Mesh>(null);
  const neptuneRef = useRef<THREE.Mesh>(null);

  const calmRef = useRef(calm);
  const startTimeRef = useRef(performance.now());
  const filmOffRef = useRef(location.search.indexOf('film=0') !== -1);
  const introDoneRef = useRef(calm || filmOffRef.current);
  const sceneLiveRef = useRef(false);
  const framesRef = useRef(0);
  const anchorListRef = useRef<number[]>([]);
  const pointerRef = useRef({ x: 0, y: 0 });
  /* Planet mouse-tilt: accumulated spins + smoothed pointer tilt */
  const earthSpinRef = useRef(0);
  const cloudSpinRef = useRef(0);
  const planetSpinsRef = useRef({ moon: 0, mars: 0, jupiter: 0, saturn: 0, uranus: 0, neptune: 0 });
  const tiltRef = useRef({ x: 0, y: 0 });
  const currentPosRef = useRef(calm ? FINALE_KEY.cam.clone() : INTRO_CAM.clone());
  const currentTgtRef = useRef(calm ? FINALE_KEY.tgt.clone() : INTRO_TGT.clone());
  const desiredPosRef = useRef(new THREE.Vector3());
  const desiredTgtRef = useRef(new THREE.Vector3());
  const segmentPosRef = useRef(new THREE.Vector3());
  const segmentTgtRef = useRef(new THREE.Vector3());

  function applyMotionClass() {
    const root = document.documentElement;
    root.classList.toggle('motion', !calmRef.current && sceneLiveRef.current);
    root.classList.toggle('scene-live', sceneLiveRef.current);
  }

  /* Calm changes (after the initial render): park the camera at the
     finale pose and end the intro flight, as the old listener did. */
  useEffect(() => {
    calmRef.current = calm;
    if (calm) {
      introDoneRef.current = true;
      dismissIntro();
    }
    applyMotionClass();
  }, [calm]);

  /* Intro overlay click / tour button: abandon the opening descent. */
  useEffect(() => {
    const skip = () => {
      introDoneRef.current = true;
    };
    window.addEventListener('astronomy:intro-skip', skip);
    return () => window.removeEventListener('astronomy:intro-skip', skip);
  }, []);

  /* Scroll anchors (recomputed on resize / font load) + pointer parallax */
  useEffect(() => {
    const computeAnchors = () => {
      const vh = window.innerHeight;
      const bands = Array.from(document.querySelectorAll<HTMLElement>('.band'));
      const list = bands.map((b) => b.offsetTop + b.offsetHeight / 2 - vh / 2);
      if (list.length) list[0] = 0;
      for (let i = 1; i < list.length; i++) {
        if (list[i] <= list[i - 1]) list[i] = list[i - 1] + 1;
      }
      anchorListRef.current = list;
    };
    computeAnchors();
    let fontsReady: Promise<unknown> | null = null;
    if (document.fonts && document.fonts.ready) fontsReady = document.fonts.ready.then(computeAnchors);
    window.addEventListener('resize', computeAnchors);

    const onPointerMove = (e: PointerEvent) => {
      /* Mouse only: touch scrolling shouldn't tilt the Earth */
      if (e.pointerType !== 'mouse') {
        pointerRef.current.x = 0;
        pointerRef.current.y = 0;
        return;
      }
      pointerRef.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointerRef.current.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    return () => {
      window.removeEventListener('resize', computeAnchors);
      window.removeEventListener('pointermove', onPointerMove);
      void fontsReady;
    };
  }, []);

  useFrame((state, delta) => {
    const camera = state.camera as THREE.PerspectiveCamera;
    const dt = Math.min(delta, 0.05);
    const elapsed = (performance.now() - startTimeRef.current) / 1000;
    const isCalm = calmRef.current;
    const desiredPos = desiredPosRef.current;
    const desiredTgt = desiredTgtRef.current;
    const segmentPos = segmentPosRef.current;
    const segmentTgt = segmentTgtRef.current;

    /* Desired pose: scroll keyframe, with the opening descent blended in */
    let journey = 0;
    if (isCalm) {
      desiredPos.copy(FINALE_KEY.cam);
      desiredTgt.copy(FINALE_KEY.tgt);
      journey = 7;
    } else {
      journey = desiredAt(anchorListRef.current, window.scrollY, camera.fov, segmentPos, segmentTgt);
      if (!introDoneRef.current) {
        const t = easeOutCubic(Math.min(1, elapsed / 3.2));
        desiredPos.lerpVectors(INTRO_CAM, segmentPos, t);
        desiredTgt.lerpVectors(INTRO_TGT, segmentTgt, t);
        if (t >= 1) introDoneRef.current = true;
      } else {
        desiredPos.copy(segmentPos);
        desiredTgt.copy(segmentTgt);
      }
      /* mouse parallax + idle drift */
      const pointer = pointerRef.current;
      desiredPos.x += pointer.x * 1.1;
      desiredPos.y += -pointer.y * 0.7 + Math.sin(elapsed * 0.25) * 0.12;
      desiredTgt.x += pointer.x * 0.5;
    }

    const k = 1 - Math.exp(-(isCalm ? 1.6 : 2.3) * dt);
    const currentPos = currentPosRef.current;
    const currentTgt = currentTgtRef.current;
    currentPos.lerp(desiredPos, k);
    currentTgt.lerp(desiredTgt, k);
    camera.position.copy(currentPos);
    camera.lookAt(currentTgt);

    /* Relax the fog toward the end of the journey, scaled to the actual
       camera distance (portrait pull-backs travel much farther out, and a
       fixed far plane would fog distant worlds invisible). */
    const sceneFog = state.scene.fog as THREE.Fog | null;
    if (sceneFog) {
      const finaleF = smoothstep(Math.min(1, Math.max(0, (journey - 6.15) / 1.3)));
      const camDist = currentPos.distanceTo(currentTgt);
      sceneFog.near = 35 + finaleF * Math.max(175, camDist * 0.35);
      sceneFog.far = 215 + finaleF * Math.max(1185, camDist * 2.4);
      atmosphereMats.forEach((m) => {
        m.uniforms.uFogNear.value = sceneFog.near;
        m.uniforms.uFogFar.value = sceneFog.far;
      });
    }

    if (!isCalm) {
      /* Earth turns visibly on its tilted axis (~0.055 rad/s — stately,
         not to scale); the clouds drift a touch faster than the
         surface beneath them, as real weather does. */
      earthSpinRef.current += 0.055 * dt;
      cloudSpinRef.current += 0.063 * dt;
      const spins = planetSpinsRef.current;
      spins.moon += 0.012 * dt;
      spins.mars += 0.018 * dt;
      spins.jupiter += 0.022 * dt;
      spins.saturn += 0.03 * dt;
      spins.uranus += 0.016 * dt;
      spins.neptune += 0.017 * dt;
    }

    /* Every planet follows the mouse through its axes: pointer X adds
       yaw on top of each planet's free spin, pointer Y pitches the
       globe. Smoothed so it glides rather than snaps; in Calm mode
       the tilt eases back to neutral. Saturn gets gentler pitch so
       its poles stay aligned with the (separate) ring plane; Earth's
       clouds lag slightly for atmosphere depth. */
    {
      const pointer = pointerRef.current;
      const targetX = isCalm ? 0 : pointer.y * 0.35;
      const targetY = isCalm ? 0 : pointer.x * 0.7;
      const damp = 1 - Math.exp(-3.2 * dt);
      const tilt = tiltRef.current;
      tilt.x += (targetX - tilt.x) * damp;
      tilt.y += (targetY - tilt.y) * damp;
      const spins = planetSpinsRef.current;
      const applyTilt = (
        ref: React.RefObject<THREE.Mesh | null>,
        spinValue: number,
        yawFactor: number,
        pitchFactor: number,
      ) => {
        if (ref.current) ref.current.rotation.set(tilt.x * pitchFactor, spinValue + tilt.y * yawFactor, 0);
      };
      /* Earth keeps a gentler pitch so its axial lean stays readable
         while the mouse still nudges the globe */
      applyTilt(earthRef, earthSpinRef.current, 1, 0.55);
      applyTilt(cloudsRef, cloudSpinRef.current, 0.6, 0.35);
      applyTilt(moonRef, spins.moon, 1, 1);
      applyTilt(marsRef, spins.mars, 1, 1);
      applyTilt(jupiterRef, spins.jupiter, 1, 0.85);
      applyTilt(saturnRef, spins.saturn, 0.8, 0.45);
      applyTilt(uranusRef, spins.uranus, 1, 0.8);
      applyTilt(neptuneRef, spins.neptune, 1, 1);
    }

    framesRef.current += 1;
    if (!sceneLiveRef.current && framesRef.current > 8) {
      sceneLiveRef.current = true;
      window.__sceneReady = true;
      applyMotionClass();
    }
    if (!introDoneRef.current && elapsed > 1.6) {
      /* the film has landed enough — reveal the page under the descent */
      dismissIntro();
    }
  });

  return (
    <Suspense fallback={null}>
      <World
        earthRef={earthRef}
        cloudsRef={cloudsRef}
        moonRef={moonRef}
        marsRef={marsRef}
        jupiterRef={jupiterRef}
        saturnRef={saturnRef}
        uranusRef={uranusRef}
        neptuneRef={neptuneRef}
      />
    </Suspense>
  );
}

/* ---------------- Canvas export ---------------- */
export default function PlanetCanvasInner({ calm }: { calm: boolean }) {
  const initialPos = calm ? FINALE_KEY.cam : INTRO_CAM;

  return (
    <Canvas
      dpr={[1, 2]}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      camera={{
        fov: 42,
        near: 0.1,
        far: 4000,
        position: initialPos.toArray() as [number, number, number],
      }}
      onCreated={({ gl }) => {
        gl.setClearColor(0x000000, 0);
        /* Filmic rolloff for the photographic look (not flat) */
        gl.toneMappingExposure = 1.12;
      }}
    >
      {/* Linear distance fog: future worlds fade into the dark until the
          end of the journey, where the rig relaxes it. */}
      <fog attach="fog" args={['#000000', 35, 215]} />

      <ambientLight intensity={0.22} color="#8899bb" />
      {/* Sun from front-right-below the flight path: three-quarter phase
          with a real terminator, so night sides fall dark (city lights
          and atmosphere rim carry them) instead of flat matte. */}
      <directionalLight intensity={3} color="#fff1dd" position={[60, -18, 55]} />
      <hemisphereLight intensity={0.3} color="#2a425e" groundColor="#05070a" />
      {/* Cool rim from the +x side: modelling light for the outer
         stops' camera-facing hemispheres. */}
      <directionalLight intensity={0.35} color="#bfd4e6" position={[90, 15, 25]} />

      <PlanetRig calm={calm} />
    </Canvas>
  );
}

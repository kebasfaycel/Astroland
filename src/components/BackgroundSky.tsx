'use client';

/**
 * Fixed background stack, bottom to top:
 *   1. `.sky-static` pure black (in layout, z -4) — no-JS fallback
 *   2. Milky Way photograph-map (z -3) — Solar System Scope star map,
 *      tilted diagonal and masked into the black
 *   3. React Bits Particles (z -2) — the drifting particle starfield
 *   4. Three.js planet scene (z -1) — transparent canvas over the rest
 *
 * Both WebGL layers are dynamically imported with ssr:false (they need
 * `window`), and the planet canvas sits behind an error boundary so a
 * WebGL failure still leaves the particle sky + readable content.
 * Calm mode pauses the particles and parks the planet camera.
 *
 * Scroll smoothness: a lerped rAF loop drifts the Milky Way and
 * particle layers in opposite directions with page progress and
 * briefly raises particle speed with scroll velocity, so the whole
 * sky flows with the flight instead of sitting still.
 */

import { Component, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import dynamic from 'next/dynamic';
import { useCalmMode } from './useCalmMode';

const Particles = dynamic(() => import('./reactbits/Particles'), { ssr: false });
const PlanetCanvasInner = dynamic(() => import('./PlanetCanvasInner'), { ssr: false });

class SceneErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (this.state.failed) return null;
    return this.props.children;
  }
}

function subscribeSmall(cb: () => void) {
  const mq = window.matchMedia('(max-width: 620px)');
  mq.addEventListener('change', cb);
  return () => mq.removeEventListener('change', cb);
}

export default function BackgroundSky() {
  const calm = useCalmMode();
  /* Fewer particles on phones: half the fill-rate/memory for the same sky */
  const smallScreen = useSyncExternalStore(
    subscribeSmall,
    () => window.matchMedia('(max-width: 620px)').matches,
    () => false,
  );
  const [particleSpeed, setParticleSpeed] = useState(0.1);
  const milkywayRef = useRef<HTMLDivElement>(null);
  const particlesWrapRef = useRef<HTMLDivElement>(null);
  const meteorsRef = useRef<HTMLDivElement>(null);
  const calmRef = useRef(calm);
  calmRef.current = calm;

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let raf = 0;
    let cur = window.scrollY;
    let prev = cur;

    const tick = () => {
      cur += (window.scrollY - cur) * 0.085;
      const vel = Math.abs(cur - prev);
      prev = cur;
      const max = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight,
      );
      const p = Math.min(1, Math.max(0, cur / max));
      if (milkywayRef.current) {
        milkywayRef.current.style.transform = `translate3d(0, ${(-p * 70).toFixed(1)}px, 0)`;
      }
      if (particlesWrapRef.current) {
        particlesWrapRef.current.style.transform = `translate3d(0, ${(p * 55).toFixed(1)}px, 0)`;
      }
      const speed = calmRef.current ? 0.1 : Math.min(0.1 + vel * 0.09, 1.5);
      setParticleSpeed((s) => (Math.abs(s - speed) > 0.04 ? speed : s));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  /* Shooting stars: spawn a streak every few seconds at a random spot.
     Skipped under reduced-motion and while Calm mode stills the sky. */
  useEffect(() => {
    const container = meteorsRef.current;
    if (!container) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let alive = true;
    let spawnTimer = 0;
    let removeTimer = 0;

    const spawn = () => {
      if (!alive) return;
      if (!calmRef.current && !document.hidden && container.childElementCount < 2) {
        const meteor = document.createElement('div');
        meteor.className = 'meteor';
        const angle = 28 + Math.random() * 14;
        const duration = 900 + Math.random() * 600;
        meteor.style.left = `${5 + Math.random() * 45}vw`;
        meteor.style.top = `${2 + Math.random() * 32}vh`;
        meteor.style.width = `${140 + Math.random() * 140}px`;
        meteor.style.setProperty('--ang', `${angle}deg`);
        meteor.style.setProperty('--dist', `${38 + Math.random() * 18}vh`);
        meteor.style.setProperty('--dur', `${duration}ms`);
        container.appendChild(meteor);
        const cleanup = window.setTimeout(() => meteor.remove(), duration + 120);
        removeTimer = cleanup;
      }
      spawnTimer = window.setTimeout(spawn, 1800 + Math.random() * 3800);
    };
    spawnTimer = window.setTimeout(spawn, 800);

    return () => {
      alive = false;
      window.clearTimeout(spawnTimer);
      window.clearTimeout(removeTimer);
      container.replaceChildren();
    };
  }, []);

  return (
    <>
      <div className="milkyway-bg" ref={milkywayRef} aria-hidden="true">
        <div className="milkyway-img"></div>
      </div>
      <div className="particles-bg" ref={particlesWrapRef} aria-hidden="true">
        <SceneErrorBoundary>
        <Particles
          particleCount={smallScreen ? 200 : 550}
          particleSpread={14}
          speed={particleSpeed}
          particleColors={['#ffffff', '#cfe0f5', '#ffe9c9', '#bcd4ee']}
          moveParticlesOnHover
          particleHoverFactor={0.5}
          alphaParticles={false}
          particleBaseSize={90}
          sizeRandomness={1}
          cameraDistance={20}
          glow={0.35}
          twinkle={0.25}
          connections={false}
          hoverEffect="parallax"
          clickBurst={false}
          drift="none"
          intro
          paused={calm}
        />
        </SceneErrorBoundary>
      </div>
      <div className="meteors-bg" ref={meteorsRef} aria-hidden="true"></div>
      <div className="planet-sky" aria-hidden="true">
        <SceneErrorBoundary>
          <PlanetCanvasInner calm={calm} />
        </SceneErrorBoundary>
      </div>
    </>
  );
}

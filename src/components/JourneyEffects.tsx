'use client';

import { useEffect } from 'react';
import { dismissIntro } from '@/lib/intro';

/**
 * Page behaviour independent of the 3D scene, ported from ui.js:
 * intro failsafe, scrollspy nav, scroll progress hairline, and
 * band reveals. (Menu, calm toggle, tour and hum now live in
 * their own components.)
 */
export default function JourneyEffects() {
  useEffect(() => {
    const bands = Array.from(document.querySelectorAll<HTMLElement>('.band'));
    const navLinks = Array.from(document.querySelectorAll<HTMLAnchorElement>('[data-spy]'));
    const progressEl = document.querySelector<HTMLElement>('.scroll-progress');

    /* ---------- Intro failsafe (the planet scene normally dismisses it) ---------- */
    const failsafe = setTimeout(() => {
      if (!window.__sceneReady) dismissIntro();
    }, 5000);

    /* ---------- Band anchors (shared shape with the camera rig) ---------- */
    function anchors(): number[] {
      const vh = window.innerHeight;
      const list = bands.map((b) => b.offsetTop + b.offsetHeight / 2 - vh / 2);
      if (list.length) list[0] = 0;
      for (let i = 1; i < list.length; i++) {
        if (list[i] <= list[i - 1]) list[i] = list[i - 1] + 1;
      }
      return list;
    }

    function segmentAt(list: number[]): { index: number; t: number } {
      const y = window.scrollY;
      let idx = 0;
      for (let i = 0; i < list.length; i++) {
        if (y >= list[i]) idx = i;
      }
      const next = list[idx + 1] != null ? list[idx + 1] : y + 1;
      const t = (y - list[idx]) / Math.max(1, next - list[idx]);
      return { index: idx, t: Math.min(1, Math.max(0, t)) };
    }

    /* ---------- Scrollspy nav + progress ---------- */
    let currentId: string | null = null;
    function setCurrent(id: string) {
      if (id === currentId) return;
      currentId = id;
      navLinks.forEach((a) => {
        const on = a.dataset.spy === id;
        a.classList.toggle('is-current', on);
        if (on) a.setAttribute('aria-current', 'true');
        else a.removeAttribute('aria-current');
      });
    }

    let ticking = false;
    function onScroll() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        ticking = false;
        const list = anchors();
        const seg = segmentAt(list);
        const band = bands[seg.index];
        if (band) setCurrent(band.id);

        const max = document.documentElement.scrollHeight - window.innerHeight;
        const p = max > 0 ? window.scrollY / max : 0;
        if (progressEl) progressEl.style.transform = 'scaleX(' + p.toFixed(4) + ')';
      });
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    onScroll();

    /* ---------- Reveal: bands fade/dim until centred (gated by html.motion in CSS) ---------- */
    let revealIO: IntersectionObserver | null = null;
    if ('IntersectionObserver' in window) {
      revealIO = new IntersectionObserver(
        (entries) => {
          entries.forEach((en) => {
            if (en.isIntersecting) en.target.classList.add('in-view');
            else en.target.classList.remove('in-view');
          });
        },
        { rootMargin: '-38% 0px -38% 0px', threshold: 0 },
      );
      document.querySelectorAll('.band-content').forEach((el) => revealIO!.observe(el));
      document.querySelectorAll('.scroll-cue').forEach((el) => revealIO!.observe(el));
    } else {
      document.querySelectorAll('.band-content, .scroll-cue').forEach((el) => {
        el.classList.add('in-view');
      });
    }

    return () => {
      clearTimeout(failsafe);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      revealIO?.disconnect();
    };
  }, []);

  return null;
}

'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { dismissIntro, skipIntroFlight } from '@/lib/intro';

const TOUR_MS = 30000;

/**
 * "Play the flight" auto-scroll tour, ported from ui.js.
 * Stops on user wheel/touch, Escape, rail-dot clicks
 * (`astronomy:stop-tour`), or when it reaches the bottom.
 */
export default function PlayJourneyButton() {
  const [playing, setPlaying] = useState(false);
  const rafRef = useRef<number | null>(null);
  const startRef = useRef(0);

  const stopTour = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    setPlaying((was) => (was ? false : was));
  }, []);

  useEffect(() => {
    if (!playing) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') stopTour();
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('astronomy:stop-tour', stopTour);
    window.addEventListener('wheel', stopTour, { passive: true });
    window.addEventListener('touchmove', stopTour, { passive: true });
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('astronomy:stop-tour', stopTour);
      window.removeEventListener('wheel', stopTour);
      window.removeEventListener('touchmove', stopTour);
    };
  }, [playing, stopTour]);

  function tourStep(now: number) {
    const t = (now - startRef.current) / TOUR_MS;
    if (t >= 1) {
      window.scrollTo(0, document.documentElement.scrollHeight);
      rafRef.current = null;
      setPlaying(false);
      return;
    }
    const max = document.documentElement.scrollHeight - window.innerHeight;
    /* easeInOutSine over the whole trip: slow lift-off, slow arrival */
    const eased = 0.5 - 0.5 * Math.cos(Math.PI * t);
    window.scrollTo(0, max * eased);
    rafRef.current = requestAnimationFrame(tourStep);
  }

  const onClick = () => {
    if (playing) {
      stopTour();
      return;
    }
    dismissIntro();
    skipIntroFlight();
    window.scrollTo(0, 0);
    startRef.current = performance.now() + 350;
    setPlaying(true);
    rafRef.current = requestAnimationFrame(tourStep);
  };

  return (
    <button
      className="btn btn-ghost btn-inline"
      id="play-journey"
      type="button"
      aria-pressed={playing}
      onClick={onClick}
    >
      {playing ? '■  Stop the flight' : '▶ Play the flight — this page, top to Neptune'}
    </button>
  );
}

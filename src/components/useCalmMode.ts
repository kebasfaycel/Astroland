'use client';

import { useEffect, useState } from 'react';

/**
 * Calm mode is still driven by the original DOM contract:
 * SiteHeader owns the toggle, flips `html.calm`, persists to
 * localStorage, and dispatches `astronomy:calm-change`. Background
 * layers subscribe here so they can start parked (synchronously, on
 * first client render) and follow later toggles. Safe to call during
 * hydration because both consumers (Particles, planet Canvas) are
 * dynamically imported with ssr:false — nothing they render exists
 * in the server HTML.
 */
function initialCalm(): boolean {
  try {
    return (
      localStorage.getItem('astronomy:calm') === '1' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  } catch {
    return false;
  }
}

export function useCalmMode(): boolean {
  const [calm, setCalm] = useState<boolean>(() => initialCalm());

  useEffect(() => {
    const onChange = (e: Event) => setCalm(Boolean((e as CustomEvent<boolean>).detail));
    document.addEventListener('astronomy:calm-change', onChange);
    return () => document.removeEventListener('astronomy:calm-change', onChange);
  }, []);

  return calm;
}

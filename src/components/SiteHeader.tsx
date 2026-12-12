'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createStayScore, type AmbientHum } from '@/lib/ambient';

const LINKS: Array<{ href: string; spy: string; label: string; current?: boolean }> = [
  { href: '#earth', spy: 'earth', label: 'Start', current: true },
  { href: '#transmissions', spy: 'transmissions', label: 'Transmissions' },
  { href: '#missions', spy: 'missions', label: 'Missions' },
  { href: '#jupiter', spy: 'jupiter', label: 'Ocean moons' },
  { href: '#timeline', spy: 'timeline', label: 'Timeline' },
  { href: '#film', spy: 'film', label: 'Film' },
  { href: '#deep-space', spy: 'deep-space', label: 'Deep space' },
];

export default function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [calm, setCalmState] = useState(false);
  const [soundOn, setSoundOn] = useState(false);
  const ambientRef = useRef<AmbientHum | null>(null);

  /* Header Sound toggle: the generative S.T.A.Y-inspired organ score */
  const toggleSound = useCallback(() => {
    if (ambientRef.current) {
      ambientRef.current.stop();
      ambientRef.current = null;
      setSoundOn(false);
      return;
    }
    const hum = createStayScore(0.14);
    if (hum) {
      ambientRef.current = hum;
      setSoundOn(true);
    }
  }, []);

  useEffect(() => {
    return () => {
      ambientRef.current?.stop();
      ambientRef.current = null;
    };
  }, []);

  const setCalm = useCallback((on: boolean, persist: boolean) => {
    document.documentElement.classList.toggle('calm', on);
    setCalmState(on);
    if (persist) {
      try {
        localStorage.setItem('astronomy:calm', on ? '1' : '0');
      } catch {
        /* storage unavailable — calm still applies for this visit */
      }
    }
    document.dispatchEvent(new CustomEvent('astronomy:calm-change', { detail: on }));
  }, []);

  /* Initial calm state: stored preference wins, else reduced-motion.
     Runs once after mount (aria-pressed starts false in server HTML). */
  useEffect(() => {
    let stored: string | null = null;
    try {
      stored = localStorage.getItem('astronomy:calm');
    } catch {
      stored = null;
    }
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (stored === '1' || (stored === null && reduceMotion.matches)) {
      setCalm(true, false);
    }
    const onReduceChange = (e: MediaQueryListEvent) => {
      if (e.matches) setCalm(true, false);
    };
    reduceMotion.addEventListener('change', onReduceChange);
    return () => reduceMotion.removeEventListener('change', onReduceChange);
  }, [setCalm]);

  return (
    <header className="site-header">
      <a className="brand" href="#earth" aria-label="Astronomy — back to Earth">
        <img className="brand-mark" src="/icon.jpg" alt="" width="34" height="34" />
        <span className="brand-word">ASTRONOMY</span>
      </a>

      <nav className={`site-nav${menuOpen ? ' open' : ''}`} id="site-nav" aria-label="Main">
        <button
          className="nav-toggle"
          type="button"
          aria-expanded={menuOpen}
          aria-controls="site-menu"
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span className="nav-toggle-bar" aria-hidden="true"></span>
          <span className="visually-hidden">Menu</span>
        </button>
        <ul className="site-menu" id="site-menu">
          {LINKS.map((link) => (
            <li key={link.spy}>
              <a
                href={link.href}
                data-spy={link.spy}
                aria-current={link.current ? true : undefined}
                onClick={() => setMenuOpen(false)}
              >
                {link.label}
              </a>
            </li>
          ))}
          <li>
            <button
              className="calm-toggle"
              id="calm-toggle"
              type="button"
              aria-pressed={calm}
              title="Still the flight: content stays, the camera rests"
              onClick={() => setCalm(!calm, true)}
            >
              Calm
            </button>
          </li>
          <li>
            <button
              className="calm-toggle"
              id="sound-toggle"
              type="button"
              aria-pressed={soundOn}
              title="Toggle the S.T.A.Y score"
              onClick={toggleSound}
            >
              Sound
            </button>
          </li>
        </ul>
      </nav>
    </header>
  );
}

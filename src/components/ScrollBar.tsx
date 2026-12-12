'use client';

/**
 * Custom scrollbar replacing the native one: a slim 50%-opacity
 * track on the right edge with the project icon (public/icon.svg,
 * transparent background) as the draggable thumb. Shows the framed
 * planet's name beside the thumb while hovering/dragging.
 * Keyboard accessible (arrows / PgUp / PgDn / Home / End).
 */

import { useEffect, useRef, useState } from 'react';

interface Stop {
  id: string;
  label: string;
  fraction: number;
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

export default function ScrollBar() {
  const trackRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);
  const [stops, setStops] = useState<Stop[]>([]);
  const [dragging, setDragging] = useState(false);

  /* Planet stop positions (recomputed on resize / font load) */
  useEffect(() => {
    let alive = true;
    const compute = () => {
      if (!alive) return;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const vh = window.innerHeight;
      const bands = Array.from(document.querySelectorAll<HTMLElement>('.band'));
      setStops(
        bands.map((b) => {
          const anchor = b.offsetTop + b.offsetHeight / 2 - vh / 2;
          return {
            id: b.id,
            label: b.id === 'earth' ? 'Earth' : b.dataset.bandName || b.id,
            fraction: max > 0 ? clamp01(anchor / max) : 0,
          };
        }),
      );
    };
    compute();
    const t = setTimeout(compute, 600);
    if (document.fonts?.ready) document.fonts.ready.then(compute).catch(() => {});
    window.addEventListener('resize', compute);
    return () => {
      alive = false;
      clearTimeout(t);
      window.removeEventListener('resize', compute);
    };
  }, []);

  /* Smoothly track scroll progress; label follows the framed planet */
  useEffect(() => {
    let raf = 0;
    const maxScroll = () => Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    let cur = window.scrollY / maxScroll();
    let lastLabel = '';

    const tick = () => {
      const track = trackRef.current;
      const thumb = thumbRef.current;
      if (track && thumb) {
        const target = clamp01(window.scrollY / maxScroll());
        cur += (target - cur) * 0.18;
        const travel = Math.max(0, track.clientHeight - thumb.offsetHeight);
        thumb.style.transform = `translateY(${(cur * travel).toFixed(1)}px)`;
        const pct = Math.round(target * 100);
        if (thumb.dataset.value !== String(pct)) {
          thumb.dataset.value = String(pct);
          thumb.setAttribute('aria-valuenow', String(pct));
        }
        let label = stops.length ? stops[0].label : '';
        for (const s of stops) {
          if (target + 0.001 >= s.fraction) label = s.label;
        }
        if (label && label !== lastLabel && labelRef.current) {
          lastLabel = label;
          labelRef.current.textContent = label;
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [stops]);

  const jumpToClientY = (clientY: number) => {
    const track = trackRef.current;
    if (!track) return;
    const rect = track.getBoundingClientRect();
    const fraction = clamp01((clientY - rect.top) / rect.height);
    const max = document.documentElement.scrollHeight - window.innerHeight;
    window.scrollTo({ top: fraction * max, behavior: 'instant' as ScrollBehavior });
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setDragging(true);
    /* Clicking the track jumps; grabbing the thumb drags from here */
    if (!(e.target as HTMLElement).closest('.scrollbar-thumb')) {
      jumpToClientY(e.clientY);
    }
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragging) jumpToClientY(e.clientY);
  };

  const endDrag = () => setDragging(false);

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const vh = window.innerHeight;
    const max = document.documentElement.scrollHeight - vh;
    let handled = true;
    switch (e.key) {
      case 'ArrowDown':
      case 'ArrowRight':
        window.scrollBy({ top: 160 });
        break;
      case 'ArrowUp':
      case 'ArrowLeft':
        window.scrollBy({ top: -160 });
        break;
      case 'PageDown':
        window.scrollBy({ top: vh * 0.9 });
        break;
      case 'PageUp':
        window.scrollBy({ top: -vh * 0.9 });
        break;
      case 'Home':
        window.scrollTo({ top: 0 });
        break;
      case 'End':
        window.scrollTo({ top: max });
        break;
      default:
        handled = false;
    }
    if (handled) e.preventDefault();
  };

  return (
    <div className="scrollbar-wrap" data-dragging={dragging || undefined}>
      <div
        className="scrollbar-track"
        ref={trackRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        <div
          className="scrollbar-thumb"
          ref={thumbRef}
          tabIndex={0}
          role="scrollbar"
          aria-label="Page scroll"
          aria-controls="content"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={0}
          aria-valuetext={stops[0]?.label}
          onKeyDown={onKeyDown}
        >
          <img src="/icon.svg" alt="" draggable={false} />
          <span className="sb-label" ref={labelRef} aria-hidden="true"></span>
        </div>
      </div>
    </div>
  );
}

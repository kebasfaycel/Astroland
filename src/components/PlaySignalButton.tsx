'use client';

import { useRef, useState } from 'react';
import { createAmbientHum, type AmbientHum } from '@/lib/ambient';

/** Generative WebAudio signal hum (shared engine in lib/ambient). */
export default function PlaySignalButton() {
  const [playing, setPlaying] = useState(false);
  const [status, setStatus] = useState('');
  const audioRef = useRef<AmbientHum | null>(null);

  const onClick = () => {
    if (audioRef.current) {
      audioRef.current.stop();
      audioRef.current = null;
      setPlaying(false);
      setStatus('');
      return;
    }
    const hum = createAmbientHum(0.085);
    if (!hum) {
      setStatus('Audio is not available in this browser.');
      return;
    }
    audioRef.current = hum;
    setPlaying(true);
    setStatus('Transmitting at 55 Hz — magnetospheric drone.');
  };

  return (
    <>
      <button
        className="btn btn-ghost btn-inline"
        id="play-signal"
        type="button"
        aria-pressed={playing}
        onClick={onClick}
      >
        {playing ? '■  Stop the hum' : '▶ Play the hum'}
      </button>
      <span className="signal-status" id="signal-status" role="status">
        {status}
      </span>
    </>
  );
}

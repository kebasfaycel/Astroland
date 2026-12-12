'use client';

import { dismissIntro, skipIntroFlight } from '@/lib/intro';
import CircularText from '@/components/reactbits/CircularText';

export default function Intro() {
  return (
    <div
      className="intro"
      id="intro"
      role="dialog"
      aria-label="Opening flight"
      aria-hidden="true"
      onPointerDown={() => {
        dismissIntro();
        skipIntroFlight();
      }}
    >
      <CircularText
        text="ASTRONOMY*"
        repeat={4}
        onHover="speedUp"
        direction="clockwise"
        spinDuration={16}
        size={210}
        fontSize={15}
        fontWeight={400}
        ring
        hoverTilt={10}
        className="intro-circular"
      >
        <img className="intro-orbit" src="/icon.jpg" alt="" width="64" height="64" />
      </CircularText>
      <p className="intro-label">Charting the flight path</p>
      <span className="intro-line">
        <span className="intro-line-fill"></span>
      </span>
      <p className="intro-skip">Click anywhere to skip</p>
    </div>
  );
}

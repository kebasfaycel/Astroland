/**
 * Generative deep-space drone (WebAudio, no audio files), shared by
 * the Deep Space "Play the hum" button and the header Sound toggle.
 * A lowpass-filtered stack of sine/triangle partials around 55 Hz
 * with a slow "solar wind" filter breath and per-partial swells.
 *
 * `createStayScore` below plays a supplied recording from
 * `public/audio/stay.mp3` when one is present; otherwise it falls
 * back to an original generative piece in the spirit of Hans
 * Zimmer's "S.T.A.Y" (Interstellar): cathedral organ swells over a
 * deep drone with sparse piano-like notes, synthesized live.
 */

export interface AmbientHum {
  /** Fade out and close the context (~1.4 s tail). */
  stop: () => void;
}

export function createAmbientHum(gainLevel = 0.085): AmbientHum | null {
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;

  const ctx = new Ctx();
  const master = ctx.createGain();
  master.gain.value = 0;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 320;
  filter.Q.value = 0.8;
  filter.connect(master);
  master.connect(ctx.destination);

  /* Slow filter breathing — the "solar wind" */
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.07;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 140;
  lfo.connect(lfoGain);
  lfoGain.connect(filter.frequency);

  const nodes: OscillatorNode[] = [lfo];
  [55, 82.41, 110, 164.81].forEach((freq, i) => {
    const osc = ctx.createOscillator();
    osc.type = i % 2 ? 'triangle' : 'sine';
    osc.frequency.value = freq;
    osc.detune.value = (i - 1.5) * 4;
    const g = ctx.createGain();
    g.gain.value = [0.5, 0.32, 0.22, 0.1][i];
    /* each partial swells on its own slow cycle */
    const swell = ctx.createOscillator();
    swell.frequency.value = 0.05 + i * 0.021;
    const swellGain = ctx.createGain();
    swellGain.gain.value = g.gain.value * 0.45;
    swell.connect(swellGain);
    swellGain.connect(g.gain);
    osc.connect(g);
    g.connect(filter);
    osc.start();
    swell.start();
    nodes.push(osc, swell);
  });
  lfo.start();
  master.gain.setTargetAtTime(gainLevel, ctx.currentTime, 1.2);

  let stopped = false;
  return {
    stop() {
      if (stopped) return;
      stopped = true;
      try {
        master.gain.setTargetAtTime(0, ctx.currentTime, 0.4);
        setTimeout(() => {
          nodes.forEach((n) => {
            try {
              n.stop();
            } catch {
              /* already stopped */
            }
          });
          void ctx.close();
        }, 1400);
      } catch {
        /* context already closed */
      }
    },
  };
}

/* ---------------- S.T.A.Y-inspired generative organ score ---------------- */

const midiHz = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);

interface StayChord {
  bass: number;
  pad: number[];
  melody: number[];
}

/* Am – F – C – G: a broad, hymnal progression in the same register
   and pacing as the reference cue, but an original arrangement. */
const STAY_CHORDS: StayChord[] = [
  { bass: 33, pad: [57, 60, 64, 69], melody: [69, 72, 76, 79] },
  { bass: 41, pad: [53, 57, 60, 65], melody: [65, 69, 72, 77] },
  { bass: 36, pad: [55, 60, 64, 67], melody: [67, 72, 76, 79] },
  { bass: 43, pad: [55, 59, 62, 67], melody: [67, 71, 74, 79] },
];
const STAY_CHORD_SECONDS = 8;

function makeReverbImpulse(ctx: AudioContext, seconds = 2.8): AudioBuffer {
  const rate = ctx.sampleRate;
  const buffer = ctx.createBuffer(2, Math.floor(rate * seconds), rate);
  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch);
    for (let i = 0; i < data.length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / data.length, 2.6);
    }
  }
  return buffer;
}

function createGenerativeStayScore(gainLevel = 0.14): AmbientHum | null {
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;

  const ctx = new Ctx();
  const master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);

  /* Dry bus + generated cathedral reverb send */
  const bus = ctx.createGain();
  bus.gain.value = 0.9;
  bus.connect(master);
  const reverb = ctx.createConvolver();
  reverb.buffer = makeReverbImpulse(ctx);
  const wet = ctx.createGain();
  wet.gain.value = 0.42;
  bus.connect(reverb);
  reverb.connect(wet);
  wet.connect(master);

  const padFilter = ctx.createBiquadFilter();
  padFilter.type = 'lowpass';
  padFilter.frequency.value = 950;
  padFilter.Q.value = 0.4;
  padFilter.connect(bus);

  const nodes: OscillatorNode[] = [];

  /* Deep drone under everything (the 55 Hz root of the first chord) */
  const drone = ctx.createOscillator();
  drone.type = 'sine';
  drone.frequency.value = 55;
  const droneGain = ctx.createGain();
  droneGain.gain.value = 0.16;
  drone.connect(droneGain);
  droneGain.connect(bus);
  drone.start();
  nodes.push(drone);

  let stopped = false;
  let chordIndex = 0;
  let chordTimer: ReturnType<typeof setInterval> | null = null;
  let noteTimer: ReturnType<typeof setTimeout> | null = null;

  /* One organ pipe voice: paired detuned saws through the pad filter,
     slow attack and a long release so chords melt into each other. */
  function organNote(midi: number, start: number, duration: number, level: number) {
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(level, start + 2.2);
    gain.gain.setValueAtTime(level, start + Math.max(2.2, duration - 2.6));
    gain.gain.linearRampToValueAtTime(0, start + duration + 0.4);
    gain.connect(padFilter);
    [-7, 7].forEach((detune) => {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = midiHz(midi);
      osc.detune.value = detune;
      osc.connect(gain);
      osc.start(start);
      osc.stop(start + duration + 0.6);
      nodes.push(osc);
    });
    /* sine fundamental one octave up adds the soft "flute" stop */
    const top = ctx.createOscillator();
    top.type = 'sine';
    top.frequency.value = midiHz(midi) * 2;
    const topGain = ctx.createGain();
    topGain.gain.value = 0.25;
    top.connect(topGain);
    topGain.connect(gain);
    top.start(start);
    top.stop(start + duration + 0.6);
    nodes.push(top);
  }

  function pianoNote(midi: number, start: number) {
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.22, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 2.4);
    gain.connect(bus);
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.value = midiHz(midi);
    osc.connect(gain);
    osc.start(start);
    osc.stop(start + 2.5);
    nodes.push(osc);
  }

  function playChord(index: number, start: number) {
    const chord = STAY_CHORDS[index % STAY_CHORDS.length];
    organNote(chord.bass, start, STAY_CHORD_SECONDS + 2, 0.2);
    chord.pad.forEach((midi) => organNote(midi, start, STAY_CHORD_SECONDS + 2, 0.055));
  }

  /* Sparse piano notes wandering the current chord's melody tones */
  function scheduleNote() {
    if (stopped) return;
    const chord = STAY_CHORDS[chordIndex % STAY_CHORDS.length];
    const midi = chord.melody[Math.floor(Math.random() * chord.melody.length)];
    pianoNote(midi, ctx.currentTime + 0.05);
    if (Math.random() < 0.35) pianoNote(midi + 12, ctx.currentTime + 0.35);
    noteTimer = setTimeout(scheduleNote, 1100 + Math.random() * 1900);
  }

  playChord(0, ctx.currentTime + 0.1);
  chordTimer = setInterval(() => {
    if (stopped) return;
    chordIndex += 1;
    playChord(chordIndex, ctx.currentTime + 0.05);
  }, STAY_CHORD_SECONDS * 1000);
  noteTimer = setTimeout(scheduleNote, 2400);

  master.gain.setTargetAtTime(gainLevel, ctx.currentTime, 1.4);

  return {
    stop() {
      if (stopped) return;
      stopped = true;
      if (chordTimer) clearInterval(chordTimer);
      if (noteTimer) clearTimeout(noteTimer);
      try {
        master.gain.setTargetAtTime(0, ctx.currentTime, 0.5);
        setTimeout(() => {
          nodes.forEach((n) => {
            try {
              n.stop();
            } catch {
              /* already stopped */
            }
          });
          void ctx.close();
        }, 1600);
      } catch {
        /* context already closed */
      }
    },
  };
}

/* ---------------- Stay score: supplied recording or generative ---------------- */

/** If a recording is supplied at this path it is played (looped);
    otherwise the generative score above takes over seamlessly. */
const STAY_FILE = '/audio/stay.mp3';

export function createStayScore(gainLevel = 0.14): AmbientHum | null {
  let stopped = false;
  let audio: HTMLAudioElement | null = null;
  let generative: AmbientHum | null = null;
  let fadeTimer: ReturnType<typeof setInterval> | null = null;

  function fadeTo(target: number, done?: () => void) {
    if (!audio) return;
    if (fadeTimer) clearInterval(fadeTimer);
    const step = target > audio.volume ? 0.04 : -0.04;
    fadeTimer = setInterval(() => {
      if (!audio) return;
      const next = audio.volume + step;
      audio.volume = target > audio.volume ? Math.min(target, next) : Math.max(target, next);
      if (audio.volume === target) {
        if (fadeTimer) clearInterval(fadeTimer);
        fadeTimer = null;
        done?.();
      }
    }, 60);
  }

  function startGenerative() {
    if (stopped || generative) return;
    generative = createGenerativeStayScore(gainLevel);
  }

  fetch(STAY_FILE, { method: 'HEAD' })
    .then((res) => {
      if (stopped) return;
      if (!res.ok) {
        startGenerative();
        return;
      }
      audio = new Audio(STAY_FILE);
      audio.loop = true;
      audio.preload = 'auto';
      audio.volume = 0;
      audio
        .play()
        .then(() => {
          if (stopped) {
            audio?.pause();
            return;
          }
          fadeTo(Math.min(0.9, gainLevel * 5));
        })
        .catch(startGenerative);
    })
    .catch(startGenerative);

  return {
    stop() {
      if (stopped) return;
      stopped = true;
      generative?.stop();
      if (audio) {
        const el = audio;
        fadeTo(0, () => {
          el.pause();
          el.currentTime = 0;
        });
      }
    },
  };
}

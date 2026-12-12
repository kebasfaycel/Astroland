import type { CSSProperties } from 'react';
import PlayJourneyButton from '@/components/PlayJourneyButton';
import PlaySignalButton from '@/components/PlaySignalButton';
import PlanetView from '@/components/PlanetView';

/* Staggered reveal index, consumed by globals.css (`--i` custom property). */
const reveal = (i: number): CSSProperties => ({ '--i': i } as CSSProperties);

export default function Home() {
  return (
    <main id="content">
      {/* 1 · Earth — home */}
      <section className="band band-ground" id="earth" data-band-name="Ground" data-altitude="0" aria-label="Start">
        <div className="band-inner">
          <div className="band-content scrim">
            <p className="label" data-reveal style={reveal(0)}>
              Earth · Greenwich, 51.4779° N 0.0000° W
            </p>
            <h1 className="hero-logo" data-reveal style={reveal(1)}>
              ASTRONOMY
            </h1>
            <p className="hero-descriptor" data-reveal style={reveal(2)}>
              A slow journey outward — from the ground beneath you to the edge of the system, one world at a time. Keep scrolling; altitude accrues.
            </p>
            <p className="hero-actions" data-reveal style={reveal(3)}>
              <a className="btn btn-primary" href="#transmissions">
                Begin the ascent ↓
              </a>
              <a className="btn btn-ghost" href="#missions">
                Featured mission
              </a>
            </p>
            <p className="hero-stats" data-reveal style={reveal(4)}>
              <span>
                <b>8</b> worlds
              </span>
              <span className="stat-dot" aria-hidden="true"></span>
              <span>
                <b>1</b> star
              </span>
              <span className="stat-dot" aria-hidden="true"></span>
              <span>
                <b>4.6 bn</b> years of light
              </span>
            </p>
          </div>
        </div>
        <a className="scroll-cue" href="#transmissions" aria-label="Scroll onward to the Moon">
          <span className="scroll-cue-line" aria-hidden="true"></span>
          <span className="scroll-cue-text">Scroll</span>
        </a>
      </section>

      {/* 2 · The Moon — transmissions */}
      <section className="band" id="transmissions" data-band-name="The Moon" data-altitude="384400" aria-labelledby="transmissions-title">
        <div className="band-inner">
          <div className="band-content scrim">
            <p className="label" data-reveal style={reveal(0)}>
              The Moon · relayed transmissions
            </p>
            <h2 id="transmissions-title" data-reveal style={reveal(1)}>
              Latest transmissions
            </h2>
            <figure className="planet-figure" data-reveal style={reveal(2)}>
              <PlanetView planet="moon" radius={1.15} />
              <figcaption>
                <strong>The Moon</strong> — Earth's lone companion, born of an ancient collision and locked to always show us the same face. Its gravity pulls our tides — and it drifts slowly away, a few centimetres every year.
                <span className="pn-stats">3,474 km across · 384,400 km away</span>
              </figcaption>
            </figure>
            <ol className="news-list">
              <li className="news-item" data-reveal style={reveal(2)}>
                <a className="ni-link" href="#transmissions">
                  <p className="transmission-head">
                    <time dateTime="2026-09-18">2026-09-18</time>
                    <span className="t-no">Transmission 003</span>
                  </p>
                  <h3 className="ni-title">Artemis II: the first crewed sail past the Moon in over fifty years</h3>
                  <span className="ni-body">
                    <span className="ni-thumb thumb-moon" aria-hidden="true"></span>
                    <span className="excerpt">
                      Four astronauts, one free-return loop around the far side, and a spacecraft flying farther from Earth than any crewed ship since Apollo. What the trajectory actually looks like…
                    </span>
                  </span>
                </a>
              </li>
              <li className="news-item" data-reveal style={reveal(3)}>
                <a className="ni-link" href="#transmissions">
                  <p className="transmission-head">
                    <time dateTime="2026-06-02">2026-06-02</time>
                    <span className="t-no">Transmission 002</span>
                  </p>
                  <h3 className="ni-title">Europa Clipper is on its way to the most promising ocean we know</h3>
                  <span className="ni-body">
                    <span className="ni-thumb thumb-europa" aria-hidden="true"></span>
                    <span className="excerpt">
                      2.9 billion kilometres, 49 close flybys, one ice shell hiding a salty sea. The longest cruise in the fleet — and why Europa keeps the whole team awake…
                    </span>
                  </span>
                </a>
              </li>
              <li className="news-item" data-reveal style={reveal(4)}>
                <a className="ni-link" href="#transmissions">
                  <p className="transmission-head">
                    <time dateTime="2026-02-11">2026-02-11</time>
                    <span className="t-no">Transmission 001</span>
                  </p>
                  <h3 className="ni-title">What a total eclipse sounds like at 40,000 feet</h3>
                  <span className="ni-body">
                    <span className="ni-thumb thumb-eclipse" aria-hidden="true"></span>
                    <span className="excerpt">
                      Chasing the umbra in a chartered jet: two minutes of false twilight, corona streaming, and a cabin gone very quiet. Field notes from the shadow's edge…
                    </span>
                  </span>
                </a>
              </li>
            </ol>
            <p className="more-link" data-reveal style={reveal(5)}>
              <a href="#transmissions">All transmissions »</a>
            </p>
          </div>
        </div>
      </section>

      {/* 3 · Mars — featured mission */}
      <section className="band" id="missions" data-band-name="Mars" data-altitude="225000000" aria-labelledby="missions-title">
        <div className="band-inner">
          <div className="band-content scrim">
            <p className="label" data-reveal style={reveal(0)}>
              Mars · featured mission
            </p>
            <h2 id="missions-title" data-reveal style={reveal(1)}>
              Latest mission
            </h2>
            <div className="feature-card" data-reveal style={reveal(2)}>
              <span className="fc-cover fc-cover-planet" aria-hidden="true">
                <PlanetView planet="mars" />
              </span>
              <span className="fc-body">
                <span className="fc-title">Perseverance — Jezero Crater</span>
                <span className="fc-sub">Rover · Mars · 2021 — ongoing</span>
                <span className="excerpt">
                  <strong>Mars</strong> — a rust-red desert world with the tallest volcano in the solar system and ancient riverbeds where water once ran. Robotic explorers are reading that lost history in the rocks today.
                </span>
                <span className="fc-tags" aria-hidden="true">
                  <span>SOL 1,800+</span>
                  <span>28.1 KM DRIVEN</span>
                </span>
              </span>
            </div>
            <p className="more-link" data-reveal style={reveal(3)}>
              <a href="#jupiter">Onward to the giant planet »</a>
            </p>
          </div>
        </div>
      </section>

      {/* 4 · Jupiter — ocean moons */}
      <section className="band" id="jupiter" data-band-name="Jupiter" data-altitude="628700000" aria-labelledby="jupiter-title">
        <div className="band-inner">
          <div className="band-content scrim">
            <p className="label" data-reveal style={reveal(0)}>
              Jupiter · ocean moons
            </p>
            <h2 id="jupiter-title" data-reveal style={reveal(1)}>
              The storm giant
            </h2>
            <figure className="planet-figure" data-reveal style={reveal(2)}>
              <PlanetView planet="jupiter" radius={1.15} />
              <figcaption>
                <strong>Jupiter</strong> — the largest world: more massive than every other planet combined, its Great Red Spot a storm wider than Earth that has raged for centuries. Around it orbit four moons large enough to be worlds themselves.
                <span className="pn-stats">139,820 km across · 628.7 mn km away</span>
              </figcaption>
            </figure>
            <ol className="disco-list" data-reveal style={reveal(2)}>
              <li>
                <span className="d-year">Io</span>
                <a href="#jupiter">The most volcanically active world known — sulfur eruptions repaint its face</a>
                <span className="d-type">Volcanic</span>
              </li>
              <li>
                <span className="d-year">Europa</span>
                <a href="#jupiter">A cracked ice shell over a salty ocean holding twice Earth's water</a>
                <span className="d-type">Ocean</span>
              </li>
              <li>
                <span className="d-year">Ganymede</span>
                <a href="#jupiter">The largest moon in the system — bigger than Mercury, with its own magnetic field</a>
                <span className="d-type">Largest moon</span>
              </li>
              <li>
                <span className="d-year">Callisto</span>
                <a href="#jupiter">The most heavily cratered world we know — an ancient, undisturbed landscape</a>
                <span className="d-type">Ancient</span>
              </li>
            </ol>
            <p className="more-link" data-reveal style={reveal(3)}>
              <a href="#timeline">Onward to the ringed giant »</a>
            </p>
          </div>
        </div>
      </section>

      {/* 5 · Saturn — timeline, year rings */}
      <section className="band" id="timeline" data-band-name="Saturn" data-altitude="1270000000" aria-labelledby="timeline-title">
        <div className="band-inner">
          <div className="band-content scrim">
            <p className="label" data-reveal style={reveal(0)}>
              Saturn · year rings
            </p>
            <h2 id="timeline-title" data-reveal style={reveal(1)}>
              A brief history of flight
            </h2>
            <figure className="planet-figure" data-reveal style={reveal(2)}>
              <PlanetView planet="saturn" radius={0.62} />
              <figcaption>
                <strong>Saturn</strong> — the ringed giant; rings of water ice a quarter-million kilometres wide around a planet so light it would float. Below its ice hides Enceladus, a global ocean spraying into space.
                <span className="pn-stats">116,460 km across · 1.27 bn km away</span>
              </figcaption>
            </figure>
            <ol className="disco-list" data-reveal style={reveal(2)}>
              <li>
                <span className="d-year">2024</span>
                <a href="#timeline">Europa Clipper launches for Jupiter's ocean moon</a>
                <span className="d-type">Clipper</span>
              </li>
              <li>
                <span className="d-year">2021</span>
                <a href="#timeline">Perseverance lands in Jezero Crater</a>
                <span className="d-type">Rover</span>
              </li>
              <li>
                <span className="d-year">2012</span>
                <a href="#timeline">Curiosity touches down in Gale Crater</a>
                <span className="d-type">Rover</span>
              </li>
              <li>
                <span className="d-year">2004</span>
                <a href="#timeline">Cassini enters orbit around Saturn</a>
                <span className="d-type">Orbiter</span>
              </li>
              <li>
                <span className="d-year">1990</span>
                <a href="#timeline">Hubble Space Telescope is deployed</a>
                <span className="d-type">Orbiter</span>
              </li>
              <li>
                <span className="d-year">1977</span>
                <a href="#timeline">Voyager probes begin the Grand Tour</a>
                <span className="d-type">Robotic</span>
              </li>
              <li>
                <span className="d-year">1969</span>
                <a href="#timeline">Apollo 11 — first landing on another world</a>
                <span className="d-type">Crewed</span>
              </li>
            </ol>
            <p className="more-link" data-reveal style={reveal(3)}>
              <a href="#film">Onward to the ice giants »</a>
            </p>
          </div>
        </div>
      </section>

      {/* 6 · Uranus — film */}
      <section className="band" id="film" data-band-name="Uranus" data-altitude="2570000000" aria-labelledby="film-title">
        <div className="band-inner">
          <div className="band-content scrim">
            <p className="label" data-reveal style={reveal(0)}>
              Uranus · moving pictures
            </p>
            <h2 id="film-title" data-reveal style={reveal(1)}>
              Latest film
            </h2>
            <div className="feature-card" data-reveal style={reveal(2)}>
              <span className="fc-cover fc-cover-video" aria-hidden="true">
                <PlanetView planet="uranus" offsetX={1.05} radius={0.95} />
                <span className="fc-play" aria-hidden="true"></span>
              </span>
              <span className="fc-body">
                <span className="fc-title">Pale Blue — a flight past the ice giants</span>
                <span className="fc-sub">Film · 2025 · 12 minutes</span>
                <span className="excerpt">
                  <strong>Uranus</strong> — the sideways world, knocked onto its side long ago. Methane gives it a pale cyan glow, its seasons last 21 years, and its air is the coldest ever measured on any planet.
                </span>
                <PlayJourneyButton />
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 7 · Neptune — deep space signals */}
      <section className="band" id="deep-space" data-band-name="Neptune" data-altitude="4320000000" aria-labelledby="deep-title">
        <div className="band-inner">
          <div className="band-content scrim">
            <p className="label" data-reveal style={reveal(0)}>
              Neptune · further out
            </p>
            <h2 id="deep-title" data-reveal style={reveal(1)}>
              Listening outward
            </h2>
            <p className="excerpt" data-reveal style={reveal(2)}>
              Beyond Neptune the planets stop and the signals begin: magnetospheres humming, solar wind striking fields, old waves still crossing the dark. Our instruments hear what eyes cannot.
            </p>
            <div className="feature-card" data-reveal style={reveal(3)}>
              <span className="fc-cover fc-cover-signal" aria-hidden="true">
                <PlanetView planet="neptune" />
              </span>
              <span className="fc-body">
                <span className="fc-title">Voices from the outer dark</span>
                <span className="fc-sub">Signal recordings · generated live, in your browser</span>
                <span className="excerpt">
                  <strong>Neptune</strong> — the windiest world, with supersonic storms racing at 2,000 km/h across a deep blue dark, carrying a storm the size of Earth.
                </span>
                <PlaySignalButton />
              </span>
            </div>
          </div>
        </div>
      </section>

    </main>
  );
}

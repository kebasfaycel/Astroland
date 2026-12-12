<img src="public/icon.jpg" width="64" height="64" alt="">

# astronomy

By [kebas faycel](https://github.com/kebasfaycel)

A landing page built around a scroll-driven flight through the solar
system, inspired by [arstraumur.music](https://arstraumur.music/): a
layered WebGL sky sits behind tall scroll "bands", and scrolling flies
the camera from world to world — Earth → Moon → Mars → Jupiter → Saturn →
Uranus → Neptune.

![Hero section — Earth on its tilted axis beside the ASTRONOMY wordmark](screenshots/hero.jpg)

Built with **Next.js** (App Router, TypeScript). The background stack,
bottom to top:

- **Static black** (`src/app/globals.css`, `.sky-static`) — the
  no-JS / no-WebGL fallback; content never depends on the scene.
- **Milky Way backdrop** (`.milkyway-bg`) — Solar System Scope's star
  map, tilted diagonal and masked into the black, drifting slowly
  against the scroll direction.
- **React Bits Particles** (`src/components/reactbits/Particles.tsx`,
  TypeScript port of the upstream
  [React Bits](https://reactbits.dev/backgrounds/particles) component) —
  the drifting, twinkling particle starfield. Configured in
  `src/components/BackgroundSky.tsx`; it pauses in Calm mode, and its
  speed rises smoothly with scroll velocity while both sky layers
  parallax with scroll progress.
- **Three.js planets** (`src/components/PlanetCanvasInner.tsx`, via
  React Three Fiber) — real NASA-derived planet maps (Solar System
  Scope, CC BY 4.0; files in `public/textures/`): Earth day map with
  night lights, clouds, terrain normal and ocean roughness maps,
  cratered Moon and Mars, banded Jupiter, banded Saturn with its
  Cassini ring strip, Uranus and Neptune. Earth spins on its real
  23.4° axial tilt, clouds drifting slightly faster than the surface.
  A low three-quarter sun gives a true terminator
  (night sides fall dark; city lights and fresnel atmosphere rims
  carry them), with manual distance fog and ACES tone mapping. The
  camera pose is interpolated between per-band keyframes from the
  scroll position, heavily damped so the flight feels like coasting;
  fog hides future worlds each stop, then relaxes near the journey's end.

Page behaviour lives in small client components: `SiteHeader` (mobile
menu + **Calm** toggle, which parks the camera and stills the
particles), `JourneyEffects` (scrollspy nav, scroll progress
hairline, opacity-staggered band reveals), `PlayJourneyButton` (the
auto-flight tour), `PlanetView` (miniature live 3D planets in the
left-hand card images), `PlaySignalButton` (a generative WebAudio hum in
the Deep Space band), and the header **Sound** toggle, which plays
`public/audio/stay.mp3` when a recording is supplied there, and
otherwise falls back to an original generative organ score in the
spirit of Hans Zimmer's "S.T.A.Y" (cathedral-organ swells and sparse
piano notes, synthesized live in `src/lib/ambient.ts`). The audio
file itself is not in this repo (see `.gitignore`) — drop a recording
you have the rights to at `public/audio/stay.mp3` and the toggle
will loop it.
Fallbacks hold throughout: no WebGL, JS off,
small screens, `prefers-reduced-motion`, or Calm mode all leave the
content fully readable over a static sky.

## Mobile

The layout is responsive throughout:

- **≤1023px** — the header nav collapses into a hamburger menu
  (full-width panel, large touch rows).
- **≤620px** — planet figures and news rows stack vertically,
  timeline rows drop their type tag under the title, band padding
  tightens, buttons get larger touch targets, and the hero wordmark
  scales down fluidly so it fits ~320px screens.
- Band heights use `svh` units so they stay stable while mobile
  browser chrome shows/hides; the viewport sets `viewportFit: cover`
  and fixed chrome (header, custom scrollbar) respects safe-area
  insets for notched screens.
- On phones the description text anchors to the top of each band
  while the 3D planet is framed in the lower half of the screen
  (portrait camera placement in `desiredAt`,
  `PlanetCanvasInner.tsx`), so the two never overlap; miniature
  card planets stay drag-to-spin with vertical touch scrolling
  preserved (`touch-action: pan-y`).

## Run it

```sh
bun install
bun run dev        # http://localhost:3000
```

```sh
bun run build      # production build
bun run start      # serve the build
```

## Make it yours

- Copy, headlines and mission lists live in `src/app/page.tsx` — edit
  in place. Header and footer are in `src/app/layout.tsx`.
- Camera stops are the `KEYS` array and planet positions are `POS` in
  `src/components/PlanetCanvasInner.tsx`; particle settings are props
  in `src/components/BackgroundSky.tsx`.
- Planet maps live in `public/textures/` (Solar System Scope,
  CC BY 4.0); swap the files there to restyle a world.
- Palette and type are CSS custom properties at the top of
  `src/app/globals.css`; fonts load via `next/font` in the layout.
- To use your own recording for the header **Sound** toggle, place
  it at `public/audio/stay.mp3` (git-ignored — see `.gitignore`).

## Credits

- Planet and star maps: [Solar System Scope](https://www.solarsystemscope.com)
  (NASA-derived, CC BY 4.0).
- Particle background: [React Bits](https://reactbits.dev/backgrounds/particles).
- Experience inspired by [arstraumur.music](https://arstraumur.music/).
- No commercial audio is included in this repo; the generative score
  fallback is synthesized live with WebAudio.

declare global {
  interface Window {
    __sceneReady?: boolean;
  }
}

/**
 * Opening-film helpers shared by the intro overlay, the planet scene,
 * and the tour button. Mirrors the old ui.js/scene.js contract:
 * - dismissIntro(): hide the boot mask + intro overlay (visual only).
 * - skipIntroFlight(): tell the camera rig to abandon the opening
 *   descent blend and go straight to the scroll-driven pose.
 */
export function dismissIntro(): void {
  const root = document.documentElement;
  root.classList.remove('booting');
  root.classList.add('intro-dismissed');
  const intro = document.getElementById('intro');
  if (intro) intro.classList.add('done');
}

export function skipIntroFlight(): void {
  window.dispatchEvent(new CustomEvent('astronomy:intro-skip'));
}

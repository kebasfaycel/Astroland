import type { Metadata, Viewport } from 'next';
import { IBM_Plex_Mono, Inter, Marcellus } from 'next/font/google';
import Script from 'next/script';
import BackgroundSky from '@/components/BackgroundSky';
import Intro from '@/components/Intro';
import JourneyEffects from '@/components/JourneyEffects';
import ScrollBar from '@/components/ScrollBar';
import SiteHeader from '@/components/SiteHeader';
import './globals.css';

const marcellus = Marcellus({
  weight: '400',
  subsets: ['latin'],
  variable: '--font-mar',
  display: 'swap',
});

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const plexMono = IBM_Plex_Mono({
  weight: ['400', '500'],
  subsets: ['latin'],
  variable: '--font-plex',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Astronomy · A slow journey outward',
  description:
    'From the ground beneath you to the edge of the solar system — a scroll-driven flight past every world, one band at a time.',
  icons: {
    icon: '/favicon.ico',
    apple: '/apple-touch-icon.png',
  },
};

export const viewport: Viewport = {
  themeColor: '#04060c',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

/* Pre-paint: hold the hero back while the opening flight loads (unless
   calm / reduced-motion / ?film=0). The planet scene clears this;
   JourneyEffects is the React-side failsafe, and the vanilla timer
   below is the last-resort failsafe that releases the page even if
   hydration or the WebGL stack dies on a weak device (e.g. phones
   that cap simultaneous WebGL contexts) — the intro must never trap
   the page. */
const BOOT_GATE = `(function () {
  try {
    var calm = localStorage.getItem('astronomy:calm') === '1' ||
      matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!calm && location.search.indexOf('film=0') === -1) {
      document.documentElement.classList.add('booting');
      setTimeout(function () {
        if (!window.__sceneReady) {
          document.documentElement.classList.remove('booting');
          var intro = document.getElementById('intro');
          if (intro) intro.classList.add('done');
        }
      }, 6000);
    }
  } catch (e) {}
})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${marcellus.variable} ${inter.variable} ${plexMono.variable}`} suppressHydrationWarning>
      <head>
        <Script id="boot-gate" strategy="beforeInteractive">
          {BOOT_GATE}
        </Script>
        {/* Without JS the intro overlay would cover the page forever. */}
        <noscript>
          <style>{'.intro{display:none!important}'}</style>
        </noscript>
      </head>
      <body>
        <a className="skip-link" href="#earth">
          Skip to content
        </a>
        <div className="scroll-progress" aria-hidden="true"></div>

        <div className="sky-static" aria-hidden="true"></div>
        <BackgroundSky />

        <Intro />

        <SiteHeader />

        {children}

        <footer className="site-footer" id="contact">
          <div className="footer-inner">
            <p className="footer-legal">
              © 2026 Astronomy by{' '}
              <a href="https://github.com/kebasfaycel" target="_blank" rel="noreferrer">
                kebas faycel
              </a>{' '}
              · Written under dark skies
            </p>
          </div>
        </footer>

        <ScrollBar />
        <JourneyEffects />
      </body>
    </html>
  );
}

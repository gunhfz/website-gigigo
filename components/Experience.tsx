'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import SceneCanvas from './three/Scene';
import Header from './ui/Header';
import Preloader from './ui/Preloader';
import ProgressRail from './ui/ProgressRail';
import Cursor from './ui/Cursor';
import ConsultModal from './ui/ConsultModal';
import { EntranceChapter, ExplorationChapter, RevealChapter } from './ui/Chapters';
import { CHAPTER_STARTS, chapterForProgress, scrollState } from '@/lib/scrollState';
import { loadToothAssets } from '@/lib/toothGeometry';

export default function Experience() {
  const rootRef = useRef<HTMLDivElement>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const phaseRef = useRef<'loading' | 'live'>('loading');
  const activeRef = useRef(0);
  const modalOpenRef = useRef(false);
  const menuOpenRef = useRef(false);

  const [phase, setPhase] = useState<'loading' | 'live'>('loading');
  const [showPreloader, setShowPreloader] = useState(true);
  const [assetsReady, setAssetsReady] = useState(false);
  const [fontsReady, setFontsReady] = useState(false);
  const [activeChapter, setActiveChapter] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [motionKnown, setMotionKnown] = useState(false);

  modalOpenRef.current = modalOpen;

  /* ---------------------------------------------------------------- */
  /*  Environment detection, asset preloading, pointer input           */
  /* ---------------------------------------------------------------- */
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const reduced = mq.matches;
    setReducedMotion(reduced);
    scrollState.reducedMotion = reduced;
    scrollState.coarse = window.matchMedia('(pointer: coarse)').matches;
    setMotionKnown(true);

    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    window.scrollTo(0, 0);

    if (reduced) {
      setShowPreloader(false);
      setPhase('live');
      scrollState.ready = true;
    } else {
      document.documentElement.classList.add('is-loading');
    }

    let alive = true;
    loadToothAssets()
      .then(() => {
        if (alive) setAssetsReady(true);
      })
      .catch((err) => {
        console.error('[GIGIGO] Failed to load sculpture geometry', err);
        if (alive) setAssetsReady(true);
      });

    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (alive) setFontsReady(true);
      });
    } else {
      setFontsReady(true);
    }

    // Safety valve — never trap the visitor behind the preloader
    const safety = window.setTimeout(() => {
      if (!alive) return;
      setAssetsReady(true);
      setFontsReady(true);
    }, 6500);

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      scrollState.pointerX = (e.clientX / window.innerWidth - 0.5) * 2;
      scrollState.pointerY = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    const onPointerLeave = () => {
      scrollState.pointerX = 0;
      scrollState.pointerY = 0;
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', onPointerLeave);

    return () => {
      alive = false;
      window.clearTimeout(safety);
      window.removeEventListener('pointermove', onPointerMove);
      document.documentElement.removeEventListener('pointerleave', onPointerLeave);
    };
  }, []);

  /* ---------------------------------------------------------------- */
  /*  Buttery scroll (Lenis) wired into GSAP's ticker                  */
  /* ---------------------------------------------------------------- */
  useEffect(() => {
    if (!motionKnown || reducedMotion) return;
    const lenis = new Lenis({
      lerp: 0.085,
      wheelMultiplier: 0.95,
      smoothWheel: true,
      syncTouch: false,
      touchMultiplier: 1.15,
    });
    lenisRef.current = lenis;

    if (phaseRef.current !== 'live' || modalOpenRef.current || menuOpenRef.current) lenis.stop();

    const onScroll = () => ScrollTrigger.update();
    lenis.on('scroll', onScroll);
    const raf = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(raf);
      lenis.off('scroll', onScroll);
      lenis.destroy();
      if (lenisRef.current === lenis) lenisRef.current = null;
    };
  }, [motionKnown, reducedMotion]);

  /* ---------------------------------------------------------------- */
  /*  Scroll-driven chapter choreography                               */
  /* ---------------------------------------------------------------- */
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: '.scroll-track',
          start: 'top top',
          end: 'bottom bottom',
          scrub: true,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            scrollState.progress = self.progress;
            const ch = chapterForProgress(self.progress);
            if (ch !== activeRef.current) {
              activeRef.current = ch;
              scrollState.chapter = ch;
              setActiveChapter(ch);
            }
          },
        },
      });

      /* Initial states (time units = % of the film, 0 → 100) */
      tl.set('.explore-chapter', { autoAlpha: 0 }, 0)
        .set('.reveal-chapter', { autoAlpha: 0 }, 0)
        .set('.macro-tag', { autoAlpha: 0, y: 24 }, 0)
        .set('.explore-eyebrow', { autoAlpha: 0, y: 22 }, 0)
        .set('.explore-title .line-inner', { yPercent: 116, autoAlpha: 0 }, 0)
        .set('.explore-copy', { autoAlpha: 0, y: 24 }, 0)
        .set('.ann--enamel', { autoAlpha: 0, y: 24, x: 26 }, 0)
        .set('.ann--dentin', { autoAlpha: 0, y: 24, x: -26 }, 0)
        .set('.ann--pulp', { autoAlpha: 0, y: 24, x: 26 }, 0)
        .set('.explore-meta', { autoAlpha: 0, y: 16 }, 0)
        .set('.reveal-watermark', { autoAlpha: 0, y: 40 }, 0)
        .set('.reveal-eyebrow', { autoAlpha: 0, y: 22 }, 0)
        .set('.reveal-desc', { autoAlpha: 0, y: 22 }, 0)
        .set('.reveal-title .line-inner', { yPercent: 118, autoAlpha: 0 }, 0)
        .set('.reveal-col--right', { autoAlpha: 0, y: 22 }, 0)
        .set('.site-footer', { autoAlpha: 0, y: 18 }, 0);

      /* 01 — EXIT: the entrance dissolves upward */
      tl.to('.hero-aside', { autoAlpha: 0, y: -26, duration: 5, ease: 'power1.in' }, 13.5)
        .to('.hero-eyebrow', { autoAlpha: 0, y: -22, duration: 5, ease: 'power1.in' }, 14)
        .to('.hero-title .line-inner', { yPercent: -118, autoAlpha: 0, duration: 7, stagger: 0.9, ease: 'power2.in' }, 14.5)
        .to('.hero-foot', { autoAlpha: 0, duration: 4, ease: 'power1.in' }, 15)
        .to('.hero-chapter', { autoAlpha: 0, duration: 4 }, 23.5);

      /* 02 — EXPLORATION: macro lens → headline → annotations → exit */
      tl.set('.explore-chapter', { autoAlpha: 1 }, 25.2)
        .to('.macro-tag', { autoAlpha: 1, y: 0, duration: 4.2, ease: 'power2.out' }, 27.6)
        .to('.macro-tag', { autoAlpha: 0, y: -14, duration: 3.2, ease: 'power2.in' }, 39.2)
        .to('.explore-eyebrow', { autoAlpha: 1, y: 0, duration: 3.6, ease: 'power2.out' }, 41.4)
        .to('.explore-title .line-inner', { yPercent: 0, autoAlpha: 1, duration: 5.6, stagger: 1.15, ease: 'power3.out' }, 42)
        .to('.explore-copy', { autoAlpha: 1, y: 0, duration: 4.2, ease: 'power2.out' }, 46.8)
        .to('.ann--enamel', { autoAlpha: 1, y: 0, x: 0, duration: 4, ease: 'power2.out' }, 50.4)
        .to('.ann--dentin', { autoAlpha: 1, y: 0, x: 0, duration: 4, ease: 'power2.out' }, 52)
        .to('.ann--pulp', { autoAlpha: 1, y: 0, x: 0, duration: 4, ease: 'power2.out' }, 53.5)
        .to('.explore-meta', { autoAlpha: 1, y: 0, duration: 3.6, ease: 'power2.out' }, 52.6)
        .to('.explore-exit', { autoAlpha: 0, y: -44, duration: 5.6, ease: 'power2.in' }, 64.2)
        .set('.explore-chapter', { autoAlpha: 0 }, 70.2);

      /* 03 — REVEAL: the brand signature assembles */
      tl.set('.reveal-chapter', { autoAlpha: 1 }, 71)
        .to('.reveal-watermark', { autoAlpha: 1, y: 0, duration: 8, ease: 'power2.out' }, 73.6)
        .to('.reveal-eyebrow', { autoAlpha: 1, y: 0, duration: 3.6, ease: 'power2.out' }, 75.6)
        .to('.reveal-title .line-inner', { yPercent: 0, autoAlpha: 1, duration: 6.2, stagger: 1.45, ease: 'power4.out' }, 76.4)
        .to('.reveal-desc', { autoAlpha: 1, y: 0, duration: 4.4, ease: 'power2.out' }, 79.4)
        .to('.reveal-col--right', { autoAlpha: 1, y: 0, duration: 4.4, ease: 'power2.out' }, 81)
        .to('.site-footer', { autoAlpha: 1, y: 0, duration: 4, ease: 'power2.out' }, 83.4)
        .to({}, { duration: 0.001 }, 100);
    }, rootRef);

    // Make sure the film resets to position zero on reload
    scrollState.progress = 0;
    if (reduced) ScrollTrigger.refresh();

    return () => ctx.revert();
  }, []);

  /* ---------------------------------------------------------------- */
  /*  Unlock scrolling once the curtain lifts                          */
  /* ---------------------------------------------------------------- */
  useEffect(() => {
    phaseRef.current = phase;
    if (phase !== 'live') return;
    document.documentElement.classList.remove('is-loading');
    if (!modalOpenRef.current && !menuOpenRef.current) lenisRef.current?.start();
    const t = window.setTimeout(() => ScrollTrigger.refresh(), 60);
    return () => window.clearTimeout(t);
  }, [phase]);

  useEffect(() => {
    if (modalOpen) {
      lenisRef.current?.stop();
      document.documentElement.classList.add('modal-open');
    } else {
      document.documentElement.classList.remove('modal-open');
      if (phaseRef.current === 'live' && !menuOpenRef.current) lenisRef.current?.start();
    }
  }, [modalOpen]);

  /* ---------------------------------------------------------------- */
  /*  Opening titles (run as the preloader curtain lifts)              */
  /* ---------------------------------------------------------------- */
  useEffect(() => {
    if (phase !== 'live') return;
    const ctx = gsap.context(() => {
      if (scrollState.reducedMotion) {
        gsap.set(
          ['.site-header', '.progress-rail', '.hero-eyebrow', '.hero-aside', '.hero-foot', '.hero-title .line-inner'],
          { autoAlpha: 1, y: 0, yPercent: 0, x: 0, clearProps: 'transform' }
        );
        return;
      }
      const intro = gsap.timeline({ defaults: { ease: 'power4.out' } });
      intro
        .to('.site-header', { autoAlpha: 1, y: 0, duration: 1.15 }, 0.05)
        .to('.progress-rail', { autoAlpha: 1, x: 0, duration: 1.15 }, 0.4)
        .to('.hero-eyebrow', { autoAlpha: 1, y: 0, duration: 1.05 }, 0.12)
        .fromTo(
          '.hero-title .line-inner',
          { yPercent: 114, autoAlpha: 0 },
          { yPercent: 0, autoAlpha: 1, duration: 1.5, stagger: 0.14 },
          0.2
        )
        .to('.hero-aside', { autoAlpha: 1, y: 0, duration: 1.2 }, 0.5)
        .to('.hero-foot', { autoAlpha: 1, y: 0, duration: 1.1 }, 0.9);
    }, rootRef);
    return () => ctx.revert();
  }, [phase]);

  /* ---------------------------------------------------------------- */
  /*  Handlers                                                         */
  /* ---------------------------------------------------------------- */
  const handleRevealStart = useCallback(() => {
    setPhase('live');
    scrollState.ready = true;
  }, []);

  const handlePreloaderComplete = useCallback(() => {
    setShowPreloader(false);
  }, []);

  const handleMenuStateChange = useCallback((open: boolean) => {
    menuOpenRef.current = open;
    document.documentElement.classList.toggle('menu-open', open);
    if (open) {
      lenisRef.current?.stop();
    } else if (!modalOpenRef.current && phaseRef.current === 'live') {
      lenisRef.current?.start();
    }
  }, []);

  const goToChapter = useCallback(
    (index: number) => {
      const clamped = Math.max(0, Math.min(CHAPTER_STARTS.length - 1, index));
      setModalOpen(false);
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      const top = CHAPTER_STARTS[clamped] * maxScroll;
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        window.scrollTo({ top, behavior: 'auto' });
        return;
      }
      const lenis = lenisRef.current;
      if (lenis) {
        lenis.start();
        lenis.scrollTo(top, {
          duration: clamped === 0 ? 2.8 : 2.3,
          easing: (t: number) => 1 - Math.pow(1 - t, 4),
          lock: false,
        });
      } else {
        window.scrollTo({ top, behavior: 'smooth' });
      }
    },
    []
  );

  const openConsult = useCallback(() => setModalOpen(true), []);
  const closeConsult = useCallback(() => setModalOpen(false), []);

  return (
    <main className={`experience ${phase === 'live' ? 'is-live' : 'is-loading'}`} ref={rootRef}>
      <SceneCanvas />

      {/* Cinematic overlays: lens vignette + film grain */}
      <div className="atmosphere" aria-hidden="true">
        <div className="atmosphere__top" />
        <div className="atmosphere__vignette" />
        <div className="atmosphere__bottom" />
        <div className="atmosphere__grain" />
      </div>

      <Header
        activeChapter={activeChapter}
        onNavigate={goToChapter}
        onConsult={openConsult}
        onMenuStateChange={handleMenuStateChange}
      />
      <ProgressRail activeChapter={activeChapter} />

      <EntranceChapter onNavigate={goToChapter} />
      <ExplorationChapter />
      <RevealChapter onConsult={openConsult} onNavigate={goToChapter} />

      <Cursor />
      <ConsultModal open={modalOpen} onClose={closeConsult} />

      <div className="scroll-track" aria-hidden="true" />

      {showPreloader && (
        <Preloader
          ready={assetsReady && fontsReady}
          reducedMotion={reducedMotion}
          onRevealStart={handleRevealStart}
          onComplete={handlePreloaderComplete}
        />
      )}
    </main>
  );
}

'use client';

import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';

interface PreloaderProps {
  /** True once geometry and fonts have arrived */
  ready: boolean;
  reducedMotion: boolean;
  onRevealStart: () => void;
  onComplete: () => void;
}

const LETTERS = ['G', 'I', 'G', 'I', 'G', 'O'];

export default function Preloader({ ready, reducedMotion, onRevealStart, onComplete }: PreloaderProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const countRef = useRef<HTMLSpanElement>(null);
  const barRef = useRef<HTMLSpanElement>(null);
  const [countDone, setCountDone] = useState(reducedMotion);
  const [exiting, setExiting] = useState(false);
  const startedExit = useRef(false);
  const revealCb = useRef(onRevealStart);
  const completeCb = useRef(onComplete);
  revealCb.current = onRevealStart;
  completeCb.current = onComplete;

  // Entrance choreography + counter
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const ctx = gsap.context(() => {
      if (reducedMotion) {
        gsap.set('.preloader__letter', { yPercent: 0, autoAlpha: 1 });
        gsap.set('.preloader__top, .preloader__bottom, .preloader__sub', { autoAlpha: 1, y: 0 });
        gsap.set('.preloader__rule', { autoAlpha: 1, scaleX: 1 });
        if (countRef.current) countRef.current.textContent = '100';
        if (barRef.current) barRef.current.style.transform = 'scaleX(1)';
        setCountDone(true);
        return;
      }
      gsap.set('.preloader__letter', { yPercent: 125, autoAlpha: 0 });
      gsap.set('.preloader__top, .preloader__bottom', { autoAlpha: 0 });
      const intro = gsap.timeline({ defaults: { ease: 'power4.out' } });
      intro
        .to('.preloader__letter', { yPercent: 0, autoAlpha: 1, duration: 1.15, stagger: 0.06 }, 0.08)
        .to('.preloader__rule', { scaleX: 1, duration: 1.25, ease: 'power2.inOut' }, 0.18)
        .to('.preloader__sub', { autoAlpha: 1, y: 0, duration: 0.8 }, 0.55)
        .to('.preloader__top, .preloader__bottom', { autoAlpha: 1, duration: 0.7 }, 0.28);

      const counter = { value: 0 };
      const countTween = gsap.to(counter, {
        value: 100,
        duration: 1.85,
        ease: 'power2.inOut',
        onUpdate: () => {
          if (countRef.current) countRef.current.textContent = String(Math.round(counter.value)).padStart(3, '0');
          if (barRef.current) barRef.current.style.transform = `scaleX(${counter.value / 100})`;
        },
        onComplete: () => setCountDone(true),
      });
      return () => countTween.kill();
    }, root);

    return () => ctx.revert();
  }, [reducedMotion]);

  // Exit once both the counter and the real assets are ready
  useEffect(() => {
    if (!ready || !countDone || startedExit.current) return;
    startedExit.current = true;
    setExiting(true);
    revealCb.current();

    const root = rootRef.current;
    if (!root) {
      completeCb.current();
      return;
    }

    if (reducedMotion) {
      completeCb.current();
      return;
    }

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        onComplete: () => completeCb.current(),
      });
      tl.to('.preloader__inner', { y: -36, autoAlpha: 0, duration: 0.5, ease: 'power2.in' }, 0)
        .to('.preloader__curtain', { yPercent: -100, duration: 1.1, ease: 'power4.inOut' }, 0.3)
        .to('.preloader__fill', { yPercent: -100, duration: 1.1, ease: 'power4.inOut' }, 0.34);
    }, root);

    return () => ctx.revert();
  }, [ready, countDone, reducedMotion]);

  return (
    <div
      className={`preloader ${exiting ? 'is-exiting' : ''}`}
      ref={rootRef}
      role="status"
      aria-live="polite"
      aria-label="Loading the GIGIGO experience"
    >
      <div className="preloader__curtain" />
      <div className="preloader__fill" />
      <div className="preloader__inner">
        <div className="preloader__top">
          <span>GIGIGO — DENTAL ATELIER</span>
          <span className="preloader__hide-mobile">PARIS · GENÈVE · TOKYO</span>
        </div>

        <div className="preloader__center">
          <div className="preloader__word" aria-hidden="true">
            {LETTERS.map((letter, i) => (
              <span className="preloader__letter-wrap" key={`${letter}-${i}`}>
                <span className="preloader__letter">{letter}</span>
              </span>
            ))}
          </div>
          <div className="preloader__rule" />
          <p className="preloader__sub">BEYOND THE ART OF SMILING</p>
        </div>

        <div className="preloader__bottom">
          <span className="preloader__status">SCULPTING PORCELAIN</span>
          <span className="preloader__count" ref={countRef}>
            000
          </span>
        </div>
        <div className="preloader__bar">
          <span ref={barRef} />
        </div>
      </div>
    </div>
  );
}

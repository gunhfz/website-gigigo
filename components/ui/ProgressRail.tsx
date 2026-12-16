'use client';

import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

export default function ProgressRail({ activeChapter }: { activeChapter: number }) {
  const fillRef = useRef<HTMLSpanElement>(null);
  const thumbRef = useRef<HTMLSpanElement>(null);
  const pctRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const st = ScrollTrigger.create({
      trigger: '.scroll-track',
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: (self) => {
        const p = self.progress;
        if (fillRef.current) fillRef.current.style.transform = `scaleY(${p})`;
        if (thumbRef.current) thumbRef.current.style.top = `${Math.max(0, Math.min(1, p)) * 100}%`;
        if (pctRef.current) pctRef.current.textContent = String(Math.round(p * 100)).padStart(2, '0');
      },
    });
    return () => st.kill();
  }, []);

  return (
    <aside className="progress-rail" aria-hidden="true">
      <span className="progress-rail__index">0{activeChapter + 1}</span>
      <div className="progress-rail__track">
        <span className="progress-rail__fill" ref={fillRef} />
        <span className="progress-rail__thumb" ref={thumbRef} />
      </div>
      <span className="progress-rail__pct">
        <span ref={pctRef}>00</span>
        <small>%</small>
      </span>
    </aside>
  );
}

'use client';

import { useEffect, useState } from 'react';

interface HeaderProps {
  activeChapter: number;
  onNavigate: (chapter: number) => void;
  onConsult: () => void;
  onMenuStateChange?: (open: boolean) => void;
}

const CHAPTERS = [
  { id: 'entrance', label: 'Entrance', short: 'The Entrance', meta: 'A monument in porcelain' },
  { id: 'exploration', label: 'Exploration', short: 'The Exploration', meta: 'Anatomy of a smile' },
  { id: 'reveal', label: 'Reveal', short: 'The Reveal', meta: 'Precision meets beauty' },
];

export function BrandMark({ className = '' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <path
        d="M16 2.2c2.8 4.4 8.2 6.6 13.3 7-2.3 3.8-2.8 8.1-2.1 12.6.7 4.4-.5 7.7-3 7.7-2.7 0-3.2-5.1-5.6-5.1h-5.2c-2.4 0-2.9 5.1-5.6 5.1-2.5 0-3.7-3.3-3-7.7.7-4.5.2-8.8-2.1-12.6C7.8 8.8 13.2 6.6 16 2.2Z"
        fill="currentColor"
      />
      <path d="M16 8.5l1.5 4.1 4.1 1.5-4.1 1.5-1.5 4.1-1.5-4.1-4.1-1.5 4.1-1.5L16 8.5Z" fill="#07090c" />
    </svg>
  );
}

export default function Header({ activeChapter, onNavigate, onConsult, onMenuStateChange }: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    onMenuStateChange?.(menuOpen);
  }, [menuOpen, onMenuStateChange]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 901px)');
    const onChange = () => {
      if (mq.matches) setMenuOpen(false);
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const go = (index: number) => {
    setMenuOpen(false);
    onNavigate(index);
  };

  const consult = () => {
    setMenuOpen(false);
    onConsult();
  };

  return (
    <>
      <header className="site-header">
        <button className="brand" onClick={() => go(0)} aria-label="GIGIGO — return to the entrance" data-cursor="hover">
          <BrandMark className="brand__mark" />
          <span className="brand__word">GIGIGO</span>
        </button>

        <nav className="site-nav" aria-label="Chapters">
          {CHAPTERS.map((chapter, i) => (
            <button
              key={chapter.id}
              className={`site-nav__item ${activeChapter === i ? 'is-active' : ''}`}
              onClick={() => go(i)}
              aria-current={activeChapter === i ? 'true' : undefined}
              data-cursor="hover"
            >
              <span className="site-nav__num">0{i + 1}</span>
              <span className="site-nav__label">{chapter.label}</span>
            </button>
          ))}
        </nav>

        <div className="site-header__actions">
          <button className="btn-consult" onClick={consult} data-cursor="hover">
            <span className="btn-consult__dot" />
            <span>Private consultation</span>
          </button>
          <button
            className={`menu-toggle ${menuOpen ? 'is-open' : ''}`}
            onClick={() => setMenuOpen((v) => !v)}
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
          >
            <span />
            <span />
          </button>
        </div>
      </header>

      <div
        id="mobile-menu"
        className={`mobile-menu ${menuOpen ? 'is-open' : ''}`}
        aria-hidden={!menuOpen}
      >
        <div className="mobile-menu__inner">
          <p className="eyebrow">
            <span className="eyebrow__index">INDEX</span>
            <span className="eyebrow__rule" />
            Three chapters
          </p>
          <nav className="mobile-menu__nav" aria-label="Mobile chapters">
            {CHAPTERS.map((chapter, i) => (
              <button
                key={chapter.id}
                className={`mobile-menu__item ${activeChapter === i ? 'is-active' : ''}`}
                onClick={() => go(i)}
                tabIndex={menuOpen ? 0 : -1}
              >
                <span className="mobile-menu__num">0{i + 1}</span>
                <span className="mobile-menu__text">
                  <span className="mobile-menu__title">{chapter.short}</span>
                  <span className="mobile-menu__meta">{chapter.meta}</span>
                </span>
                <span className="mobile-menu__arrow" aria-hidden="true">
                  ↗
                </span>
              </button>
            ))}
          </nav>
          <div className="mobile-menu__foot">
            <button className="btn-consult btn-consult--wide" onClick={consult} tabIndex={menuOpen ? 0 : -1}>
              Private consultation
            </button>
            <p>Paris · Genève · Tokyo — by appointment only</p>
          </div>
        </div>
      </div>
    </>
  );
}

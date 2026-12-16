'use client';

function ArrowUpRight({ className = '' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d="M5.5 14.5 14.5 5.5M7 5.5h7.5V13" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function EntranceChapter({ onNavigate }: { onNavigate: (chapter: number) => void }) {
  return (
    <section className="chapter hero-chapter" id="chapter-entrance" aria-labelledby="hero-title">
      <div className="hero-topline">
        <p className="eyebrow hero-eyebrow">
          <span className="eyebrow__index">01</span>
          <span className="eyebrow__rule" />
          <span>The Entrance</span>
        </p>
      </div>

      <aside className="hero-aside">
        <p className="hero-aside__lead">
          A new monument
          <br />
          to oral artistry.
        </p>
        <p className="hero-aside__text">
          GIGIGO is a dental atelier where clinical precision is composed like couture — porcelain, light and
          anatomy held in perfect proportion.
        </p>
        <p className="hero-aside__meta">EST. MMXXVI — PARIS · GENÈVE · TOKYO</p>
      </aside>

      <div className="hero-title-wrap">
        <h1 className="hero-title" id="hero-title" aria-label="Beyond the art of smiling.">
          <span className="line">
            <span className="line-inner">BEYOND THE ART</span>
          </span>
          <span className="line line--offset">
            <span className="line-inner">
              <em>OF</em> SMILING.
            </span>
          </span>
        </h1>
      </div>

      <div className="hero-foot">
        <button className="scroll-cue" onClick={() => onNavigate(1)} data-cursor="hover" aria-label="Scroll to the exploration">
          <span className="scroll-cue__rail" aria-hidden="true">
            <i />
          </span>
          <span className="scroll-cue__text">
            Scroll to enter
            <small>Chapter 02 — The Exploration</small>
          </span>
        </button>
        <span className="hero-foot__chapter" aria-hidden="true">
          CH. 01 <i /> 03
        </span>
        <span className="hero-foot__caption">A cinematic study in porcelain &amp; precision</span>
      </div>
    </section>
  );
}

export function ExplorationChapter() {
  return (
    <section className="chapter explore-chapter" id="chapter-exploration" aria-labelledby="explore-title">
      <div className="explore-exit">
        <div className="macro-tag" aria-hidden="true">
          <span className="macro-tag__reticle">
            <i />
          </span>
          <span className="macro-tag__label">LENS 04 — OPTICAL MACRO · 4.2×</span>
          <span className="macro-tag__rule" />
          <span className="macro-tag__value">ENAMEL SURFACE · 96% MINERALISED</span>
        </div>

        <div className="explore-head">
          <p className="eyebrow explore-eyebrow">
            <span className="eyebrow__index">02</span>
            <span className="eyebrow__rule" />
            <span>The Exploration</span>
          </p>
          <h2 className="explore-title" id="explore-title" aria-label="Every smile has its own architecture.">
            <span className="line">
              <span className="line-inner">EVERY SMILE</span>
            </span>
            <span className="line">
              <span className="line-inner">HAS ITS OWN</span>
            </span>
            <span className="line">
              <span className="line-inner">
                <em>ARCHITECTURE.</em>
              </span>
            </span>
          </h2>
          <p className="explore-copy">
            Beneath the surface: 96% mineralised enamel, a shock-absorbing dentin core, and a neural architecture as
            singular as a fingerprint. We map every millimetre before we shape a single one.
          </p>
        </div>

        <aside className="annotations" aria-label="Anatomical annotations">
          <div className="ann ann--enamel">
            <span className="ann__num">01</span>
            <div className="ann__body">
              <p className="ann__title">Enamel</p>
              <p className="ann__text">96% mineralised porcelain armour. Translucent. 2.5 mm of captured light.</p>
            </div>
            <span className="ann__pin" aria-hidden="true" />
          </div>
          <div className="ann ann--dentin">
            <span className="ann__num">02</span>
            <div className="ann__body">
              <p className="ann__title">Dentin</p>
              <p className="ann__text">Four million microscopic tubules absorbing and redirecting every force.</p>
            </div>
            <span className="ann__pin" aria-hidden="true" />
          </div>
          <div className="ann ann--pulp">
            <span className="ann__num">03</span>
            <div className="ann__body">
              <p className="ann__title">Pulp</p>
              <p className="ann__text">The living blueprint. A neural map unique to you, read to 0.01 mm.</p>
            </div>
            <span className="ann__pin" aria-hidden="true" />
          </div>
        </aside>

        <div className="explore-meta">
          <span className="explore-meta__fig">
            <i className="explore-meta__diamond" aria-hidden="true" />
            FIG. 02 — EXPLODED AXONOMETRIC
          </span>
          <span className="explore-meta__specs">
            <span>
              <b>0.01 mm</b> digital precision
            </span>
            <i />
            <span>
              <b>32</b> enamel facets
            </span>
            <i />
            <span>
              <b>1 : 1</b> bespoke composition
            </span>
          </span>
        </div>
      </div>
    </section>
  );
}

export function RevealChapter({
  onConsult,
  onNavigate,
}: {
  onConsult: () => void;
  onNavigate: (chapter: number) => void;
}) {
  return (
    <section className="chapter reveal-chapter" id="chapter-reveal" aria-labelledby="reveal-title">
      <div className="reveal-inner">
        <div className="reveal-watermark" aria-hidden="true">
          GIGIGO
        </div>

        <div className="reveal-bottom">
          <div className="reveal-col reveal-col--left">
            <p className="eyebrow reveal-eyebrow">
              <span className="eyebrow__index">03</span>
              <span className="eyebrow__rule" />
              <span>The Reveal</span>
            </p>
            <p className="reveal-desc">
              A bespoke dental atelier where clinical precision is composed as couture — every contour, every
              reflection, shaped around the architecture of your smile.
            </p>
          </div>

          <div className="reveal-col reveal-col--center">
            <h2 className="reveal-title" id="reveal-title" aria-label="Precision meets beauty.">
              <span className="line">
                <span className="line-inner">PRECISION MEETS</span>
              </span>
              <span className="line">
                <span className="line-inner">
                  <em>BEAUTY.</em>
                </span>
              </span>
            </h2>
          </div>

          <div className="reveal-col reveal-col--right">
            <button className="cta-primary" onClick={onConsult} data-cursor="hover">
              <span>Book a private consultation</span>
              <span className="cta-primary__icon">
                <ArrowUpRight />
              </span>
            </button>
            <p className="reveal-availability">
              <span className="pulse-dot" aria-hidden="true" />
              Now receiving private clients — 2026
            </p>
          </div>
        </div>

        <footer className="site-footer">
          <span className="site-footer__brand">
            <strong>GIGIGO</strong>
            <i />
            Dental Atelier
          </span>
          <span className="site-footer__cities">Paris · Genève · Tokyo</span>
          <span className="site-footer__copy">© MMXXVI GIGIGO — A fictional atelier</span>
          <button className="site-footer__top" onClick={() => onNavigate(0)} data-cursor="hover">
            Back to top <span aria-hidden="true">↑</span>
          </button>
        </footer>
      </div>
    </section>
  );
}

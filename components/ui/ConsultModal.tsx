'use client';

import { FormEvent, useEffect, useRef, useState } from 'react';
import { BrandMark } from './Header';

interface ConsultModalProps {
  open: boolean;
  onClose: () => void;
}

type FormState = { name: string; email: string; note: string };
type Errors = Partial<Record<keyof FormState, string>>;

export default function ConsultModal({ open, onClose }: ConsultModalProps) {
  const [form, setForm] = useState<FormState>({ name: '', email: '', note: '' });
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<'idle' | 'sending' | 'done'>('idle');
  const panelRef = useRef<HTMLDivElement>(null);
  const firstFieldRef = useRef<HTMLInputElement>(null);
  const timerRef = useRef<number | null>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  // Reset shortly after closing
  useEffect(() => {
    if (open) {
      const t = window.setTimeout(() => firstFieldRef.current?.focus(), 420);
      return () => window.clearTimeout(t);
    }
    const t = window.setTimeout(() => {
      setForm({ name: '', email: '', note: '' });
      setErrors({});
      setStatus('idle');
    }, 450);
    return () => window.clearTimeout(t);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeRef.current();
      if (e.key === 'Tab' && panelRef.current) {
        const focusable = panelRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), textarea:not([disabled]), a[href]'
        );
        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const update = (key: keyof FormState, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const next: Errors = {};
    if (form.name.trim().length < 2) next.name = 'Please share your full name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim())) next.email = 'Please enter a valid email address.';
    setErrors(next);
    if (Object.keys(next).length) {
      const firstKey = Object.keys(next)[0];
      panelRef.current?.querySelector<HTMLElement>(`[name="${firstKey}"]`)?.focus();
      return;
    }
    setStatus('sending');
    timerRef.current = window.setTimeout(() => setStatus('done'), 950);
  };

  return (
    <div className={`modal ${open ? 'is-open' : ''}`} aria-hidden={!open}>
      <div className="modal__backdrop" onClick={onClose} />
      <div
        className="modal__panel"
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="consult-title"
        aria-describedby="consult-desc"
      >
        <button className="modal__close" onClick={onClose} aria-label="Close consultation dialog" data-cursor="hover">
          <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
            <path d="M4.5 4.5l11 11m0-11l-11 11" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
          </svg>
        </button>

        {status === 'done' ? (
          <div className="modal__success" role="status">
            <span className="modal__seal">
              <BrandMark className="modal__seal-mark" />
            </span>
            <p className="modal__kicker">REQUEST RECEIVED — REF. GG-2612</p>
            <h3 className="modal__title" id="consult-title">
              Your consultation
              <br />
              <em>is reserved.</em>
            </h3>
            <p className="modal__text" id="consult-desc">
              Thank you, {form.name.trim().split(' ')[0] || 'friend'}. Our atelier concierge will write to{' '}
              <strong>{form.email.trim()}</strong> within one working day to compose your private visit.
            </p>
            <button className="cta-primary cta-primary--wide" onClick={onClose} data-cursor="hover">
              <span>Return to the experience</span>
              <span className="cta-primary__icon" aria-hidden="true">
                <svg viewBox="0 0 20 20" fill="none">
                  <path d="M5.5 14.5 14.5 5.5M7 5.5h7.5V13" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
            </button>
            <p className="modal__fineprint">A fictional showcase — no data has left this page.</p>
          </div>
        ) : (
          <>
            <div className="modal__head">
              <BrandMark className="modal__mark" />
              <p className="modal__kicker">PRIVATE CONSULTATION — BY APPOINTMENT</p>
              <h3 className="modal__title" id="consult-title">
                Begin your
                <br />
                <em>consultation.</em>
              </h3>
              <p className="modal__text" id="consult-desc">
                Tell us where to reach you. We will compose a private visit around your smile — in Paris, Genève or
                Tokyo, or wherever you happen to be.
              </p>
            </div>

            <form className="consult-form" onSubmit={submit} noValidate>
              <div className={`field ${errors.name ? 'has-error' : ''}`}>
                <label htmlFor="consult-name">Full name</label>
                <input
                  ref={firstFieldRef}
                  id="consult-name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  placeholder="Alexandra Laurent"
                  value={form.name}
                  onChange={(e) => update('name', e.target.value)}
                  aria-invalid={Boolean(errors.name)}
                  aria-describedby={errors.name ? 'err-name' : undefined}
                  disabled={status === 'sending'}
                />
                {errors.name && (
                  <span className="field__error" id="err-name">
                    {errors.name}
                  </span>
                )}
              </div>

              <div className={`field ${errors.email ? 'has-error' : ''}`}>
                <label htmlFor="consult-email">Email address</label>
                <input
                  id="consult-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@atelier.com"
                  value={form.email}
                  onChange={(e) => update('email', e.target.value)}
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={errors.email ? 'err-email' : undefined}
                  disabled={status === 'sending'}
                />
                {errors.email && (
                  <span className="field__error" id="err-email">
                    {errors.email}
                  </span>
                )}
              </div>

              <div className="field">
                <label htmlFor="consult-note">
                  What would you like to transform? <span>Optional</span>
                </label>
                <textarea
                  id="consult-note"
                  name="note"
                  rows={2}
                  placeholder="A quiet refinement, a complete composition…"
                  value={form.note}
                  onChange={(e) => update('note', e.target.value)}
                  disabled={status === 'sending'}
                />
              </div>

              <button type="submit" className="cta-primary cta-primary--wide" disabled={status === 'sending'} data-cursor="hover">
                <span>{status === 'sending' ? 'Composing your request…' : 'Request an appointment'}</span>
                <span className="cta-primary__icon" aria-hidden="true">
                  {status === 'sending' ? (
                    <span className="spinner" />
                  ) : (
                    <svg viewBox="0 0 20 20" fill="none">
                      <path d="M5.5 14.5 14.5 5.5M7 5.5h7.5V13" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </span>
              </button>
              <p className="modal__fineprint">A fictional showcase — no data leaves this page. By appointment only.</p>
            </form>
          </>
        )}
      </div>
    </div>
  );
}

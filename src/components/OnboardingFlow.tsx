import React, { useEffect, useRef, useState } from 'react';
import { LanguageCode, ThemeMode } from '../types';

export interface AuthSession {
  phone: string;
  displayName: string;
  mode: 'signin' | 'signup';
  loggedInAt: number;
}

interface LanguageOptionCard {
  code: LanguageCode;
  nativeTitle: string;
  englishName: string;
}

const LANGUAGE_CARDS: LanguageOptionCard[] = [
  { code: 'hi-IN', nativeTitle: 'हिन्दी', englishName: 'Hindi' },
  { code: 'or-IN', nativeTitle: 'ଓଡ଼ିଆ', englishName: 'Odia' },
  { code: 'te-IN', nativeTitle: 'తెలుగు', englishName: 'Telugu' },
  { code: 'ml-IN', nativeTitle: 'മലയാളം', englishName: 'Malayalam' },
  { code: 'ta-IN', nativeTitle: 'தமிழ்', englishName: 'Tamil' },
  { code: 'bn-IN', nativeTitle: 'বাংলা', englishName: 'Bengali' },
  { code: 'mr-IN', nativeTitle: 'मराठी', englishName: 'Marathi' },
  { code: 'en-IN', nativeTitle: 'English', englishName: 'English' }
];

const CYCLING_GREETINGS = [
  'नमस्ते • Hindi',
  'ନମସ୍କାର • Odia',
  'నమస్కారం • Telugu',
  'നമസ്കാരം • Malayalam',
  'வணக்கம் • Tamil',
  'নমস্কার • Bengali',
  'नमस्कार • Marathi'
];

const DEMO_PHONE = '9876543210';
const DEMO_OTP = '1111';

interface OnboardingFlowProps {
  initialStage: 'login' | 'language';
  theme: ThemeMode;
  onToggleTheme: () => void;
  initialLanguage: LanguageCode;
  existingSession?: AuthSession | null;
  onComplete: (session: AuthSession, language: LanguageCode) => void;
}

export const OnboardingFlow: React.FC<OnboardingFlowProps> = ({
  initialStage,
  theme,
  onToggleTheme,
  initialLanguage,
  existingSession,
  onComplete
}) => {
  const [stage, setStage] = useState<'login' | 'language'>(initialStage);
  const [loginSubStep, setLoginSubStep] = useState<'phone' | 'otp'>('phone');
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>(
    existingSession?.mode || 'signin'
  );
  const [displayName, setDisplayName] = useState<string>(existingSession?.displayName || '');
  const [phone, setPhone] = useState<string>(existingSession?.phone || '');
  const [phoneNote, setPhoneNote] = useState<string>('');

  const [greetingIndex, setGreetingIndex] = useState<number>(0);

  const [otpDigits, setOtpDigits] = useState<string[]>(['', '', '', '']);
  const [otpError, setOtpError] = useState<string>('');
  const [otpShake, setOtpShake] = useState<boolean>(false);
  const [otpVerified, setOtpVerified] = useState<boolean>(false);
  const [verifiedSession, setVerifiedSession] = useState<AuthSession | null>(
    existingSession || null
  );

  const [selectedLang, setSelectedLang] = useState<LanguageCode>(initialLanguage);
  const [exiting, setExiting] = useState<boolean>(false);

  const otpInputRefs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    if (stage !== 'login') return;
    const id = setInterval(() => {
      setGreetingIndex((prev) => (prev + 1) % CYCLING_GREETINGS.length);
    }, 2400);
    return () => clearInterval(id);
  }, [stage]);

  useEffect(() => {
    if (stage === 'login' && loginSubStep === 'otp') {
      const t = setTimeout(() => {
        otpInputRefs.current[0]?.focus();
      }, 150);
      return () => clearTimeout(t);
    }
  }, [stage, loginSubStep]);

  const handlePhoneChange = (raw: string) => {
    const digitsOnly = raw.replace(/\D/g, '').slice(0, 10);
    setPhone(digitsOnly);
    if (digitsOnly.length === 10 && digitsOnly !== DEMO_PHONE) {
      setPhoneNote(`Demo mode: use ${DEMO_PHONE}`);
    } else {
      setPhoneNote('');
    }
  };

  const handleSendOtp = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (phone.length < 10) {
      setPhoneNote(`Please enter 10 digits or use ${DEMO_PHONE}`);
      return;
    }
    if (phone !== DEMO_PHONE) {
      setPhoneNote(`Demo mode: use ${DEMO_PHONE}`);
      return;
    }
    setPhoneNote('');
    setOtpDigits(['', '', '', '']);
    setOtpError('');
    setOtpVerified(false);
    setLoginSubStep('otp');
  };

  const verifyOtpCode = (code: string) => {
    if (code === DEMO_OTP) {
      setOtpError('');
      setOtpShake(false);
      setOtpVerified(true);

      const session: AuthSession = {
        phone,
        displayName:
          authMode === 'signup' && displayName.trim() ? displayName.trim() : 'Maa',
        mode: authMode,
        loggedInAt: Date.now()
      };
      setVerifiedSession(session);

      setTimeout(() => {
        setStage('language');
      }, 780);
      return;
    }

    setOtpError(`Incorrect OTP — enter ${DEMO_OTP} for demo`);
    setOtpShake(true);
    setTimeout(() => setOtpShake(false), 420);
  };

  const handleOtpDigitChange = (index: number, raw: string) => {
    if (otpVerified) return;
    const clean = raw.replace(/\D/g, '');
    if (!clean) {
      const next = [...otpDigits];
      next[index] = '';
      setOtpDigits(next);
      setOtpError('');
      return;
    }

    if (clean.length > 1) {
      const pasted = clean.slice(0, 4).split('');
      const next = ['', '', '', ''];
      pasted.forEach((d, idx) => {
        next[idx] = d;
      });
      setOtpDigits(next);
      setOtpError('');
      otpInputRefs.current[Math.min(3, pasted.length - 1)]?.focus();
      if (pasted.length === 4) {
        verifyOtpCode(next.join(''));
      }
      return;
    }

    const next = [...otpDigits];
    next[index] = clean;
    setOtpDigits(next);
    setOtpError('');

    if (index < 3) {
      otpInputRefs.current[index + 1]?.focus();
    }

    if (next.every((d) => d.length === 1)) {
      verifyOtpCode(next.join(''));
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (otpVerified) return;
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      otpInputRefs.current[index - 1]?.focus();
    }
  };

  const handleOtpPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    if (otpVerified) return;
    const pastedDigits = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 4);
    if (!pastedDigits) return;
    e.preventDefault();
    const next = ['', '', '', ''];
    pastedDigits.split('').forEach((d, i) => {
      next[i] = d;
    });
    setOtpDigits(next);
    setOtpError('');
    otpInputRefs.current[Math.min(3, pastedDigits.length - 1)]?.focus();
    if (pastedDigits.length === 4) {
      verifyOtpCode(pastedDigits);
    }
  };

  const handleConfirmLanguage = (langCode: LanguageCode) => {
    if (exiting) return;
    setExiting(true);
    const session: AuthSession = verifiedSession || {
      phone: DEMO_PHONE,
      displayName: 'Maa',
      mode: authMode,
      loggedInAt: Date.now()
    };
    setTimeout(() => {
      onComplete(session, langCode);
    }, 360);
  };

  const selectedCard =
    LANGUAGE_CARDS.find((c) => c.code === selectedLang) || LANGUAGE_CARDS[0];

  const renderBrandHeader = (showBackArrow: boolean) => (
    <header className="onboard-top-bar">
      <div className="onboard-brand-left">
        {showBackArrow && (
          <button
            type="button"
            className="onboard-back-btn"
            aria-label="Back to mobile number"
            onClick={() => {
              setLoginSubStep('phone');
              setOtpDigits(['', '', '', '']);
              setOtpError('');
              setOtpVerified(false);
            }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M19 12H5" />
              <path d="m12 19-7-7 7-7" />
            </svg>
          </button>
        )}
        <span className="onboard-mini-emblem" aria-hidden="true">
          <span className="onboard-mini-ring" />
          <span className="onboard-mini-core" />
        </span>
        <span className="onboard-brand-wordmark">Tarang</span>
      </div>

      <button
        type="button"
        className="onboard-theme-btn"
        onClick={onToggleTheme}
        aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
        title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
      >
        {theme === 'dark' ? (
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2M12 20v2m-7.07-15.07 1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2m-15.66 5.66 1.41-1.41m11.32-11.32 1.41-1.41" />
          </svg>
        ) : (
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
          </svg>
        )}
      </button>
    </header>
  );

  if (stage === 'login') {
    return (
      <div className={`onboarding-shell ${exiting ? 'is-exiting' : ''}`}>
        {/* ZONE 1: Top Brand Bar & Editorial Hero */}
        <div className="onboard-zone-top">
          {renderBrandHeader(loginSubStep === 'otp' && !otpVerified)}

          <div className="onboard-editorial-hero">
            <div className="onboard-greeting-pill" aria-live="off">
              <span key={greetingIndex} className="onboard-greeting-text">
                {CYCLING_GREETINGS[greetingIndex]}
              </span>
            </div>

            <h1 className="onboard-headline">
              {loginSubStep === 'otp'
                ? 'Verify your mobile.'
                : authMode === 'signin'
                ? 'Your calm daily voice companion.'
                : 'Set up care in seconds.'}
            </h1>

            <p className="onboard-lead">
              {loginSubStep === 'otp'
                ? `Enter the 4-digit code sent to +91 ${phone}`
                : 'Enter your mobile number to begin.'}
            </p>
          </div>
        </div>

        {/* ZONE 2: Open-Canvas Input Area */}
        <div className="onboard-zone-middle">
          {loginSubStep === 'phone' ? (
            <form id="onboard-phone-form" className="onboard-canvas-form" onSubmit={handleSendOtp}>
              {authMode === 'signup' && (
                <div className="onboard-field-block">
                  <label htmlFor="onboard-name" className="onboard-field-label">
                    Your Name (e.g. Maa, Baba)
                  </label>
                  <div className="onboard-sleek-input-wrap">
                    <input
                      id="onboard-name"
                      type="text"
                      className="onboard-sleek-text"
                      placeholder="Maa or Baba"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      maxLength={32}
                    />
                  </div>
                </div>
              )}

              <div className="onboard-field-block">
                <div className="onboard-label-row">
                  <label htmlFor="onboard-phone" className="onboard-field-label">
                    Mobile Number
                  </label>
                  <button
                    type="button"
                    className="onboard-inline-ghost"
                    onClick={() => {
                      setPhone(DEMO_PHONE);
                      setPhoneNote('');
                    }}
                  >
                    Fill demo ({DEMO_PHONE})
                  </button>
                </div>

                <div className="onboard-sleek-input-wrap">
                  <span className="onboard-prefix">+91</span>
                  <input
                    id="onboard-phone"
                    type="tel"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength={10}
                    className="onboard-phone-field"
                    placeholder="9876543210"
                    value={phone}
                    onChange={(e) => handlePhoneChange(e.target.value)}
                    autoComplete="tel-national"
                  />
                  {phone.length > 0 && (
                    <button
                      type="button"
                      className="onboard-clear-btn"
                      aria-label="Clear mobile number"
                      onClick={() => {
                        setPhone('');
                        setPhoneNote('');
                      }}
                    >
                      ×
                    </button>
                  )}
                </div>
                {phoneNote && <p className="onboard-warn-note">{phoneNote}</p>}
              </div>
            </form>
          ) : (
            <div className="onboard-canvas-form onboard-slide-right">
              {otpVerified ? (
                <div className="onboard-verified-box" role="status">
                  <div className="onboard-verified-circle">
                    <svg className="onboard-check-draw" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  </div>
                  <span className="onboard-verified-label">Verified!</span>
                </div>
              ) : (
                <div className="onboard-field-block">
                  <div className="onboard-label-row">
                    <span className="onboard-field-label">4-Digit Code</span>
                    <button
                      type="button"
                      className="onboard-inline-ghost"
                      onClick={() => {
                        setOtpDigits(['1', '1', '1', '1']);
                        verifyOtpCode(DEMO_OTP);
                      }}
                    >
                      Fill {DEMO_OTP}
                    </button>
                  </div>

                  <div className={`onboard-otp-grid ${otpShake ? 'is-shaking' : ''}`}>
                    {otpDigits.map((digit, idx) => (
                      <input
                        key={idx}
                        ref={(el) => {
                          otpInputRefs.current[idx] = el;
                        }}
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        maxLength={4}
                        aria-label={`OTP digit ${idx + 1}`}
                        className={`onboard-otp-box ${digit ? 'is-filled' : ''}`}
                        value={digit}
                        onChange={(e) => handleOtpDigitChange(idx, e.target.value)}
                        onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                        onPaste={handleOtpPaste}
                      />
                    ))}
                  </div>

                  {otpError && <p className="onboard-warn-note">{otpError}</p>}
                </div>
              )}
            </div>
          )}
        </div>

        {/* ZONE 3: Bottom Thumb-Zone CTA & Subtle Mode Switcher */}
        <div className="onboard-zone-bottom">
          {loginSubStep === 'phone' ? (
            <button type="submit" form="onboard-phone-form" className="onboard-primary-cta">
              Continue →
            </button>
          ) : (
            !otpVerified && (
              <button
                type="button"
                className="onboard-primary-cta"
                onClick={() => verifyOtpCode(otpDigits.join(''))}
              >
                Verify &amp; Continue →
              </button>
            )
          )}

          {loginSubStep === 'phone' && (
            <p className="onboard-mode-line">
              {authMode === 'signin' ? (
                <>
                  New family member?{' '}
                  <button
                    type="button"
                    className="onboard-mode-link"
                    onClick={() => setAuthMode('signup')}
                  >
                    Create account
                  </button>
                </>
              ) : (
                <>
                  Already registered?{' '}
                  <button
                    type="button"
                    className="onboard-mode-link"
                    onClick={() => setAuthMode('signin')}
                  >
                    Sign in
                  </button>
                </>
              )}
            </p>
          )}
        </div>
      </div>
    );
  }

  /* STAGE 2: POLISHED 3-ZONE LANGUAGE SELECTION */
  return (
    <div className={`onboarding-shell ${exiting ? 'is-exiting' : ''}`}>
      {/* ZONE 1: Compact Tarang Header + Editorial Headline */}
      <div className="onboard-zone-top">
        {renderBrandHeader(false)}

        <div className="onboard-editorial-hero is-compact">
          <h1 className="onboard-headline is-lang">Speak in your own language.</h1>
        </div>
      </div>

      {/* ZONE 2: Staggered 2-Column Language Grid */}
      <div className="onboard-zone-middle is-lang-grid-wrap">
        <div className="onboard-lang-grid">
          {LANGUAGE_CARDS.map((card, idx) => {
            const isSelected = selectedLang === card.code;
            return (
              <button
                key={card.code}
                type="button"
                style={{ '--i': idx } as React.CSSProperties}
                className={`onboard-lang-card ${isSelected ? 'is-selected' : ''}`}
                onClick={() => setSelectedLang(card.code)}
                aria-pressed={isSelected}
              >
                <div className="onboard-lang-card-top">
                  <span className="onboard-lang-native">{card.nativeTitle}</span>
                  <span
                    className={`onboard-lang-check ${isSelected ? 'is-visible' : ''}`}
                    aria-hidden="true"
                  >
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  </span>
                </div>
                <span className="onboard-lang-english">{card.englishName}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ZONE 3: Bottom Anchored CTA */}
      <div className="onboard-zone-bottom">
        <button
          type="button"
          className="onboard-primary-cta"
          onClick={() => handleConfirmLanguage(selectedLang)}
        >
          Start with {selectedCard.nativeTitle} →
        </button>
      </div>
    </div>
  );
};

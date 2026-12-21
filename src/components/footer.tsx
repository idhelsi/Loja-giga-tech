'use client';
import Link from 'next/link';
import {useEffect, useMemo, useRef, useState} from 'react';
import {useLocale} from './locale-provider';
import {
  COUNTRIES,
  LANGS,
  filterCountries,
  flagEmoji,
  type Lang,
} from '@/lib/i18n';
import {
  DEFAULT_SOCIAL_LINKS,
  normalizeSocialLinks,
  visibleSocialLinks,
  type SocialKey,
  type SocialLinks,
} from '@/lib/social-links';

// Rodapé estilo Nuuvem adaptado à identidade antiga da Giga Tech
// (preto/verde #06ed9d): colunas Seguir / Institucional / Ajuda e
// atendimento, seletores brancos arredondados de idioma e região e
// faixa inferior com a marca. Ícones sociais vêm do admin
// (/api/store-config); sem resposta, fica só o Instagram padrão.
const SOCIAL_ICONS: Record<SocialKey, React.ReactNode> = {
  instagram: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" strokeWidth="2" />
      <circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" strokeWidth="2" />
      <circle cx="17.2" cy="6.8" r="1.3" fill="currentColor" />
    </>
  ),
  facebook: (
    <path fill="currentColor" d="M14 8h2.5V4.5H14A4.5 4.5 0 0 0 9.5 9v2.5H7V15h2.5v6H13v-6h2.6l.4-3.5h-3V9a1 1 0 0 1 1-1Z" />
  ),
  x: (
    <path fill="currentColor" d="M4 3h4.6l4 5.6L17.4 3H20l-6.2 7.6L20.4 21h-4.6l-4.4-6.1L6.2 21H3.6l6.7-8.2L4 3Z" />
  ),
  youtube: (
    <path fill="currentColor" d="M21.6 7.2a2.8 2.8 0 0 0-2-2C17.9 4.8 12 4.8 12 4.8s-5.9 0-7.6.4a2.8 2.8 0 0 0-2 2A29 29 0 0 0 2 12a29 29 0 0 0 .4 4.8 2.8 2.8 0 0 0 2 2c1.7.4 7.6.4 7.6.4s5.9 0 7.6-.4a2.8 2.8 0 0 0 2-2A29 29 0 0 0 22 12a29 29 0 0 0-.4-4.8ZM10 15.2V8.8L15.5 12 10 15.2Z" />
  ),
  tiktok: (
    <path fill="currentColor" d="M16.6 3c.4 2 1.8 3.6 4 3.9v3c-1.5 0-2.9-.5-4-1.3v6.6c0 3.4-2.4 5.8-5.7 5.8A5.6 5.6 0 0 1 5.2 15c0-3.2 2.6-5.7 6-5.5v3.1c-1.6-.3-3 .8-3 2.4 0 1.4 1.1 2.5 2.6 2.5 1.6 0 2.7-1.2 2.7-3V3h3.1Z" />
  ),
  discord: (
    <path fill="currentColor" d="M18.6 5.3A16 16 0 0 0 14.6 4l-.2.4a13 13 0 0 1 3.4 1.7 12.6 12.6 0 0 0-11.6 0A13 13 0 0 1 9.6 4.4L9.4 4a16 16 0 0 0-4 1.3C2.9 9.1 2.2 12.8 2.5 16.5a16 16 0 0 0 4.9 2.5l.8-1.3a10 10 0 0 1-1.6-.8l.4-.3a11.6 11.6 0 0 0 10 0l.4.3c-.5.3-1 .6-1.6.8l.8 1.3a16 16 0 0 0 4.9-2.5c.4-4.3-.7-8-2.9-11.2ZM8.7 14.6c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.9.9 1.8 2c0 1.1-.8 2-1.8 2Zm6.6 0c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.9.9 1.8 2c0 1.1-.8 2-1.8 2Z" />
  ),
  twitch: (
    <path fill="currentColor" d="M5 3 3.5 7v13h5v3h3l3-3h4l5-5V3H5Zm16 11-3 3h-6l-2 2v-2H6V5h15v9ZM17 8h-2v5h2V8Zm-5 0h-2v5h2V8Z" />
  ),
  linkedin: (
    <path fill="currentColor" d="M6.9 8.6H3.6V21h3.3V8.6ZM5.2 3a2 2 0 1 0 0 4 2 2 0 0 0 0-4ZM21 13.4c0-3.2-1.7-5-4.6-5-1.6 0-2.6.7-3.2 1.5V8.6H9.9V21h3.3v-6.3c0-1.5.7-2.4 2-2.4 1.2 0 1.9.8 1.9 2.4V21H21v-7.6Z" />
  ),
};

function useDismiss(open: boolean, close: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) close();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, close]);
  return ref;
}

const Chevron = ({open}: {open: boolean}) => (
  <svg
    className={`footer-select-chevron${open ? ' open' : ''}`}
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.4"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="m5 9 7 7 7-7" />
  </svg>
);

function LanguageSelect() {
  const {lang, setLang, t} = useLocale();
  const [open, setOpen] = useState(false);
  const ref = useDismiss(open, () => setOpen(false));
  const current = LANGS.find(l => l.code === lang) ?? LANGS[0];
  return (
    <div className="footer-select-wrap" ref={ref}>
      <button
        type="button"
        className="footer-select"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={t.language}
        onClick={() => setOpen(v => !v)}
      >
        <span aria-hidden="true">🌐</span> {current.label}
        <Chevron open={open} />
      </button>
      {open && (
        <div className="footer-select-panel footer-lang-panel" role="listbox" aria-label={t.language}>
          {LANGS.map(l => (
            <button
              type="button"
              key={l.code}
              role="option"
              aria-selected={lang === l.code}
              className={lang === l.code ? 'selected' : ''}
              onClick={() => {
                setLang(l.code as Lang);
                setOpen(false);
              }}
            >
              {l.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function RegionSelect() {
  const {lang, region, setRegion, t} = useLocale();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const ref = useDismiss(open, () => setOpen(false));
  const displayNames = useMemo(() => {
    try {
      return new Intl.DisplayNames([lang === 'pt' ? 'pt-BR' : lang], {type: 'region'});
    } catch {
      return null;
    }
  }, [lang]);
  const nameOf = (code: string, fallback: string) => {
    try {
      return displayNames?.of(code) || fallback;
    } catch {
      return fallback;
    }
  };
  const current = COUNTRIES.find(c => c.code === region) ?? COUNTRIES[0];
  const results = filterCountries(query);
  return (
    <div className="footer-select-wrap" ref={ref}>
      <button
        type="button"
        className="footer-select"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={t.region}
        onClick={() => setOpen(v => !v)}
      >
        <span aria-hidden="true">{flagEmoji(current.code)}</span>{' '}
        {nameOf(current.code, current.name)}
        <Chevron open={open} />
      </button>
      {open && (
        <div className="footer-select-panel footer-region-panel">
          <input
            type="search"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder={t.searchCountry}
            aria-label={t.searchCountry}
            autoFocus
          />
          <div className="footer-region-grid" role="listbox" aria-label={t.region}>
            {results.map(c => (
              <button
                type="button"
                key={c.code}
                role="option"
                aria-selected={region === c.code}
                className={region === c.code ? 'selected' : ''}
                onClick={() => {
                  setRegion(c.code);
                  setOpen(false);
                  setQuery('');
                }}
              >
                <span aria-hidden="true">{flagEmoji(c.code)}</span>{' '}
                {nameOf(c.code, c.name)}
              </button>
            ))}
            {results.length === 0 && <p className="footer-region-empty">—</p>}
          </div>
        </div>
      )}
    </div>
  );
}

export function Footer() {
  const {lang, region, t} = useLocale();
  const [social, setSocial] = useState<SocialLinks>(DEFAULT_SOCIAL_LINKS);
  useEffect(() => {
    fetch('/api/store-config')
      .then(r => (r.ok ? r.json() : null))
      .then(d => {
        if (d?.socialLinks) setSocial(normalizeSocialLinks(d.socialLinks));
      })
      .catch(() => {});
  }, []);
  const icons = visibleSocialLinks(social);
  const year = new Date().getFullYear();

  return (
    <footer className="old-footer site-footer">
      <div className="footer-area site-footer-area">
        <div className="footer-widget">
          <div className="footer-title">{t.follow}</div>
          <div className="footer-bar" />
          <div className="footer-socials">
            {icons.map(s => (
              <a
                key={s.key}
                className="footer-social"
                href={s.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${s.label} — Giga Tech`}
                title={s.label}
              >
                <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
                  {SOCIAL_ICONS[s.key]}
                </svg>
              </a>
            ))}
          </div>
          <a
            className="footer-line"
            href="https://www.instagram.com/giga_techimport/"
            target="_blank"
            rel="noopener noreferrer"
          >
            <span className="footer-ball instagram">◎</span>@giga_techimport
          </a>
        </div>

        <nav className="footer-widget" aria-label={t.institutional}>
          <div className="footer-title">{t.institutional}</div>
          <div className="footer-bar" />
          <Link className="footer-link" href="/">{t.home}</Link>
          <Link className="footer-link" href="/#catalogo">{t.catalog}</Link>
          <Link className="footer-link" href="/pedidos">{t.myOrders}</Link>
          <Link className="footer-link" href="/perfil">{t.profileLogin}</Link>
          <Link className="footer-link" href="/carrinho">{t.myCart}</Link>
        </nav>

        <nav className="footer-widget" aria-label={t.help}>
          <div className="footer-title">{t.help}</div>
          <div className="footer-bar" />
          <a
            className="footer-line"
            href="https://wa.me/5595981076408"
            target="_blank"
            rel="noopener noreferrer"
          >
            <span className="footer-ball whatsapp" aria-hidden="true">☎</span>(95) 98107-6408
          </a>
          <Link className="footer-link" href="/duvidas">{t.supportFaq}</Link>
          <Link className="footer-link" href="/termos">{t.terms}</Link>
          <Link className="footer-link" href="/privacidade">{t.privacy}</Link>
          <Link className="footer-link" href="/reembolso">{t.refund}</Link>
          <div className="footer-payment">
            <span className="footer-payment-title">{t.paymentMethod}</span>
            <span className="footer-line">
              <span className="footer-ball pix">◆</span>
              {t.pixManual}
            </span>
            <small>{t.onlinePaymentSoon}</small>
          </div>
        </nav>
      </div>

      <div className="footer-locale-row">
        <LanguageSelect />
        <RegionSelect />
      </div>
      {region !== 'BR' && (
        <p className="footer-locale-note" role="note">{t.regionWarning}</p>
      )}
      {lang !== 'pt' && (
        <p className="footer-locale-note" role="note">{t.catalogPtNote}</p>
      )}

      <div className="footer-bottom">
        <span className="footer-brand">
          GIGA <span>TECH</span> © {year}
        </span>
        <span className="footer-rights-line">{t.rights}</span>
      </div>
    </footer>
  );
}

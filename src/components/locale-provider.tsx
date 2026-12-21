'use client';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import {
  DEFAULT_REGION,
  DICTIONARIES,
  isCountryCode,
  isLang,
  type Dict,
  type Lang,
} from '@/lib/i18n';

// Idioma e região escolhidos no rodapé, salvos no navegador.
// Padrão: Português / Brasil. useSyncExternalStore com snapshot do
// servidor no padrão: a primeira pintura é igual à do servidor (sem
// erro de hidratação) e a escolha salva entra logo em seguida.
const LANG_KEY = 'giga-lang';
const REGION_KEY = 'giga-region';
const HTML_LANG: Record<Lang, string> = {pt: 'pt-BR', en: 'en', es: 'es'};

let cachedLang: Lang | null = null;
let cachedRegion: string | null = null;
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const notify = () => listeners.forEach(l => l());
function readLang(): Lang {
  if (cachedLang) return cachedLang;
  try {
    const saved = localStorage.getItem(LANG_KEY);
    cachedLang = isLang(saved) ? saved : 'pt';
  } catch {
    cachedLang = 'pt';
  }
  return cachedLang;
}
function readRegion(): string {
  if (cachedRegion) return cachedRegion;
  try {
    const saved = localStorage.getItem(REGION_KEY);
    cachedRegion = isCountryCode(saved) ? saved : DEFAULT_REGION;
  } catch {
    cachedRegion = DEFAULT_REGION;
  }
  return cachedRegion;
}

type LocaleState = {
  lang: Lang;
  region: string;
  t: Dict;
  setLang: (lang: Lang) => void;
  setRegion: (region: string) => void;
};
const LocaleContext = createContext<LocaleState>({
  lang: 'pt',
  region: DEFAULT_REGION,
  t: DICTIONARIES.pt,
  setLang: () => {},
  setRegion: () => {},
});

export function LocaleProvider({children}: {children: ReactNode}) {
  const lang = useSyncExternalStore(subscribe, readLang, () => 'pt' as Lang);
  const region = useSyncExternalStore(subscribe, readRegion, () => DEFAULT_REGION);

  useEffect(() => {
    document.documentElement.lang = HTML_LANG[lang];
  }, [lang]);

  const setLang = useCallback((next: Lang) => {
    cachedLang = next;
    try {
      localStorage.setItem(LANG_KEY, next);
    } catch {}
    notify();
  }, []);
  const setRegion = useCallback((next: string) => {
    if (!isCountryCode(next)) return;
    cachedRegion = next;
    try {
      localStorage.setItem(REGION_KEY, next);
    } catch {}
    notify();
  }, []);

  const value = useMemo<LocaleState>(
    () => ({lang, region, t: DICTIONARIES[lang], setLang, setRegion}),
    [lang, region, setLang, setRegion],
  );
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export const useLocale = () => useContext(LocaleContext);

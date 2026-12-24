import { ChevronDown, Download, Play, Smartphone } from 'lucide-react';
import { useEffect, useRef } from 'react';
import type { Lang } from '../content';
import { HERO_COPY } from '../heroCopy';
import { ANDROID_APK_URL, GOOGLE_PLAY_URL, TESTFLIGHT_URL } from '../mobileBeta';

function AndroidDownloads({ lang }: { lang: Lang }) {
  const t = HERO_COPY[lang];
  const root = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const close = (event: Event) => {
      const menu = root.current;
      if (menu?.open && !menu.contains(event.target as Node)) menu.open = false;
    };
    const escape = (event: KeyboardEvent) => {
      const menu = root.current;
      if (event.key !== 'Escape' || !menu?.open) return;
      const focused = menu.contains(document.activeElement);
      menu.open = false;
      if (focused) menu.querySelector('summary')?.focus();
    };
    document.addEventListener('pointerdown', close);
    document.addEventListener('focusin', close);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('focusin', close);
      document.removeEventListener('keydown', escape);
    };
  }, []);
  const choose = () => {
    if (root.current) root.current.open = false;
  };
  return (
    <details className="android-downloads" ref={root}>
      <summary className="beta-button beta-button--android">
        <Smartphone size={16} aria-hidden="true" />
        {t.android}
        <ChevronDown className="android-downloads-chevron" size={16} aria-hidden="true" />
      </summary>
      <div className="android-downloads-menu">
        <a href={GOOGLE_PLAY_URL} target="_blank" rel="noreferrer" onClick={choose}>
          <Play size={16} aria-hidden="true" />
          {t.androidPlay}
        </a>
        <a href={ANDROID_APK_URL} onClick={choose}>
          <Download size={16} aria-hidden="true" />
          {t.androidApk}
        </a>
      </div>
    </details>
  );
}

export function MobileBeta({ lang, placement }: { lang: Lang; placement: 'hero' | 'install' }) {
  const t = HERO_COPY[lang];
  return (
    <div className="mobile-beta" data-placement={placement} role="group" aria-label={t.mobile}>
      <a
        className="beta-button beta-button--ios"
        href={TESTFLIGHT_URL}
        target="_blank"
        rel="noreferrer"
      >
        <Smartphone size={16} aria-hidden="true" />
        {t.ios}
      </a>
      <AndroidDownloads lang={lang} />
    </div>
  );
}

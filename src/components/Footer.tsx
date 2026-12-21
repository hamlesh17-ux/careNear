import { Cross } from 'lucide-react';
import { type Translations } from '../data/i18n';
import { type Language } from '../types/healthcare';
import { PWAInstallButton } from './PWAInstallButton';

interface FooterProps {
  t: Translations;
  language: Language;
  onLanguageChange: (lang: Language) => void;
  onOpenLegal: (doc: 'privacy' | 'terms') => void;
  onOpenEmergency: () => void;
}

export function Footer({
  t,
  language,
  onLanguageChange,
  onOpenLegal,
  onOpenEmergency,
}: FooterProps) {
  return (
    <footer className="border-t border-[#E6E1D6] bg-[#FBF9F5] pt-12 pb-24 md:pb-12">
      <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
        <div className="flex flex-col justify-between gap-8 md:flex-row md:items-start">
          <div className="max-w-sm">
            <a
              href="#home"
              className="inline-flex items-center gap-2 font-display text-[1.25rem] font-semibold tracking-[-0.02em] text-[#1B2421]"
            >
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#175CD3] text-white">
                <Cross className="h-3 w-3 stroke-[2.6]" aria-hidden="true" />
              </span>
              <span>CareNear</span>
            </a>
            <p className="mt-3 text-[13px] leading-relaxed text-[#55605B]">
              {t.footer.tagline}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-3 text-[14px] font-medium text-[#55605B]">
            <a href="#home" className="hover:text-[#175CD3] transition-colors">
              {t.nav.home}
            </a>
            <a href="#nearby" className="hover:text-[#175CD3] transition-colors">
              {t.nav.hospitals}
            </a>
            <button
              type="button"
              onClick={onOpenEmergency}
              className="text-[#B91C1C] hover:text-[#991B1B] transition-colors cursor-pointer"
            >
              {t.nav.emergency}
            </button>
            <button
              type="button"
              onClick={() => onOpenLegal('privacy')}
              className="hover:text-[#175CD3] transition-colors cursor-pointer"
            >
              {t.footer.privacy}
            </button>
            <button
              type="button"
              onClick={() => onOpenLegal('terms')}
              className="hover:text-[#175CD3] transition-colors cursor-pointer"
            >
              {t.footer.terms}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-4 self-start">
            <PWAInstallButton />
            <div className="inline-flex items-center gap-3 text-[13px]">
              {(['en', 'ta', 'hi'] as Language[]).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => onLanguageChange(lang)}
                  className={`transition-colors cursor-pointer ${
                    language === lang
                      ? 'font-semibold text-[#175CD3] underline underline-offset-4'
                      : 'font-medium text-[#757F7A] hover:text-[#1B2421]'
                  }`}
                >
                  {lang === 'en' ? 'EN' : lang === 'ta' ? 'தமிழ்' : 'हिन्दी'}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-8 flex flex-col justify-between gap-3 border-t border-[#E6E1D6] pt-6 text-[12px] text-[#757F7A] sm:flex-row sm:items-center">
          <p>{t.footer.disclaimer}</p>
          <p className="whitespace-nowrap shrink-0">{t.footer.copyright}</p>
        </div>
      </div>
    </footer>
  );
}

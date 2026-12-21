import { AlertTriangle, Phone } from 'lucide-react';
import { type Translations } from '../data/i18n';

interface EmergencyBannerProps {
  t: Translations;
  onOpenEmergency: () => void;
}

export function EmergencyBanner({ t, onOpenEmergency }: EmergencyBannerProps) {
  return (
    <section
      aria-labelledby="emergency-section-title"
      className="mx-auto max-w-[1200px] px-5 pb-16 sm:px-8 lg:pb-20"
    >
      <div className="flex flex-col justify-between gap-6 rounded-2xl border border-[#F2CECA] bg-[#FDF3F2] p-7 sm:p-9 lg:flex-row lg:items-center">
        <div className="flex items-start gap-4">
          <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FCE2DF] text-[#B91C1C]">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2
              id="emergency-section-title"
              className="font-display text-[1.45rem] font-semibold tracking-[-0.02em] text-[#7F1D1D] sm:text-[1.7rem]"
            >
              {t.emergency.title}
            </h2>
            <p className="mt-1 max-w-2xl text-[14px] leading-relaxed text-[#5C2B2B] sm:text-[15px]">
              {t.emergency.description}
            </p>
            <p className="mt-2 text-[12px] font-medium text-[#991B1B]">
              {t.emergency.disclaimer}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <a
            href="tel:108"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-[#E5B4AE] bg-white px-5 text-[14px] font-semibold text-[#991B1B] transition-colors hover:border-[#B91C1C] hover:bg-[#FEF2F2] whitespace-nowrap shrink-0"
          >
            <Phone className="h-4 w-4" aria-hidden="true" />
            Call 108
          </a>
          <button
            type="button"
            onClick={onOpenEmergency}
            className="inline-flex h-11 items-center justify-center rounded-lg bg-[#B91C1C] px-6 text-[14px] font-semibold text-white transition-colors hover:bg-[#991B1B] whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t.emergency.cta}
          </button>
        </div>
      </div>
    </section>
  );
}

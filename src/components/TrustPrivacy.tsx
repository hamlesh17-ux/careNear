import { Database, Lock, ShieldCheck } from 'lucide-react';
import { type Translations } from '../data/i18n';

interface TrustPrivacyProps {
  t: Translations;
}

const ICONS = [ShieldCheck, Lock, Database];

export function TrustPrivacy({ t }: TrustPrivacyProps) {
  return (
    <section
      id="about"
      className="bg-white py-16 lg:py-22"
    >
      <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-14">
          <div className="lg:col-span-5">
            <h2
              className="font-display font-semibold tracking-[-0.02em] leading-[1.15] text-[#1B2421]"
              style={{ fontSize: 'clamp(1.75rem, 3vw, 2.3rem)' }}
            >
              {t.trust.title}
            </h2>
            <p className="mt-4 max-w-lg text-[15px] leading-[1.7] text-[#55605B]">
              {t.trust.body}
            </p>
          </div>

          <div className="divide-y divide-[#EFECE4] border-t border-b border-[#EFECE4] lg:col-span-7">
            {t.trust.points.map((point, index) => {
              const Icon = ICONS[index] || ShieldCheck;
              return (
                <div key={point.title} className="flex items-start gap-4 py-6">
                  <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#EEF4FD] text-[#175CD3]">
                    <Icon className="h-5 w-5 stroke-[1.8]" aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="font-display text-[1.1rem] font-semibold text-[#1B2421]">
                      {point.title}
                    </h3>
                    <p className="mt-1 text-[14px] leading-relaxed text-[#55605B]">
                      {point.detail}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

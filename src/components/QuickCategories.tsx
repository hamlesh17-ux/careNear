import {
  ArrowRight,
  Baby,
  Bone,
  Brain,
  Eye,
  HeartPulse,
  Smile,
  Stethoscope,
  Sun,
} from 'lucide-react';
import { type Translations } from '../data/i18n';
import { QUICK_CATEGORIES } from '../data/tamilNaduData';
import { type Language, type SpecialtyId } from '../types/healthcare';

interface QuickCategoriesProps {
  t: Translations;
  language: Language;
  onSelectSpecialty: (specialtyId: SpecialtyId, label: string) => void;
}

const ICONS: Record<SpecialtyId, typeof Stethoscope> = {
  'general-physician': Stethoscope,
  cardiology: HeartPulse,
  dentistry: Smile,
  ophthalmology: Eye,
  orthopedics: Bone,
  neurology: Brain,
  pediatrics: Baby,
  dermatology: Sun,
  gynecology: Stethoscope,
  ent: Stethoscope,
  psychiatry: Brain,
  urology: Stethoscope,
  gastroenterology: Stethoscope,
};

export function QuickCategories({
  t,
  language,
  onSelectSpecialty,
}: QuickCategoriesProps) {
  return (
    <section className="border-t border-b border-[#E6E1D6] bg-white py-12 lg:py-14">
      <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-baseline">
          <h2 className="font-display text-[1.45rem] font-semibold tracking-[-0.02em] text-[#1B2421]">
            {t.categories.title}
          </h2>
          <p className="text-[14px] text-[#55605B]">{t.categories.subtitle}</p>
        </div>

        {/* Clean flat horizontal-row directory without heavy card boxes */}
        <div className="mt-7 grid grid-cols-1 divide-y divide-[#EFECE4] border-t border-[#EFECE4] sm:grid-cols-2 sm:gap-x-10 sm:divide-y-0 lg:grid-cols-4">
          {QUICK_CATEGORIES.map((category) => {
            const Icon = ICONS[category.id];
            const label = category.label[language];
            return (
              <button
                key={category.id}
                type="button"
                onClick={() => onSelectSpecialty(category.id, category.label.en)}
                className="group flex items-center justify-between gap-3 py-4 text-left transition-colors hover:text-[#175CD3] sm:border-b sm:border-[#EFECE4] cursor-pointer"
              >
                <span className="flex items-center gap-3 min-w-0">
                  <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EEF4FD] text-[#175CD3] transition-colors group-hover:bg-[#175CD3] group-hover:text-white">
                    <Icon className="h-[17px] w-[17px] stroke-[1.9]" aria-hidden="true" />
                  </span>
                  <span className="truncate text-[15px] font-medium text-[#1B2421] transition-colors group-hover:text-[#175CD3]">
                    {label}
                  </span>
                </span>
                <ArrowRight
                  className="h-4 w-4 shrink-0 text-[#9CA39F] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[#175CD3]"
                  aria-hidden="true"
                />
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

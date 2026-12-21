import { ALL_SPECIALTIES, TAMIL_NADU_DISTRICTS } from '../data/tamilNaduData';
import { type Translations } from '../data/i18n';
import { type Language, type SpecialtyId } from '../types/healthcare';

interface HowItWorksProps {
  t: Translations;
  language?: Language;
  onSelectSpecialty: (id: SpecialtyId, label: string) => void;
  onSelectDistrict: (districtId: string) => void;
}

export function HowItWorks({
  t,
  language = 'en',
  onSelectSpecialty,
  onSelectDistrict,
}: HowItWorksProps) {
  return (
    <section
      id="how-it-works"
      className="border-t border-b border-[#DCE4F0] bg-[#F1F5FA] py-16 text-[#1B2421] lg:py-22"
    >
      <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
        <div className="grid grid-cols-1 gap-14 lg:grid-cols-12 lg:gap-16">
          {/* Left column: editorial vertical timeline steps */}
          <div className="lg:col-span-6">
            <h2
              className="font-display font-semibold tracking-[-0.02em] text-[#1B2421]"
              style={{ fontSize: 'clamp(1.85rem, 3vw, 2.4rem)' }}
            >
              {t.howItWorks.title}
            </h2>
            <p className="mt-2.5 max-w-md text-[15px] leading-relaxed text-[#55605B]">
              {t.howItWorks.subtitle}
            </p>

            <ol className="mt-10 divide-y divide-[#D7E0EC] border-t border-b border-[#D7E0EC]">
              {t.howItWorks.steps.map((step) => (
                <li key={step.num} className="flex items-start gap-5 py-6">
                  <span className="font-display text-[1.5rem] font-semibold leading-none text-[#175CD3] tabular-nums w-7 shrink-0 pt-0.5">
                    {step.num}
                  </span>
                  <div>
                    <h3 className="font-display text-[1.15rem] font-semibold text-[#1B2421]">
                      {step.title}
                    </h3>
                    <p className="mt-1 text-[14px] leading-relaxed text-[#55605B]">
                      {step.body}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          {/* Right column: specialties directory */}
          <div className="flex flex-col justify-start lg:col-span-6 lg:border-l lg:border-[#D7E0EC] lg:pl-14">
            <div>
              <h3 className="font-display text-[1.2rem] font-semibold text-[#1B2421]">
                {t.howItWorks.popularSpecialties}
              </h3>
              <p className="mt-1 text-[13px] text-[#55605B]">
                {t.howItWorks.popularSpecialtiesSub}
              </p>
              <div className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3.5 sm:grid-cols-2">
                {ALL_SPECIALTIES.map((spec) => (
                  <button
                    key={spec.id}
                    type="button"
                    onClick={() => onSelectSpecialty(spec.id, spec.label)}
                    className="text-left text-[14px] font-medium text-[#37433E] underline-offset-4 transition-colors hover:text-[#175CD3] hover:underline cursor-pointer"
                  >
                    {spec.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Full-width directory of all 38 Tamil Nadu districts */}
        <div className="mt-12 border-t border-[#D7E0EC] pt-10">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
            <h3 className="font-display text-[1.25rem] font-semibold text-[#1B2421]">
              {t.howItWorks.allDistrictsTitle}
            </h3>
            <p className="text-[13px] text-[#55605B]">
              {t.howItWorks.allDistrictsSub}
            </p>
          </div>
          <div className="mt-6 grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {TAMIL_NADU_DISTRICTS.map((district) => {
              const label =
                language === 'ta'
                  ? district.tamilName
                  : language === 'hi'
                  ? district.hindiName
                  : district.name;
              return (
                <button
                  key={district.id}
                  type="button"
                  onClick={() => onSelectDistrict(district.id)}
                  className="text-left text-[14px] font-medium text-[#37433E] underline-offset-4 transition-colors hover:text-[#175CD3] hover:underline cursor-pointer"
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

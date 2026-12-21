import { useState, useEffect } from 'react';
import { Bookmark, CheckCircle2, Cross, MapPin, Menu, ShieldCheck, X } from 'lucide-react';
import { type Translations } from '../data/i18n';
import { type UserLocation } from '../types/healthcare';

interface NavbarProps {
  t: Translations;
  location: UserLocation;
  userLabel?: string | null;
  savedCount?: number;
  isAdmin?: boolean;
  onOpenLocation: () => void;
  onOpenEmergency: () => void;
  onOpenDoctors: () => void;
  onOpenHospitals: () => void;
  onOpenAuth: () => void;
  onOpenAdmin?: () => void;
}

export function Navbar({
  t,
  location,
  userLabel = null,
  savedCount = 0,
  isAdmin = false,
  onOpenLocation,
  onOpenEmergency,
  onOpenDoctors,
  onOpenHospitals,
  onOpenAuth,
  onOpenAdmin,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const isLocationConfirmed = location.source === 'gps' || location.source === 'manual';

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const closeMenu = () => setMobileOpen(false);

  return (
    <header
      className={`sticky top-0 z-40 border-b transition-colors duration-200 ${
        scrolled
          ? 'border-[#E6E1D6] bg-[#FBF9F5]/95 backdrop-blur-md'
          : 'border-[#E6E1D6]/60 bg-[#FBF9F5]'
      }`}
    >
      <div className="mx-auto flex h-[68px] max-w-[1200px] items-center justify-between gap-6 px-5 sm:px-8">
        {/* Brand mark */}
        <a
          href="#home"
          className="flex items-center gap-2.5 font-display text-[1.35rem] font-semibold tracking-[-0.02em] text-[#1B2421] whitespace-nowrap shrink-0"
        >
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#175CD3] text-white">
            <Cross className="h-3.5 w-3.5 stroke-[2.6]" aria-hidden="true" />
          </span>
          <span>CareNear</span>
        </a>

        {/* Desktop navigation */}
        <nav aria-label="Main navigation" className="hidden lg:flex items-center gap-7">
          <button
            type="button"
            onClick={onOpenDoctors}
            className="text-[14px] font-medium text-[#55605B] transition-colors hover:text-[#175CD3] whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t.nav.findDoctors}
          </button>
          <button
            type="button"
            onClick={onOpenHospitals}
            className="text-[14px] font-medium text-[#55605B] transition-colors hover:text-[#175CD3] whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t.nav.hospitals}
          </button>
          <a
            href="#how-it-works"
            className="text-[14px] font-medium text-[#55605B] transition-colors hover:text-[#175CD3] whitespace-nowrap shrink-0"
          >
            {t.nav.howItWorks}
          </a>
          <a
            href="#about"
            className="text-[14px] font-medium text-[#55605B] transition-colors hover:text-[#175CD3] whitespace-nowrap shrink-0"
          >
            {t.nav.about}
          </a>
          <button
            type="button"
            onClick={onOpenEmergency}
            className="text-[14px] font-semibold text-[#B91C1C] transition-colors hover:text-[#991B1B] whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t.nav.emergency}
          </button>
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenLocation}
            aria-label={
              isLocationConfirmed
                ? `Location fetched: ${location.label}. Click to change location.`
                : `Change location, currently ${location.label}`
            }
            className={`inline-flex h-9 max-w-[190px] items-center gap-1.5 rounded-lg border px-3 text-[13px] font-medium transition-colors cursor-pointer ${
              isLocationConfirmed
                ? 'border-[#86EFAC] bg-[#F0FDF4] text-[#166534] hover:border-[#15803D]'
                : 'border-[#DDD7C9] bg-white text-[#1B2421] hover:border-[#175CD3]'
            }`}
          >
            {isLocationConfirmed ? (
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#15803D]" aria-hidden="true" />
            ) : (
              <MapPin className="h-3.5 w-3.5 shrink-0 text-[#175CD3]" aria-hidden="true" />
            )}
            <span className="truncate">{location.label}</span>
          </button>

          {isAdmin && onOpenAdmin && (
            <button
              type="button"
              onClick={onOpenAdmin}
              className="hidden sm:inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-[#C7DAFA] bg-[#EEF4FD] px-3.5 text-[13px] font-semibold text-[#175CD3] transition-colors hover:bg-[#DFEBFB] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Admin
            </button>
          )}

          <button
            type="button"
            onClick={onOpenAuth}
            aria-label={
              savedCount > 0
                ? `${t.mobileNav.favorites} (${savedCount})`
                : t.mobileNav.favorites
            }
            title={t.mobileNav.favorites}
            className="hidden sm:inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#DDD7C9] bg-white px-2.5 text-[13px] font-medium text-[#1B2421] transition-colors hover:border-[#175CD3] hover:text-[#175CD3] shrink-0 cursor-pointer"
          >
            <Bookmark
              className={`h-3.5 w-3.5 ${
                savedCount > 0 ? 'fill-[#175CD3] text-[#175CD3]' : 'text-[#55605B]'
              }`}
              aria-hidden="true"
            />
            {savedCount > 0 && (
              <span className="font-mono text-[12px] font-semibold tabular-nums text-[#175CD3]">
                {savedCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenAuth}
            className="hidden sm:inline-flex h-9 max-w-[136px] items-center justify-center rounded-lg bg-[#1B2421] px-4 text-[13px] font-medium text-white transition-colors hover:bg-[#175CD3] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span className="truncate">{userLabel || t.nav.signIn}</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#1B2421] hover:bg-[#EFECE4] lg:hidden cursor-pointer"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <nav
          aria-label="Mobile navigation drawer"
          className="border-t border-[#E6E1D6] bg-white px-5 py-4 lg:hidden"
        >
          <div className="flex flex-col">
            <a
              href="#home"
              onClick={closeMenu}
              className="flex h-11 items-center border-b border-[#F2EFE8] text-[15px] font-medium text-[#1B2421]"
            >
              {t.nav.home}
            </a>
            <button
              type="button"
              onClick={() => {
                closeMenu();
                onOpenDoctors();
              }}
              className="flex h-11 items-center border-b border-[#F2EFE8] text-left text-[15px] font-medium text-[#1B2421] cursor-pointer"
            >
              {t.nav.findDoctors}
            </button>
            <button
              type="button"
              onClick={() => {
                closeMenu();
                onOpenHospitals();
              }}
              className="flex h-11 items-center border-b border-[#F2EFE8] text-left text-[15px] font-medium text-[#1B2421] cursor-pointer"
            >
              {t.nav.hospitals}
            </button>
            <button
              type="button"
              onClick={() => {
                closeMenu();
                onOpenEmergency();
              }}
              className="flex h-11 items-center border-b border-[#F2EFE8] text-left text-[15px] font-semibold text-[#B91C1C] cursor-pointer"
            >
              {t.nav.emergency}
            </button>
            <a
              href="#how-it-works"
              onClick={closeMenu}
              className="flex h-11 items-center border-b border-[#F2EFE8] text-[15px] font-medium text-[#1B2421]"
            >
              {t.nav.howItWorks}
            </a>
            <a
              href="#about"
              onClick={closeMenu}
              className="flex h-11 items-center text-[15px] font-medium text-[#1B2421]"
            >
              {t.nav.about}
            </a>
            {isAdmin && onOpenAdmin && (
              <button
                type="button"
                onClick={() => {
                  closeMenu();
                  onOpenAdmin();
                }}
                className="mt-4 flex h-11 w-full items-center justify-center gap-1.5 rounded-lg border border-[#C7DAFA] bg-[#EEF4FD] text-sm font-semibold text-[#175CD3] hover:bg-[#DFEBFB] cursor-pointer"
              >
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                Admin Review
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                closeMenu();
                onOpenAuth();
              }}
              className="mt-3 flex h-11 w-full items-center justify-center rounded-lg bg-[#1B2421] text-sm font-medium text-white hover:bg-[#175CD3] cursor-pointer"
            >
              {userLabel || t.nav.signIn}
            </button>
          </div>
        </nav>
      )}
    </header>
  );
}

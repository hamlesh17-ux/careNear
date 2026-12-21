import { Bookmark, Home, Map, Search, User } from 'lucide-react';
import { type Translations } from '../data/i18n';

interface MobileBottomNavProps {
  t: Translations;
  onHome: () => void;
  onSearch: () => void;
  onMap: () => void;
  onFavorites: () => void;
  onProfile: () => void;
}

export function MobileBottomNav({
  t,
  onHome,
  onSearch,
  onMap,
  onFavorites,
  onProfile,
}: MobileBottomNavProps) {
  const items = [
    { label: t.mobileNav.home, icon: Home, onClick: onHome },
    { label: t.mobileNav.search, icon: Search, onClick: onSearch },
    { label: t.mobileNav.map, icon: Map, onClick: onMap },
    { label: t.mobileNav.favorites, icon: Bookmark, onClick: onFavorites },
    { label: t.mobileNav.profile, icon: User, onClick: onProfile },
  ];

  return (
    <nav
      aria-label="Mobile quick navigation"
      className="fixed right-0 bottom-0 left-0 z-30 border-t border-[#E6E1D6] bg-[#FBF9F5]/95 backdrop-blur-md md:hidden"
    >
      <div className="grid h-14 grid-cols-5">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.label}
              type="button"
              onClick={item.onClick}
              className="flex flex-col items-center justify-center gap-0.5 text-[#55605B] transition-colors hover:text-[#175CD3] cursor-pointer"
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              <span className="text-[11px] font-medium leading-none">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

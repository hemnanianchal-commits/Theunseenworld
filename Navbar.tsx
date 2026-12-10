import { Menu, Volume2, VolumeX, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';

interface NavbarProps {
  audioEnabled: boolean;
  onToggleAudio: () => void;
}

const NAV_ITEMS = [
  { label: 'Hidden Worlds', href: '#portals' },
  { label: 'Discoveries', href: '#discoveries' },
  { label: 'Journal', href: '#journal' },
];

export function Navbar({ audioEnabled, onToggleAudio }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  const handleLinkClick = () => {
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#7DD3FC]/12 bg-[#040B14]/82 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:gap-8 sm:px-6 sm:py-4 lg:px-10">
        {/* Zone 1: Single text element wordmark */}
        <a
          href="#top"
          className="font-serif text-base font-medium tracking-[0.08em] text-[#E6F4F8] whitespace-nowrap shrink-0 transition-opacity hover:opacity-85 sm:text-lg sm:tracking-[0.14em]"
        >
          THE UNSEEN WORLD
        </a>

        {/* Zone 2: Clean single-line text links */}
        <nav aria-label="Primary Navigation" className="hidden items-center gap-8 md:flex">
          {NAV_ITEMS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="group relative py-1 text-sm font-normal tracking-wide text-[#88A9BA] whitespace-nowrap shrink-0 transition-colors hover:text-[#E6F4F8]"
            >
              <span>{item.label}</span>
              <span className="absolute inset-x-0 -bottom-0.5 h-px origin-left scale-x-0 bg-[#2EE6D6] transition-transform duration-200 group-hover:scale-x-100" />
            </a>
          ))}
        </nav>

        {/* Zone 3: Single primary action (plus mobile menu trigger on small viewports) */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={onToggleAudio}
            aria-pressed={audioEnabled}
            aria-label={audioEnabled ? 'Mute ambient sound' : 'Enable ambient sound'}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 border border-[#7DD3FC]/18 bg-[#081A28] px-2.5 py-2 text-xs font-medium tracking-wide text-[#E6F4F8] whitespace-nowrap shrink-0 transition-colors hover:border-[#2EE6D6]/60 hover:text-[#5EEAD4] sm:min-h-[40px] sm:min-w-0 sm:px-4"
          >
            {audioEnabled ? (
              <Volume2 className="h-4 w-4 sm:h-3.5 sm:w-3.5 text-[#2EE6D6]" aria-hidden="true" />
            ) : (
              <VolumeX className="h-4 w-4 sm:h-3.5 sm:w-3.5 text-[#88A9BA]" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">{audioEnabled ? 'Sound On' : 'Sound Off'}</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center border border-[#7DD3FC]/18 bg-[#081A28] text-[#E6F4F8] md:hidden"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.nav
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            aria-label="Mobile Navigation"
            className="border-t border-[#7DD3FC]/12 bg-[#06131E] px-6 py-4 md:hidden"
          >
            <div className="flex flex-col gap-3">
              {NAV_ITEMS.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={handleLinkClick}
                  className="flex min-h-[44px] items-center border-b border-[#7DD3FC]/10 text-base font-serif tracking-wide text-[#E6F4F8] transition-colors hover:text-[#2EE6D6]"
                >
                  {item.label}
                </a>
              ))}
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}

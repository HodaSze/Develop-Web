import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ShoppingBag } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

interface NavbarProps {
  onOrderClick?: () => void;
  isDark?: boolean;
  onToggleTheme?: () => void;
}

const NAV_ITEMS = [
  { label: 'Beranda', href: '#beranda', sectionId: 'beranda' },
  { label: 'Cek Area', href: '#cek-area', sectionId: 'cek-area' },
  { label: 'Cara Order', href: '#cara-order', sectionId: 'cara-order' },
  { label: 'Menu', href: '#menu', sectionId: 'menu' },
  { label: 'Paket', href: '#paket', sectionId: 'paket' },
  { label: 'Galeri', href: '#galeri', sectionId: 'galeri' },
  { label: 'Order', href: '#order', sectionId: 'order' },
];

const SMOOTH_SPRING = {
  type: 'spring' as const,
  stiffness: 240,
  damping: 30,
  mass: 0.9,
};

export default function Navbar({
  onOrderClick,
  isDark = false,
  onToggleTheme,
}: NavbarProps) {
  const prefersReducedMotion = useReducedMotion();
  const headerRef = useRef<HTMLElement>(null);
  const [activeId, setActiveId] = useState<string>('beranda');
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [navOpen, setNavOpen] = useState(false);
  const [pulseSeq, setPulseSeq] = useState(0);

  const coverTargetId = hoveredId ?? activeId;

  useEffect(() => {
    const updateActiveSection = () => {
      let currentSection = 'beranda';
      for (const item of NAV_ITEMS) {
        const el = document.getElementById(item.sectionId);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= window.innerHeight * 0.42 && rect.bottom > 80) {
          currentSection = item.sectionId;
        }
      }
      setActiveId(currentSection);
    };

    updateActiveSection();
    window.addEventListener('scroll', updateActiveSection, { passive: true });
    window.addEventListener('resize', updateActiveSection, { passive: true });
    return () => {
      window.removeEventListener('scroll', updateActiveSection);
      window.removeEventListener('resize', updateActiveSection);
    };
  }, []);

  useEffect(() => {
    if (!navOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setNavOpen(false);
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setNavOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('pointerdown', handlePointerDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [navOpen]);

  const handleNavigate = (sectionId: string) => {
    setActiveId(sectionId);
    setNavOpen(false);
    const target = document.getElementById(sectionId);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (onOrderClick) {
      onOrderClick();
    }
  };

  const handleOrderAction = () => {
    setNavOpen(false);
    const orderEl = document.getElementById('order');
    if (orderEl) {
      setActiveId('order');
      orderEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (onOrderClick) {
      onOrderClick();
    }
  };

  const handleThemeToggle = () => {
    setPulseSeq((prev) => prev + 1);
    onToggleTheme?.();
  };

  const unifiedButtonSurface = isDark
    ? 'bg-[#122619]/88 hover:bg-[#D8FF9E] border border-white/14 hover:border-[#D8FF9E] text-[#EDF5EE] hover:text-[#06140A] shadow-[0_6px_18px_rgba(0,0,0,0.34)]'
    : 'bg-[#EDF2EE]/90 hover:bg-[#D8FF9E] border border-[#0A2210]/8 text-[#06140A] shadow-[0_4px_14px_rgba(6,20,10,0.08)]';

  return (
    <header
      ref={headerRef}
      className="fixed top-3 sm:top-4 md:top-5 left-0 right-0 z-50 px-5 sm:px-8 lg:px-12 pointer-events-none"
    >
      {/* Hidden SVG Gooey Filter for Liquid-Connected Header Lobes */}
      <svg
        aria-hidden="true"
        width="0"
        height="0"
        className="absolute pointer-events-none"
      >
        <defs>
          <filter
            id="dcj-navbar-goo"
            x="-15%"
            y="-50%"
            width="130%"
            height="200%"
            colorInterpolationFilters="sRGB"
          >
            <feGaussianBlur in="SourceGraphic" stdDeviation="6" result="blur" />
            <feColorMatrix
              in="blur"
              mode="matrix"
              values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 24 -10"
              result="goo"
            />
            <feComposite in="SourceGraphic" in2="goo" operator="atop" />
          </filter>
        </defs>
      </svg>

      <div className="max-w-7xl mx-auto">
        {/* 3-Column Header Bar: Left ORDER | Center Logo Trigger | Right Dark/Light Toggle */}
        <div className="relative grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-3 h-10 sm:h-12">
          {/* Left Zone: Short ORDER CTA Button Matching Logo Surface */}
          <div className="justify-self-start pointer-events-auto flex items-center">
            <motion.button
              type="button"
              onClick={handleOrderAction}
              whileHover={prefersReducedMotion ? undefined : { scale: 1.04 }}
              whileTap={prefersReducedMotion ? undefined : { scale: 0.95 }}
              transition={{ type: 'spring', stiffness: 320, damping: 24 }}
              aria-label="Order Catering Sekarang"
              className={`inline-flex items-center gap-1 sm:gap-1.5 h-9 sm:h-11 px-3 sm:px-5 rounded-full backdrop-blur-md transition-colors duration-300 cursor-pointer whitespace-nowrap text-[11px] sm:text-[13px] font-bold tracking-[0.04em] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B6E3A] ${unifiedButtonSurface}`}
            >
              <ShoppingBag
                className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0"
                aria-hidden="true"
              />
              <span>ORDER</span>
            </motion.button>
          </div>

          {/* Center Zone: Centered Logo Trigger Opening Full Navigation Downward */}
          <div className="justify-self-center relative flex flex-col items-center">
            <motion.button
              type="button"
              onClick={() => setNavOpen((prev) => !prev)}
              whileHover={prefersReducedMotion ? undefined : { scale: 1.07 }}
              whileTap={prefersReducedMotion ? undefined : { scale: 0.94 }}
              transition={{ type: 'spring', stiffness: 320, damping: 24 }}
              aria-expanded={navOpen}
              aria-controls="dcj-header-nav"
              aria-label={
                navOpen
                  ? 'Tutup navigasi Daily Catering Jogja'
                  : 'Buka navigasi Daily Catering Jogja'
              }
              title={navOpen ? 'Tutup menu navigasi' : 'Klik untuk buka menu'}
              className={`pointer-events-auto relative z-20 inline-flex items-center justify-center w-9 h-9 sm:w-11 sm:h-11 rounded-full backdrop-blur-md transition-colors duration-300 cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B6E3A] ${
                navOpen
                  ? 'bg-[#D8FF9E] border border-[#1B6E3A]/25 text-[#06140A] shadow-[0_4px_14px_rgba(6,20,10,0.1)]'
                  : unifiedButtonSurface
              }`}
            >
              <img
                src="/assets/aistudio/icon_4x_2d0b0f1e.webp"
                alt="Daily Catering Jogja"
                referrerPolicy="no-referrer"
                className="w-5 h-5 sm:w-[26px] sm:h-[26px] object-contain transition-[filter] duration-300"
                style={{
                  filter:
                    isDark && !navOpen
                      ? 'brightness(0) invert(1)'
                      : 'brightness(0) saturate(100%)',
                }}
              />
            </motion.button>

            {/* Desktop: Full Gooey Navigation Drops Smoothly Downward From Centered Logo */}
            <AnimatePresence>
              {navOpen && (
                <motion.nav
                  id="dcj-header-nav"
                  aria-label="Navigasi utama"
                  onMouseLeave={() => setHoveredId(null)}
                  initial={
                    prefersReducedMotion
                      ? { opacity: 1 }
                      : { opacity: 0, y: -14, scale: 0.92 }
                  }
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={
                    prefersReducedMotion
                      ? { opacity: 0 }
                      : { opacity: 0, y: -10, scale: 0.94 }
                  }
                  transition={
                    prefersReducedMotion
                      ? { duration: 0 }
                      : {
                          type: 'spring',
                          stiffness: 290,
                          damping: 25,
                          mass: 0.85,
                        }
                  }
                  style={{ transformOrigin: 'top center' }}
                  className="pointer-events-auto hidden md:flex items-center absolute top-full mt-3 left-1/2 -translate-x-1/2 will-change-transform"
                >
                  <div className="relative inline-flex items-center">
                    {/* Gooey Liquid Backdrop Layer */}
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 flex items-center opacity-95 drop-shadow-[0_10px_24px_rgba(6,20,10,0.12)] pointer-events-none"
                      style={{ filter: 'url(#dcj-navbar-goo)' }}
                    >
                      {NAV_ITEMS.map((item) => {
                        const isCovered = coverTargetId === item.sectionId;
                        return (
                          <div
                            key={`goo-${item.sectionId}`}
                            className="relative flex items-center justify-center px-3.5 lg:px-4 h-10 mx-[2px]"
                          >
                            <span
                              className={`absolute inset-0 rounded-full ${
                                isDark ? 'bg-[#122619]' : 'bg-[#EDF2EE]'
                              }`}
                              aria-hidden="true"
                            />

                            {isCovered && (
                              <motion.span
                                layoutId="dcj-nav-goo-cover"
                                transition={
                                  prefersReducedMotion
                                    ? { duration: 0 }
                                    : SMOOTH_SPRING
                                }
                                className="absolute -inset-x-1 -inset-y-[3px] rounded-full bg-[#D8FF9E] will-change-transform"
                              />
                            )}

                            <span className="invisible text-[13px] font-medium whitespace-nowrap">
                              {item.label}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    {/* Interactive Foreground Text Links */}
                    <div className="relative z-10 flex items-center">
                      {NAV_ITEMS.map((item) => {
                        const isActive = activeId === item.sectionId;
                        const isCovered = coverTargetId === item.sectionId;
                        return (
                          <a
                            key={item.sectionId}
                            href={item.href}
                            onMouseEnter={() => setHoveredId(item.sectionId)}
                            onFocus={() => setHoveredId(item.sectionId)}
                            onBlur={() => setHoveredId(null)}
                            onClick={(e) => {
                              e.preventDefault();
                              handleNavigate(item.sectionId);
                            }}
                            className={`relative flex items-center justify-center px-3.5 lg:px-4 h-10 mx-[2px] rounded-full text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors duration-300 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B6E3A] ${
                              isCovered
                                ? 'text-[#06140A]'
                                : isActive
                                  ? isDark
                                    ? 'text-[#EDF5EE]'
                                    : 'text-[#06140A]'
                                  : isDark
                                    ? 'text-[#EDF5EE]/72 hover:text-[#EDF5EE]'
                                    : 'text-[#06140A]/68 hover:text-[#06140A]'
                            }`}
                          >
                            {isCovered && (
                              <motion.span
                                layoutId="dcj-nav-crisp-cover"
                                transition={
                                  prefersReducedMotion
                                    ? { duration: 0 }
                                    : SMOOTH_SPRING
                                }
                                className="pointer-events-none absolute inset-[2px] rounded-full bg-[#D8FF9E]/80 -z-10 will-change-transform"
                              />
                            )}
                            <span>{item.label}</span>
                          </a>
                        );
                      })}
                    </div>
                  </div>
                </motion.nav>
              )}
            </AnimatePresence>
          </div>

          {/* Right Zone: Compact Attractive Animated Dark / Light Mode Toggle */}
          <div className="justify-self-end pointer-events-auto flex items-center">
            <motion.button
              type="button"
              onClick={handleThemeToggle}
              whileHover={prefersReducedMotion ? undefined : { scale: 1.08 }}
              whileTap={prefersReducedMotion ? undefined : { scale: 0.9 }}
              transition={{ type: 'spring', stiffness: 360, damping: 20 }}
              aria-pressed={isDark}
              aria-label={
                isDark ? 'Aktifkan Mode Terang' : 'Aktifkan Mode Gelap'
              }
              title={isDark ? 'Mode Terang' : 'Mode Gelap'}
              className={`group relative overflow-hidden inline-flex items-center justify-center w-9 h-9 sm:w-11 sm:h-11 rounded-full backdrop-blur-md transition-colors duration-300 cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B6E3A] ${unifiedButtonSurface}`}
            >
              {/* Expanding Pulse Ring on Each Theme Toggle */}
              {!prefersReducedMotion && pulseSeq > 0 && (
                <motion.span
                  key={`pulse-${pulseSeq}`}
                  aria-hidden="true"
                  initial={{ scale: 0.25, opacity: 0.7 }}
                  animate={{ scale: 1.6, opacity: 0 }}
                  transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                  className="pointer-events-none absolute inset-0 rounded-full bg-[#D8FF9E]"
                />
              )}

              {/* Animated Celestial Icon Swap */}
              <AnimatePresence mode="wait" initial={false}>
                {isDark ? (
                  <motion.svg
                    key="theme-moon"
                    viewBox="0 0 24 24"
                    fill="none"
                    className="relative z-10 w-4 h-4 sm:w-[18px] sm:h-[18px]"
                    initial={
                      prefersReducedMotion
                        ? false
                        : { rotate: -90, scale: 0.45, opacity: 0 }
                    }
                    animate={{ rotate: 0, scale: 1, opacity: 1 }}
                    exit={
                      prefersReducedMotion
                        ? { opacity: 0 }
                        : { rotate: 90, scale: 0.45, opacity: 0 }
                    }
                    transition={{
                      type: 'spring',
                      stiffness: 300,
                      damping: 20,
                    }}
                    aria-hidden="true"
                  >
                    <path
                      d="M20.354 15.354A9 9 0 0 1 8.646 3.646 9.003 9.003 0 0 0 12 21a9.003 9.003 0 0 0 8.354-5.646Z"
                      stroke="currentColor"
                      strokeWidth="1.9"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      fill="currentColor"
                      fillOpacity="0.18"
                    />
                    <motion.circle
                      cx="17.5"
                      cy="6.5"
                      r="1.15"
                      fill="currentColor"
                      animate={
                        prefersReducedMotion
                          ? undefined
                          : { scale: [0.8, 1.35, 0.8], opacity: [0.6, 1, 0.6] }
                      }
                      transition={{
                        duration: 2.2,
                        repeat: Infinity,
                        ease: 'easeInOut',
                      }}
                    />
                    <motion.circle
                      cx="14"
                      cy="4.2"
                      r="0.8"
                      fill="currentColor"
                      animate={
                        prefersReducedMotion
                          ? undefined
                          : { scale: [1.2, 0.7, 1.2], opacity: [1, 0.45, 1] }
                      }
                      transition={{
                        duration: 1.9,
                        repeat: Infinity,
                        ease: 'easeInOut',
                        delay: 0.35,
                      }}
                    />
                  </motion.svg>
                ) : (
                  <motion.svg
                    key="theme-sun"
                    viewBox="0 0 24 24"
                    fill="none"
                    className="relative z-10 w-4 h-4 sm:w-[18px] sm:h-[18px]"
                    initial={
                      prefersReducedMotion
                        ? false
                        : { rotate: 90, scale: 0.45, opacity: 0 }
                    }
                    animate={{ rotate: 0, scale: 1, opacity: 1 }}
                    exit={
                      prefersReducedMotion
                        ? { opacity: 0 }
                        : { rotate: -90, scale: 0.45, opacity: 0 }
                    }
                    transition={{
                      type: 'spring',
                      stiffness: 300,
                      damping: 20,
                    }}
                    aria-hidden="true"
                  >
                    <circle
                      cx="12"
                      cy="12"
                      r="4.2"
                      stroke="currentColor"
                      strokeWidth="1.9"
                      fill="currentColor"
                      fillOpacity="0.16"
                    />
                    <motion.g
                      animate={
                        prefersReducedMotion ? undefined : { rotate: 360 }
                      }
                      transition={{
                        duration: 16,
                        repeat: Infinity,
                        ease: 'linear',
                      }}
                      style={{ transformOrigin: '12px 12px' }}
                    >
                      <path
                        d="M12 2.5v2.2M12 19.3v2.2M4.9 4.9l1.55 1.55M17.55 17.55l1.55 1.55M2.5 12h2.2M19.3 12h2.2M4.9 19.1l1.55-1.55M17.55 6.45l1.55-1.55"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                      />
                    </motion.g>
                  </motion.svg>
                )}
              </AnimatePresence>
            </motion.button>
          </div>
        </div>

        {/* Mobile: Compact Centered Floating Menu Dropping Downward From Logo */}
        <AnimatePresence>
          {navOpen && (
            <motion.nav
              aria-label="Navigasi seluler"
              initial={
                prefersReducedMotion
                  ? { opacity: 1 }
                  : { opacity: 0, y: -12, scale: 0.94 }
              }
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, y: -8, scale: 0.95 }
              }
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              style={{ transformOrigin: 'top center' }}
              className={`pointer-events-auto md:hidden mt-2 mx-auto w-full max-w-[240px] rounded-2xl backdrop-blur-xl border shadow-[0_18px_42px_rgba(6,20,10,0.16)] p-1.5 flex flex-col gap-0.5 ${
                isDark
                  ? 'bg-[#0E2015]/95 border-white/12'
                  : 'bg-white/95 border-[#0A2210]/10'
              }`}
            >
              {NAV_ITEMS.map((item) => {
                const isActive = activeId === item.sectionId;
                return (
                  <a
                    key={`mobile-${item.sectionId}`}
                    href={item.href}
                    onClick={(e) => {
                      e.preventDefault();
                      handleNavigate(item.sectionId);
                    }}
                    className={`px-3 py-2 rounded-xl text-xs font-medium text-center transition-colors ${
                      isActive
                        ? 'bg-[#D8FF9E] text-[#06140A] font-semibold'
                        : isDark
                          ? 'text-[#EDF5EE]/85 hover:bg-white/10'
                          : 'text-[#06140A]/80 hover:bg-[#F1FAF2]'
                    }`}
                  >
                    {item.label}
                  </a>
                );
              })}
            </motion.nav>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}

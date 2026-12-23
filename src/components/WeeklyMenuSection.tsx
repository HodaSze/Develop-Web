import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import {
  ArrowRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useCateringData } from '../context/CateringDataContext';
import {
  MenuDay,
  MenuPackageId,
  SessionFilter,
  WEEKLY_MENU_DAYS,
  WEEKLY_MENU_PACKAGES,
} from '../data/weeklyMenuData';
import {
  formatMenuDescriptionWithoutFridaySnack,
  isFridayLunchSlot,
} from '../utils/menuPelengkap';

interface WeeklyMenuSectionProps {
  onViewPricelist: (packageId: MenuPackageId) => void;
}

const SESSION_OPTIONS: SessionFilter[] = ['Semua', 'Lunch', 'Dinner'];

const SESSION_TIME_WINDOWS: Record<'Lunch' | 'Dinner', string> = {
  Lunch: '10.00 – 13.00 WIB',
  Dinner: '16.00 – 19.00 WIB',
};

export default function WeeklyMenuSection({
  onViewPricelist,
}: WeeklyMenuSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const prefersReducedMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 70,
    damping: 24,
    restDelta: 0.001,
  });

  const ambientY = useTransform(smoothProgress, [0, 1], [-45, 45]);
  const headerY = useTransform(smoothProgress, [0, 0.5, 1], [34, 0, -26]);
  const controlsY = useTransform(smoothProgress, [0, 0.5, 1], [48, 0, -34]);
  const listY = useTransform(smoothProgress, [0, 0.5, 1], [66, 0, -44]);
  const sectionOpacity = useTransform(
    smoothProgress,
    [0.04, 0.22, 0.85, 0.98],
    [0.2, 1, 1, 0.4]
  );

  const { menus, packages } = useCateringData();
  const [selectedPackageId, setSelectedPackageId] =
    useState<MenuPackageId>('reguler');
  const [selectedDay, setSelectedDay] = useState<MenuDay>('Senin');
  const [hoveredDay, setHoveredDay] = useState<MenuDay | null>(null);
  const [sessionFilter, setSessionFilter] = useState<SessionFilter>('Semua');
  const [fullMenuOpen, setFullMenuOpen] = useState(false);
  const packageListRef = useRef<HTMLDivElement>(null);
  const [pkgScroll, setPkgScroll] = useState({
    canLeft: false,
    canRight: true,
  });

  const coverDay = hoveredDay ?? selectedDay;

  const updatePackageScroll = useCallback(() => {
    const el = packageListRef.current;
    if (!el) return;
    const canLeft = el.scrollLeft > 4;
    const canRight = el.scrollLeft + el.clientWidth < el.scrollWidth - 4;
    setPkgScroll((prev) =>
      prev.canLeft === canLeft && prev.canRight === canRight
        ? prev
        : { canLeft, canRight }
    );
  }, []);

  useEffect(() => {
    updatePackageScroll();
    const el = packageListRef.current;
    if (!el) return;

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(updatePackageScroll)
        : null;
    resizeObserver?.observe(el);
    window.addEventListener('resize', updatePackageScroll, { passive: true });

    return () => {
      resizeObserver?.disconnect();
      window.removeEventListener('resize', updatePackageScroll);
    };
  }, [updatePackageScroll]);

  const scrollPackagesBy = (direction: 'left' | 'right') => {
    const el = packageListRef.current;
    if (!el) return;
    el.scrollBy({
      left: direction === 'left' ? -200 : 200,
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
    });
  };

  const packageOptions = useMemo(() => {
    return WEEKLY_MENU_PACKAGES.map((base) => {
      const livePkg = packages.find((p) => p.id === base.id);
      if (!livePkg) return base;
      const lowestReusable =
        livePkg.reusable.makan40 > 0
          ? Math.round(livePkg.reusable.makan40 / 40)
          : base.pricePerMeal;
      const lowestDisposable =
        livePkg.disposable.harian1 > 0
          ? livePkg.disposable.harian1
          : base.pricePerMeal;
      return {
        id: base.id,
        name: livePkg.name || base.name,
        tagline: livePkg.tagline || base.tagline,
        pricePerMeal: Math.min(lowestReusable, lowestDisposable),
      };
    });
  }, [packages]);

  const visibleMenus = useMemo(() => {
    const filtered = menus.filter(
      (item) =>
        item.packageId === selectedPackageId &&
        item.day === selectedDay &&
        (sessionFilter === 'Semua' || item.session === sessionFilter)
    );
    return filtered.sort((a, b) =>
      a.session === b.session ? 0 : a.session === 'Lunch' ? -1 : 1
    );
  }, [menus, selectedPackageId, selectedDay, sessionFilter]);

  const activePackage = useMemo(
    () =>
      packageOptions.find((p) => p.id === selectedPackageId) ??
      packageOptions[0],
    [packageOptions, selectedPackageId]
  );

  const fullWeekSchedule = useMemo(() => {
    return WEEKLY_MENU_DAYS.map((day) => {
      const lunch = menus.find(
        (m) =>
          m.packageId === selectedPackageId &&
          m.day === day &&
          m.session === 'Lunch'
      );
      const dinner = menus.find(
        (m) =>
          m.packageId === selectedPackageId &&
          m.day === day &&
          m.session === 'Dinner'
      );
      return { day, lunch, dinner };
    });
  }, [menus, selectedPackageId]);

  const fullWeekNotes = useMemo(() => {
    const unique = new Set<string>();
    for (const row of fullWeekSchedule) {
      if (row.lunch?.note?.trim()) unique.add(row.lunch.note.trim());
      if (row.dinner?.note?.trim()) unique.add(row.dinner.note.trim());
    }
    return Array.from(unique);
  }, [fullWeekSchedule]);

  useEffect(() => {
    if (!fullMenuOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setFullMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleEsc);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleEsc);
    };
  }, [fullMenuOpen]);

  return (
    <section
      id="menu"
      ref={sectionRef}
      aria-label="Menu Minggu Ini Daily Catering Jogja"
      className="relative min-h-[100dvh] w-full overflow-hidden bg-white flex flex-col justify-center pt-20 pb-16 sm:py-24 border-t border-[#0A2210]/[0.07] snap-start scroll-mt-0"
    >
      {/* Subtle Ambient Botanical Glow Moving in Counter-Parallax */}
      <motion.div
        aria-hidden="true"
        style={prefersReducedMotion ? undefined : { y: ambientY }}
        className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[78vw] max-w-3xl h-[46vh] rounded-full blur-[90px] will-change-transform"
      >
        <div
          className="w-full h-full rounded-full"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(216, 255, 158, 0.2) 0%, rgba(27, 110, 58, 0.05) 55%, rgba(255, 255, 255, 0) 80%)',
          }}
        />
      </motion.div>

      <motion.div
        style={prefersReducedMotion ? undefined : { opacity: sectionOpacity }}
        className="relative z-10 w-full max-w-5xl mx-auto px-5 sm:px-8"
      >
        {/* Minimalist Header */}
        <motion.div
          style={prefersReducedMotion ? undefined : { y: headerY }}
          className="mb-5 sm:mb-10 flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-6 will-change-transform"
        >
          <div>
            <h2
              className="text-[#06140A] tracking-[-0.03em] leading-[1.08]"
              style={{
                fontSize: 'clamp(1.45rem, 3.6vw, 2.75rem)',
                textWrap: 'balance',
              }}
            >
              <span className="font-editorial italic font-normal tracking-[-0.02em]">
                Menu{' '}
              </span>
              <span className="font-sans font-extrabold not-italic tracking-[-0.04em]">
                Minggu Ini
              </span>
            </h2>
            <p className="font-sans text-xs sm:text-base text-[#0A200F]/55 mt-1.5 sm:mt-2">
              Jadwal masakan harian Senin sampai Jumat untuk sesi siang dan malam.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setFullMenuOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#EFF5F0] hover:bg-[#D8FF9E] border border-[#1B6E3A]/20 text-[#06140A] text-xs sm:text-[13px] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-auto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B6E3A]"
          >
            <CalendarDays
              className="w-3.5 h-3.5 text-[#1B6E3A] shrink-0"
              aria-hidden="true"
            />
            <span>Menu Full 5 Hari</span>
          </button>
        </motion.div>

        {/* Minimalist Package Selector Bar + Day/Session Controls Layer */}
        <motion.div
          style={prefersReducedMotion ? undefined : { y: controlsY }}
          className="will-change-transform"
        >
        <div className="relative border-b border-[#0A2210]/10">
          {(pkgScroll.canLeft || pkgScroll.canRight) && (
            <div className="flex items-center justify-between gap-2 mb-2 text-[11px] text-[#0A200F]/45">
              <span>Jenis paket</span>
              <span className="inline-flex items-center gap-1 select-none">
                <span>Swipe</span>
                <motion.span
                  aria-hidden="true"
                  animate={
                    prefersReducedMotion
                      ? undefined
                      : {
                          x: pkgScroll.canRight ? [0, 3, 0] : [0, -3, 0],
                        }
                  }
                  transition={{
                    repeat: Infinity,
                    duration: 1.8,
                    ease: 'easeInOut',
                  }}
                  className="inline-flex items-center"
                >
                  {pkgScroll.canRight ? (
                    <ChevronRight className="w-3 h-3 text-[#1B6E3A]" />
                  ) : (
                    <ChevronLeft className="w-3 h-3 text-[#1B6E3A]" />
                  )}
                </motion.span>
              </span>
            </div>
          )}

          <div className="relative">
            <div
              ref={packageListRef}
              onScroll={updatePackageScroll}
              role="tablist"
              aria-label="Pilih Paket Catering"
              className="flex flex-nowrap items-center gap-4 sm:gap-7 overflow-x-auto touch-pan-x [scrollbar-width:none] [&::-webkit-scrollbar]:hidden pr-6 sm:pr-8"
            >
              {packageOptions.map((pkg) => {
                const isActive = pkg.id === selectedPackageId;
                return (
                  <button
                    key={pkg.id}
                    role="tab"
                    type="button"
                    aria-selected={isActive}
                    onClick={(e) => {
                      setSelectedPackageId(pkg.id);
                      e.currentTarget.scrollIntoView({
                        behavior: prefersReducedMotion ? 'auto' : 'smooth',
                        inline: 'center',
                        block: 'nearest',
                      });
                    }}
                    className={`relative pb-2.5 sm:pb-3 text-xs sm:text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B6E3A] ${
                      isActive
                        ? 'font-semibold text-[#06140A]'
                        : 'font-medium text-[#0A200F]/45 hover:text-[#06140A]'
                    }`}
                  >
                    <span>{pkg.name}</span>
                    {isActive && (
                      <motion.span
                        layoutId="minimal-pkg-underline"
                        transition={
                          prefersReducedMotion
                            ? { duration: 0 }
                            : { type: 'spring', stiffness: 420, damping: 34 }
                        }
                        className="absolute inset-x-0 bottom-0 h-[1.5px] bg-[#06140A]"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {pkgScroll.canLeft && (
              <div className="pointer-events-none absolute inset-y-0 left-0 w-10 flex items-start justify-start bg-gradient-to-r from-white via-white/90 to-transparent">
                <button
                  type="button"
                  onClick={() => scrollPackagesBy('left')}
                  aria-label="Geser daftar jenis paket ke kiri"
                  className="pointer-events-auto inline-flex items-center justify-center w-6 h-6 -mt-0.5 rounded-full bg-white/90 border border-[#0A2210]/10 text-[#06140A]/70 hover:text-[#06140A] hover:border-[#1B6E3A]/35 shadow-2xs transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            )}

            {pkgScroll.canRight && (
              <div className="pointer-events-none absolute inset-y-0 right-0 w-12 flex items-start justify-end bg-gradient-to-l from-white via-white/90 to-transparent">
                <button
                  type="button"
                  onClick={() => scrollPackagesBy('right')}
                  aria-label="Geser daftar jenis paket ke kanan"
                  className="pointer-events-auto inline-flex items-center justify-center w-6 h-6 -mt-0.5 rounded-full bg-white/90 border border-[#0A2210]/10 text-[#06140A]/70 hover:text-[#06140A] hover:border-[#1B6E3A]/35 shadow-2xs transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Clean Day + Session Controls Row */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3 py-3 sm:py-4 border-b border-[#0A2210]/10">
          <div
            role="tablist"
            aria-label="Pilih hari menu Senin sampai Jumat"
            onMouseLeave={() => setHoveredDay(null)}
            className="flex flex-nowrap items-center gap-0.5 sm:gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {WEEKLY_MENU_DAYS.map((day) => {
              const isActive = selectedDay === day;
              const isCovered = coverDay === day;
              return (
                <motion.button
                  key={day}
                  role="tab"
                  type="button"
                  aria-selected={isActive}
                  onMouseEnter={() => setHoveredDay(day)}
                  onFocus={() => setHoveredDay(day)}
                  onBlur={() => setHoveredDay(null)}
                  onClick={() => setSelectedDay(day)}
                  whileTap={prefersReducedMotion ? undefined : { scale: 0.94 }}
                  transition={{ type: 'spring', stiffness: 320, damping: 24 }}
                  className={`relative px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-full text-[11px] sm:text-[13px] transition-colors duration-300 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B6E3A] ${
                    isCovered || isActive
                      ? 'text-[#06140A] font-semibold'
                      : 'text-[#0A200F]/55 hover:text-[#06140A] font-medium'
                  }`}
                >
                  {isCovered && (
                    <motion.span
                      layoutId="minimal-day-green-cover"
                      transition={
                        prefersReducedMotion
                          ? { duration: 0 }
                          : {
                              type: 'spring',
                              stiffness: 240,
                              damping: 30,
                              mass: 0.9,
                            }
                      }
                      className="pointer-events-none absolute inset-0 rounded-full bg-[#D8FF9E] will-change-transform"
                    />
                  )}
                  <span className="relative z-10">{day}</span>
                </motion.button>
              );
            })}
          </div>

          <div
            role="group"
            aria-label="Filter Sesi Makan"
            className="inline-flex items-center gap-3 sm:gap-3.5 self-start sm:self-auto"
          >
            {SESSION_OPTIONS.map((session) => {
              const isActive = sessionFilter === session;
              return (
                <button
                  key={session}
                  type="button"
                  onClick={() => setSessionFilter(session)}
                  aria-pressed={isActive}
                  className={`text-[11px] sm:text-[13px] transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B6E3A] ${
                    isActive
                      ? 'font-semibold text-[#1B6E3A]'
                      : 'font-medium text-[#0A200F]/45 hover:text-[#06140A]'
                  }`}
                >
                  {session}
                </button>
              );
            })}
          </div>
        </div>
        </motion.div>

        {/* Minimalist Editorial Menu List + Footer Action Layer */}
        <motion.div
          style={prefersReducedMotion ? undefined : { y: listY }}
          className="will-change-transform"
        >
        <AnimatePresence mode="wait">
          <motion.div
            key={`${selectedPackageId}-${selectedDay}-${sessionFilter}`}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, y: -4 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="divide-y divide-[#0A2210]/10"
          >
            {visibleMenus.map((item) => (
              <article
                key={item.id}
                className="py-4 sm:py-7 flex flex-col sm:flex-row sm:items-baseline gap-1.5 sm:gap-8"
              >
                {/* Left Meta Column: Session & Delivery Time */}
                <div className="sm:w-44 shrink-0 flex sm:flex-col items-baseline sm:items-start justify-between gap-1">
                  <span className="font-sans text-xs sm:text-sm font-semibold tracking-[0.01em] text-[#1B6E3A]">
                    {item.session}
                  </span>
                  <span className="font-sans text-[11px] sm:text-xs text-[#0A200F]/50 tabular-nums">
                    {SESSION_TIME_WINDOWS[item.session]}
                  </span>
                </div>

                {/* Right Content Column: Dish Title, Description, Note, Friday Free Snack */}
                <div className="flex-1 min-w-0">
                  <h3 className="font-sans text-[15px] sm:text-[21px] font-bold not-italic tracking-[-0.03em] text-[#06140A] leading-snug">
                    {item.name}
                  </h3>
                  <p className="font-sans text-xs sm:text-[15px] text-[#0A200F]/68 mt-1 sm:mt-1.5 leading-relaxed">
                    {isFridayLunchSlot(item.day, item.session)
                      ? formatMenuDescriptionWithoutFridaySnack(item)
                      : item.description}
                  </p>
                  {item.note && (
                    <p className="font-sans text-[11px] sm:text-xs text-[#0A200F]/50 mt-1.5 sm:mt-2">
                      {item.note}
                    </p>
                  )}
                  {isFridayLunchSlot(item.day, item.session) && (
                    <p className="font-sans text-xs sm:text-sm font-bold text-[#1B6E3A] mt-1.5 sm:mt-2 tracking-[0.02em]">
                      FREE SNACK
                    </p>
                  )}
                </div>
              </article>
            ))}
          </motion.div>
        </AnimatePresence>
        </motion.div>
      </motion.div>

      {/* Pop-up Modal: Menu Full 5 Hari (Senin - Jumat, Lunch & Dinner) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {fullMenuOpen && (
              <motion.div
                initial={prefersReducedMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                onClick={() => setFullMenuOpen(false)}
                role="dialog"
                aria-modal="true"
                aria-labelledby="full-weekly-menu-title"
                className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-[#06140A]/40 backdrop-blur-md"
              >
                <motion.div
                  initial={
                    prefersReducedMotion
                      ? false
                      : { opacity: 0, scale: 0.96, y: 12 }
                  }
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={
                    prefersReducedMotion
                      ? undefined
                      : { opacity: 0, scale: 0.97, y: 8 }
                  }
                  transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                  onClick={(e) => e.stopPropagation()}
                  className="relative w-full max-w-5xl rounded-[20px] sm:rounded-[24px] bg-white border border-[#0A2210]/10 shadow-[0_32px_80px_-14px_rgba(6,20,10,0.38)] overflow-hidden max-h-[90dvh] flex flex-col"
                >
                  {/* Modal Header */}
                  <div className="bg-[#06140A] text-white px-4 sm:px-7 py-3.5 sm:py-4 flex items-center justify-between gap-3 shrink-0">
                    <div className="min-w-0">
                      <p className="font-sans text-[11px] sm:text-xs text-[#D8FF9E] font-medium">
                        Senin – Jumat · Lunch &amp; Dinner
                      </p>
                      <h3
                        id="full-weekly-menu-title"
                        className="font-sans text-sm sm:text-lg font-bold truncate mt-0.5"
                      >
                        Menu Full 5 Hari · {activePackage.name}
                      </h3>
                    </div>

                    <button
                      type="button"
                      onClick={() => setFullMenuOpen(false)}
                      aria-label="Tutup menu full 5 hari"
                      className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D8FF9E]"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Package Switcher Tabs Inside Modal */}
                  <div className="px-4 sm:px-7 py-2.5 border-b border-[#0A2210]/10 bg-[#F8FAF8] shrink-0">
                    <div
                      role="tablist"
                      aria-label="Pilih paket untuk menu full 5 hari"
                      className="flex flex-nowrap items-center gap-1.5 sm:gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                    >
                      {packageOptions.map((pkg) => {
                        const isActive = pkg.id === selectedPackageId;
                        return (
                          <button
                            key={pkg.id}
                            role="tab"
                            type="button"
                            aria-selected={isActive}
                            onClick={() => setSelectedPackageId(pkg.id)}
                            className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                              isActive
                                ? 'bg-[#06140A] border-[#06140A] text-[#D8FF9E] font-semibold'
                                : 'bg-white border-[#0A2210]/12 text-[#06140A]/75 hover:border-[#1B6E3A]/40 hover:text-[#06140A]'
                            }`}
                          >
                            {pkg.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Scrollable 5-Day Schedule Body */}
                  <div className="flex-1 overflow-y-auto px-4 sm:px-7 py-2 sm:py-3">
                    {/* Desktop Column Headers */}
                    <div className="hidden md:grid md:grid-cols-12 gap-6 pb-2.5 pt-2 border-b border-[#0A2210]/12 text-[11px] font-semibold tracking-[0.04em] text-[#0A200F]/55">
                      <div className="md:col-span-2">Hari</div>
                      <div className="md:col-span-5 tabular-nums">
                        Lunch · {SESSION_TIME_WINDOWS.Lunch}
                      </div>
                      <div className="md:col-span-5 tabular-nums">
                        Dinner · {SESSION_TIME_WINDOWS.Dinner}
                      </div>
                    </div>

                    <div className="divide-y divide-[#0A2210]/10">
                      {fullWeekSchedule.map(({ day, lunch, dinner }) => (
                        <div
                          key={day}
                          className="py-3.5 sm:py-4 grid grid-cols-1 md:grid-cols-12 gap-3 sm:gap-6 items-start"
                        >
                          {/* Day Label */}
                          <div className="md:col-span-2 flex items-center justify-between md:block">
                            <span className="font-sans text-sm sm:text-base font-bold text-[#06140A]">
                              {day}
                            </span>
                            <span className="md:hidden font-sans text-[11px] text-[#0A200F]/50 tabular-nums">
                              Lunch &amp; Dinner
                            </span>
                          </div>

                          {/* Lunch */}
                          <div className="md:col-span-5 min-w-0">
                            <div className="md:hidden flex items-baseline justify-between gap-2 mb-0.5">
                              <span className="text-[11px] font-semibold text-[#1B6E3A]">
                                Lunch
                              </span>
                              <span className="text-[10px] text-[#0A200F]/45 tabular-nums">
                                {SESSION_TIME_WINDOWS.Lunch}
                              </span>
                            </div>
                            <h4 className="font-sans text-sm sm:text-[15px] font-bold text-[#06140A] leading-snug">
                              {lunch?.name || 'Menu belum tersedia'}
                            </h4>
                            {lunch?.description && (
                              <p className="font-sans text-xs sm:text-[13px] text-[#0A200F]/68 mt-0.5 leading-relaxed">
                                {isFridayLunchSlot(day, 'Lunch')
                                  ? formatMenuDescriptionWithoutFridaySnack(
                                      lunch
                                    )
                                  : lunch.description}
                              </p>
                            )}
                            {lunch && isFridayLunchSlot(day, 'Lunch') && (
                              <p className="font-sans text-[11px] sm:text-xs font-bold text-[#1B6E3A] mt-1 tracking-[0.02em]">
                                FREE SNACK
                              </p>
                            )}
                          </div>

                          {/* Dinner */}
                          <div className="md:col-span-5 min-w-0 pt-2 md:pt-0 border-t border-dashed border-[#0A2210]/10 md:border-t-0">
                            <div className="md:hidden flex items-baseline justify-between gap-2 mb-0.5">
                              <span className="text-[11px] font-semibold text-[#1B6E3A]">
                                Dinner
                              </span>
                              <span className="text-[10px] text-[#0A200F]/45 tabular-nums">
                                {SESSION_TIME_WINDOWS.Dinner}
                              </span>
                            </div>
                            <h4 className="font-sans text-sm sm:text-[15px] font-bold text-[#06140A] leading-snug">
                              {dinner?.name || 'Menu belum tersedia'}
                            </h4>
                            {dinner?.description && (
                              <p className="font-sans text-xs sm:text-[13px] text-[#0A200F]/68 mt-0.5 leading-relaxed">
                                {dinner.description}
                              </p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>

                    {fullWeekNotes.length > 0 && (
                      <div className="mt-2 pt-3 pb-2 border-t border-[#0A2210]/10 space-y-1">
                        {fullWeekNotes.map((note) => (
                          <p
                            key={note}
                            className="font-sans text-[11px] sm:text-xs text-[#0A200F]/60"
                          >
                            {note}
                          </p>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Modal Footer */}
                  <div className="px-4 sm:px-7 py-3 sm:py-3.5 border-t border-[#0A2210]/10 bg-[#F8FAF8] flex flex-wrap items-center justify-between gap-2.5 shrink-0">
                    <span className="font-sans text-[11px] sm:text-xs text-[#0A200F]/60">
                      {activePackage.name} · {activePackage.tagline}
                    </span>

                    <div className="flex items-center gap-2 ml-auto">
                      <button
                        type="button"
                        onClick={() => setFullMenuOpen(false)}
                        className="px-4 py-2 rounded-full border border-[#0A2210]/15 bg-white hover:bg-[#EFF5F0] text-xs font-semibold text-[#06140A] transition-colors cursor-pointer whitespace-nowrap"
                      >
                        Tutup
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setFullMenuOpen(false);
                          onViewPricelist(selectedPackageId);
                        }}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#06140A] hover:bg-[#144D29] text-[#D8FF9E] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <span>Lihat Pricelist Paket</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </section>
  );
}

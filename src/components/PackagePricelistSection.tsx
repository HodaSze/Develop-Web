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
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Image as ImageIcon,
  Minus,
  Plus,
  RotateCcw,
  ShoppingBag,
  Utensils,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useCateringData } from '../context/CateringDataContext';
import {
  PACKAGING_OPTIONS,
  PRICELIST_TIERS,
  PackagePricelistItem,
  PackagingMode,
  PricelistTierId,
} from '../data/packagePricelistData';

import { MenuPackageId } from '../data/weeklyMenuData';

interface PackagePricelistSectionProps {
  selectedArea: string | null;
  externalOpenRequest?: { id: MenuPackageId; seq: number } | null;
  onProceedToOrderForm?: (selection: {
    packageId: MenuPackageId;
    packaging: PackagingMode;
    tierId: PricelistTierId;
    portions: number;
    addOnQuantities: Record<string, number>;
  }) => void;
}

function formatRupiah(value: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(value);
}

const GREEN_MESH_GRADIENT = [
  'radial-gradient(circle at 16% 14%, #68D36B 0%, rgba(104, 211, 107, 0) 46%)',
  'radial-gradient(circle at 86% 18%, #0E6A38 0%, rgba(14, 106, 56, 0) 52%)',
  'radial-gradient(circle at 46% 56%, #0B552D 0%, rgba(11, 85, 45, 0) 58%)',
  'radial-gradient(circle at 84% 86%, #52C45D 0%, rgba(82, 196, 93, 0) 50%)',
  'radial-gradient(circle at 12% 88%, #157F41 0%, rgba(21, 127, 65, 0) 48%)',
  'linear-gradient(145deg, #1E8244 0%, #0E5C32 52%, #2FA34E 100%)',
].join(', ');

const HOVER_GREEN_CARD_GRADIENT =
  'radial-gradient(145% 72% at 86% 98%, #0D572C 0%, #1B7A40 44%, rgba(44, 150, 82, 0.72) 68%, rgba(255, 255, 255, 0) 90%)';

export default function PackagePricelistSection({
  selectedArea,
  externalOpenRequest,
  onProceedToOrderForm,
}: PackagePricelistSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const prefersReducedMotion = useReducedMotion();
  const trackRef = useRef<HTMLDivElement>(null);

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
  const deckY = useTransform(smoothProgress, [0, 0.5, 1], [58, 0, -40]);
  const sectionOpacity = useTransform(
    smoothProgress,
    [0.04, 0.22, 0.85, 0.98],
    [0.2, 1, 1, 0.4]
  );

  const { packages, addOnItems } = useCateringData();
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [scrollState, setScrollState] = useState({
    canLeft: false,
    canRight: true,
  });

  const [openedPkgId, setOpenedPkgId] = useState<string | null>(null);
  const [fullPricelistOpen, setFullPricelistOpen] = useState(false);
  const [fullPricelistMode, setFullPricelistMode] =
    useState<PackagingMode>('disposable');
  const [photoPreviewPkgId, setPhotoPreviewPkgId] = useState<string | null>(
    null
  );
  const [packaging, setPackaging] = useState<PackagingMode>('reusable');
  const [viewMode, setViewMode] = useState<PackagingMode | 'compare'>(
    'reusable'
  );
  const [selectedTier, setSelectedTier] = useState<PricelistTierId>('makan10');
  const [portions, setPortions] = useState<number>(1);
  const [addOnOpen, setAddOnOpen] = useState<boolean>(true);
  const [addOnQuantities, setAddOnQuantities] = useState<
    Record<string, number>
  >({});
  const [orderHovered, setOrderHovered] = useState(false);



  const updateScrollBounds = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    const canLeft = el.scrollLeft > 4;
    const canRight = el.scrollLeft + el.clientWidth < el.scrollWidth - 4;
    setScrollState((prev) =>
      prev.canLeft === canLeft && prev.canRight === canRight
        ? prev
        : { canLeft, canRight }
    );
  }, []);

  useEffect(() => {
    updateScrollBounds();
    const el = trackRef.current;
    if (!el) return;
    const observer =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(updateScrollBounds)
        : null;
    observer?.observe(el);
    window.addEventListener('resize', updateScrollBounds, { passive: true });
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', updateScrollBounds);
    };
  }, [updateScrollBounds, packages.length]);

  const scrollDeck = (direction: 'left' | 'right') => {
    const el = trackRef.current;
    if (!el) return;
    el.scrollBy({
      left: direction === 'left' ? -268 : 268,
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
    });
  };

  const openedPackage = useMemo(
    () => packages.find((pkg) => pkg.id === openedPkgId) ?? null,
    [packages, openedPkgId]
  );

  const photoPreviewPackage = useMemo(
    () => packages.find((pkg) => pkg.id === photoPreviewPkgId) ?? null,
    [packages, photoPreviewPkgId]
  );

  useEffect(() => {
    if (!openedPackage && !photoPreviewPackage && !fullPricelistOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (photoPreviewPkgId) {
          setPhotoPreviewPkgId(null);
        } else if (openedPkgId) {
          setOpenedPkgId(null);
        } else {
          setFullPricelistOpen(false);
        }
      }
    };
    window.addEventListener('keydown', handleEsc);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleEsc);
    };
  }, [
    openedPackage,
    photoPreviewPackage,
    photoPreviewPkgId,
    openedPkgId,
    fullPricelistOpen,
  ]);

  const handleOpenPackage = useCallback((pkg: PackagePricelistItem) => {
    setOpenedPkgId(pkg.id);
    setPackaging('reusable');
    setViewMode('reusable');
    setSelectedTier('makan10');
    setPortions(1);
    setAddOnOpen(true);
    setAddOnQuantities({});
    setOrderHovered(false);
  }, []);

  useEffect(() => {
    if (!externalOpenRequest) return;
    const match = packages.find((pkg) => pkg.id === externalOpenRequest.id);
    if (match) {
      handleOpenPackage(match);
    }
  }, [externalOpenRequest, packages, handleOpenPackage]);

  const handleSwitchPackaging = (mode: PackagingMode) => {
    setPackaging(mode);
    setViewMode(mode);
    if (
      mode === 'reusable' &&
      (selectedTier === 'harian1' || selectedTier === 'harian2')
    ) {
      setSelectedTier('makan5');
    }
  };

  const handleSelectCompareOption = (
    mode: PackagingMode,
    tierId: PricelistTierId
  ) => {
    setPackaging(mode);
    setSelectedTier(tierId);
  };

  const handleAddOnQtyChange = (id: string, delta: number) => {
    setAddOnQuantities((prev) => {
      const nextQty = Math.max(0, Math.min(50, (prev[id] ?? 0) + delta));
      if (nextQty === 0) {
        const next = { ...prev };
        delete next[id];
        return next;
      }
      return { ...prev, [id]: nextQty };
    });
  };

  const handleResetAddOns = () => {
    setAddOnQuantities({});
  };

  const activeTierInfo =
    PRICELIST_TIERS.find((t) => t.id === selectedTier) ?? PRICELIST_TIERS[3];
  const activePackagingInfo =
    PACKAGING_OPTIONS.find((p) => p.id === packaging) ?? PACKAGING_OPTIONS[0];

  const activeTierPrice = openedPackage
    ? openedPackage[packaging][selectedTier]
    : 0;
  const activePerMealPrice =
    activeTierPrice > 0
      ? Math.round(activeTierPrice / activeTierInfo.mealCount)
      : 0;
  const packageSubtotal = activeTierPrice * portions;

  const selectedAddOns = useMemo(() => {
    return addOnItems
      .map((item) => ({
        ...item,
        quantity: addOnQuantities[item.id] ?? 0,
      }))
      .filter((item) => item.quantity > 0);
  }, [addOnItems, addOnQuantities]);

  const selectedAddOnCount = useMemo(
    () => selectedAddOns.reduce((sum, item) => sum + item.quantity, 0),
    [selectedAddOns]
  );

  const addOnsTotal = useMemo(
    () =>
      selectedAddOns.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0
      ),
    [selectedAddOns]
  );

  const grandTotal = packageSubtotal + addOnsTotal;

  return (
    <section
      id="paket"
      ref={sectionRef}
      aria-label="Informasi Paket dan Pricelist Daily Catering Jogja"
      className="relative min-h-[100dvh] w-full overflow-hidden bg-white flex flex-col justify-center pt-20 pb-16 sm:py-24 border-t border-[#0A2210]/[0.07] snap-start scroll-mt-0"
    >
      {/* Subtle Ambient Botanical Glow Moving in Counter-Parallax */}
      <motion.div
        aria-hidden="true"
        style={prefersReducedMotion ? undefined : { y: ambientY }}
        className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[78vw] max-w-4xl h-[48vh] rounded-full blur-[90px] will-change-transform"
      >
        <div
          className="w-full h-full rounded-full"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(216, 255, 158, 0.32) 0%, rgba(27, 110, 58, 0.09) 55%, rgba(255, 255, 255, 0) 80%)',
          }}
        />
      </motion.div>

      <motion.div
        style={prefersReducedMotion ? undefined : { opacity: sectionOpacity }}
        className="relative z-10 w-full max-w-5xl mx-auto px-5 sm:px-8"
      >
        {/* Minimalist Editorial Header + Deck Swipe Controls */}
        <motion.div
          style={prefersReducedMotion ? undefined : { y: headerY }}
          className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4 mb-5 sm:mb-10 will-change-transform"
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
                Informasi{' '}
              </span>
              <span className="font-sans font-extrabold not-italic tracking-[-0.04em]">
                Paket &amp; Pricelist
              </span>
            </h2>
            <p className="font-sans text-xs sm:text-base text-[#0A200F]/55 mt-1.5 sm:mt-2 max-w-xl">
              Informasi lengkap mengenai jenis paket dan pricelist lengkap. Klik
              untuk melihat secara rinci.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 self-start sm:self-end shrink-0">
            <button
              type="button"
              onClick={() => setFullPricelistOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-full bg-[#D8FF9E] hover:bg-[#CBFC85] border border-[#1B6E3A]/15 text-[#06140A] text-[11px] sm:text-xs font-semibold shadow-[0_4px_14px_rgba(27,110,58,0.14)] transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>Pricelist Lengkap</span>
              <ArrowRight className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" aria-hidden="true" />
            </button>

            <span className="inline-flex items-center gap-1 text-[11px] sm:text-xs text-[#0A200F]/50 select-none">
              <span>Swipe</span>
              <ChevronRight className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#1B6E3A]" aria-hidden="true" />
            </span>

            <div className="inline-flex items-center gap-1 sm:gap-1.5">
              <button
                type="button"
                onClick={() => scrollDeck('left')}
                disabled={!scrollState.canLeft}
                aria-label="Geser daftar paket ke kiri"
                className="w-7 h-7 sm:w-8 sm:h-8 rounded-full border border-[#0A2210]/12 bg-white hover:bg-[#F5F8F5] disabled:opacity-35 text-[#06140A] flex items-center justify-center transition-colors cursor-pointer disabled:cursor-default"
              >
                <ChevronLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => scrollDeck('right')}
                disabled={!scrollState.canRight}
                aria-label="Geser daftar paket ke kanan"
                className="w-7 h-7 sm:w-8 sm:h-8 rounded-full border border-[#0A2210]/12 bg-white hover:bg-[#F5F8F5] disabled:opacity-35 text-[#06140A] flex items-center justify-center transition-colors cursor-pointer disabled:cursor-default"
              >
                <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </motion.div>

        {/* Horizontal Swipeable Minimalist Cards (Modulify Style + Green Gradient Hover) */}
        <motion.div
          style={prefersReducedMotion ? undefined : { y: deckY }}
          className="will-change-transform"
        >
          <div
            ref={trackRef}
            onScroll={updateScrollBounds}
            style={(() => {
              const leftStop = scrollState.canLeft
                ? 'rgba(0,0,0,0) 0px, rgba(0,0,0,0.22) 10px, rgba(0,0,0,0.58) 22px, rgba(0,0,0,0.86) 34px, rgba(0,0,0,1) 44px'
                : 'rgba(0,0,0,1) 0px';
              const rightStop = scrollState.canRight
                ? 'rgba(0,0,0,1) calc(100% - 44px), rgba(0,0,0,0.86) calc(100% - 34px), rgba(0,0,0,0.58) calc(100% - 22px), rgba(0,0,0,0.22) calc(100% - 10px), rgba(0,0,0,0) 100%'
                : 'rgba(0,0,0,1) 100%';
              if (!scrollState.canLeft && !scrollState.canRight) return undefined;
              const mask = `linear-gradient(to right, ${leftStop}, ${rightStop})`;
              return { maskImage: mask, WebkitMaskImage: mask };
            })()}
            className="flex flex-nowrap gap-3 sm:gap-5 overflow-x-auto snap-x snap-mandatory touch-pan-x [scrollbar-width:none] [&::-webkit-scrollbar]:hidden pt-2 sm:pt-3 pb-5 sm:pb-8 px-2 -mx-2 pr-6 sm:pr-10"
          >
            {packages.map((pkg) => (
              <motion.article
                key={pkg.id}
                role="button"
                tabIndex={0}
                aria-label={`Lihat rincian ${pkg.name}`}
                whileHover={prefersReducedMotion ? undefined : { y: -6 }}
                transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
                onClick={() => handleOpenPackage(pkg)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleOpenPackage(pkg);
                  }
                }}
                className="group relative w-[196px] sm:w-[260px] h-[256px] sm:h-[332px] shrink-0 snap-start rounded-[16px] sm:rounded-[18px] overflow-hidden bg-[#EFF3EF]/62 backdrop-blur-2xl backdrop-saturate-150 shadow-[0_14px_38px_-12px_rgba(11,56,28,0.12),inset_0_1px_1.5px_rgba(255,255,255,0.92)] hover:shadow-[0_24px_48px_-14px_rgba(13,87,44,0.24),inset_0_1px_1.5px_rgba(255,255,255,0.96)] p-3 sm:p-4 flex flex-col text-left cursor-pointer select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B6E3A]"
              >
                {/* Signature Corner-Bloom Green Gradient Reveal on Hover / Focus */}
                <div
                  aria-hidden="true"
                  style={{ background: HOVER_GREEN_CARD_GRADIENT }}
                  className="pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-500 ease-out"
                />

                {/* Full Uncropped Product Photo Seamlessly Blended into Card — Click to Zoom */}
                <div className="relative z-10 w-full h-[120px] sm:h-[172px] flex items-center justify-center shrink-0">
                  {!failedImages[pkg.id] ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setPhotoPreviewPkgId(pkg.id);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.stopPropagation();
                        }
                      }}
                      aria-label={`Perbesar foto sajian ${pkg.name}`}
                      className="relative flex items-center justify-center w-full h-full bg-transparent border-0 p-0 cursor-zoom-in focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B6E3A] rounded-[12px]"
                    >
                      <img
                        src={pkg.image}
                        alt={pkg.imageAlt}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        onError={() =>
                          setFailedImages((prev) => ({
                            ...prev,
                            [pkg.id]: true,
                          }))
                        }
                        className={`object-contain rounded-[10px] transition-transform duration-500 ease-out group-hover:scale-[1.04] ${
                          pkg.id === 'funhealthy'
                            ? 'h-[184px] sm:h-[264px] w-auto max-w-none max-h-none'
                            : 'max-w-full max-h-full w-auto h-auto'
                        }`}
                      />
                    </button>
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[#144D29]/60">
                      <span className="font-editorial italic text-xs sm:text-sm">
                        {pkg.name}
                      </span>
                    </div>
                  )}
                </div>

                {/* Uniformly Aligned Package Name, Tagline, and Price */}
                <div className="relative z-20 flex-1 flex flex-col pt-2.5 sm:pt-3.5 px-0.5 sm:px-1 pb-0.5 min-h-0">
                  <h3 className="font-sans text-[13px] sm:text-base font-semibold tracking-[-0.02em] leading-snug text-[#06140A] group-hover:text-white group-focus-visible:text-white transition-colors duration-300 truncate">
                    {pkg.name}
                  </h3>
                  <p className="font-sans text-[10.5px] sm:text-[13px] leading-[1.35] sm:leading-[1.4] text-[#0A200F]/65 group-hover:text-white/90 group-focus-visible:text-white/90 mt-0.5 sm:mt-1 line-clamp-2 transition-colors duration-300">
                    {pkg.tagline}
                  </p>
                  <div className="mt-auto pt-2 sm:pt-2.5 flex items-center justify-between gap-1.5 sm:gap-2 tabular-nums">
                    <div className="leading-tight min-w-0">
                      <span className="block font-sans text-[9px] sm:text-[10px] font-medium text-[#0A200F]/55 group-hover:text-white/80 group-focus-visible:text-white/80 transition-colors duration-300">
                        Mulai
                      </span>
                      <span className="block font-sans text-xs sm:text-sm font-bold tracking-[-0.01em] text-[#144D29] group-hover:text-[#D8FF9E] group-focus-visible:text-[#D8FF9E] transition-colors duration-300">
                        {formatRupiah(pkg.disposable.harian1)}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpenPackage(pkg);
                      }}
                      className="inline-flex items-center gap-0.5 sm:gap-1 px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-full bg-[#D8FF9E]/90 hover:bg-[#CBFC85] group-hover:bg-[#D8FF9E] border border-[#1B6E3A]/15 text-[#06140A] font-sans text-[9.5px] sm:text-[10.5px] font-semibold shadow-[0_2px_8px_rgba(6,20,10,0.08)] transition-colors duration-300 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <span>Pricelist Lengkap</span>
                      <ArrowRight
                        className="w-2.5 h-2.5 sm:w-3 sm:h-3 shrink-0"
                        aria-hidden="true"
                      />
                    </button>
                  </div>
                </div>
              </motion.article>
            ))}
          </div>
        </motion.div>
      </motion.div>

      {/* Opened Card Modal: Vibrant Organic Green Gradient Card (Right Card Reference) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {openedPackage && (
              <motion.div
                initial={prefersReducedMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                onClick={() => setOpenedPkgId(null)}
                role="dialog"
                aria-modal="true"
                aria-labelledby="opened-package-modal-title"
                className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#06140A]/25 backdrop-blur-md"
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
                  transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                  onClick={(e) => e.stopPropagation()}
                  style={{ background: GREEN_MESH_GRADIENT }}
                  className="relative w-full max-w-[840px] rounded-[20px] sm:rounded-[24px] text-white p-3.5 sm:p-5 shadow-[0_32px_80px_-14px_rgba(11,56,28,0.44)] overflow-hidden max-h-[92dvh] overflow-y-auto"
                >
                  {/* Compact Top Header */}
                  <div className="flex items-start justify-between gap-3 pb-3 border-b border-white/15">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                        <h3
                          id="opened-package-modal-title"
                          className="font-sans text-lg sm:text-xl font-bold tracking-[-0.02em] text-white leading-tight"
                        >
                          {openedPackage.name}
                        </h3>
                        <span className="font-sans text-xs text-white/80">
                          · {openedPackage.tagline}
                        </span>
                      </div>
                      <p className="font-sans text-[11px] sm:text-xs text-white/75 mt-1 leading-snug">
                        {openedPackage.summary}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => setPhotoPreviewPkgId(openedPackage.id)}
                        aria-label={`Lihat foto sajian ${openedPackage.name}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/14 hover:bg-white/24 border border-white/35 text-white text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <ImageIcon className="w-3 h-3" aria-hidden="true" />
                        <span>Foto</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setOpenedPkgId(null)}
                        aria-label="Tutup detail paket"
                        className="w-7 h-7 rounded-full bg-white/15 hover:bg-white/25 border border-white/35 text-white flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Two-Column Compact Body (Zero-Scroll on Desktop) */}
                  <div className="mt-3.5 grid grid-cols-1 md:grid-cols-12 gap-3.5 items-start">
                    {/* Left Column: Kemasan, Paket Durasi / Bandingkan, & Menu Add On */}
                    <div className="md:col-span-7 space-y-3">
                      {/* Packaging & Compare Mode Selector */}
                      <div>
                        <div
                          role="group"
                          aria-label="Pilih Jenis Kemasan atau Bandingkan"
                          className="inline-flex w-full p-0.5 rounded-full bg-black/20 border border-white/20"
                        >
                          {PACKAGING_OPTIONS.map((opt) => {
                            const isSelected = viewMode === opt.id;
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                aria-pressed={isSelected}
                                onClick={() => handleSwitchPackaging(opt.id)}
                                className={`flex-1 py-1 rounded-full text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                                  isSelected
                                    ? 'bg-white text-[#06140A] font-semibold shadow-xs'
                                    : 'text-white/80 hover:text-white'
                                }`}
                              >
                                {opt.label}
                              </button>
                            );
                          })}
                          <button
                            type="button"
                            aria-pressed={viewMode === 'compare'}
                            onClick={() => setViewMode('compare')}
                            className={`flex-1 py-1 rounded-full text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                              viewMode === 'compare'
                                ? 'bg-white text-[#06140A] font-semibold shadow-xs'
                                : 'text-white/80 hover:text-white'
                            }`}
                          >
                            Bandingkan
                          </button>
                        </div>
                        <p className="text-[10.5px] text-white/75 mt-1 text-center">
                          {viewMode === 'compare'
                            ? 'Klik harga pada tabel untuk langsung memilih kemasan & durasi.'
                            : activePackagingInfo.note}
                        </p>
                      </div>

                      {/* Tier Pricelist Selector OR Comparison Table */}
                      {viewMode === 'compare' ? (
                        <div className="rounded-xl border border-white/20 bg-black/15 overflow-hidden tabular-nums">
                          <table className="w-full text-left border-collapse">
                            <thead>
                              <tr className="border-b border-white/15 text-[10px] font-semibold text-white/75">
                                <th className="py-1.5 px-2.5">Durasi</th>
                                <th className="py-1.5 px-2">Box Reusable</th>
                                <th className="py-1.5 px-2">Disposable</th>
                                <th className="hidden sm:table-cell py-1.5 px-2.5 text-right">
                                  Selisih
                                </th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-white/12 text-[11px]">
                              {PRICELIST_TIERS.map((tier) => {
                                const reusablePrice =
                                  openedPackage.reusable[tier.id];
                                const disposablePrice =
                                  openedPackage.disposable[tier.id];
                                const hasReusable =
                                  tier.supportsReusable && reusablePrice > 0;
                                const diff = hasReusable
                                  ? disposablePrice - reusablePrice
                                  : null;
                                const isReusableSelected =
                                  packaging === 'reusable' &&
                                  selectedTier === tier.id;
                                const isDisposableSelected =
                                  packaging === 'disposable' &&
                                  selectedTier === tier.id;

                                return (
                                  <tr key={tier.id} className="align-middle">
                                    <td className="py-1.5 px-2.5">
                                      <span className="font-semibold text-white">
                                        {tier.label}
                                      </span>
                                    </td>
                                    <td className="py-1 px-1.5">
                                      {hasReusable ? (
                                        <button
                                          type="button"
                                          onClick={() =>
                                            handleSelectCompareOption(
                                              'reusable',
                                              tier.id
                                            )
                                          }
                                          className={`w-full text-left rounded-lg px-2 py-1 border transition-colors cursor-pointer flex items-center justify-between gap-1 ${
                                            isReusableSelected
                                              ? 'border-[#D8FF9E] bg-white/22'
                                              : 'border-white/12 bg-white/8 hover:bg-white/16'
                                          }`}
                                        >
                                          <span className="font-bold text-white">
                                            {formatRupiah(reusablePrice)}
                                          </span>
                                          {isReusableSelected && (
                                            <Check
                                              className="w-3 h-3 text-[#D8FF9E] shrink-0"
                                              aria-hidden="true"
                                            />
                                          )}
                                        </button>
                                      ) : (
                                        <span className="text-[10px] text-white/50 px-1.5">
                                          Disposable
                                        </span>
                                      )}
                                    </td>
                                    <td className="py-1 px-1.5">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleSelectCompareOption(
                                            'disposable',
                                            tier.id
                                          )
                                        }
                                        className={`w-full text-left rounded-lg px-2 py-1 border transition-colors cursor-pointer flex items-center justify-between gap-1 ${
                                          isDisposableSelected
                                            ? 'border-[#D8FF9E] bg-white/22'
                                            : 'border-white/12 bg-white/8 hover:bg-white/16'
                                        }`}
                                      >
                                        <span className="font-bold text-white">
                                          {formatRupiah(disposablePrice)}
                                        </span>
                                        {isDisposableSelected && (
                                          <Check
                                            className="w-3 h-3 text-[#D8FF9E] shrink-0"
                                            aria-hidden="true"
                                          />
                                        )}
                                      </button>
                                    </td>
                                    <td className="hidden sm:table-cell py-1.5 px-2.5 text-right text-[10px] text-[#D8FF9E] font-medium whitespace-nowrap">
                                      {diff !== null && diff > 0
                                        ? `+${formatRupiah(diff)}`
                                        : '—'}
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      ) : (
                        <div>
                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 tabular-nums">
                            {PRICELIST_TIERS.map((tier) => {
                              const price = openedPackage[packaging][tier.id];
                              const disabledForPackaging =
                                packaging === 'reusable' &&
                                !tier.supportsReusable;
                              const isActive = selectedTier === tier.id;
                              const perMeal =
                                price > 0
                                  ? Math.round(price / tier.mealCount)
                                  : 0;
                              return (
                                <button
                                  key={tier.id}
                                  type="button"
                                  disabled={disabledForPackaging || price <= 0}
                                  onClick={() => setSelectedTier(tier.id)}
                                  className={`rounded-xl px-2.5 py-2 text-left transition-all border ${
                                    disabledForPackaging || price <= 0
                                      ? 'border-white/10 bg-white/5 opacity-55 cursor-not-allowed'
                                      : isActive
                                        ? 'border-[#D8FF9E] bg-white/22 shadow-[0_6px_16px_rgba(6,20,10,0.16)] cursor-pointer'
                                        : 'border-white/18 bg-white/10 hover:bg-white/16 cursor-pointer'
                                  }`}
                                >
                                  <div className="flex items-center justify-between gap-1">
                                    <span className="text-[11px] font-semibold text-white/90">
                                      {tier.label}
                                    </span>
                                    <span className="text-[9.5px] text-white/60">
                                      {tier.mealCount}x
                                    </span>
                                  </div>
                                  <span className="block text-xs font-bold text-white mt-0.5">
                                    {disabledForPackaging || price <= 0
                                      ? 'Disposable'
                                      : formatRupiah(price)}
                                  </span>
                                  {!disabledForPackaging && price > 0 && (
                                    <span className="block text-[9.5px] text-[#D8FF9E]/90">
                                      {formatRupiah(perMeal)}/sesi
                                    </span>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                          {packaging === 'reusable' && (
                            <div className="mt-1.5 flex items-center justify-between gap-2 text-[10.5px] text-white/75 px-0.5">
                              <span>
                                Harian 1 &amp; 2 khusus kemasan Disposable.
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  setPackaging('disposable');
                                  setViewMode('disposable');
                                  setSelectedTier('harian1');
                                }}
                                className="font-semibold text-[#D8FF9E] hover:underline cursor-pointer shrink-0"
                              >
                                Lihat Disposable
                              </button>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Compact Menu Add On (Opsional) */}
                      <div className="rounded-xl border border-white/20 bg-white/10 overflow-hidden">
                        <div className="px-3 py-2 flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => setAddOnOpen((prev) => !prev)}
                            aria-expanded={addOnOpen}
                            className="flex items-center gap-2 text-left cursor-pointer min-w-0 flex-1"
                          >
                            <ShoppingBag
                              className="w-3.5 h-3.5 text-[#D8FF9E] shrink-0"
                              aria-hidden="true"
                            />
                            <span className="font-sans text-xs font-semibold text-white truncate">
                              Menu Add On (Opsional)
                            </span>
                            {selectedAddOnCount > 0 && (
                              <span className="px-1.5 py-0.5 rounded-full bg-[#D8FF9E] text-[#06140A] text-[10px] font-bold tabular-nums shrink-0">
                                {selectedAddOnCount} · +
                                {formatRupiah(addOnsTotal)}
                              </span>
                            )}
                          </button>

                          <div className="flex items-center gap-2 shrink-0">
                            {selectedAddOnCount > 0 && (
                              <button
                                type="button"
                                onClick={handleResetAddOns}
                                className="inline-flex items-center gap-1 text-[10.5px] font-medium text-[#D8FF9E] hover:underline cursor-pointer"
                              >
                                <RotateCcw
                                  className="w-2.5 h-2.5"
                                  aria-hidden="true"
                                />
                                <span>Reset</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setAddOnOpen((prev) => !prev)}
                              aria-label={
                                addOnOpen ? 'Tutup Add On' : 'Buka Add On'
                              }
                              className="inline-flex items-center gap-0.5 text-[10.5px] font-semibold text-white/80 hover:text-white cursor-pointer"
                            >
                              <span>{addOnOpen ? 'Tutup' : 'Pilih'}</span>
                              <ChevronDown
                                className={`w-3 h-3 transition-transform duration-200 ${
                                  addOnOpen ? 'rotate-180' : ''
                                }`}
                                aria-hidden="true"
                              />
                            </button>
                          </div>
                        </div>

                        {addOnOpen && (
                          <div className="px-2.5 pb-2.5 pt-1.5 border-t border-white/15">
                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 tabular-nums">
                              {addOnItems.map((item) => {
                                const qty = addOnQuantities[item.id] ?? 0;
                                const isAdded = qty > 0;
                                return (
                                  <div
                                    key={item.id}
                                    className={`rounded-lg px-2 py-1.5 border transition-colors flex items-center justify-between gap-1.5 ${
                                      isAdded
                                        ? 'border-[#D8FF9E] bg-white/20'
                                        : 'border-white/15 bg-black/15 hover:bg-black/22'
                                    }`}
                                  >
                                    <div className="min-w-0">
                                      <p className="text-[11px] font-semibold text-white truncate leading-tight">
                                        {item.name}
                                      </p>
                                      <p className="text-[10px] text-[#D8FF9E] font-medium leading-tight mt-0.5">
                                        +{formatRupiah(item.price)}
                                      </p>
                                    </div>

                                    {isAdded ? (
                                      <div className="inline-flex items-center gap-0.5 shrink-0 bg-black/25 rounded-full p-0.5 border border-white/20">
                                        <button
                                          type="button"
                                          onClick={() =>
                                            handleAddOnQtyChange(item.id, -1)
                                          }
                                          aria-label={`Kurangi ${item.name}`}
                                          className="w-5 h-5 rounded-full hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
                                        >
                                          <Minus className="w-2.5 h-2.5" />
                                        </button>
                                        <span className="min-w-[14px] text-center text-[10.5px] font-bold text-white">
                                          {qty}
                                        </span>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            handleAddOnQtyChange(item.id, 1)
                                          }
                                          aria-label={`Tambah ${item.name}`}
                                          className="w-5 h-5 rounded-full hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
                                        >
                                          <Plus className="w-2.5 h-2.5" />
                                        </button>
                                      </div>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleAddOnQtyChange(item.id, 1)
                                        }
                                        aria-label={`Tambah ${item.name}`}
                                        className="w-6 h-6 rounded-full bg-white/15 hover:bg-white/25 border border-white/25 text-white flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                                      >
                                        <Plus className="w-3 h-3" />
                                      </button>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Right Column: Rincian Pesanan + Jumlah Paket + CTA */}
                    <div className="md:col-span-5 flex flex-col gap-2.5">
                      <div className="rounded-2xl border border-white/20 bg-black/20 p-3.5 space-y-2.5 tabular-nums">
                        <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/15">
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-white/75">
                            Rincian Pesanan
                          </p>
                          <div className="inline-flex items-center gap-1 bg-white/12 rounded-full p-0.5 border border-white/20">
                            <button
                              type="button"
                              onClick={() =>
                                setPortions((prev) => Math.max(1, prev - 1))
                              }
                              disabled={portions <= 1}
                              aria-label="Kurangi jumlah paket"
                              className="w-6 h-6 rounded-full hover:bg-white/20 disabled:opacity-40 text-white flex items-center justify-center cursor-pointer disabled:cursor-default"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="min-w-[26px] text-center text-xs font-bold text-white">
                              {portions}x
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setPortions((prev) => Math.min(20, prev + 1))
                              }
                              disabled={portions >= 20}
                              aria-label="Tambah jumlah paket"
                              className="w-6 h-6 rounded-full hover:bg-white/20 disabled:opacity-40 text-white flex items-center justify-center cursor-pointer disabled:cursor-default"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                        </div>

                        <div className="space-y-1.5 text-xs">
                          <div className="flex items-start justify-between gap-2 text-white">
                            <div className="min-w-0">
                              <span className="font-semibold block leading-snug">
                                {openedPackage.name}
                              </span>
                              <span className="block text-[11px] text-white/75 leading-snug">
                                {activePackagingInfo.label} ·{' '}
                                {activeTierInfo.label} ({activeTierInfo.sublabel})
                              </span>
                              <span className="block text-[10.5px] text-[#D8FF9E]/90 mt-0.5">
                                {formatRupiah(activePerMealPrice)} / sesi
                                {portions > 1
                                  ? ` · ${portions} × ${formatRupiah(activeTierPrice)}`
                                  : ''}
                              </span>
                            </div>
                            <span className="font-bold shrink-0">
                              {formatRupiah(packageSubtotal)}
                            </span>
                          </div>

                          {selectedAddOns.length > 0 ? (
                            <div className="pt-1.5 border-t border-white/12 space-y-1">
                              <div className="max-h-[108px] overflow-y-auto space-y-1 pr-0.5">
                                {selectedAddOns.map((item) => (
                                  <div
                                    key={item.id}
                                    className="flex items-center justify-between gap-2 text-white/85 text-[11px]"
                                  >
                                    <span className="truncate">
                                      + {item.name} × {item.quantity}
                                    </span>
                                    <span className="shrink-0">
                                      {formatRupiah(item.price * item.quantity)}
                                    </span>
                                  </div>
                                ))}
                              </div>
                              <div className="flex items-center justify-between gap-2 text-[#D8FF9E] text-[11px] font-semibold pt-0.5">
                                <span>Subtotal Add On</span>
                                <span>+{formatRupiah(addOnsTotal)}</span>
                              </div>
                            </div>
                          ) : (
                            <div className="pt-1.5 border-t border-white/12 flex items-center justify-between gap-2 text-[11px] text-white/60">
                              <span>Add On</span>
                              {addOnOpen ? (
                                <span>Opsional (0)</span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setAddOnOpen(true)}
                                  className="font-medium text-[#D8FF9E] hover:underline cursor-pointer"
                                >
                                  + Pilih Add On
                                </button>
                              )}
                            </div>
                          )}

                          {selectedArea && (
                            <div className="flex items-center justify-between gap-2 text-white/75 text-[11px] pt-1 border-t border-white/12">
                              <span className="shrink-0">Area</span>
                              <span className="font-medium text-white truncate">
                                {selectedArea}
                              </span>
                            </div>
                          )}
                        </div>

                        <div className="border-t border-white/20 pt-2.5 flex items-baseline justify-between gap-2">
                          <div>
                            <span className="text-xs font-semibold text-white block">
                              Estimasi Total
                            </span>
                            <span className="text-[10px] text-white/65">
                              {portions} paket
                              {selectedAddOnCount > 0
                                ? ` + ${selectedAddOnCount} add on`
                                : ''}
                            </span>
                          </div>
                          <span className="text-base sm:text-lg font-extrabold text-[#D8FF9E]">
                            {formatRupiah(grandTotal)}
                          </span>
                        </div>
                      </div>

                      {/* Moved Shimmer Order CTA Button -> Routes directly to Form Order Section */}
                      <motion.button
                        type="button"
                        onClick={() => {
                          const selection = {
                            packageId: openedPackage.id,
                            packaging,
                            tierId: selectedTier,
                            portions,
                            addOnQuantities,
                          };
                          setOpenedPkgId(null);
                          if (onProceedToOrderForm) {
                            onProceedToOrderForm(selection);
                          } else {
                            document
                              .getElementById('order')
                              ?.scrollIntoView({
                                behavior: 'smooth',
                                block: 'start',
                              });
                          }
                        }}
                        onMouseEnter={() => setOrderHovered(true)}
                        onMouseLeave={() => setOrderHovered(false)}
                        onFocus={() => setOrderHovered(true)}
                        onBlur={() => setOrderHovered(false)}
                        whileHover={
                          prefersReducedMotion ? undefined : { scale: 1.02 }
                        }
                        whileTap={
                          prefersReducedMotion ? undefined : { scale: 0.98 }
                        }
                        transition={{
                          type: 'spring',
                          stiffness: 420,
                          damping: 24,
                        }}
                        className="relative overflow-hidden w-full rounded-full bg-[#D8FF9E] hover:bg-[#CBFC85] border border-[#1B6E3A]/20 text-[#06140A] px-5 py-2.5 flex items-center justify-center gap-2 shadow-[0_14px_32px_rgba(6,20,10,0.28)] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white tabular-nums"
                      >
                        {!prefersReducedMotion && (
                          <motion.span
                            aria-hidden="true"
                            initial={false}
                            animate={
                              orderHovered
                                ? { x: ['-120%', '140%'], opacity: [0, 0.75, 0] }
                                : { x: '-120%', opacity: 0 }
                            }
                            transition={{ duration: 0.6, ease: 'easeOut' }}
                            className="pointer-events-none absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/80 to-transparent skew-x-[-20deg]"
                          />
                        )}
                        <span className="relative z-10 text-xs sm:text-[13px] font-bold">
                          Pesan {openedPackage.name} · {formatRupiah(grandTotal)}
                        </span>
                        <ArrowRight
                          className="w-3.5 h-3.5 relative z-10 shrink-0"
                          aria-hidden="true"
                        />
                      </motion.button>
                    </div>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}

      {/* Full-Photo Lightbox Modal When Round Product Photo is Clicked */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {photoPreviewPackage && (
              <motion.div
                initial={prefersReducedMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                onClick={() => setPhotoPreviewPkgId(null)}
                role="dialog"
                aria-modal="true"
                aria-labelledby="full-photo-modal-title"
                className="fixed inset-0 z-[60] flex items-center justify-center p-4 sm:p-6 bg-[#06140A]/65 backdrop-blur-md"
              >
                <motion.div
                  initial={
                    prefersReducedMotion
                      ? false
                      : { opacity: 0, scale: 0.96, y: 10 }
                  }
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={
                    prefersReducedMotion
                      ? undefined
                      : { opacity: 0, scale: 0.97, y: 6 }
                  }
                  transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                  onClick={(e) => e.stopPropagation()}
                  className="relative w-full max-w-2xl rounded-[26px] bg-white/95 backdrop-blur-xl border border-white shadow-[0_32px_90px_rgba(6,20,10,0.4)] p-4 sm:p-5 overflow-hidden"
                >
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="min-w-0">
                      <h3
                        id="full-photo-modal-title"
                        className="font-sans text-base sm:text-lg font-bold tracking-[-0.02em] text-[#06140A] truncate"
                      >
                        {photoPreviewPackage.name}
                      </h3>
                      <p className="font-sans text-xs text-[#0A200F]/60 truncate">
                        {photoPreviewPackage.tagline}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPhotoPreviewPkgId(null)}
                      aria-label="Tutup foto penuh"
                      className="w-8 h-8 rounded-full bg-[#F2F6F3] hover:bg-[#D8FF9E] text-[#06140A] flex items-center justify-center shrink-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B6E3A]"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="rounded-[18px] overflow-hidden bg-gradient-to-b from-[#F5F8F5] to-[#EAF1EB] border border-[#0A2210]/[0.06] flex items-center justify-center p-3 sm:p-4 max-h-[70dvh]">
                    {!failedImages[photoPreviewPackage.id] ? (
                      <img
                        src={photoPreviewPackage.image}
                        alt={photoPreviewPackage.imageAlt}
                        referrerPolicy="no-referrer"
                        className="w-full max-h-[64dvh] object-contain"
                      />
                    ) : (
                      <div className="py-20 flex flex-col items-center justify-center text-[#144D29]/60 gap-2">
                        <Utensils className="w-8 h-8" aria-hidden="true" />
                        <span className="text-xs">Foto tidak tersedia</span>
                      </div>
                    )}
                  </div>

                  <div className="mt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <p className="font-sans text-xs text-[#0A200F]/70 leading-relaxed">
                      {photoPreviewPackage.summary}
                    </p>
                    {!openedPackage && (
                      <button
                        type="button"
                        onClick={() => {
                          const target = photoPreviewPackage;
                          setPhotoPreviewPkgId(null);
                          handleOpenPackage(target);
                        }}
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-[#0E5C32] hover:bg-[#144D29] text-white text-xs font-semibold shrink-0 transition-colors cursor-pointer"
                      >
                        <span>Lihat Pricelist</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
      {/* All-Packages Full Pricelist Matrix Modal */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {fullPricelistOpen && (
              <motion.div
                initial={prefersReducedMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                onClick={() => setFullPricelistOpen(false)}
                role="dialog"
                aria-modal="true"
                aria-labelledby="full-pricelist-modal-title"
                className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#06140A]/35 backdrop-blur-md"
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
                  transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                  onClick={(e) => e.stopPropagation()}
                  className="relative w-full max-w-4xl rounded-[24px] bg-white/95 backdrop-blur-2xl border border-white shadow-[0_32px_80px_-14px_rgba(6,20,10,0.38)] overflow-hidden max-h-[90dvh] flex flex-col"
                >
                  <div className="bg-[#06140A] text-white px-5 sm:px-7 py-4 flex flex-wrap items-center justify-between gap-3 shrink-0">
                    <div>
                      <h3
                        id="full-pricelist-modal-title"
                        className="font-sans text-base sm:text-lg font-bold tracking-[-0.02em]"
                      >
                        Pricelist Lengkap Daily Catering Jogja
                      </h3>
                      <p className="text-[11px] sm:text-xs text-white/70 mt-0.5">
                        Klik nama paket mana saja untuk melihat rincian &amp;
                        menghitung Add On.
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <div
                        role="group"
                        aria-label="Filter kemasan pricelist"
                        className="inline-flex p-0.5 rounded-full bg-white/10 border border-white/15"
                      >
                        {PACKAGING_OPTIONS.map((opt) => {
                          const active = fullPricelistMode === opt.id;
                          return (
                            <button
                              key={`full-mode-${opt.id}`}
                              type="button"
                              onClick={() => setFullPricelistMode(opt.id)}
                              className={`px-3 py-1 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
                                active
                                  ? 'bg-[#D8FF9E] text-[#06140A]'
                                  : 'text-white/80 hover:text-white'
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>

                      <button
                        type="button"
                        onClick={() => setFullPricelistOpen(false)}
                        aria-label="Tutup pricelist lengkap"
                        className="w-8 h-8 rounded-full bg-white/12 hover:bg-white/22 text-white flex items-center justify-center cursor-pointer transition-colors"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="p-4 sm:p-6 overflow-auto">
                    <div className="rounded-2xl border border-[#0A2210]/10 overflow-x-auto tabular-nums">
                      <table className="w-full text-left border-collapse min-w-[640px]">
                        <thead>
                          <tr className="border-b border-[#0A2210]/10 bg-[#EFF3EF]/70 text-[11px] font-bold text-[#06140A]">
                            <th className="py-3 px-4">Paket</th>
                            {PRICELIST_TIERS.map((tier) => (
                              <th key={`th-${tier.id}`} className="py-3 px-3">
                                <span className="block">{tier.label}</span>
                                <span className="block text-[10px] font-normal text-[#0A200F]/55">
                                  {tier.sublabel}
                                </span>
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#0A2210]/8 text-xs">
                          {packages.map((pkg) => (
                            <tr
                              key={`row-${pkg.id}`}
                              onClick={() => {
                                setFullPricelistOpen(false);
                                handleOpenPackage(pkg);
                                setPackaging(fullPricelistMode);
                                setViewMode(fullPricelistMode);
                              }}
                              className="hover:bg-[#EFF6F0]/80 transition-colors cursor-pointer"
                            >
                              <td className="py-3 px-4">
                                <span className="font-bold text-[#06140A] block">
                                  {pkg.name}
                                </span>
                                <span className="text-[11px] text-[#0A200F]/55">
                                  {pkg.tagline}
                                </span>
                              </td>
                              {PRICELIST_TIERS.map((tier) => {
                                const disabledForReusable =
                                  fullPricelistMode === 'reusable' &&
                                  !tier.supportsReusable;
                                const price = pkg[fullPricelistMode][tier.id];
                                return (
                                  <td
                                    key={`cell-${pkg.id}-${tier.id}`}
                                    className="py-3 px-3 font-semibold text-[#144D29] whitespace-nowrap"
                                  >
                                    {disabledForReusable || price <= 0 ? (
                                      <span className="text-[11px] font-normal text-[#0A200F]/40">
                                        —
                                      </span>
                                    ) : (
                                      formatRupiah(price)
                                    )}
                                  </td>
                                );
                              })}
                            </tr>
                          ))}
                        </tbody>
                      </table>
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

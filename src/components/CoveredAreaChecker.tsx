import {
  AnimatePresence,
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from 'motion/react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  GraduationCap,
  Loader2,
  Map as MapIcon,
  MapPin,
  Search,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useCateringData } from '../context/CateringDataContext';
import { COVERED_AREAS, CoveredAreaItem } from '../data/cateringData';
import { useCoveragePlacesSearch } from '../hooks/useCoveragePlacesSearch';
import {
  LatLngPoint,
  isPointInCoveragePolygon,
  parseLocationInput,
} from '../utils/coverageBoundary';
import CoverageMapModal, { CheckedMapLocation } from './CoverageMapModal';

interface CoveredAreaCheckerProps {
  selectedArea: string | null;
  onSelectArea: (areaName: string | null) => void;
  onProceedToOrder: () => void;
  hasMapsApiKey: boolean;
}

type SearchStatusState =
  | { type: 'covered'; label: string; point?: LatLngPoint; detail?: string }
  | { type: 'outside'; label: string; point?: LatLngPoint; detail?: string }
  | { type: 'info'; message: string };

const ROTATING_PLACEHOLDERS = [
  'Cari daerah, misal: Seturan, Condongcatur, Jakal...',
  'Cari area kampus: UGM, UNY, UII, UMY, UPN...',
  'Atau tempel link Google Maps titik pengantaran...',
];

const QUICK_POPULAR_NAMES = [
  'Area Jakal',
  'Condongcatur',
  'Seturan',
  'Jl Palagan',
  'UGM',
  'UNY',
  'UMY',
  'Dalam Ringroad',
];

export default function CoveredAreaChecker({
  selectedArea,
  onSelectArea,
  onProceedToOrder,
  hasMapsApiKey,
}: CoveredAreaCheckerProps) {
  const prefersReducedMotion = useReducedMotion();
  const [query, setQuery] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [searchHovered, setSearchHovered] = useState(false);
  const [cardHovered, setCardHovered] = useState(false);
  const [submitHovered, setSubmitHovered] = useState(false);
  const [placeholderIdx, setPlaceholderIdx] = useState(0);
  const { coveragePolygon: polygonPoints, coverageSyncedLive: syncedLive } =
    useCateringData();
  const [searchStatus, setSearchStatus] = useState<SearchStatusState | null>(null);
  const [mapModalOpen, setMapModalOpen] = useState(false);
  const [activeMapPoint, setActiveMapPoint] =
    useState<CheckedMapLocation | null>(null);

  const searchWrapperRef = useRef<HTMLDivElement>(null);

  // Motion-tracked coordinates for cursor & typing-reactive emerald gradient inside glass form
  const formGradX = useMotionValue(22);
  const formGradY = useMotionValue(50);
  const smoothFormX = useSpring(formGradX, { stiffness: 190, damping: 24 });
  const smoothFormY = useSpring(formGradY, { stiffness: 190, damping: 24 });
  const formInnerGradient = useMotionTemplate`radial-gradient(280px circle at ${smoothFormX}% ${smoothFormY}%, rgba(27, 110, 58, 0.36) 0%, rgba(52, 148, 88, 0.2) 44%, rgba(216, 255, 158, 0.14) 72%, rgba(255, 255, 255, 0) 90%)`;
  const formAuraGradient = useMotionTemplate`radial-gradient(340px circle at ${smoothFormX}% ${smoothFormY}%, rgba(27, 110, 58, 0.24) 0%, rgba(164, 232, 86, 0.22) 48%, rgba(255, 255, 255, 0) 82%)`;

  // Motion-tracked coordinates for cursor & typing-reactive emerald gradient inside dropdown card
  const cardGradX = useMotionValue(28);
  const cardGradY = useMotionValue(26);
  const smoothCardX = useSpring(cardGradX, { stiffness: 180, damping: 25 });
  const smoothCardY = useSpring(cardGradY, { stiffness: 180, damping: 25 });
  const cardInnerGradient = useMotionTemplate`radial-gradient(340px circle at ${smoothCardX}% ${smoothCardY}%, rgba(27, 110, 58, 0.28) 0%, rgba(56, 154, 92, 0.15) 45%, rgba(216, 255, 158, 0.12) 72%, rgba(255, 255, 255, 0) 90%)`;

  const {
    suggestions: googleSuggestions,
    isLoadingSuggestions,
    isResolvingPlace,
    resolveSuggestion,
    searchPlaceByText,
    resetSession,
  } = useCoveragePlacesSearch(query, dropdownOpen && hasMapsApiKey);

  useEffect(() => {
    if (prefersReducedMotion || query.trim().length > 0 || isFocused) return;
    const interval = window.setInterval(() => {
      setPlaceholderIdx((prev) => (prev + 1) % ROTATING_PLACEHOLDERS.length);
    }, 3200);
    return () => window.clearInterval(interval);
  }, [prefersReducedMotion, query, isFocused]);

  // Glide emerald glass gradient horizontally across the bar & card as user types
  useEffect(() => {
    if (prefersReducedMotion) return;
    if (isFocused || query.length > 0) {
      const targetX = Math.min(80, 18 + query.length * 3.1);
      formGradX.set(targetX);
      formGradY.set(50);
      cardGradX.set(Math.min(78, 22 + query.length * 2.5));
      cardGradY.set(22);
    } else if (!searchHovered) {
      formGradX.set(22);
      formGradY.set(50);
    }
  }, [
    query,
    isFocused,
    searchHovered,
    prefersReducedMotion,
    formGradX,
    formGradY,
    cardGradX,
    cardGradY,
  ]);

  const handleFormPointerMove = (e: React.MouseEvent<HTMLFormElement>) => {
    if (prefersReducedMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const xPct = ((e.clientX - rect.left) / rect.width) * 100;
    const yPct = ((e.clientY - rect.top) / rect.height) * 100;
    formGradX.set(Math.max(8, Math.min(92, xPct)));
    formGradY.set(Math.max(12, Math.min(88, yPct)));
  };

  const handleCardPointerMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (prefersReducedMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const xPct = ((e.clientX - rect.left) / rect.width) * 100;
    const yPct = ((e.clientY - rect.top) / rect.height) * 100;
    cardGradX.set(Math.max(6, Math.min(94, xPct)));
    cardGradY.set(Math.max(6, Math.min(94, yPct)));
  };

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (
        searchWrapperRef.current &&
        !searchWrapperRef.current.contains(e.target as Node)
      ) {
        setDropdownOpen(false);
        setIsFocused(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDropdownOpen(false);
        setIsFocused(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const quickAreas = useMemo(
    () =>
      QUICK_POPULAR_NAMES.map((name) =>
        COVERED_AREAS.find((item) => item.name === name)
      ).filter((item): item is CoveredAreaItem => Boolean(item)),
    []
  );

  const localSuggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return COVERED_AREAS.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.aliases.some((alias) => alias.toLowerCase().includes(q))
    ).slice(0, 5);
  }, [query]);

  const handlePickLocalArea = (item: CoveredAreaItem) => {
    setQuery(item.name);
    setDropdownOpen(false);
    setIsFocused(false);
    setActiveMapPoint(null);
    onSelectArea(item.name);
    setSearchStatus({
      type: 'covered',
      label: item.name,
      detail: 'Masuk daftar area utama gratis ongkir.',
    });
  };

  const applyCoordinateResult = (
    label: string,
    point: LatLngPoint,
    address?: string
  ) => {
    const covered = isPointInCoveragePolygon(point, polygonPoints);
    const checked: CheckedMapLocation = {
      label,
      address,
      point,
      covered,
    };
    setActiveMapPoint(checked);
    onSelectArea(label);

    if (covered) {
      setSearchStatus({
        type: 'covered',
        label,
        point,
        detail: 'Berada di dalam batas area Google Maps (gratis ongkir).',
      });
    } else {
      setSearchStatus({
        type: 'outside',
        label,
        point,
        detail:
          'Titik berada di luar garis batas merah. Konsultasikan ke Minday untuk cek ongkir lokasi ini.',
      });
    }
  };

  const handlePickGoogleSuggestion = async (
    suggestion: google.maps.places.AutocompleteSuggestion
  ) => {
    setDropdownOpen(false);
    setIsFocused(false);
    const resolved = await resolveSuggestion(suggestion);
    if (!resolved) {
      setSearchStatus({
        type: 'info',
        message: 'Gagal memuat detail lokasi. Silakan coba cek titik lewat peta.',
      });
      return;
    }

    setQuery(resolved.label);
    applyCoordinateResult(resolved.label, resolved.point, resolved.address);
  };

  const handleSubmitSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = query.trim();
    if (!cleaned) {
      setDropdownOpen(true);
      setIsFocused(true);
      return;
    }
    setDropdownOpen(false);
    setIsFocused(false);

    const parsed = parseLocationInput(cleaned);
    if (parsed.kind === 'coords') {
      applyCoordinateResult(parsed.label, parsed.point);
      return;
    }

    if (parsed.kind === 'short_link') {
      setSearchStatus({
        type: 'info',
        message:
          'Link pendek maps.app.goo.gl tidak memuat koordinat. Buka link dulu lalu salin URL lengkap, atau klik titik di peta.',
      });
      return;
    }

    const searchTerm =
      parsed.kind === 'place_query' ? parsed.query : parsed.query;
    const normalized = searchTerm.toLowerCase();
    const exactOrAlias = COVERED_AREAS.find(
      (item) =>
        item.name.toLowerCase() === normalized ||
        item.name.toLowerCase().includes(normalized) ||
        normalized.includes(item.name.toLowerCase()) ||
        item.aliases.some(
          (alias) =>
            alias.toLowerCase() === normalized ||
            alias.toLowerCase().includes(normalized) ||
            normalized.includes(alias.toLowerCase())
        )
    );

    if (exactOrAlias) {
      handlePickLocalArea(exactOrAlias);
      return;
    }

    if (hasMapsApiKey) {
      const resolved = await searchPlaceByText(searchTerm);
      resetSession();
      if (resolved) {
        setQuery(resolved.label);
        applyCoordinateResult(resolved.label, resolved.point, resolved.address);
        return;
      }
    }

    onSelectArea(null);
    setActiveMapPoint(null);
    setSearchStatus({
      type: 'outside',
      label: searchTerm,
      detail: 'Belum ditemukan kecocokan otomatis. Cek titik lokasi Dailycious lewat peta batas area.',
    });
  };

  const handleConfirmFromMapModal = (
    loc: CheckedMapLocation,
    proceedToOrder: boolean
  ) => {
    setActiveMapPoint(loc);
    setQuery(loc.label);
    onSelectArea(loc.label);
    setSearchStatus(
      loc.covered
        ? {
            type: 'covered',
            label: loc.label,
            point: loc.point,
            detail:
              'Terkonfirmasi masuk dalam batas area Google Maps (gratis ongkir).',
          }
        : {
            type: 'outside',
            label: loc.label,
            point: loc.point,
            detail:
              'Di luar garis batas merah. Konsultasikan ke Minday untuk cek ongkir lokasi ini.',
          }
    );
    setMapModalOpen(false);
    if (proceedToOrder) {
      onProceedToOrder();
    }
  };

  const handleClear = () => {
    setQuery('');
    setSearchStatus(null);
    setActiveMapPoint(null);
    onSelectArea(null);
    resetSession();
  };

  const hasTypedQuery = query.trim().length > 0;
  const showQuickPicker = dropdownOpen && !hasTypedQuery;
  const showSearchResults =
    dropdownOpen &&
    hasTypedQuery &&
    (localSuggestions.length > 0 ||
      googleSuggestions.length > 0 ||
      isLoadingSuggestions);

  return (
    <>
      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 0.75, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-20 w-full max-w-2xl mx-auto px-0 sm:px-4"
      >
        {/* Blurry Frosted Glass Search Bar + Cursor/Typing-Reactive Green Gradient */}
        <div ref={searchWrapperRef} className="relative w-full">
          {/* Outer Diffused Emerald Aura Following Cursor / Typing Position */}
          {!prefersReducedMotion && (
            <motion.div
              aria-hidden="true"
              initial={false}
              animate={
                searchHovered || isFocused || dropdownOpen
                  ? { opacity: 1, scale: 1.02 }
                  : { opacity: 0.45, scale: 0.99 }
              }
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              className="pointer-events-none absolute -inset-3 rounded-full blur-2xl -z-10"
              style={{
                background: formAuraGradient,
              }}
            />
          )}

          <motion.form
            onSubmit={handleSubmitSearch}
            onMouseEnter={() => setSearchHovered(true)}
            onMouseLeave={() => {
              setSearchHovered(false);
              if (!isFocused && query.length === 0) {
                formGradX.set(22);
                formGradY.set(50);
              }
            }}
            onMouseMove={handleFormPointerMove}
            onTouchStart={() => setSearchHovered(true)}
            whileHover={
              prefersReducedMotion
                ? undefined
                : { scale: 1.014, y: -2 }
            }
            transition={{ type: 'spring', stiffness: 320, damping: 24 }}
            className={`group relative overflow-hidden flex items-center gap-1 sm:gap-2 rounded-full p-1 sm:p-2 transition-colors duration-300 backdrop-blur-2xl backdrop-saturate-150 ${
              isFocused || dropdownOpen
                ? 'bg-[#EAEFEA]/78 border border-white/90 shadow-[0_20px_50px_-12px_rgba(11,56,28,0.22),inset_0_1px_1.5px_rgba(255,255,255,0.98)] ring-4 ring-[#1B6E3A]/12'
                : 'bg-[#ECEFED]/68 hover:bg-[#EAEFEA]/80 border border-white/85 hover:border-[#1B6E3A]/28 shadow-[0_14px_38px_-10px_rgba(11,56,28,0.14),inset_0_1px_1.5px_rgba(255,255,255,0.95)] ring-1 ring-[#1B6E3A]/10'
            }`}
          >
            {/* Dynamic Diffused Emerald Gradient Mesh Following Cursor & Typing inside Blurry Glass */}
            <motion.div
              aria-hidden="true"
              initial={false}
              animate={{
                opacity:
                  searchHovered || isFocused || hasTypedQuery ? 0.95 : 0.65,
              }}
              transition={{ duration: 0.3 }}
              className="pointer-events-none absolute inset-0 blur-xl"
              style={{
                background: prefersReducedMotion
                  ? 'radial-gradient(280px circle at 22% 50%, rgba(27, 110, 58, 0.28) 0%, rgba(216, 255, 158, 0.14) 68%, rgba(255, 255, 255, 0) 90%)'
                  : formInnerGradient,
              }}
            />

            {/* Specular Diagonal Glass Light Sweep */}
            {!prefersReducedMotion && (
              <motion.span
                aria-hidden="true"
                initial={false}
                animate={
                  searchHovered || isFocused
                    ? { x: ['-120%', '160%'], opacity: [0, 0.72, 0] }
                    : { x: '-120%', opacity: 0 }
                }
                transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
                className="pointer-events-none absolute inset-y-0 w-2/5 bg-gradient-to-r from-transparent via-white/80 to-transparent skew-x-[-22deg]"
              />
            )}

            {/* Leading Interactive Glass Icon Pill */}
            <motion.div
              animate={
                prefersReducedMotion
                  ? undefined
                  : searchHovered || isFocused
                    ? { scale: 1.07, rotate: -6 }
                    : { scale: 1, rotate: 0 }
              }
              transition={{ type: 'spring', stiffness: 380, damping: 22 }}
              className={`relative z-10 w-8 h-8 sm:w-10 sm:h-10 rounded-full flex items-center justify-center shrink-0 backdrop-blur-md transition-colors duration-300 ${
                isFocused || hasTypedQuery
                  ? 'bg-[#D8FF9E]/90 text-[#144727] border border-white/75 shadow-[0_2px_12px_rgba(27,110,58,0.18)]'
                  : 'bg-white/70 border border-white/85 text-[#1B6E3A] group-hover:bg-white/85'
              }`}
            >
              <Search className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[2.1]" aria-hidden="true" />
            </motion.div>

            {/* Input + Animated Placeholder Overlay */}
            <div className="relative flex-1 min-w-0 flex items-center z-10">
              <input
                type="text"
                value={query}
                onFocus={() => {
                  setIsFocused(true);
                  setDropdownOpen(true);
                }}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setDropdownOpen(true);
                  if (!e.target.value.trim()) {
                    setSearchStatus(null);
                    setActiveMapPoint(null);
                    onSelectArea(null);
                  }
                }}
                aria-label="Cari daerah, kampus, alamat kos, atau tempel link Google Maps"
                className="w-full bg-transparent pl-1 sm:pl-1.5 pr-7 sm:pr-8 py-1.5 sm:py-2 text-xs sm:text-[15px] font-medium text-[#06140A] caret-[#1B6E3A] focus:outline-none min-w-0 relative z-10"
              />

              {/* Animated Rotating Placeholder when empty */}
              {!hasTypedQuery && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-1 sm:left-1.5 right-2 sm:right-4 flex items-center overflow-hidden"
                >
                  <AnimatePresence mode="wait">
                    <motion.span
                      key={placeholderIdx}
                      initial={
                        prefersReducedMotion ? false : { opacity: 0, y: 6 }
                      }
                      animate={{ opacity: 1, y: 0 }}
                      exit={
                        prefersReducedMotion ? undefined : { opacity: 0, y: -6 }
                      }
                      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                      className="text-xs sm:text-[15px] text-[#0A200F]/55 truncate block w-full"
                    >
                      {ROTATING_PLACEHOLDERS[placeholderIdx]}
                    </motion.span>
                  </AnimatePresence>
                </div>
              )}

              {hasTypedQuery && (
                <button
                  type="button"
                  onClick={handleClear}
                  aria-label="Hapus pencarian area"
                  className="absolute right-0.5 sm:right-1 z-20 w-6 h-6 sm:w-7 sm:h-7 rounded-full hover:bg-white/60 text-[#0A200F]/55 hover:text-[#06140A] flex items-center justify-center cursor-pointer transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Inline Quick Map Button (Frosted Mini Pill — icon on mobile, icon + label on desktop) */}
            <motion.button
              type="button"
              onClick={() => setMapModalOpen(true)}
              whileHover={prefersReducedMotion ? undefined : { scale: 1.04 }}
              whileTap={prefersReducedMotion ? undefined : { scale: 0.96 }}
              title="Pilih titik langsung di Google Maps"
              aria-label="Pilih titik di peta Google Maps"
              className="relative z-10 inline-flex items-center justify-center gap-1.5 px-2 sm:px-3 py-1.5 sm:py-2 rounded-full text-[11px] sm:text-xs font-medium text-[#144D29] bg-white/65 hover:bg-white/90 border border-white/85 hover:border-[#1B6E3A]/30 backdrop-blur-md transition-all cursor-pointer whitespace-nowrap shrink-0"
            >
              <MapIcon className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Maps</span>
            </motion.button>

            {/* Primary Signature Lime Pill Submit Button */}
            <motion.button
              type="submit"
              onMouseEnter={() => setSubmitHovered(true)}
              onMouseLeave={() => setSubmitHovered(false)}
              whileHover={prefersReducedMotion ? undefined : { scale: 1.03 }}
              whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
              transition={{ type: 'spring', stiffness: 420, damping: 24 }}
              disabled={isResolvingPlace}
              className="relative z-10 overflow-hidden inline-flex items-center justify-center gap-1 sm:gap-1.5 px-3 sm:px-5 py-1.5 sm:py-2.5 rounded-full bg-[#D8FF9E]/90 hover:bg-[#CBFC85] border border-white/80 text-[#1F3F09] text-[11px] sm:text-sm font-semibold shadow-[0_4px_14px_rgba(27,110,58,0.16)] backdrop-blur-md transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B6E3A]"
            >
              {!prefersReducedMotion && (
                <motion.span
                  aria-hidden="true"
                  initial={false}
                  animate={
                    submitHovered
                      ? { x: ['-120%', '140%'], opacity: [0, 0.7, 0] }
                      : { x: '-120%', opacity: 0 }
                  }
                  transition={{ duration: 0.6, ease: 'easeOut' }}
                  className="pointer-events-none absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/80 to-transparent skew-x-[-20deg]"
                />
              )}

              {isResolvingPlace ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin relative z-10" />
              ) : null}
              <span className="relative z-10">Cek Area</span>
            </motion.button>
          </motion.form>

          {/* Interactive Blurry Glass Dropdown Card with Cursor-Following Emerald Gradient */}
          <AnimatePresence>
            {(showQuickPicker || showSearchResults) && (
              <motion.div
                onMouseEnter={() => setCardHovered(true)}
                onMouseLeave={() => setCardHovered(false)}
                onMouseMove={handleCardPointerMove}
                initial={
                  prefersReducedMotion
                    ? { opacity: 1 }
                    : { opacity: 0, y: -8, scale: 0.98 }
                }
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={
                  prefersReducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, y: -6, scale: 0.98 }
                }
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                className="absolute left-0 right-0 mt-2.5 sm:mt-3 rounded-[20px] sm:rounded-[28px] bg-[#ECEFED]/75 backdrop-blur-2xl backdrop-saturate-150 border border-white/90 ring-1 ring-[#1B6E3A]/12 shadow-[0_28px_64px_-14px_rgba(11,56,28,0.24),inset_0_1px_1.5px_rgba(255,255,255,0.98)] p-2.5 sm:p-3.5 z-30 text-left overflow-hidden"
              >
                {/* Diffused Green Glass Gradient Following Cursor or Typing Position */}
                <motion.div
                  aria-hidden="true"
                  initial={false}
                  animate={{
                    opacity: cardHovered || hasTypedQuery ? 0.95 : 0.65,
                  }}
                  transition={{ duration: 0.3 }}
                  className="pointer-events-none absolute inset-0 blur-xl"
                  style={{
                    background: prefersReducedMotion
                      ? 'radial-gradient(320px circle at 26% 24%, rgba(27, 110, 58, 0.22) 0%, rgba(216, 255, 158, 0.12) 70%, rgba(255, 255, 255, 0) 90%)'
                      : cardInnerGradient,
                  }}
                />

                <div className="relative z-10">
                  {showQuickPicker ? (
                    <div>
                      <div className="flex items-center justify-between px-2 pb-2.5 mb-2.5 border-b border-[#0A2210]/[0.08]">
                        <span className="text-[11px] font-semibold text-[#144D29]">
                          Area &amp; Kampus Populer
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setDropdownOpen(false);
                            setMapModalOpen(true);
                          }}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#06140A]/75 hover:text-[#1B6E3A] transition-colors cursor-pointer"
                        >
                          <MapIcon className="w-3 h-3 text-[#1B6E3A]" />
                          <span>Buka Maps</span>
                        </button>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                        {quickAreas.map((item) => {
                          const isSelected = selectedArea === item.name;
                          return (
                            <button
                              key={item.name}
                              type="button"
                              onClick={() => handlePickLocalArea(item)}
                              className={`flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl sm:rounded-2xl text-[11px] sm:text-xs font-medium backdrop-blur-md transition-all cursor-pointer text-left ${
                                isSelected
                                  ? 'bg-[#D8FF9E]/90 text-[#1F3F09] font-semibold border border-white/80 shadow-xs'
                                  : 'bg-white/55 hover:bg-white/85 border border-white/75 hover:border-[#1B6E3A]/30 text-[#06140A]'
                              }`}
                            >
                              {item.kind === 'campus' ? (
                                <GraduationCap className="w-3.5 h-3.5 text-[#1B6E3A] shrink-0" />
                              ) : (
                                <MapPin className="w-3.5 h-3.5 text-[#1B6E3A] shrink-0" />
                              )}
                              <span className="truncate">{item.name}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <div className="max-h-72 overflow-y-auto space-y-1">
                      {localSuggestions.map((item) => (
                        <button
                          key={item.name}
                          type="button"
                          onClick={() => handlePickLocalArea(item)}
                          className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-2xl bg-white/40 hover:bg-white/80 border border-transparent hover:border-white/85 backdrop-blur-sm transition-all text-left cursor-pointer"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="w-7 h-7 rounded-full bg-white/80 border border-white/90 flex items-center justify-center shrink-0">
                              {item.kind === 'campus' ? (
                                <GraduationCap className="w-3.5 h-3.5 text-[#1B6E3A]" />
                              ) : (
                                <MapPin className="w-3.5 h-3.5 text-[#1B6E3A]" />
                              )}
                            </span>
                            <div className="min-w-0">
                              <p className="text-xs sm:text-sm font-semibold text-[#06140A] truncate">
                                {item.name}
                              </p>
                              <p className="text-[11px] text-[#0A200F]/60 truncate">
                                {item.aliases.slice(0, 3).join(' · ')}
                              </p>
                            </div>
                          </div>
                          <span className="text-[11px] font-semibold text-[#1B6E3A] shrink-0">
                            Tercover
                          </span>
                        </button>
                      ))}

                      {(googleSuggestions.length > 0 || isLoadingSuggestions) && (
                        <div className="mt-1 pt-1.5 border-t border-[#0A2210]/8">
                          <p className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#0A200F]/50">
                            Cek Titik Google Maps
                          </p>
                          {isLoadingSuggestions &&
                          googleSuggestions.length === 0 ? (
                            <div className="px-3 py-2.5 text-xs text-[#0A200F]/60 flex items-center gap-2">
                              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#1B6E3A]" />
                              <span>Mencari titik lokasi Jogja...</span>
                            </div>
                          ) : (
                            googleSuggestions.map((suggestion) => {
                              const pred = suggestion.placePrediction;
                              if (!pred) return null;
                              return (
                                <button
                                  key={pred.placeId || pred.text.text}
                                  type="button"
                                  onClick={() =>
                                    void handlePickGoogleSuggestion(suggestion)
                                  }
                                  className="w-full flex items-center justify-between gap-3 px-3 py-2 rounded-2xl bg-white/35 hover:bg-white/80 border border-transparent hover:border-white/85 backdrop-blur-sm transition-all text-left cursor-pointer"
                                >
                                  <div className="flex items-center gap-2.5 min-w-0">
                                    <span className="w-7 h-7 rounded-full bg-white/80 border border-white/90 flex items-center justify-center shrink-0">
                                      <MapPin className="w-3.5 h-3.5 text-[#1B6E3A]" />
                                    </span>
                                    <div className="min-w-0">
                                      <p className="text-xs sm:text-sm font-medium text-[#06140A] truncate">
                                        {pred.mainText?.text || pred.text.text}
                                      </p>
                                      {pred.secondaryText?.text && (
                                        <p className="text-[11px] text-[#0A200F]/60 truncate">
                                          {pred.secondaryText.text}
                                        </p>
                                      )}
                                    </div>
                                  </div>
                                  <span className="text-[11px] font-medium text-[#0A200F]/60 shrink-0">
                                    Cek Batas
                                  </span>
                                </button>
                              );
                            })
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Live Coverage Feedback Bar */}
        <div className="mt-3 sm:mt-4 min-h-[24px] sm:min-h-[28px] flex flex-col items-center justify-center text-center px-2">
          <AnimatePresence mode="wait">
            {searchStatus?.type === 'covered' ? (
              <motion.div
                key={`covered-${searchStatus.label}`}
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.18 }}
                className="inline-flex flex-wrap items-center justify-center gap-2 text-xs sm:text-[13px] text-[#0A200F]"
              >
                <CheckCircle2 className="w-4 h-4 text-[#1B6E3A] shrink-0" />
                <span>
                  <strong className="font-semibold">
                    {searchStatus.label}
                  </strong>{' '}
                  tercover gratis ongkir.
                </span>
                {searchStatus.point && (
                  <button
                    type="button"
                    onClick={() => setMapModalOpen(true)}
                    className="text-xs font-medium text-[#0A200F]/65 hover:text-[#1B6E3A] underline underline-offset-4 cursor-pointer"
                  >
                    Lihat di Maps
                  </button>
                )}
                <button
                  type="button"
                  onClick={onProceedToOrder}
                  className="inline-flex items-center gap-1 font-semibold text-[#1B6E3A] hover:underline underline-offset-4 cursor-pointer"
                >
                  <span>Lanjut Pesan</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </motion.div>
            ) : searchStatus?.type === 'outside' ? (
              <motion.div
                key={`outside-${searchStatus.label}`}
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.18 }}
                className="inline-flex flex-wrap items-center justify-center gap-2 text-xs text-[#0A200F]/80"
              >
                <AlertCircle className="w-4 h-4 text-[#DC2626] shrink-0" />
                <span>
                  <strong>“{searchStatus.label}”</strong> {searchStatus.detail}
                </span>
                <button
                  type="button"
                  onClick={() => setMapModalOpen(true)}
                  className="font-semibold text-[#1B6E3A] hover:underline underline-offset-4 cursor-pointer"
                >
                  Cek titik di Maps
                </button>
              </motion.div>
            ) : searchStatus?.type === 'info' ? (
              <motion.div
                key="info-status"
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                className="inline-flex flex-wrap items-center justify-center gap-2 text-xs text-amber-800"
              >
                <span>{searchStatus.message}</span>
                <button
                  type="button"
                  onClick={() => setMapModalOpen(true)}
                  className="font-semibold text-[#1B6E3A] hover:underline underline-offset-4 cursor-pointer"
                >
                  Buka Maps
                </button>
              </motion.div>
            ) : (
              <motion.button
                key="mobile-map-hint"
                type="button"
                onClick={() => setMapModalOpen(true)}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs text-[#0A200F]/55 hover:text-[#1B6E3A] transition-colors cursor-pointer"
              >
                <MapPin className="w-3 h-3 text-[#1B6E3A]" />
                <span>Atau pilih titik lokasi langsung pada Google Maps</span>
              </motion.button>
            )}
          </AnimatePresence>
        </div>
      </motion.div>

      <CoverageMapModal
        open={mapModalOpen}
        onClose={() => setMapModalOpen(false)}
        polygonPoints={polygonPoints}
        syncedLive={syncedLive}
        hasMapsApiKey={hasMapsApiKey}
        initialLocation={activeMapPoint}
        onConfirmLocation={handleConfirmFromMapModal}
      />
    </>
  );
}

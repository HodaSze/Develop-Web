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
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Loader2,
  Pause,
  Play,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useCateringData } from '../context/CateringDataContext';
import {
  FoodGalleryVideo,
  GALLERY_CATEGORIES,
  categoryToPackageId,
  formatShortCategoryLabel,
  getCachedDriveVideoUrl,
  getGalleryThumbnailCandidates,
  loadDriveVideoBlobUrl,
  prefetchDriveVideo,
  resolveGalleryMedia,
} from '../data/galleryData';
import { MenuPackageId } from '../data/weeklyMenuData';

interface GallerySectionProps {
  onViewPackagePricelist?: (packageId: MenuPackageId) => void;
}

function StoryCardThumbnail({
  item,
  className = '',
}: {
  item: FoodGalleryVideo;
  className?: string;
}) {
  const candidates = useMemo(() => getGalleryThumbnailCandidates(item), [item]);
  const [candidateIndex, setCandidateIndex] = useState(0);

  useEffect(() => {
    setCandidateIndex(0);
  }, [item.id, item.thumbnailUrl, item.videoUrl]);

  const activeSrc =
    candidateIndex < candidates.length ? candidates[candidateIndex] : null;

  if (!activeSrc) {
    return (
      <div
        className={`relative w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#F3F8F3] via-[#EAF4EC] to-[#DCEAD9] text-[#144D29]/50 p-6 text-center ${className}`}
      >
        <svg
          viewBox="0 0 120 120"
          className="w-20 h-20 mb-3 opacity-60"
          fill="none"
          aria-hidden="true"
        >
          <circle
            cx="60"
            cy="60"
            r="44"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeDasharray="5 4"
          />
          <circle cx="60" cy="60" r="28" stroke="currentColor" strokeWidth="1.5" />
          <path
            d="M48 62C52 54 68 54 72 62"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
        <span className="font-editorial italic text-sm text-[#144D29]/75">
          {item.category}
        </span>
      </div>
    );
  }

  return (
    <img
      src={activeSrc}
      alt={item.title}
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => setCandidateIndex((prev) => prev + 1)}
      className={`w-full h-full object-cover ${className}`}
    />
  );
}

function ResponsivePortraitIframe({
  storyId,
  embedUrl,
  title,
  onLoad,
}: {
  storyId: string;
  embedUrl: string;
  title: string;
  onLoad: () => void;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [boxWidth, setBoxWidth] = useState(310);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;

    const measure = () => {
      const next = el.clientWidth;
      if (next > 0) {
        setBoxWidth(next);
      }
    };

    measure();
    const observer =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(measure)
        : null;
    observer?.observe(el);
    window.addEventListener('resize', measure, { passive: true });
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [storyId]);

  const virtualWidth = Math.max(boxWidth, 380);
  const virtualHeight = Math.round(virtualWidth * (16 / 9));
  const scale = boxWidth > 0 ? boxWidth / virtualWidth : 1;

  return (
    <div ref={hostRef} className="relative z-10 w-full h-full overflow-hidden">
      <iframe
        key={storyId}
        src={embedUrl}
        title={title}
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
        allowFullScreen
        onLoad={onLoad}
        style={{
          width: `${virtualWidth}px`,
          height: `${virtualHeight}px`,
          transform: scale < 0.999 ? `scale(${scale})` : undefined,
          transformOrigin: 'top left',
        }}
        className="border-0 block"
      />
    </div>
  );
}

export default function GallerySection({
  onViewPackagePricelist,
}: GallerySectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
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

  const ambientY = useTransform(smoothProgress, [0, 1], [-42, 42]);
  const headerY = useTransform(smoothProgress, [0, 0.5, 1], [32, 0, -24]);
  const deckY = useTransform(smoothProgress, [0, 0.5, 1], [52, 0, -34]);
  const sectionOpacity = useTransform(
    smoothProgress,
    [0.04, 0.2, 0.86, 0.98],
    [0.25, 1, 1, 0.45]
  );

  const { galleryVideos: videos } = useCateringData();
  const [selectedCategory, setSelectedCategory] = useState<string>('Semua');
  const [activeStoryId, setActiveStoryId] = useState<string | null>(null);
  const [iframeLoaded, setIframeLoaded] = useState(false);
  const [resolvedVideoSrc, setResolvedVideoSrc] = useState<string | null>(null);
  const [driveStage, setDriveStage] = useState<'proxy' | 'blob' | 'iframe'>('proxy');
  const [videoReady, setVideoReady] = useState(false);
  const [videoLoading, setVideoLoading] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const [autoPlayBlocked, setAutoPlayBlocked] = useState(false);
  const [isMuted, setIsMuted] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(pointer: coarse)').matches;
  });
  const [progressPct, setProgressPct] = useState(0);
  const videoRef = useRef<HTMLVideoElement>(null);
  const preferredMutedRef = useRef(isMuted);
  const hasAttemptedAutoPlayRef = useRef(false);
  const [scrollState, setScrollState] = useState({
    canLeft: false,
    canRight: true,
  });

  const availableCategories = useMemo(() => {
    const inData = new Set(videos.map((v) => v.category));
    const ordered = GALLERY_CATEGORIES.filter(
      (cat) => cat === 'Semua' || inData.has(cat)
    );
    const extras = Array.from(inData).filter(
      (cat) => !(GALLERY_CATEGORIES as readonly string[]).includes(cat)
    );
    return [...ordered, ...extras];
  }, [videos]);

  const filteredVideos = useMemo(() => {
    if (selectedCategory === 'Semua') return videos;
    return videos.filter((v) => v.category === selectedCategory);
  }, [videos, selectedCategory]);

  const activeStoryIndex = useMemo(
    () =>
      activeStoryId
        ? filteredVideos.findIndex((item) => item.id === activeStoryId)
        : -1,
    [filteredVideos, activeStoryId]
  );

  const activeStory =
    activeStoryIndex >= 0 ? filteredVideos[activeStoryIndex] : null;

  const activeMedia = useMemo(
    () =>
      activeStory ? resolveGalleryMedia(activeStory.videoUrl) : { kind: 'empty' as const },
    [activeStory]
  );

  useEffect(() => {
    setIframeLoaded(false);
    setVideoReady(false);
    setDriveStage('proxy');
    setIsPlaying(false);
    setUserPaused(false);
    setAutoPlayBlocked(false);
    setProgressPct(0);
    hasAttemptedAutoPlayRef.current = false;

    if (!activeStory) {
      setResolvedVideoSrc(null);
      setVideoLoading(false);
      return;
    }

    if (activeMedia.kind === 'video') {
      setResolvedVideoSrc(activeMedia.src);
      setVideoLoading(true);
      return;
    }

    if (activeMedia.kind === 'drive') {
      setResolvedVideoSrc(activeMedia.proxyUrl);
      setVideoLoading(true);
      return;
    }

    setResolvedVideoSrc(null);
    setVideoLoading(false);
  }, [activeStory, activeMedia]);

  // Pre-warm adjacent story video header chunk in background for instant Prev/Next switching
  useEffect(() => {
    if (!activeStory || filteredVideos.length < 2 || activeStoryIndex < 0) return;
    const nextItem =
      filteredVideos[(activeStoryIndex + 1) % filteredVideos.length];
    if (nextItem) {
      prefetchDriveVideo(nextItem.videoUrl);
    }
  }, [activeStory, activeStoryIndex, filteredVideos]);

  const attemptAutoPlay = useCallback(async () => {
    const el = videoRef.current;
    if (!el || !resolvedVideoSrc || userPaused || hasAttemptedAutoPlayRef.current) return;
    hasAttemptedAutoPlayRef.current = true;

    el.setAttribute('playsinline', '');
    el.setAttribute('webkit-playsinline', '');

    try {
      el.muted = preferredMutedRef.current;
      await el.play();
      setIsMuted(el.muted);
      setIsPlaying(true);
      setAutoPlayBlocked(false);
    } catch {
      // Mobile browsers (especially iOS Safari) block unmuted autoplay outside direct gesture;
      // fall back immediately to muted inline autoplay so playback starts with 1 click.
      try {
        el.muted = true;
        preferredMutedRef.current = true;
        await el.play();
        setIsMuted(true);
        setIsPlaying(true);
        setAutoPlayBlocked(false);
      } catch {
        setIsPlaying(false);
        setAutoPlayBlocked(true);
      }
    }
  }, [resolvedVideoSrc, userPaused]);

  useEffect(() => {
    if (!resolvedVideoSrc || (activeMedia.kind === 'drive' && driveStage === 'iframe')) {
      return;
    }
    const el = videoRef.current;
    if (!el) return;
    hasAttemptedAutoPlayRef.current = false;
    el.load();
    if (el.readyState >= 2) {
      setVideoReady(true);
      setVideoLoading(false);
      void attemptAutoPlay();
    }
  }, [resolvedVideoSrc, activeMedia.kind, driveStage, attemptAutoPlay]);

  const handleVideoPlaybackError = useCallback(async () => {
    if (activeMedia.kind !== 'drive') return;
    if (driveStage === 'proxy') {
      const cached = getCachedDriveVideoUrl(activeMedia.driveId);
      if (cached) {
        setDriveStage('blob');
        setResolvedVideoSrc(cached);
        setVideoLoading(true);
        return;
      }
      const blobUrl = await loadDriveVideoBlobUrl(activeMedia.driveId);
      if (blobUrl) {
        setDriveStage('blob');
        setResolvedVideoSrc(blobUrl);
        setVideoLoading(true);
        return;
      }
    }
    setDriveStage('iframe');
    setVideoLoading(false);
  }, [activeMedia, driveStage]);

  const handleTogglePlay = useCallback(() => {
    const el = videoRef.current;
    if (!el) return;
    if (el.paused) {
      setUserPaused(false);
      setAutoPlayBlocked(false);
      void el.play().then(() => setIsPlaying(true)).catch(() => {});
    } else {
      setUserPaused(true);
      el.pause();
      setIsPlaying(false);
    }
  }, []);

  const handleToggleMute = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      const el = videoRef.current;
      if (!el) return;
      const nextMuted = !el.muted;
      el.muted = nextMuted;
      preferredMutedRef.current = nextMuted;
      setIsMuted(nextMuted);
      if (el.paused) {
        setUserPaused(false);
        setAutoPlayBlocked(false);
        void el.play().then(() => setIsPlaying(true)).catch(() => {});
      }
    },
    []
  );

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
  }, [updateScrollBounds, filteredVideos.length]);

  useEffect(() => {
    if (trackRef.current) {
      trackRef.current.scrollTo({
        left: 0,
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
      });
    }
  }, [selectedCategory, prefersReducedMotion]);

  const scrollDeck = (direction: 'left' | 'right') => {
    const el = trackRef.current;
    if (!el) return;
    el.scrollBy({
      left: direction === 'left' ? -264 : 264,
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
    });
  };

  const stepActiveStory = useCallback(
    (delta: -1 | 1) => {
      if (filteredVideos.length === 0 || activeStoryIndex < 0) return;
      const nextIndex =
        (activeStoryIndex + delta + filteredVideos.length) %
        filteredVideos.length;
      setActiveStoryId(filteredVideos[nextIndex].id);
    },
    [filteredVideos, activeStoryIndex]
  );

  useEffect(() => {
    if (!activeStory) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveStoryId(null);
      } else if (e.key === 'ArrowLeft') {
        stepActiveStory(-1);
      } else if (e.key === 'ArrowRight') {
        stepActiveStory(1);
      }
    };

    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [activeStory, stepActiveStory]);

  const linkedPackageId = activeStory
    ? categoryToPackageId(activeStory.category)
    : null;

  return (
    <section
      id="galeri"
      ref={sectionRef}
      aria-label="Galeri Makanan Daily Catering Jogja"
      className="relative min-h-[100dvh] w-full overflow-hidden bg-white flex flex-col justify-center pt-20 pb-16 sm:py-24 border-t border-[#0A2210]/[0.07] snap-start scroll-mt-0"
    >
      {/* Subtle Ambient Botanical Glow */}
      <motion.div
        aria-hidden="true"
        style={prefersReducedMotion ? undefined : { y: ambientY }}
        className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[78vw] max-w-4xl h-[48vh] rounded-full blur-[95px] will-change-transform"
      >
        <div
          className="w-full h-full rounded-full"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(216, 255, 158, 0.30) 0%, rgba(27, 110, 58, 0.08) 55%, rgba(255, 255, 255, 0) 82%)',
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
          className="flex flex-row items-end justify-between gap-3 sm:gap-4 mb-4 sm:mb-7 will-change-transform"
        >
          <div className="min-w-0">
            <h2
              className="text-[#06140A] tracking-[-0.03em] leading-[1.08]"
              style={{
                fontSize: 'clamp(1.45rem, 3.6vw, 2.75rem)',
                textWrap: 'balance',
              }}
            >
              <span className="font-editorial italic font-normal tracking-[-0.02em]">
                Galeri{' '}
              </span>
              <span className="font-sans font-extrabold not-italic tracking-[-0.04em]">
                Makanan
              </span>
            </h2>
            <p className="font-sans text-xs sm:text-base text-[#0A200F]/58 mt-1.5 sm:mt-2 max-w-[225px] sm:max-w-xl">
              Sajian menu harian Daily Catering Jogja. Klik kartu untuk memutar
              video.
            </p>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5 self-end shrink-0">
            <span className="text-[11px] sm:text-xs font-medium text-[#0A200F]/55 tabular-nums select-none">
              {String(filteredVideos.length).padStart(2, '0')} Video
            </span>

            <div className="inline-flex items-center gap-1 sm:gap-1.5">
              <button
                type="button"
                onClick={() => scrollDeck('left')}
                disabled={!scrollState.canLeft}
                aria-label="Geser galeri ke kiri"
                className="w-7 h-7 sm:w-8 sm:h-8 rounded-full border border-[#0A2210]/12 bg-white hover:bg-[#F5F8F5] disabled:opacity-35 text-[#06140A] flex items-center justify-center transition-colors cursor-pointer disabled:cursor-default"
              >
                <ChevronLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => scrollDeck('right')}
                disabled={!scrollState.canRight}
                aria-label="Geser galeri ke kanan"
                className="w-7 h-7 sm:w-8 sm:h-8 rounded-full border border-[#0A2210]/12 bg-white hover:bg-[#F5F8F5] disabled:opacity-35 text-[#06140A] flex items-center justify-center transition-colors cursor-pointer disabled:cursor-default"
              >
                <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </motion.div>

        {/* Clean Underline Category Filter Bar (Zero Pill Clutter) */}
        <div
          role="tablist"
          aria-label="Filter kategori galeri makanan"
          className="flex items-center gap-4 sm:gap-6 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden border-b border-[#0A2210]/[0.08] mb-4 sm:mb-6"
        >
          {availableCategories.map((category) => {
            const isSelected = selectedCategory === category;
            return (
              <button
                key={category}
                role="tab"
                type="button"
                aria-selected={isSelected}
                onClick={() => setSelectedCategory(category)}
                className={`relative pb-2.5 sm:pb-3 text-[11px] sm:text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1B6E3A] ${
                  isSelected
                    ? 'text-[#06140A] font-semibold'
                    : 'text-[#0A200F]/50 hover:text-[#06140A]'
                }`}
              >
                <span>{formatShortCategoryLabel(category)}</span>
                {isSelected && (
                  <motion.span
                    layoutId="dcj-gallery-tab-underline"
                    transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                    className="absolute left-0 right-0 bottom-0 h-[2px] rounded-full bg-[#1B6E3A]"
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Horizontal 9:16 Vertical Story Cards with Frosted Blurry Glass Overlays */}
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
            className="flex flex-nowrap gap-3 sm:gap-5 overflow-x-auto snap-x snap-mandatory touch-pan-x [scrollbar-width:none] [&::-webkit-scrollbar]:hidden pt-2 pb-5 sm:pb-8 px-2 -mx-2 pr-6 sm:pr-10"
          >
            {filteredVideos.map((item) => (
              <motion.article
                key={item.id}
                role="button"
                tabIndex={0}
                aria-label={`Putar video ${item.title}`}
                whileHover={prefersReducedMotion ? undefined : { y: -5 }}
                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                onPointerEnter={() => prefetchDriveVideo(item.videoUrl)}
                onTouchStart={() => prefetchDriveVideo(item.videoUrl)}
                onFocus={() => prefetchDriveVideo(item.videoUrl)}
                onClick={() => setActiveStoryId(item.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setActiveStoryId(item.id);
                  }
                }}
                className="group relative w-[168px] sm:w-[244px] aspect-[9/16] shrink-0 snap-start rounded-[18px] sm:rounded-[22px] overflow-hidden bg-[#F1F5F1] border border-[#0A2210]/10 shadow-[0_18px_40px_-14px_rgba(11,56,28,0.14)] hover:shadow-[0_24px_50px_-14px_rgba(13,87,44,0.22)] cursor-pointer select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B6E3A]"
              >
                {/* Full-Bleed Portrait Photo / Video Thumbnail */}
                <div className="absolute inset-0 transition-transform duration-700 ease-out group-hover:scale-[1.04]">
                  <StoryCardThumbnail item={item} />
                </div>

                {/* Soft Edge Readability Gradient */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#06140A]/38 via-transparent to-black/10"
                />

                {/* Top-Right Quiet Frosted Glass Play Trigger */}
                <div className="absolute top-2.5 right-2.5 sm:top-3.5 sm:right-3.5 z-10 w-7 h-7 sm:w-9 sm:h-9 rounded-full bg-white/75 backdrop-blur-xl border border-white/85 text-[#06140A] flex items-center justify-center shadow-[0_6px_18px_rgba(6,20,10,0.14)] transition-transform duration-300 group-hover:scale-110 group-hover:bg-[#D8FF9E] group-hover:border-[#D8FF9E]">
                  <Play
                    className="w-3 h-3 sm:w-3.5 sm:h-3.5 fill-current translate-x-[0.5px]"
                    aria-hidden="true"
                  />
                </div>

                {/* Bottom Clean White Frosted Blurry Glass Metadata Card */}
                <div className="absolute inset-x-2 bottom-2 sm:inset-x-3 sm:bottom-3 z-10 rounded-[13px] sm:rounded-[16px] bg-white/74 backdrop-blur-2xl backdrop-saturate-150 border border-white/90 p-2.5 sm:p-3.5 shadow-[0_12px_30px_-8px_rgba(6,20,10,0.2)] transition-colors duration-300 group-hover:bg-white/86">
                  <div className="flex items-center gap-1 sm:gap-1.5 text-[9px] sm:text-[10.5px] font-semibold text-[#144D29] truncate">
                    <span>{item.category}</span>
                    {item.packageTag && (
                      <>
                        <span aria-hidden="true" className="text-[#0A200F]/30">
                          ·
                        </span>
                        <span className="text-[#0A200F]/65 font-medium truncate">
                          {item.packageTag}
                        </span>
                      </>
                    )}
                  </div>

                  <h3 className="font-sans text-[11.5px] sm:text-[13.5px] font-semibold tracking-[-0.015em] leading-snug text-[#06140A] mt-0.5 sm:mt-1 line-clamp-2">
                    {item.title}
                  </h3>

                  <p className="font-sans text-[9.5px] sm:text-[11px] leading-relaxed text-[#0A200F]/65 mt-0.5 sm:mt-1 line-clamp-2">
                    {item.caption}
                  </p>
                </div>
              </motion.article>
            ))}
          </div>
        </motion.div>
      </motion.div>

      {/* Clean Minimalist Story Player Modal */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {activeStory && (
              <motion.div
                initial={prefersReducedMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                onClick={() => setActiveStoryId(null)}
                role="dialog"
                aria-modal="true"
                aria-labelledby="gallery-story-modal-title"
                className="fixed inset-0 z-50 flex items-start md:items-center justify-center overflow-y-auto overscroll-contain p-3 sm:p-6 bg-[#06140A]/42 backdrop-blur-md"
              >
                <motion.div
                  initial={
                    prefersReducedMotion
                      ? false
                      : { opacity: 0, scale: 0.96, y: 14 }
                  }
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={
                    prefersReducedMotion
                      ? undefined
                      : { opacity: 0, scale: 0.97, y: 10 }
                  }
                  transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                  onClick={(e) => e.stopPropagation()}
                  className="relative my-auto w-full max-w-[780px] flex flex-col md:flex-row items-center md:items-stretch justify-center gap-3 sm:gap-5 py-1"
                >
                  {/* Vertical 9:16 Video Frame */}
                  <div className="relative w-[min(86vw,340px,calc(70dvh*9/16))] md:w-[310px] aspect-[9/16] shrink-0 rounded-[20px] sm:rounded-[24px] overflow-hidden bg-[#0A180F] border border-white/25 shadow-[0_32px_72px_-16px_rgba(6,20,10,0.48)]">
                    {/* Thumbnail Backing While Video Loads */}
                    <div
                      aria-hidden="true"
                      className={`absolute inset-0 transition-opacity duration-300 ${
                        iframeLoaded || videoReady
                          ? 'opacity-0 pointer-events-none'
                          : 'opacity-100'
                      }`}
                    >
                      <StoryCardThumbnail item={activeStory} />
                    </div>

                    {(activeMedia.kind === 'iframe' ||
                      (activeMedia.kind === 'drive' && driveStage === 'iframe')) && (
                      <ResponsivePortraitIframe
                        storyId={activeStory.id}
                        embedUrl={activeMedia.embedUrl}
                        title={activeStory.title}
                        onLoad={() => setIframeLoaded(true)}
                      />
                    )}

                    {(activeMedia.kind === 'video' ||
                      (activeMedia.kind === 'drive' && driveStage !== 'iframe')) && (
                      <div
                        onClick={handleTogglePlay}
                        className="relative z-10 w-full h-full cursor-pointer select-none"
                      >
                        <video
                          ref={videoRef}
                          src={resolvedVideoSrc ?? undefined}
                          autoPlay
                          muted={isMuted}
                          loop
                          playsInline
                          preload="auto"
                          controls={false}
                          disablePictureInPicture
                          controlsList="nodownload noplaybackrate"
                          onLoadedData={() => {
                            setVideoReady(true);
                            setVideoLoading(false);
                            void attemptAutoPlay();
                          }}
                          onCanPlay={() => {
                            setVideoReady(true);
                            setVideoLoading(false);
                            void attemptAutoPlay();
                          }}
                          onPlay={() => {
                            setIsPlaying(true);
                            setUserPaused(false);
                            setAutoPlayBlocked(false);
                          }}
                          onPause={() => setIsPlaying(false)}
                          onTimeUpdate={(e) => {
                            const vid = e.currentTarget;
                            if (vid.duration > 0) {
                              setProgressPct((vid.currentTime / vid.duration) * 100);
                            }
                          }}
                          onError={() => {
                            void handleVideoPlaybackError();
                          }}
                          className={`dcj-story-video w-full h-full object-contain bg-[#06140A] transition-opacity duration-300 ${
                            videoReady ? 'opacity-100' : 'opacity-0'
                          }`}
                        />

                        {/* Subtle bottom-left loading indicator while fetching video stream */}
                        {videoLoading && !videoReady && (
                          <div className="pointer-events-none absolute bottom-3 left-3 z-20 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/55 backdrop-blur-md border border-white/20 text-[11px] font-medium text-white">
                            <Loader2 className="w-3 h-3 animate-spin" aria-hidden="true" />
                            <span>Memutar...</span>
                          </div>
                        )}

                        {/* Show clean center Play indicator ONLY when explicitly paused or autoplay blocked */}
                        {videoReady && !isPlaying && (userPaused || autoPlayBlocked) && (
                          <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-black/20">
                            <div className="w-12 h-12 rounded-full bg-black/60 backdrop-blur-md border border-white/25 text-white flex items-center justify-center shadow-lg">
                              <Play className="w-5 h-5 fill-current translate-x-[1px]" aria-hidden="true" />
                            </div>
                          </div>
                        )}

                        {/* Unobtrusive Corner Controls (never covering the center video) */}
                        {videoReady && (
                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="absolute bottom-3 right-3 z-20 flex items-center gap-1.5"
                          >
                            <button
                              type="button"
                              onClick={handleToggleMute}
                              aria-label={isMuted ? 'Aktifkan suara video' : 'Bisukan video'}
                              className="h-8 px-2.5 rounded-full bg-black/55 hover:bg-black/75 backdrop-blur-md border border-white/20 text-white text-[11px] font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                            >
                              {isMuted ? (
                                <>
                                  <VolumeX className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                  <span>Suara</span>
                                </>
                              ) : (
                                <Volume2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleTogglePlay();
                              }}
                              aria-label={isPlaying ? 'Jeda video' : 'Putar video'}
                              className="w-8 h-8 rounded-full bg-black/55 hover:bg-black/75 backdrop-blur-md border border-white/20 text-white inline-flex items-center justify-center transition-colors cursor-pointer shrink-0"
                            >
                              {isPlaying ? (
                                <Pause className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                              ) : (
                                <Play className="w-3.5 h-3.5 fill-current translate-x-[0.5px]" aria-hidden="true" />
                              )}
                            </button>
                          </div>
                        )}

                        {/* Razor-thin bottom progress line */}
                        {videoReady && (
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-[3px] bg-white/20"
                          >
                            <div
                              className="h-full bg-[#D8FF9E] transition-[width] duration-150 ease-linear"
                              style={{ width: `${Math.min(100, Math.max(0, progressPct))}%` }}
                            />
                          </div>
                        )}
                      </div>
                    )}

                    {activeMedia.kind === 'empty' && (
                      <div className="relative z-10 w-full h-full">
                        <StoryCardThumbnail item={activeStory} />
                      </div>
                    )}
                  </div>

                  {/* Frosted White Glass Details & Controls Card */}
                  <div className="w-full max-w-[380px] md:max-w-[400px] md:flex-1 rounded-[18px] sm:rounded-[24px] bg-white/88 backdrop-blur-2xl backdrop-saturate-150 border border-white/95 shadow-[0_24px_60px_-14px_rgba(6,20,10,0.24)] p-4 sm:p-6 flex flex-col justify-between gap-3 sm:gap-5">
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-[#144D29]">
                          <span>{activeStory.category}</span>
                          {activeStory.packageTag && (
                            <>
                              <span
                                aria-hidden="true"
                                className="text-[#0A200F]/30"
                              >
                                ·
                              </span>
                              <span className="text-[#0A200F]/60">
                                {activeStory.packageTag}
                              </span>
                            </>
                          )}
                          <span aria-hidden="true" className="text-[#0A200F]/30">
                            ·
                          </span>
                          <span className="text-[#0A200F]/60">
                            {activeStory.duration}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => setActiveStoryId(null)}
                          aria-label="Tutup pemutar galeri"
                          className="w-8 h-8 rounded-full border border-[#0A2210]/12 bg-white hover:bg-[#F5F8F5] text-[#06140A] flex items-center justify-center transition-colors cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B6E3A]"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      <h3
                        id="gallery-story-modal-title"
                        className="font-sans text-base sm:text-xl font-bold tracking-[-0.02em] text-[#06140A] leading-snug mt-2 sm:mt-3"
                      >
                        {activeStory.title}
                      </h3>

                      <p className="font-sans text-xs sm:text-sm leading-relaxed text-[#0A200F]/72 mt-1.5 sm:mt-2.5">
                        {activeStory.caption}
                      </p>
                    </div>

                    <div className="space-y-3 pt-4 border-t border-[#0A2210]/10">
                      {/* Prev / Next Story Navigation */}
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-xs font-medium text-[#0A200F]/55 tabular-nums">
                          {String(activeStoryIndex + 1).padStart(2, '0')} /{' '}
                          {String(filteredVideos.length).padStart(2, '0')}
                        </span>

                        <div className="flex items-center gap-2">
                          {activeMedia.kind !== 'empty' && (
                            <a
                              href={activeMedia.externalUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#0A2210]/12 bg-white hover:bg-[#F5F8F5] text-xs font-medium text-[#06140A] transition-colors whitespace-nowrap shrink-0"
                            >
                              <span>Buka Video</span>
                              <ExternalLink
                                className="w-3 h-3"
                                aria-hidden="true"
                              />
                            </a>
                          )}

                          <button
                            type="button"
                            onClick={() => stepActiveStory(-1)}
                            aria-label="Story sebelumnya"
                            className="w-8 h-8 rounded-full border border-[#0A2210]/12 bg-white hover:bg-[#F5F8F5] text-[#06140A] flex items-center justify-center transition-colors cursor-pointer"
                          >
                            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => stepActiveStory(1)}
                            aria-label="Story berikutnya"
                            className="w-8 h-8 rounded-full border border-[#0A2210]/12 bg-white hover:bg-[#F5F8F5] text-[#06140A] flex items-center justify-center transition-colors cursor-pointer"
                          >
                            <ChevronRight
                              className="w-4 h-4"
                              aria-hidden="true"
                            />
                          </button>
                        </div>
                      </div>

                      {linkedPackageId && onViewPackagePricelist && (
                        <button
                          type="button"
                          onClick={() => {
                            setActiveStoryId(null);
                            onViewPackagePricelist(linkedPackageId);
                          }}
                          className="w-full py-2.5 px-4 rounded-full bg-[#06140A] hover:bg-[#144D29] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                        >
                          <span>
                            Lihat Pricelist {activeStory.category}
                          </span>
                          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      )}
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

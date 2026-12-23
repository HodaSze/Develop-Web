import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import {
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  Mic,
  Phone,
  Plus,
  Video,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useCateringData } from '../context/CateringDataContext';

export default function TestimonialsSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const prefersReducedMotion = useReducedMotion();
  const { testimonials } = useCateringData();

  const [activeIndex, setActiveIndex] = useState(0);
  const [manualLock, setManualLock] = useState(false);
  const [isMobileViewport, setIsMobileViewport] = useState(false);

  const total = testimonials.length;

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(max-width: 639px)');
    const sync = () => setIsMobileViewport(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    if (total === 0) return;
    setActiveIndex((prev) => (prev >= total ? 0 : prev));
  }, [total]);

  // Smooth page-scroll-linked parallax & soft stack progression without scroll-locking
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 65,
    damping: 22,
    restDelta: 0.001,
  });

  const ambientY = useTransform(smoothProgress, [0, 1], [-42, 42]);
  const mockupY = useTransform(smoothProgress, [0, 0.5, 1], [34, 0, -24]);
  const stackParallaxY = useTransform(smoothProgress, [0, 0.5, 1], [48, 0, -32]);
  const cascadeSpread = useTransform(
    smoothProgress,
    [0.15, 0.5, 0.85],
    [0.72, 1, 1.08]
  );

  // Smoothly cycle through stack cards as Dailycious scrolls naturally across the section
  const scrollStepValue = useTransform(
    smoothProgress,
    [0.24, 0.74],
    [0, Math.max(0, total - 1)]
  );

  useMotionValueEvent(scrollStepValue, 'change', (latest) => {
    if (prefersReducedMotion || manualLock || total <= 1) return;
    const clamped = Math.max(0, Math.min(total - 1, Math.round(latest)));
    setActiveIndex((prev) => (prev === clamped ? prev : clamped));
  });

  const handleStep = (delta: 1 | -1) => {
    if (total === 0) return;
    setManualLock(true);
    setActiveIndex((prev) => (prev + delta + total) % total);
  };

  const handleSelectIndex = (idx: number) => {
    if (total === 0) return;
    setManualLock(true);
    setActiveIndex(idx);
  };

  if (total === 0) {
    return null;
  }

  // Build up to 3 visible stack layers from back (offset 2) -> middle (offset 1) -> front (offset 0)
  const layerOffsets = total >= 3 ? [2, 1, 0] : total === 2 ? [1, 0] : [0];
  const visibleLayers = layerOffsets.map((depthOffset) => {
    const itemIndex = (activeIndex + depthOffset) % total;
    return {
      item: testimonials[itemIndex],
      itemIndex,
      depthOffset, // 0 = front bottom hero card, 1 = middle peek, 2 = back top peek
    };
  });

  const activeItem = testimonials[activeIndex] ?? testimonials[0];

  return (
    <section
      id="testimoni"
      ref={sectionRef}
      aria-label="Testimoni Dailycious Daily Catering Jogja"
      onMouseLeave={() => setManualLock(false)}
      className="relative min-h-[100dvh] w-full overflow-x-clip bg-transparent text-[#06140A] flex flex-col justify-center pt-20 pb-16 sm:py-28 snap-start scroll-mt-0"
    >
      {/* Subtle Ambient Botanical Glow Behind Centered Mockup & Glass Stack */}
      <motion.div
        aria-hidden="true"
        style={prefersReducedMotion ? undefined : { y: ambientY }}
        className="pointer-events-none absolute left-1/2 top-[54%] -translate-x-1/2 -translate-y-1/2 w-[90vw] max-w-4xl h-[540px] rounded-full blur-[95px] will-change-transform"
      >
        <div
          className="w-full h-full rounded-full"
          style={{
            background:
              'radial-gradient(ellipse at 50% 48%, rgba(216, 255, 158, 0.38) 0%, rgba(196, 219, 198, 0.28) 44%, rgba(255, 255, 255, 0) 78%)',
          }}
        />
      </motion.div>

      <div className="relative z-10 max-w-5xl mx-auto px-5 sm:px-8">
        {/* Clean Editorial Section Header */}
        <div className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
          <h2
            className="text-[#06140A] tracking-[-0.03em] leading-[1.06]"
            style={{
              fontSize: 'clamp(1.45rem, 3.8vw, 2.85rem)',
              textWrap: 'balance',
            }}
          >
            <span className="font-editorial italic font-normal tracking-[-0.02em]">
              Testimoni{' '}
            </span>
            <span className="font-sans font-extrabold not-italic tracking-[-0.04em]">
              Dailycious
            </span>
          </h2>
          <p className="font-sans text-xs sm:text-base text-[#0A200F]/60 mt-1.5 sm:mt-2 max-w-[295px] sm:max-w-none mx-auto">
            Scroll perlahan atau sentuh tumpukan kartu untuk melihat ulasan asli
            pelanggan Daily Catering Jogja.
          </p>
        </div>

        {/* Reference Showcase: Centered Hand + Upright iPhone WhatsApp Screen + Cascading Frosted White Glass Stack */}
        <motion.div
          style={prefersReducedMotion ? undefined : { y: mockupY }}
          className="relative w-full max-w-[292px] sm:max-w-[500px] mx-auto select-none will-change-transform"
        >
          {/* Aspect-locked 3:4 Image + Inner Screen Container */}
          <div className="relative w-full aspect-[3/4]">
            {/* LAYER 1 (z-10): Authentic WhatsApp Chat Screen UI inside iPhone */}
            <div
              aria-hidden="true"
              data-theme-preserve="true"
              className="absolute left-1/2 -translate-x-1/2 top-[12.8%] w-[36.2%] h-[55.4%] rounded-[22px] sm:rounded-[28px] overflow-hidden z-10 flex flex-col justify-between bg-[#EFEAE2]"
            >
              {/* iOS Status Bar + WhatsApp Top Header */}
              <div className="bg-[#F6F8F6] border-b border-[#0A2210]/[0.08] pt-[6%] px-[6%] pb-[4%]">
                {/* Tiny iOS Time + Signal Flanking Dynamic Island */}
                <div className="flex items-center justify-between text-[5.5px] sm:text-[7px] font-semibold text-[#06140A] mb-[8%] px-0.5 tabular-nums">
                  <span>9:41</span>
                  <div className="flex items-center gap-[3px]">
                    <span className="inline-flex items-end gap-[0.8px] h-[5px]">
                      <span className="w-[1.2px] h-[2px] bg-[#06140A] rounded-[0.5px]" />
                      <span className="w-[1.2px] h-[3.2px] bg-[#06140A] rounded-[0.5px]" />
                      <span className="w-[1.2px] h-[4.5px] bg-[#06140A] rounded-[0.5px]" />
                    </span>
                    <span className="w-[8px] sm:w-[10px] h-[4.5px] sm:h-[5.5px] rounded-[1.5px] border border-[#06140A]/70 p-[0.7px] flex items-center">
                      <span className="w-full h-full bg-[#06140A] rounded-[0.5px]" />
                    </span>
                  </div>
                </div>

                {/* WhatsApp Chat Contact Header */}
                <div className="flex items-center justify-between gap-1">
                  <div className="flex items-center gap-1 min-w-0">
                    <ChevronLeft className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-[#1B6E3A] shrink-0 -ml-0.5" />
                    <div className="w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-[#1B6E3A] text-[#D8FF9E] font-sans text-[5.5px] sm:text-[7px] font-bold flex items-center justify-center shrink-0">
                      {activeItem.initials}
                    </div>
                    <div className="min-w-0 leading-tight">
                      <p className="font-sans text-[6.5px] sm:text-[8px] font-bold text-[#06140A] truncate">
                        {activeItem.name}
                      </p>
                      <p className="font-sans text-[5px] sm:text-[6px] font-medium text-[#1B6E3A] truncate">
                        online · {activeItem.packageName}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 text-[#1B6E3A] shrink-0">
                    <Video className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                    <Phone className="w-2 h-2 sm:w-2.5 sm:h-2.5" />
                  </div>
                </div>
              </div>

              {/* WhatsApp Chat Messages Body (Positioned Safely Above Frosted Stack) */}
              <div
                className="flex-1 px-[5.5%] pt-[5%] pb-[36%] flex flex-col justify-start overflow-hidden"
                style={{
                  backgroundImage:
                    'radial-gradient(rgba(10,34,16,0.035) 1px, transparent 1px)',
                  backgroundSize: '10px 10px',
                }}
              >
                {/* Date Separator Pill */}
                <div className="flex justify-center mb-[5%]">
                  <span className="px-1.5 py-0.5 rounded bg-white/85 text-[#06140A]/55 font-sans text-[5px] sm:text-[6px] font-medium shadow-[0_1px_2px_rgba(0,0,0,0.05)]">
                    Hari ini
                  </span>
                </div>

                <AnimatePresence mode="wait">
                  <motion.div
                    key={`wa-thread-${activeItem.id}`}
                    initial={
                      prefersReducedMotion ? false : { opacity: 0, y: 6 }
                    }
                    animate={{ opacity: 1, y: 0 }}
                    exit={
                      prefersReducedMotion
                        ? { opacity: 0 }
                        : { opacity: 0, y: -6 }
                    }
                    transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                    className="space-y-1.5 sm:space-y-2"
                  >
                    {/* Incoming WhatsApp Customer Message Bubble (White, Left) */}
                    <div className="max-w-[90%] rounded-[6px] sm:rounded-[8px] rounded-tl-[2px] bg-white px-1.5 py-1 sm:px-2 sm:py-1.5 shadow-[0_1px_2px_rgba(6,20,10,0.08)]">
                      <p className="font-sans text-[5px] sm:text-[7.5px] text-[#06140A] leading-[1.35]">
                        {activeItem.waMessage}
                      </p>
                      <div className="mt-0.5 flex justify-end">
                        <span className="font-sans text-[4px] sm:text-[5.5px] text-[#0A200F]/45 tabular-nums">
                          {activeItem.chatTime}
                        </span>
                      </div>
                    </div>

                    {/* Outgoing WhatsApp Minday Reply Bubble (Soft Mint Green, Right) */}
                    <div className="ml-auto max-w-[88%] rounded-[6px] sm:rounded-[8px] rounded-tr-[2px] bg-[#D9FDD3] px-1.5 py-1 sm:px-2 sm:py-1.5 shadow-[0_1px_2px_rgba(6,20,10,0.08)]">
                      <p className="font-sans text-[5px] sm:text-[7.5px] text-[#06140A] leading-[1.35]">
                        {activeItem.mindayReply}
                      </p>
                      <div className="mt-0.5 flex items-center justify-end gap-0.5">
                        <span className="font-sans text-[4px] sm:text-[5.5px] text-[#0A200F]/50 tabular-nums">
                          {activeItem.replyTime}
                        </span>
                        <CheckCheck className="w-1.5 h-1.5 sm:w-2.5 sm:h-2.5 text-[#34B7F1]" />
                      </div>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* Bottom WhatsApp Input Chrome Bar */}
              <div className="bg-[#F6F8F6] border-t border-[#0A2210]/[0.06] px-[5%] py-[3.5%] flex items-center gap-1">
                <Plus className="w-2.5 h-2.5 text-[#1B6E3A]" />
                <div className="flex-1 rounded-full bg-white border border-[#0A2210]/[0.08] px-2 py-[2px] text-[5px] sm:text-[6px] text-[#0A200F]/40">
                  Ketik pesan...
                </div>
                <Mic className="w-2.5 h-2.5 text-[#1B6E3A]" />
              </div>
            </div>

            {/* LAYER 2 (z-20): Photorealistic Upright Hand Holding iPhone (Real Alpha Transparent PNG) */}
            <img
              src="/src/assets/images/hand_upright_iphone_transparent.png"
              alt="Tangan menggenggam iPhone menampilkan percakapan WhatsApp testimoni Dailycious bersama Minday"
              referrerPolicy="no-referrer"
              className="relative z-20 w-full h-full object-contain pointer-events-none"
            />

            {/* LAYER 3 (z-30): Cascading Overlapping Frosted White Glass Testimonial Stack Across Lower Half */}
            <motion.div
              style={
                prefersReducedMotion
                  ? undefined
                  : { y: stackParallaxY, scale: cascadeSpread }
              }
              className="absolute z-30 left-1/2 -translate-x-1/2 bottom-[6%] sm:bottom-[9%] w-[94%] sm:w-[96%] max-w-[430px] will-change-transform"
            >
              {/* Fixed-footprint stack stage anchored cleanly over lower iPhone & palm */}
              <div className="relative h-[164px] sm:h-[244px] flex items-end justify-center">
                <AnimatePresence mode="popLayout" initial={false}>
                  {visibleLayers.map(({ item, itemIndex, depthOffset }) => {
                    const isFront = depthOffset === 0;
                    const translateY =
                      depthOffset === 0
                        ? 0
                        : depthOffset === 1
                          ? isMobileViewport
                            ? -32
                            : -48
                          : isMobileViewport
                            ? -62
                            : -94;
                    const scale =
                      depthOffset === 0 ? 1 : depthOffset === 1 ? 0.925 : 0.85;
                    const layerOpacity =
                      depthOffset === 0 ? 1 : depthOffset === 1 ? 0.86 : 0.68;

                    return (
                      <motion.article
                        key={item.id}
                        layout={!prefersReducedMotion}
                        initial={
                          prefersReducedMotion
                            ? false
                            : {
                                opacity: 0,
                                y: -116,
                                scale: 0.8,
                              }
                        }
                        animate={{
                          opacity: layerOpacity,
                          y: translateY,
                          scale,
                        }}
                        exit={
                          prefersReducedMotion
                            ? { opacity: 0 }
                            : {
                                opacity: 0,
                                y: 36,
                                scale: 1.04,
                                transition: {
                                  duration: 0.34,
                                  ease: [0.22, 1, 0.36, 1],
                                },
                              }
                        }
                        transition={
                          prefersReducedMotion
                            ? { duration: 0 }
                            : {
                                type: 'spring',
                                stiffness: 170,
                                damping: 24,
                                mass: 0.9,
                              }
                        }
                        style={{
                          zIndex: 30 - depthOffset * 5,
                          transformOrigin: 'center bottom',
                        }}
                        onClick={() => {
                          if (isFront) {
                            handleStep(1);
                          } else {
                            handleSelectIndex(itemIndex);
                          }
                        }}
                        role="button"
                        tabIndex={isFront ? 0 : -1}
                        onKeyDown={
                          isFront
                            ? (e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  handleStep(1);
                                }
                              }
                            : undefined
                        }
                        aria-label={`Testimoni dari ${item.name}`}
                        className={`absolute inset-x-0 bottom-0 min-h-[104px] sm:min-h-[156px] flex flex-col justify-between rounded-[15px] sm:rounded-[24px] px-3 py-2.5 sm:px-5 sm:py-4 text-[#06140A] cursor-pointer border transition-colors ${
                          isFront
                            ? 'bg-white/64 backdrop-blur-2xl backdrop-saturate-150 border-white/85 ring-1 ring-[#0A2210]/[0.06] shadow-[0_18px_46px_-16px_rgba(10,34,16,0.16),inset_0_1px_1.5px_rgba(255,255,255,0.95)]'
                            : depthOffset === 1
                            ? 'bg-white/46 backdrop-blur-xl backdrop-saturate-150 border-white/70 ring-1 ring-[#0A2210]/[0.05] shadow-[0_12px_30px_-14px_rgba(10,34,16,0.1),inset_0_1px_1px_rgba(255,255,255,0.8)]'
                            : 'bg-white/34 backdrop-blur-lg border-white/55 shadow-[0_8px_20px_-12px_rgba(10,34,16,0.08)]'
                        }`}
                      >
                        <div>
                          {/* Top Card Row: Name on Left + Package & Lime Badge + Arrow on Right */}
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-sans text-[11px] sm:text-[15px] font-bold tracking-[-0.015em] text-[#06140A] truncate">
                              {item.name}
                            </span>

                            <div className="flex items-center gap-1 sm:gap-2 shrink-0">
                              <span className="px-1.5 sm:px-2 py-0.5 rounded-[5px] sm:rounded-[6px] bg-[#D8FF9E] border border-[#1B6E3A]/15 text-[#1F3F09] font-sans text-[8.5px] sm:text-[10px] font-extrabold tracking-[0.04em] uppercase leading-tight whitespace-nowrap">
                                {item.packageName}
                              </span>
                              <ChevronRight
                                className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#0A200F]/45"
                                aria-hidden="true"
                              />
                            </div>
                          </div>

                          {/* Quote Body (Clearly Visible on Front Card, Peeking Softly Behind) */}
                          <p
                            className={`font-sans text-[10px] sm:text-[13.5px] leading-[1.45] sm:leading-relaxed mt-1.5 sm:mt-2.5 line-clamp-3 transition-opacity duration-300 ${
                              isFront
                                ? 'text-[#0A200F]/82'
                                : 'text-[#0A200F]/35 blur-[0.5px]'
                            }`}
                          >
                            “{item.quote}”
                          </p>
                        </div>

                        {isFront && (
                          <div className="mt-1.5 sm:mt-2.5 flex items-center justify-between text-[9.5px] sm:text-[11px] text-[#0A200F]/55">
                            <span>
                              {item.area} · {item.rating}
                            </span>
                            <span className="text-[#1B6E3A] font-semibold tabular-nums">
                              {String(activeIndex + 1).padStart(2, '0')} /{' '}
                              {String(total).padStart(2, '0')}
                            </span>
                          </div>
                        )}
                      </motion.article>
                    );
                  })}
                </AnimatePresence>
              </div>
            </motion.div>
          </div>
        </motion.div>

        {/* Subtle Deck Controls */}
        <div className="mt-2 sm:mt-4 flex flex-col items-center">
          <div className="inline-flex items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => handleStep(-1)}
              aria-label="Testimoni sebelumnya"
              className="w-7 h-7 sm:w-8 sm:h-8 rounded-full border border-[#0A2210]/12 bg-white hover:bg-[#F3F7F4] text-[#06140A] flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B6E3A]"
            >
              <ChevronLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
            </button>
            <span className="font-sans text-[11px] sm:text-xs font-medium text-[#0A200F]/55 tabular-nums">
              {String(activeIndex + 1).padStart(2, '0')} /{' '}
              {String(total).padStart(2, '0')}
            </span>
            <button
              type="button"
              onClick={() => handleStep(1)}
              aria-label="Testimoni berikutnya"
              className="w-7 h-7 sm:w-8 sm:h-8 rounded-full border border-[#0A2210]/12 bg-white hover:bg-[#F3F7F4] text-[#06140A] flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B6E3A]"
            >
              <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

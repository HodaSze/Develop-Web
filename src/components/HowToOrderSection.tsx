import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import { ArrowRight, Check, ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

interface HowToOrderSectionProps {
  selectedArea: string | null;
  onNavigateSection: (sectionId: string) => void;
}

interface OrderStep {
  number: string;
  title: string;
  description: string;
  targetSectionId: string;
  ctaLabel: string;
}

const ORDER_STEPS: OrderStep[] = [
  {
    number: '01',
    title: 'Lihat area apakah tercover atau tidak',
    description:
      'Masukkan kecamatan, jalan, atau kampus di kolom Cek Area untuk memastikan alamat masuk jangkauan gratis ongkir.',
    targetSectionId: 'cek-area',
    ctaLabel: 'Cek Area',
  },
  {
    number: '02',
    title: 'Cek menu mingguan',
    description:
      'Telusuri jadwal masakan harian Senin sampai Jumat untuk sesi Lunch dan Dinner di tiap jenis paket.',
    targetSectionId: 'menu',
    ctaLabel: 'Lihat Menu',
  },
  {
    number: '03',
    title: 'Lihat jenis paket dan pricelist, pilih sesuai kebutuhan',
    description:
      'Buka kartu paket untuk melihat harga Box Reusable atau Disposable, durasi makan, serta Menu Add On opsional.',
    targetSectionId: 'paket',
    ctaLabel: 'Pilih Paket',
  },
  {
    number: '04',
    title: 'Mengisi form order di section order',
    description:
      'Lengkapi data pengiriman, durasi langganan, dan catatan pantangan di Form Order untuk konfirmasi jadwal.',
    targetSectionId: 'order',
    ctaLabel: 'Isi Form Order',
  },
];

export default function HowToOrderSection({
  selectedArea,
  onNavigateSection,
}: HowToOrderSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const prefersReducedMotion = useReducedMotion();

  const [activeIndex, setActiveIndex] = useState(0);
  const [isAutoPaused, setIsAutoPaused] = useState(false);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 70,
    damping: 24,
    restDelta: 0.001,
  });

  const ambientY = useTransform(smoothProgress, [0, 1], [-48, 48]);
  const headerY = useTransform(smoothProgress, [0, 0.5, 1], [32, 0, -24]);
  const listY = useTransform(smoothProgress, [0, 0.5, 1], [52, 0, -34]);
  const sectionOpacity = useTransform(
    smoothProgress,
    [0.04, 0.2, 0.86, 0.98],
    [0.2, 1, 1, 0.45]
  );

  useEffect(() => {
    if (prefersReducedMotion || isAutoPaused) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % ORDER_STEPS.length);
    }, 4400);
    return () => window.clearInterval(timer);
  }, [prefersReducedMotion, isAutoPaused]);

  const handleSelectStep = (idx: number) => {
    setActiveIndex(idx);
    setIsAutoPaused(true);
  };

  const handleCycleStep = (delta: number) => {
    setActiveIndex(
      (prev) => (prev + delta + ORDER_STEPS.length) % ORDER_STEPS.length
    );
    setIsAutoPaused(true);
  };

  return (
    <section
      id="cara-order"
      ref={sectionRef}
      aria-label="Cara Pemesanan Daily Catering Jogja"
      onMouseEnter={() => setIsAutoPaused(true)}
      onMouseLeave={() => setIsAutoPaused(false)}
      className="relative min-h-[100dvh] w-full overflow-hidden bg-white flex flex-col justify-center pt-20 pb-16 sm:py-28 border-t border-[#0A2210]/[0.07] snap-start scroll-mt-0"
    >
      {/* Subtle Ambient Botanical Glow Moving in Counter-Parallax */}
      <motion.div
        aria-hidden="true"
        style={prefersReducedMotion ? undefined : { y: ambientY }}
        className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[78vw] max-w-4xl h-[46vh] rounded-full blur-[90px] will-change-transform"
      >
        <div
          className="w-full h-full rounded-full"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(216, 255, 158, 0.24) 0%, rgba(27, 110, 58, 0.06) 55%, rgba(255, 255, 255, 0) 80%)',
          }}
        />
      </motion.div>

      <motion.div
        style={prefersReducedMotion ? undefined : { opacity: sectionOpacity }}
        className="relative z-10 w-full max-w-5xl mx-auto px-5 sm:px-8"
      >
        {/* Minimalist Editorial Header */}
        <motion.div
          style={prefersReducedMotion ? undefined : { y: headerY }}
          className="flex flex-row items-end justify-between gap-3 sm:gap-4 mb-6 sm:mb-10 will-change-transform"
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
                How to{' '}
              </span>
              <span className="font-sans font-extrabold not-italic tracking-[-0.04em]">
                Order
              </span>
            </h2>
            <p className="font-sans text-xs sm:text-base text-[#0A200F]/60 mt-1.5 sm:mt-2 max-w-[235px] sm:max-w-xl">
              Empat langkah easy Dailycious untuk pesan catering melalui website.
            </p>
          </div>

          <div className="inline-flex items-center gap-2 sm:gap-3 self-end shrink-0">
            <span className="font-sans text-[11px] sm:text-xs font-medium text-[#0A200F]/50 tabular-nums">
              {ORDER_STEPS[activeIndex]?.number} / 0{ORDER_STEPS.length}
            </span>
            <div className="inline-flex items-center gap-1 sm:gap-1.5">
              <button
                type="button"
                onClick={() => handleCycleStep(-1)}
                aria-label="Langkah pemesanan sebelumnya"
                className="w-7 h-7 sm:w-8 sm:h-8 rounded-full border border-[#0A2210]/12 bg-white hover:bg-[#F5F8F5] text-[#06140A] flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => handleCycleStep(1)}
                aria-label="Langkah pemesanan berikutnya"
                className="w-7 h-7 sm:w-8 sm:h-8 rounded-full border border-[#0A2210]/12 bg-white hover:bg-[#F5F8F5] text-[#06140A] flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </motion.div>

        {/* Minimalist Animated Step Track + Hairline Editorial List (Zero Cards) */}
        <motion.div
          style={prefersReducedMotion ? undefined : { y: listY }}
          className="will-change-transform"
        >
          {/* 4-Segment Animated Progress Line */}
          <div
            role="tablist"
            aria-label="Pilih langkah pemesanan"
            className="grid grid-cols-4 gap-1.5 sm:gap-3 mb-1 sm:mb-2"
          >
            {ORDER_STEPS.map((step, idx) => {
              const isActive = idx === activeIndex;
              return (
                <button
                  key={`track-${step.number}`}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-label={`Langkah ${step.number}: ${step.title}`}
                  onClick={() => handleSelectStep(idx)}
                  className="group relative py-2 sm:py-2.5 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B6E3A]"
                >
                  <div className="relative h-[2px] w-full bg-[#0A2210]/10 overflow-hidden rounded-full">
                    {isActive && (
                      <motion.div
                        layoutId="how-to-order-progress-line"
                        transition={
                          prefersReducedMotion
                            ? { duration: 0 }
                            : { type: 'spring', stiffness: 320, damping: 30 }
                        }
                        className="absolute inset-0 bg-[#1B6E3A] rounded-full"
                      />
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Open Editorial Hairline Rows */}
          <ol className="divide-y divide-[#0A2210]/10 border-b border-[#0A2210]/10">
            {ORDER_STEPS.map((step, idx) => {
              const isActive = idx === activeIndex;
              const stepOneAreaConfirmed = idx === 0 && Boolean(selectedArea);

              return (
                <motion.li
                  key={step.number}
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{
                    duration: 0.35,
                    delay: prefersReducedMotion ? 0 : idx * 0.05,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  onMouseEnter={() => handleSelectStep(idx)}
                  onClick={() => handleSelectStep(idx)}
                  className="group relative py-3.5 sm:py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-8 cursor-pointer transition-colors"
                >
                  {/* Step Index + Content */}
                  <div className="flex items-start sm:items-center gap-3 sm:gap-7 flex-1 min-w-0">
                    {/* Number with Smooth Spring Lime Highlight */}
                    <div className="relative w-8 h-8 sm:w-11 sm:h-11 flex items-center justify-center shrink-0">
                      {isActive && (
                        <motion.span
                          layoutId="how-to-order-number-highlight"
                          transition={
                            prefersReducedMotion
                              ? { duration: 0 }
                              : { type: 'spring', stiffness: 300, damping: 28 }
                          }
                          aria-hidden="true"
                          className="absolute inset-0 rounded-full bg-[#D8FF9E]"
                        />
                      )}
                      <span
                        className={`relative z-10 font-editorial italic text-base sm:text-2xl tabular-nums transition-colors duration-300 ${
                          isActive
                            ? 'text-[#06140A] font-medium'
                            : 'text-[#0A200F]/35 group-hover:text-[#06140A]/70'
                        }`}
                      >
                        {step.number}
                      </span>
                    </div>

                    {/* Step Title & Concise Explanation */}
                    <motion.div
                      animate={
                        prefersReducedMotion
                          ? undefined
                          : { x: isActive ? 4 : 0 }
                      }
                      transition={{
                        type: 'spring',
                        stiffness: 340,
                        damping: 28,
                      }}
                      className="flex-1 min-w-0"
                    >
                      <h3
                        className={`font-sans text-[13.5px] sm:text-[18px] font-bold tracking-[-0.02em] leading-snug transition-colors duration-300 ${
                          isActive
                            ? 'text-[#06140A]'
                            : 'text-[#06140A]/75 group-hover:text-[#06140A]'
                        }`}
                      >
                        {step.title}
                      </h3>
                      <p
                        className={`font-sans text-[11px] sm:text-sm leading-relaxed mt-0.5 sm:mt-1 transition-colors duration-300 max-w-2xl ${
                          isActive
                            ? 'text-[#0A200F]/72'
                            : 'text-[#0A200F]/48 group-hover:text-[#0A200F]/65'
                        }`}
                      >
                        {step.description}
                      </p>

                      {stepOneAreaConfirmed && (
                        <p className="mt-1 sm:mt-1.5 inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-medium text-[#1B6E3A]">
                          <Check className="w-3 h-3 sm:w-3.5 sm:h-3.5" aria-hidden="true" />
                          <span>Area terdeteksi: {selectedArea}</span>
                        </p>
                      )}
                    </motion.div>
                  </div>

                  {/* Minimalist Direct Section Link */}
                  <div className="pl-[44px] sm:pl-0 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSelectStep(idx);
                        onNavigateSection(step.targetSectionId);
                      }}
                      className={`inline-flex items-center gap-1.5 text-[11px] sm:text-[13px] font-semibold transition-all cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B6E3A] ${
                        isActive
                          ? 'text-[#1B6E3A] hover:text-[#06140A]'
                          : 'text-[#0A200F]/45 group-hover:text-[#1B6E3A]'
                      }`}
                    >
                      <span>{step.ctaLabel}</span>
                      <ArrowRight
                        className={`w-3.5 h-3.5 transition-transform duration-200 ${
                          isActive
                            ? 'translate-x-0.5'
                            : 'group-hover:translate-x-0.5'
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  </div>
                </motion.li>
              );
            })}
          </ol>
        </motion.div>
      </motion.div>
    </section>
  );
}

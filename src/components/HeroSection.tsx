import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import { ArrowDown } from 'lucide-react';
import { useRef } from 'react';
import CoveredAreaChecker from './CoveredAreaChecker';

interface HeroSectionProps {
  onExploreAbout: () => void;
  onOrderClick: () => void;
  selectedArea: string | null;
  onSelectArea: (area: string | null) => void;
  hasMapsApiKey: boolean;
}

export default function HeroSection({
  onExploreAbout,
  onOrderClick,
  selectedArea,
  onSelectArea,
  hasMapsApiKey,
}: HeroSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const prefersReducedMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 60,
    damping: 22,
    restDelta: 0.001,
  });

  const ambientY = useTransform(smoothProgress, [0, 1], [-55, 55]);
  const headerY = useTransform(smoothProgress, [0, 0.5, 1], [34, 0, -26]);
  const checkerY = useTransform(smoothProgress, [0, 0.5, 1], [54, 0, -38]);
  const cueY = useTransform(smoothProgress, [0, 0.5, 1], [24, 0, -16]);
  const contentOpacity = useTransform(
    smoothProgress,
    [0.04, 0.24, 0.86, 1],
    [0.25, 1, 1, 0.45]
  );

  return (
    <section
      id="cek-area"
      ref={sectionRef}
      aria-label="Cek Area Tercover Daily Catering Jogja"
      className="relative min-h-[100dvh] w-full overflow-hidden flex flex-col justify-between pt-20 sm:pt-28 pb-16 sm:pb-10 bg-white snap-start scroll-mt-0"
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
              'radial-gradient(ellipse at center, rgba(216, 255, 158, 0.24) 0%, rgba(27, 110, 58, 0.06) 55%, rgba(255, 255, 255, 0) 80%)',
          }}
        />
      </motion.div>

      {/* Vertically Centered Area Tercover Header + Frosted Glass Search Bar */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-center w-full py-4 sm:py-8">
        <motion.div
          style={
            prefersReducedMotion ? undefined : { opacity: contentOpacity }
          }
          className="w-full max-w-5xl mx-auto flex flex-col items-center text-center px-5 sm:px-8"
        >
          <motion.div
            style={prefersReducedMotion ? undefined : { y: headerY }}
            className="flex flex-col items-center will-change-transform"
          >
            <motion.p
              initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
              className="font-sans text-[10.5px] sm:text-[13px] font-medium tracking-[0.08em] text-[#0A200F]/65 mb-1.5 sm:mb-2.5"
            >
              FREE DELIVERY
            </motion.p>

            <motion.h2
              initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
              className="text-[#06140A] tracking-[-0.03em] leading-[1.08] mb-2.5 sm:mb-3.5"
              style={{
                fontSize: 'clamp(1.5rem, 3.6vw, 2.75rem)',
                textWrap: 'balance',
              }}
            >
              <span className="font-editorial italic font-normal tracking-[-0.02em] text-black">
                Area{' '}
              </span>
              <span className="font-sans font-extrabold not-italic tracking-[-0.04em] text-black">
                Tercover
              </span>
            </motion.h2>

            <motion.p
              initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ duration: 0.7, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
              className="font-sans text-xs sm:text-base text-[#0A200F]/65 max-w-[295px] sm:max-w-xl leading-relaxed mb-6 sm:mb-9"
            >
              Cek jangkauan pengantaran gratis ongkir di Yogyakarta &amp; sekitar
              kampus.
            </motion.p>
          </motion.div>

          <motion.div
            style={prefersReducedMotion ? undefined : { y: checkerY }}
            className="w-full will-change-transform"
          >
            <CoveredAreaChecker
              selectedArea={selectedArea}
              onSelectArea={onSelectArea}
              onProceedToOrder={onOrderClick}
              hasMapsApiKey={hasMapsApiKey}
            />

            {/* Minimalist Delivery Hours Text */}
            <div className="mt-4 sm:mt-5 flex flex-col items-center">
              <div className="flex flex-wrap items-center justify-center gap-x-2 sm:gap-x-2.5 gap-y-1 text-[11px] sm:text-sm text-[#0A200F]/65 tabular-nums">
                <span className="font-medium text-[#06140A]">Lunch</span>
                <span>10.00–13.00 WIB</span>
                <span aria-hidden="true" className="text-[#0A200F]/25">
                  ·
                </span>
                <span className="font-medium text-[#06140A]">Dinner</span>
                <span>16.00–19.00 WIB</span>
              </div>
            </div>
          </motion.div>
        </motion.div>
      </div>

      {/* Bottom Scroll Cue to Menu */}
      <motion.div
        style={prefersReducedMotion ? undefined : { y: cueY }}
        className="relative z-10 flex justify-center px-6 pt-2 will-change-transform"
      >
        <button
          type="button"
          onClick={onExploreAbout}
          aria-label="Gulir ke cara pemesanan"
          className="inline-flex items-center gap-2 sm:gap-2.5 text-[10px] sm:text-[11px] font-semibold tracking-[0.12em] uppercase text-[#0A200F]/55 hover:text-[#06140A] transition-colors cursor-pointer py-1.5 sm:py-2 px-3"
        >
          <span>SCROLL DOWN</span>
          <span className="inline-flex items-center justify-center w-5 h-5 rounded-full border border-[#0A2210]/18 bg-[#F7FAF7]">
            <ArrowDown className="w-3 h-3" />
          </span>
        </button>
      </motion.div>
    </section>
  );
}

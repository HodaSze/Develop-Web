import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import { useRef } from 'react';

export default function ParallaxRevealSection() {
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

  const glowY = useTransform(smoothProgress, [0, 1], ['-24%', '24%']);
  const glowScale = useTransform(smoothProgress, [0, 1], [0.92, 1.12]);

  const signatureY = useTransform(smoothProgress, [0, 0.5, 1], [44, 0, -40]);
  const signatureOpacity = useTransform(
    smoothProgress,
    [0.06, 0.28, 0.72, 0.94],
    [0, 1, 1, 0.15]
  );

  const statementY = useTransform(smoothProgress, [0, 0.5, 1], [72, 0, -56]);
  const statementOpacity = useTransform(
    smoothProgress,
    [0.14, 0.36, 0.74, 0.96],
    [0, 1, 1, 0.15]
  );
  const statementScale = useTransform(
    smoothProgress,
    [0.14, 0.38, 0.72, 0.96],
    [0.975, 1, 1, 0.98]
  );

  const bottomMistOpacity = useTransform(smoothProgress, [0.55, 0.9], [0, 1]);

  return (
    <section
      id="tentang"
      ref={sectionRef}
      aria-label="Tentang Daily Catering Jogja"
      className="relative min-h-[100dvh] w-full overflow-hidden flex items-center justify-center py-20 md:py-32 snap-start scroll-mt-0"
      style={{
        background:
          'linear-gradient(180deg, #092B15 0%, #114A27 38%, #1B6E3A 76%, #297B48 100%)',
      }}
    >
      {/* Atmospheric Soft Parallax Glow */}
      <motion.div
        aria-hidden="true"
        style={
          prefersReducedMotion ? undefined : { y: glowY, scale: glowScale }
        }
        className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[85vw] max-w-4xl h-[55vh] rounded-full blur-[95px] will-change-transform"
      >
        <div
          className="w-full h-full rounded-full"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(255, 255, 255, 0.09) 0%, rgba(46, 158, 86, 0.16) 52%, rgba(9, 43, 21, 0) 80%)',
          }}
        />
      </motion.div>

      {/* Scroll-Driven Soft Sage Mist at Bottom Transition into Section 3 */}
      {!prefersReducedMotion && (
        <motion.div
          aria-hidden="true"
          style={{ opacity: bottomMistOpacity }}
          className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-b from-transparent to-[#E3EEE7]/25"
        />
      )}

      {/* Clean Minimalist All-White Lockup */}
      <div className="relative z-10 w-full max-w-5xl mx-auto px-5 sm:px-8 text-center flex flex-col items-center">
        {/* Logo + Stacked 3-Line Signature */}
        <motion.div
          style={
            prefersReducedMotion
              ? undefined
              : { y: signatureY, opacity: signatureOpacity }
          }
          className="mb-6 sm:mb-10 flex flex-col items-center will-change-transform"
        >
          <img
            src="/assets/aistudio/icon_4x_2d0b0f1e.webp"
            alt="Daily Catering Jogja"
            referrerPolicy="no-referrer"
            className="w-7 h-7 sm:w-9 sm:h-9 object-contain mb-2.5 sm:mb-3.5"
          />
          <p className="font-sans font-normal text-white text-xs sm:text-sm leading-[1.5] tracking-[-0.01em]">
            <span className="block">Daily Catering Jogja©</span>
            <span className="block text-white/90">Yogyakarta</span>
            <span className="block text-white/85">Sejak 2022</span>
          </p>
        </motion.div>

        {/* Standard Editorial Measure Sentence-Case Justified Statement */}
        <motion.h2
          style={{
            ...(prefersReducedMotion
              ? undefined
              : {
                  y: statementY,
                  opacity: statementOpacity,
                  scale: statementScale,
                }),
            fontSize: 'clamp(0.875rem, 1.75vw, 1.35rem)',
          }}
          className="font-sans font-normal tracking-[-0.01em] leading-[1.68] sm:leading-[1.75] text-white text-justify [text-align-last:center] max-w-[310px] sm:max-w-2xl mx-auto will-change-transform"
        >
          Berawal dari kontrakan sederhana di Yogyakarta pada 2022 dengan 15
          pelanggan per hari, Daily Catering Jogja kini tumbuh dipercaya oleh
          ribuan pelanggan. Sebuah perjalanan yang membuktikan bahwa hal besar
          selalu berawal dari langkah kecil, dibangun dengan dedikasi,
          ketulusan, dan kepercayaan.
        </motion.h2>
      </div>
    </section>
  );
}

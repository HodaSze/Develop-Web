import { Instagram, ShieldCheck } from 'lucide-react';
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import { useRef } from 'react';

interface FooterProps {
  onOpenAdmin?: () => void;
}

export default function Footer({ onOpenAdmin }: FooterProps) {
  const footerRef = useRef<HTMLElement>(null);
  const prefersReducedMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: footerRef,
    offset: ['start end', 'end end'],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 70,
    damping: 24,
    restDelta: 0.001,
  });

  const innerOpacity = useTransform(smoothProgress, [0, 0.7], [0.65, 1]);
  const glowY = useTransform(smoothProgress, [0, 1], [20, 0]);

  return (
    <footer
      id="kontak"
      ref={footerRef}
      className="relative overflow-hidden bg-[#06140A] text-white border-t border-white/10"
    >
      <motion.div
        aria-hidden="true"
        style={prefersReducedMotion ? undefined : { y: glowY }}
        className="pointer-events-none absolute -top-20 left-1/2 -translate-x-1/2 w-[70vw] max-w-3xl h-40 rounded-full blur-[90px] will-change-transform"
      >
        <div
          className="w-full h-full rounded-full"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(27, 110, 58, 0.35) 0%, rgba(6, 20, 10, 0) 75%)',
          }}
        />
      </motion.div>

      <motion.div
        style={prefersReducedMotion ? undefined : { opacity: innerOpacity }}
        className="relative z-10 max-w-5xl mx-auto px-5 sm:px-8 pt-6 pb-16 sm:py-8 will-change-transform"
      >
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5 sm:gap-3 text-[11px] sm:text-xs text-white/65">
          <p>
            © {new Date().getFullYear()} Daily Catering Jogja. Seluruh hak cipta
            dilindungi.
          </p>
          <div className="flex items-center gap-3.5 sm:gap-4">
            {onOpenAdmin && (
              <button
                type="button"
                onClick={onOpenAdmin}
                aria-label="Panel Admin"
                title="Panel Admin"
                className="group inline-flex items-center justify-center w-8 h-8 rounded-full border border-white/15 bg-white/[0.04] text-white/55 hover:border-[#D8FF9E]/50 hover:bg-[#D8FF9E]/12 hover:text-[#D8FF9E] transition-all duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D8FF9E]"
              >
                <ShieldCheck
                  className="w-4 h-4 transition-transform duration-200 group-hover:scale-105"
                  aria-hidden="true"
                />
              </button>
            )}
            <a
              href="https://www.instagram.com/dailycatering_jogja/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-white/80 hover:text-[#D8FF9E] transition-colors font-medium"
            >
              <Instagram className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>dailycatering_jogja</span>
            </a>
          </div>
        </div>
      </motion.div>
    </footer>
  );
}

import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';

interface OpenerOverlayProps {
  onFinished?: () => void;
}

const LIQUID_DROPLETS = [
  { startX: -72, startY: -54, size: 78, delay: 0.02 },
  { startX: 78, startY: -46, size: 68, delay: 0.07 },
  { startX: -62, startY: 64, size: 72, delay: 0.12 },
  { startX: 66, startY: 58, size: 64, delay: 0.05 },
];

export default function OpenerOverlay({ onFinished }: OpenerOverlayProps) {
  const prefersReducedMotion = useReducedMotion();
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const holdDuration = prefersReducedMotion ? 350 : 2350;
    const timer = window.setTimeout(() => {
      setVisible(false);
    }, holdDuration);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setVisible(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [prefersReducedMotion]);

  return (
    <AnimatePresence onExitComplete={onFinished}>
      {visible && (
        <motion.div
          key="opener-overlay"
          role="presentation"
          onClick={() => setVisible(false)}
          initial={{ y: '0%', opacity: 1 }}
          exit={
            prefersReducedMotion
              ? { opacity: 0, transition: { duration: 0.3 } }
              : {
                  y: '-115%',
                  transition: {
                    duration: 1.05,
                    ease: [0.76, 0, 0.24, 1],
                  },
                }
          }
          className="fixed inset-0 z-[100] flex items-center justify-center cursor-pointer select-none will-change-transform"
        >
          {/* SVG Gooey Filter for Coalescing Liquid Droplets */}
          <svg
            aria-hidden="true"
            width="0"
            height="0"
            className="absolute pointer-events-none"
          >
            <defs>
              <filter
                id="dcj-opener-liquid"
                x="-30%"
                y="-30%"
                width="160%"
                height="160%"
                colorInterpolationFilters="sRGB"
              >
                <feGaussianBlur
                  in="SourceGraphic"
                  stdDeviation="11"
                  result="blur"
                />
                <feColorMatrix
                  in="blur"
                  mode="matrix"
                  values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 24 -9"
                  result="goo"
                />
                <feBlend in="SourceGraphic" in2="goo" />
              </filter>
            </defs>
          </svg>

          {/* Main Sage-Emerald & White Mesh Surface */}
          <div className="relative w-full h-full overflow-hidden flex items-center justify-center bg-[#7BA88E]">
            {/* Ambient Mesh Layer */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 overflow-hidden"
            >
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'linear-gradient(135deg, #BFD4C8 0%, #6FA789 45%, #559676 72%, #A6C6B6 100%)',
                }}
              />

              <motion.div
                animate={
                  prefersReducedMotion
                    ? undefined
                    : {
                        scale: [1, 1.08, 1],
                        x: ['0%', '3%', '0%'],
                      }
                }
                transition={{
                  duration: 4.5,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
                className="absolute -top-[14%] -left-[12%] w-[62vw] h-[62vw] max-w-[820px] max-h-[820px] rounded-full blur-[95px] opacity-90 will-change-transform"
                style={{
                  background:
                    'radial-gradient(circle at 40% 40%, rgba(246, 250, 247, 0.95) 0%, rgba(202, 224, 212, 0.55) 50%, rgba(202, 224, 212, 0) 85%)',
                }}
              />

              <motion.div
                animate={
                  prefersReducedMotion
                    ? undefined
                    : {
                        scale: [1, 1.06, 1],
                        y: ['0%', '-2%', '0%'],
                      }
                }
                transition={{
                  duration: 5,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
                className="absolute top-[10%] left-[20%] w-[60vw] h-[65vh] rounded-full blur-[90px] opacity-90 will-change-transform"
                style={{
                  background:
                    'radial-gradient(ellipse at 50% 50%, #4E966E 0%, #63AB83 48%, rgba(99, 171, 131, 0) 82%)',
                }}
              />

              <motion.div
                animate={
                  prefersReducedMotion
                    ? undefined
                    : {
                        scale: [1.04, 0.96, 1.04],
                        x: ['0%', '-3%', '0%'],
                      }
                }
                transition={{
                  duration: 4.8,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
                className="absolute bottom-[-8%] right-[-8%] w-[54vw] h-[54vw] max-w-[740px] max-h-[740px] rounded-full blur-[95px] opacity-90 will-change-transform"
                style={{
                  background:
                    'radial-gradient(circle at 55% 55%, rgba(255, 255, 255, 0.96) 0%, rgba(210, 232, 222, 0.58) 46%, rgba(130, 188, 162, 0) 82%)',
                }}
              />
            </div>

            {/* Coalescing Liquid Droplet Pool Behind Center Logo */}
            {!prefersReducedMotion && (
              <motion.div
                aria-hidden="true"
                exit={{
                  scale: 0.72,
                  scaleY: 1.22,
                  opacity: 0,
                  y: -36,
                  transition: { duration: 0.42, ease: [0.4, 0, 1, 1] },
                }}
                className="pointer-events-none absolute inset-0 flex items-center justify-center"
              >
                <div
                  className="relative w-56 h-56 sm:w-72 sm:h-72 flex items-center justify-center scale-[0.76] sm:scale-100"
                  style={{ filter: 'url(#dcj-opener-liquid)' }}
                >
                  {/* Central Morphing Liquid Core */}
                  <motion.div
                    initial={{ scale: 0.25, opacity: 0 }}
                    animate={{
                      scale: [0.25, 1.15, 0.95, 1.04],
                      opacity: [0, 0.34, 0.24, 0.16],
                      borderRadius: [
                        '48% 52% 56% 44% / 50% 44% 56% 50%',
                        '56% 44% 46% 54% / 44% 56% 44% 56%',
                        '44% 56% 54% 46% / 54% 46% 54% 46%',
                        '50% 50% 50% 50% / 50% 50% 50% 50%',
                      ],
                    }}
                    transition={{
                      duration: 1.35,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className="w-40 h-40 sm:w-48 sm:h-48 bg-white/75"
                  />

                  {/* Four Outer Liquid Drops Flowing Inward & Merging */}
                  {LIQUID_DROPLETS.map((drop, index) => (
                    <motion.div
                      key={index}
                      initial={{
                        x: drop.startX,
                        y: drop.startY,
                        scale: 0.45,
                        opacity: 0.75,
                      }}
                      animate={{
                        x: [drop.startX, drop.startX * 0.22, 0],
                        y: [drop.startY, drop.startY * 0.22, 0],
                        scale: [0.45, 0.85, 0.2],
                        opacity: [0.75, 0.65, 0],
                      }}
                      transition={{
                        duration: 0.95,
                        delay: drop.delay,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      style={{
                        width: drop.size,
                        height: drop.size,
                      }}
                      className="absolute rounded-full bg-white/80"
                    />
                  ))}
                </div>
              </motion.div>
            )}

            {/* Concentric Fluid Water Ripple Rings as Logo Settles */}
            {!prefersReducedMotion && (
              <>
                <motion.div
                  aria-hidden="true"
                  initial={{ scale: 0.45, opacity: 0 }}
                  animate={{
                    scale: [0.45, 1.75],
                    opacity: [0, 0.45, 0],
                  }}
                  transition={{
                    duration: 1.35,
                    delay: 0.28,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className="pointer-events-none absolute w-28 h-28 sm:w-44 sm:h-44 rounded-full border border-white/55 will-change-transform"
                />
                <motion.div
                  aria-hidden="true"
                  initial={{ scale: 0.55, opacity: 0 }}
                  animate={{
                    scale: [0.55, 2.05],
                    opacity: [0, 0.3, 0],
                  }}
                  transition={{
                    duration: 1.5,
                    delay: 0.45,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className="pointer-events-none absolute w-28 h-28 sm:w-44 sm:h-44 rounded-full border border-[#D8FF9E]/55 will-change-transform"
                />
              </>
            )}

            {/* Centered Logo Emerging Fluidly from Liquid Blur to Sharp */}
            <motion.div
              initial={
                prefersReducedMotion
                  ? false
                  : {
                      opacity: 0,
                      scale: 0.62,
                      scaleY: 1.18,
                      y: 12,
                      filter: 'blur(16px)',
                    }
              }
              animate={
                prefersReducedMotion
                  ? { opacity: 1, scale: 1, y: 0 }
                  : {
                      opacity: [0, 1, 1],
                      scale: [0.62, 1.06, 1],
                      scaleY: [1.18, 0.96, 1],
                      y: [12, -2, 0],
                      filter: ['blur(16px)', 'blur(2px)', 'blur(0px)'],
                    }
              }
              exit={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : {
                      opacity: 0,
                      scale: 0.88,
                      scaleY: 1.18,
                      y: -44,
                      filter: 'blur(12px)',
                      transition: { duration: 0.42, ease: [0.4, 0, 1, 1] },
                    }
              }
              transition={{
                duration: 1.15,
                delay: 0.15,
                ease: [0.16, 1, 0.3, 1],
              }}
              className="relative z-10 flex items-center justify-center will-change-transform"
            >
              <img
                src="/assets/aistudio/icon_4x_2d0b0f1e.webp"
                alt="Daily Catering Jogja"
                referrerPolicy="no-referrer"
                className="w-20 h-20 sm:w-32 sm:h-32 md:w-36 md:h-36 object-contain bg-transparent drop-shadow-[0_8px_28px_rgba(12,48,26,0.22)]"
              />
            </motion.div>
          </div>

          {/* Flowing Liquid Wave Meniscus Hanging Below Curtain for Organic Exit Transition */}
          {!prefersReducedMotion && (
            <motion.svg
              aria-hidden="true"
              viewBox="0 0 1440 160"
              preserveAspectRatio="none"
              initial={{ scaleY: 0.35 }}
              exit={{
                scaleY: [0.35, 1.2, 0.6],
                transition: { duration: 0.95, ease: [0.76, 0, 0.24, 1] },
              }}
              className="pointer-events-none absolute top-[99.5%] left-0 w-full h-24 sm:h-32 md:h-40 origin-top will-change-transform"
            >
              <defs>
                <linearGradient id="dcj-opener-wave-grad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#65A77B" />
                  <stop offset="50%" stopColor="#5D9E7C" />
                  <stop offset="100%" stopColor="#B8D2C4" />
                </linearGradient>
              </defs>
              <path
                d="M0,0 L1440,0 L1440,36 C1200,138 960,155 720,96 C480,38 240,148 0,68 Z"
                fill="url(#dcj-opener-wave-grad)"
              />
            </motion.svg>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

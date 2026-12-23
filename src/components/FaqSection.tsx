import {
  AnimatePresence,
  motion,
  PanInfo,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  Variants,
} from 'motion/react';
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  MessageCircle,
} from 'lucide-react';
import { useRef, useState } from 'react';

interface FaqItem {
  id: string;
  topic: string;
  question: string;
  answer: string;
  highlights: string[];
  targetSectionId?: string;
  targetLabel?: string;
}

const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'faq-cara-pesan-wa',
    topic: 'Pemesanan WA',
    question: 'Bagaimana alur pemesanan di Daily Catering Jogja?',
    answer:
      'Semua pemesanan diproses langsung melalui WhatsApp resmi Daily Catering Jogja. Dailycious cukup cek menu mingguan, pilih paket & kemasan, tentukan sesi Lunch atau Dinner, lalu kirim format pesanan yang sudah disiapkan ke WhatsApp Minday.',
    highlights: [
      'Tanpa ribet formulir panjang — langsung terhubung dengan Minday',
      'Bisa konsultasi pilihan paket, alergi, maupun jadwal mulai langganan',
    ],
    targetSectionId: 'order',
    targetLabel: 'Ke Form Order',
  },
  {
    id: 'faq-jam-antar',
    topic: 'Pengantaran & Kemasan',
    question: 'Pukul berapa jadwal pengantaran sesi Lunch dan Dinner?',
    answer:
      'Tim kurir kami mengantar dalam dua jendela pengantaran harian agar makanan tiba dalam kondisi hangat dan segar. Pengantaran berjalan sesuai rute driver sehingga tidak bisa request jam pengantaran khusus.',
    highlights: [
      'Catering Lunch diantar pukul 10.00 – 13.00 WIB',
      'Catering Dinner diantar pukul 16.00 – 19.00 WIB',
      'Tidak bisa request jam pengantaran, driver OTW sesuai rute',
    ],
  },
  {
    id: 'faq-kemasan-reusable',
    topic: 'Pengantaran & Kemasan',
    question: 'Apa beda kemasan Box Reusable dan Disposable?',
    answer:
      'Box Reusable menggunakan wadah mealbox pakai ulang yang higienis dan lebih hemat untuk langganan, sedangkan Disposable memakai kemasan food-grade sekali pakai yang praktis tanpa pengembalian wadah.',
    highlights: [
      'Paket Harian 1 (1x antar) & Harian 2 (2x antar) khusus kemasan Disposable',
      'Box Reusable tersedia mulai paket 5x, 10x, 20x, hingga 40x Makan',
      'Box Reusable dikembalikan dalam keadaan bersih di pengantaran selanjutnya',
    ],
    targetSectionId: 'paket',
    targetLabel: 'Lihat Pricelist',
  },
  {
    id: 'faq-free-carb',
    topic: 'Menu & Paket',
    question: 'Apakah saya bisa memilih jenis karbohidrat sendiri?',
    answer:
      'Bisa! Seluruh paket personal (kecuali Paket Fampack porsi keluarga) mendapatkan fasilitas Free pilih carb sesuai selera dan target nutrisi Dailycious.',
    highlights: [
      'Pilihan gratis: Nasi Putih, Nasi Merah, atau Kentang Rebus',
      'Cukup cantumkan pilihan karbohidrat saat konfirmasi di WhatsApp',
    ],
  },
  {
    id: 'faq-rotasi-menu',
    topic: 'Menu & Paket',
    question: 'Apakah menu Lunch dan Dinner selalu berbeda setiap hari?',
    answer:
      'Ya, kami menyusun rotasi menu dari hari Senin sampai Jumat dengan hidangan berbeda antara sesi Lunch dan Dinner pada ketujuh paket agar Dailycious tidak pernah bosan.',
    highlights: [
      'Jadwal Senin–Jumat diperbarui rutin setiap pekan',
      'Tersedia menu rumahan Nusantara hingga menu diet rendah minyak',
    ],
    targetSectionId: 'menu',
    targetLabel: 'Cek Menu Mingguan',
  },
  {
    id: 'faq-pilih-paket',
    topic: 'Menu & Paket',
    question: 'Bagaimana cara memilih paket yang paling cocok untuk kebutuhan saya?',
    answer:
      'Daily Catering Jogja menyediakan 7 pilihan paket yang dapat disesuaikan dengan porsi dan tujuan harian Dailycious: Reguler untuk harian seimbang, Funsize untuk porsi ringkas, Bigsize untuk porsi ekstra, Fampack untuk paket lauk tanpa nasi, serta Diet, Funhealthy, dan Freshealthy untuk gaya hidup sehat.',
    highlights: [
      'Klik kartu paket di Pricelist untuk rincian harga lengkap',
      'Tersedia pilihan Harian 1 hingga langganan 40x Makan',
    ],
    targetSectionId: 'paket',
    targetLabel: 'Bandingkan Paket',
  },
  {
    id: 'faq-jeda-langganan',
    topic: 'Pemesanan WA',
    question: 'Bagaimana jika ada hari saya sedang ke luar kota atau ingin skip makan?',
    answer:
      'Kuota langganan Dailycious (5x, 10x, 20x, atau 40x Makan) sangat fleksibel. Untuk ketentuan skip catering dan deposit, Dailycious dapat mengonfirmasi ke Minday melalui WhatsApp maksimal H-1 sebelum jam 20.00.',
    highlights: [
      'Ketentuan skip catering dan deposit bisa konfirmasi ke Minday maksimal H-1 sebelum jam 20.00',
      'Sisa kuota makan tidak hangus jika dikonfirmasi sebelum batas waktu',
      'Bisa ubah alamat kirim sementara di area Yogyakarta',
    ],
  },
  {
    id: 'faq-area-antar-jogja',
    topic: 'Pengantaran & Kemasan',
    question: 'Area mana saja yang tercover dan apakah ada biaya ongkos kirim?',
    answer:
      'Kami melayani pengantaran gratis ongkir untuk berbagai kawasan dalam Ringroad dan area kampus Yogyakarta seperti Jakal, Pogung, UGM, UNY, Seturan, Babarsari, Condongcatur, Malioboro, hingga area UMY dan UAD.',
    highlights: [
      'Gratis ongkir untuk seluruh area tercover Yogyakarta',
      'Share lokasi akurat cukup dikirim saat chat di WhatsApp',
    ],
    targetSectionId: 'cek-area',
    targetLabel: 'Cek Area Tercover',
  },
];

const VISIBLE_STACK_DEPTH = 3;
const MINDAY_WHATSAPP_NUMBER = '628972949200';

interface CardVariantProps {
  direction: 1 | -1;
  offset: number;
}

const stackCardVariants: Variants = {
  enter: ({ direction, offset }: CardVariantProps) =>
    direction === 1
      ? {
          opacity: 0,
          y: offset * 14 + 22,
          scale: 1 - offset * 0.036 - 0.03,
        }
      : {
          opacity: 0,
          y: -58,
          scale: 0.96,
        },
  center: ({ offset }: CardVariantProps) => ({
    opacity: offset === 0 ? 1 : offset === 1 ? 0.72 : 0.44,
    y: offset * 14,
    scale: 1 - offset * 0.036,
  }),
  exit: ({ direction, offset }: CardVariantProps) =>
    direction === 1
      ? {
          opacity: 0,
          y: -66,
          scale: 0.96,
          transition: {
            duration: 0.38,
            ease: [0.22, 1, 0.36, 1],
          },
        }
      : {
          opacity: 0,
          y: offset * 14 + 22,
          scale: 1 - offset * 0.036 - 0.03,
          transition: {
            duration: 0.32,
            ease: [0.22, 1, 0.36, 1],
          },
        },
};

export default function FaqSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const prefersReducedMotion = useReducedMotion();
  const isDraggingRef = useRef(false);

  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [customQuestion, setCustomQuestion] = useState('');
  const [waButtonHovered, setWaButtonHovered] = useState(false);

  // Scroll-linked subtle parallax & stack breathing without locking page scroll
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 70,
    damping: 24,
    restDelta: 0.001,
  });

  const ambientY = useTransform(smoothProgress, [0, 1], [-46, 46]);
  const headerY = useTransform(smoothProgress, [0, 0.5, 1], [26, 0, -18]);
  const deckY = useTransform(smoothProgress, [0, 0.5, 1], [44, 0, -28]);
  const deckOpacity = useTransform(
    smoothProgress,
    [0.04, 0.22, 0.85, 0.98],
    [0.25, 1, 1, 0.5]
  );

  const totalItems = FAQ_ITEMS.length;

  const handleStep = (delta: 1 | -1) => {
    setDirection(delta);
    setActiveIndex((prev) => (prev + delta + totalItems) % totalItems);
  };

  const handleVerticalDragEnd = (
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    const swipeThreshold = 34;
    if (info.offset.y < -swipeThreshold || info.velocity.y < -240) {
      handleStep(1);
    } else if (info.offset.y > swipeThreshold || info.velocity.y > 240) {
      handleStep(-1);
    }
    window.setTimeout(() => {
      isDraggingRef.current = false;
    }, 60);
  };

  const handleJumpSection = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const trimmedQuestion = customQuestion.trim();
  const waMessage = trimmedQuestion
    ? `Halo Minday Daily Catering Jogja, saya ingin bertanya:\n${trimmedQuestion}`
    : 'Halo Minday Daily Catering Jogja! Saya ingin bertanya lebih lanjut mengenai layanan cateringnya.';
  const mindayWaHref = `https://wa.me/${MINDAY_WHATSAPP_NUMBER}?text=${encodeURIComponent(
    waMessage
  )}`;

  const visibleStack = Array.from(
    { length: VISIBLE_STACK_DEPTH },
    (_, offset) => {
      const itemIndex = (activeIndex + offset) % totalItems;
      return {
        item: FAQ_ITEMS[itemIndex],
        itemIndex,
        offset,
      };
    }
  );

  return (
    <section
      id="faq"
      ref={sectionRef}
      aria-label="Pertanyaan yang Sering Diajukan"
      className="relative min-h-[100dvh] w-full overflow-hidden bg-white text-[#06140A] flex flex-col justify-center pt-20 pb-16 sm:py-28 border-t border-[#0A2210]/[0.07] snap-start scroll-mt-0"
    >
      {/* Subtle Botanical & Warm Neutral Backdrop behind Frosted Glass Stack */}
      <motion.div
        aria-hidden="true"
        style={prefersReducedMotion ? undefined : { y: ambientY }}
        className="pointer-events-none absolute left-1/2 top-[52%] -translate-x-1/2 -translate-y-1/2 w-[90vw] max-w-4xl h-[440px] rounded-full blur-[90px] will-change-transform"
      >
        <div
          className="w-full h-full rounded-full"
          style={{
            background:
              'radial-gradient(ellipse at 30% 45%, rgba(216, 255, 158, 0.42) 0%, rgba(196, 219, 198, 0.34) 38%, rgba(186, 178, 166, 0.24) 66%, rgba(255, 255, 255, 0) 82%)',
          }}
        />
      </motion.div>

      <motion.div
        style={prefersReducedMotion ? undefined : { opacity: deckOpacity }}
        className="relative z-10 w-full max-w-4xl mx-auto px-5 sm:px-8"
      >
        {/* Minimalist Editorial Header + Compact Up/Down Stack Controls */}
        <motion.div
          style={prefersReducedMotion ? undefined : { y: headerY }}
          className="flex flex-row items-end justify-between gap-3 sm:gap-4 mb-4 sm:mb-6 max-w-3xl mx-auto will-change-transform"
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
                Frequently Asked{' '}
              </span>
              <span className="font-sans font-extrabold not-italic tracking-[-0.04em]">
                Questions
              </span>
            </h2>
            <p className="font-sans text-xs sm:text-base text-[#0A200F]/60 mt-1 sm:mt-1.5 max-w-[225px] sm:max-w-lg">
              Geser kartu ke atas atau gunakan tombol panah untuk melihat
              pertanyaan berikutnya.
            </p>
          </div>

          <div className="inline-flex items-center gap-2 sm:gap-2.5 self-end shrink-0">
            <span className="font-sans text-[11px] sm:text-xs font-medium text-[#0A200F]/55 tabular-nums">
              {String(activeIndex + 1).padStart(2, '0')} /{' '}
              {String(totalItems).padStart(2, '0')}
            </span>
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => handleStep(-1)}
                aria-label="Pertanyaan sebelumnya"
                className="w-7 h-7 sm:w-8 sm:h-8 rounded-full border border-[#0A2210]/12 bg-white/90 hover:bg-[#F3F7F4] text-[#06140A] flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B6E3A]"
              >
                <ChevronUp className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => handleStep(1)}
                aria-label="Pertanyaan berikutnya"
                className="w-7 h-7 sm:w-8 sm:h-8 rounded-full border border-[#0A2210]/12 bg-white/90 hover:bg-[#F3F7F4] text-[#06140A] flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B6E3A]"
              >
                <ChevronDown className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </motion.div>

        {/* Soft Scroll-Linked Glass Blurry Stacked Card Deck */}
        <motion.div
          style={prefersReducedMotion ? undefined : { y: deckY }}
          className="relative max-w-3xl mx-auto pb-7 sm:pb-10 will-change-transform"
        >
          <div className="relative grid grid-cols-1">
            <AnimatePresence
              mode="popLayout"
              custom={{ direction, offset: 0 }}
              initial={false}
            >
              {[...visibleStack].reverse().map(({ item, itemIndex, offset }) => {
                const isFront = offset === 0;

                return (
                  <motion.article
                    key={item.id}
                    custom={{ direction, offset }}
                    variants={prefersReducedMotion ? undefined : stackCardVariants}
                    initial={prefersReducedMotion ? false : 'enter'}
                    animate="center"
                    exit={prefersReducedMotion ? { opacity: 0 } : 'exit'}
                    transition={
                      prefersReducedMotion
                        ? { duration: 0 }
                        : {
                            type: 'spring',
                            stiffness: 170,
                            damping: 25,
                            mass: 0.9,
                          }
                    }
                    drag={isFront && !prefersReducedMotion ? 'y' : false}
                    dragConstraints={{ top: 0, bottom: 0 }}
                    dragElastic={0.28}
                    onDragStart={() => {
                      isDraggingRef.current = true;
                    }}
                    onDragEnd={isFront ? handleVerticalDragEnd : undefined}
                    style={{
                      zIndex: VISIBLE_STACK_DEPTH - offset,
                      transformOrigin: 'bottom center',
                    }}
                    role={isFront ? 'tabpanel' : undefined}
                    aria-hidden={!isFront}
                    aria-label={isFront ? item.question : undefined}
                    className={`col-start-1 row-start-1 min-h-[228px] sm:min-h-[282px] rounded-[20px] sm:rounded-[28px] border border-[#0A2210]/[0.08] px-4 py-4 sm:px-8 sm:py-7 flex flex-col justify-between select-none will-change-transform ${
                      isFront
                        ? 'pointer-events-auto bg-[#EEF2EE]/65 backdrop-blur-2xl backdrop-saturate-150 shadow-[0_10px_32px_-16px_rgba(10,34,16,0.12),inset_0_1px_1px_rgba(255,255,255,0.75)] cursor-grab active:cursor-grabbing'
                        : 'pointer-events-none bg-[#E7ECE8]/52 backdrop-blur-xl backdrop-saturate-125 shadow-[0_6px_20px_-14px_rgba(10,34,16,0.08)]'
                    }`}
                  >
                    <div>
                      {/* Minimalist Top Metadata Row */}
                      <div className="flex items-center justify-between gap-3 mb-2.5 sm:mb-3.5">
                        <div className="flex items-center gap-2 text-[11px] sm:text-xs font-medium text-[#0A200F]/55">
                          <span className="font-editorial italic text-xs sm:text-sm text-[#1B6E3A] tabular-nums">
                            {String(itemIndex + 1).padStart(2, '0')}
                          </span>
                          <span aria-hidden="true" className="text-[#0A200F]/25">
                            ·
                          </span>
                          <span>{item.topic}</span>
                        </div>
                      </div>

                      {/* Question & Answer */}
                      <h3 className="font-sans text-[15px] sm:text-[21px] font-bold tracking-[-0.025em] text-[#06140A] leading-snug">
                        {item.question}
                      </h3>

                      <p className="font-sans text-xs sm:text-[15px] text-[#0A200F]/74 leading-relaxed mt-1.5 sm:mt-2.5">
                        {item.answer}
                      </p>

                      {/* Official Highlights */}
                      {item.highlights.length > 0 && (
                        <ul className="mt-3 sm:mt-4 pt-2.5 sm:pt-3.5 border-t border-[#0A2210]/[0.07] space-y-1 sm:space-y-1.5">
                          {item.highlights.map((highlight) => (
                            <li
                              key={highlight}
                              className="flex items-start gap-2 text-[11px] sm:text-[13px] text-[#0A200F]/70 leading-relaxed"
                            >
                              <Check
                                className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#1B6E3A] shrink-0 mt-0.5"
                                aria-hidden="true"
                              />
                              <span>{highlight}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    {/* Bottom Action Link */}
                    {isFront && (
                      <div className="mt-3.5 sm:mt-5 flex items-center justify-between gap-4">
                        {item.targetSectionId && item.targetLabel ? (
                          <button
                            type="button"
                            onPointerDown={(e) => e.stopPropagation()}
                            onClick={() =>
                              handleJumpSection(item.targetSectionId!)
                            }
                            className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-semibold text-[#1B6E3A] hover:text-[#06140A] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B6E3A]"
                          >
                            <span>{item.targetLabel}</span>
                            <ArrowRight
                              className="w-3 h-3 sm:w-3.5 sm:h-3.5"
                              aria-hidden="true"
                            />
                          </button>
                        ) : (
                          <span />
                        )}

                        <span className="text-[10px] sm:text-[11px] font-medium text-[#0A200F]/45 tabular-nums">
                          {String(itemIndex + 1).padStart(2, '0')} /{' '}
                          {String(totalItems).padStart(2, '0')}
                        </span>
                      </div>
                    )}
                  </motion.article>
                );
              })}
            </AnimatePresence>
          </div>
        </motion.div>

        {/* Direct Ask Minday via WhatsApp Block */}
        <div className="max-w-3xl mx-auto mt-2 sm:mt-3 rounded-[18px] sm:rounded-[22px] bg-[#EEF2EE]/60 backdrop-blur-2xl backdrop-saturate-150 border border-[#0A2210]/[0.08] p-3.5 sm:p-5 shadow-[0_8px_24px_-16px_rgba(10,34,16,0.1)]">
          <div className="mb-2.5 sm:mb-3">
            <h3 className="font-sans text-[13px] sm:text-[15px] font-bold tracking-[-0.015em] text-[#06140A]">
              Masih ada pertanyaan lain? Langsung tanya Minday
            </h3>
            <p className="font-sans text-[11px] sm:text-[13px] text-[#0A200F]/60 mt-0.5">
              Tulis pertanyaanmu atau langsung chat WhatsApp untuk konsultasi
              menu, alergi, dan jadwal mulai langganan.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-2.5">
            <label htmlFor="minday-question-input" className="sr-only">
              Tulis pertanyaan untuk Minday
            </label>
            <input
              id="minday-question-input"
              type="text"
              value={customQuestion}
              onChange={(e) => setCustomQuestion(e.target.value)}
              placeholder="Tulis pertanyaanmu untuk Minday (opsional)..."
              className="flex-1 min-w-0 rounded-full bg-white/85 border border-[#0A2210]/10 px-3.5 sm:px-4 py-2 sm:py-2.5 text-xs sm:text-sm text-[#06140A] placeholder:text-[#0A200F]/40 focus:outline-none focus:border-[#1B6E3A]/45 focus:bg-white transition-colors"
            />
            <motion.a
              href={mindayWaHref}
              target="_blank"
              rel="noopener noreferrer"
              onMouseEnter={() => setWaButtonHovered(true)}
              onMouseLeave={() => setWaButtonHovered(false)}
              whileHover={prefersReducedMotion ? undefined : { scale: 1.03 }}
              whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
              transition={{ type: 'spring', stiffness: 420, damping: 24 }}
              className="relative z-10 overflow-hidden inline-flex items-center justify-center gap-2 rounded-full bg-[#D8FF9E]/90 hover:bg-[#CBFC85] border border-white/80 text-[#1F3F09] px-4 sm:px-5 py-2 sm:py-2.5 text-xs sm:text-[13px] font-semibold shadow-[0_4px_14px_rgba(27,110,58,0.16)] backdrop-blur-md transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B6E3A]"
            >
              {!prefersReducedMotion && (
                <motion.span
                  aria-hidden="true"
                  initial={false}
                  animate={
                    waButtonHovered
                      ? { x: ['-120%', '140%'], opacity: [0, 0.7, 0] }
                      : { x: '-120%', opacity: 0 }
                  }
                  transition={{ duration: 0.6, ease: 'easeOut' }}
                  className="pointer-events-none absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/80 to-transparent skew-x-[-20deg]"
                />
              )}
              <MessageCircle
                className="w-4 h-4 shrink-0 relative z-10"
                aria-hidden="true"
              />
              <span className="relative z-10">Tanya Minday via WhatsApp</span>
            </motion.a>
          </div>
        </div>
      </motion.div>
    </section>
  );
}

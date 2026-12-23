import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  Loader2,
  MapPin,
  MessageCircle,
  Minus,
  Plus,
  RotateCcw,
  ShoppingBag,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useCateringData } from '../context/CateringDataContext';
import {
  CARB_OPTIONS,
  CarbChoiceId,
  DELIVERY_SESSIONS,
  MealSessionId,
  PACKAGING_OPTIONS,
  PRICELIST_TIERS,
  PackagingMode,
  PricelistTierId,
  WHATSAPP_ORDER_CONFIG,
  buildOfficialWhatsAppOrderText,
  buildWhatsAppOrderUrl,
  getDefaultCarbForPackage,
} from '../data/packagePricelistData';
import { MenuPackageId } from '../data/weeklyMenuData';
import { useCoveragePlacesSearch } from '../hooks/useCoveragePlacesSearch';
import {
  buildGoogleMapsPointUrl,
  isPointInCoveragePolygon,
} from '../utils/coverageBoundary';
import CoverageMapModal, { CheckedMapLocation } from './CoverageMapModal';

export interface OrderDraftPrefill {
  packageId: MenuPackageId;
  packaging: PackagingMode;
  tierId: PricelistTierId;
  portions: number;
  addOnQuantities: Record<string, number>;
  seq: number;
}

interface OrderFormSectionProps {
  selectedArea: string | null;
  onSelectArea?: (areaName: string | null) => void;
  hasMapsApiKey?: boolean;
  prefill?: OrderDraftPrefill | null;
  onGoToAreaChecker?: () => void;
}

function formatRupiah(value: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(value);
}

export default function OrderFormSection({
  selectedArea,
  onSelectArea,
  hasMapsApiKey = false,
  prefill,
}: OrderFormSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const addressWrapperRef = useRef<HTMLDivElement>(null);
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

  const ambientY = useTransform(smoothProgress, [0, 1], [-40, 40]);
  const sectionOpacity = useTransform(
    smoothProgress,
    [0.04, 0.2, 0.88, 1],
    [0.25, 1, 1, 0.65]
  );

  const { packages, addOnItems, coveragePolygon, coverageSyncedLive } =
    useCateringData();

  // Order configurator states
  const [packageId, setPackageId] = useState<MenuPackageId>('reguler');
  const [packaging, setPackaging] = useState<PackagingMode>('reusable');
  const [tierId, setTierId] = useState<PricelistTierId>('makan10');
  const [mealSession, setMealSession] = useState<MealSessionId>('Lunch');
  const [portions, setPortions] = useState(1);
  const [carbChoice, setCarbChoice] = useState<CarbChoiceId>('Nasi Putih');
  const [hasManualCarbSelection, setHasManualCarbSelection] = useState(false);
  const [addOnOpen, setAddOnOpen] = useState(false);
  const [addOnQuantities, setAddOnQuantities] = useState<
    Record<string, number>
  >({});

  // Official Form Order modal & delivery fields
  const [modalOpen, setModalOpen] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [houseLandmark, setHouseLandmark] = useState('');
  const [dropOffSpot, setDropOffSpot] = useState('');
  const [mapsLink, setMapsLink] = useState('');
  const [allergies, setAllergies] = useState('');
  const [notes, setNotes] = useState('');

  // Address Google Maps autocomplete + embedded coverage map modal
  const [addressDropdownOpen, setAddressDropdownOpen] = useState(false);
  const [mapModalOpen, setMapModalOpen] = useState(false);
  const [activeMapPoint, setActiveMapPoint] =
    useState<CheckedMapLocation | null>(null);
  const [lastAutoAddress, setLastAutoAddress] = useState<string | null>(null);

  const [modalError, setModalError] = useState('');
  const [copiedSummary, setCopiedSummary] = useState(false);

  const {
    suggestions: googleSuggestions,
    isLoadingSuggestions,
    isResolvingPlace,
    resolveSuggestion,
    resetSession,
  } = useCoveragePlacesSearch(
    deliveryAddress,
    modalOpen && addressDropdownOpen && hasMapsApiKey
  );



  useEffect(() => {
    if (!prefill) return;
    setPackageId(prefill.packageId);
    setPackaging(prefill.packaging);
    setTierId(prefill.tierId);
    setPortions(Math.max(1, prefill.portions));
    setAddOnQuantities({ ...prefill.addOnQuantities });
    if (!hasManualCarbSelection) {
      const defCarb = getDefaultCarbForPackage(prefill.packageId);
      if (defCarb) {
        setCarbChoice(defCarb);
      }
    }
    if (Object.values(prefill.addOnQuantities).some((q) => q > 0)) {
      setAddOnOpen(true);
    }
    const nextTier =
      PRICELIST_TIERS.find((t) => t.id === prefill.tierId) ??
      PRICELIST_TIERS[3];
    if (!nextTier.supportsLunchAndDinner) {
      setMealSession((prev) => (prev === 'Lunch & Dinner' ? 'Lunch' : prev));
    }
    setModalError('');
  }, [prefill, hasManualCarbSelection]);

  useEffect(() => {
    if (!modalOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (mapModalOpen) return;
        if (addressDropdownOpen) {
          setAddressDropdownOpen(false);
          return;
        }
        setModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleEsc);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleEsc);
    };
  }, [modalOpen, mapModalOpen, addressDropdownOpen]);

  useEffect(() => {
    if (!addressDropdownOpen) return;
    const handleOutsideClick = (e: MouseEvent) => {
      if (
        addressWrapperRef.current &&
        !addressWrapperRef.current.contains(e.target as Node)
      ) {
        setAddressDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [addressDropdownOpen]);

  const selectedPkg = useMemo(
    () => packages.find((p) => p.id === packageId) ?? packages[0],
    [packages, packageId]
  );

  const activeTier = useMemo(
    () => PRICELIST_TIERS.find((t) => t.id === tierId) ?? PRICELIST_TIERS[3],
    [tierId]
  );

  const availableSessions = useMemo(
    () =>
      activeTier.supportsLunchAndDinner
        ? DELIVERY_SESSIONS
        : DELIVERY_SESSIONS.filter((s) => s.id !== 'Lunch & Dinner'),
    [activeTier.supportsLunchAndDinner]
  );

  const activePackaging = useMemo(
    () =>
      PACKAGING_OPTIONS.find((p) => p.id === packaging) ?? PACKAGING_OPTIONS[0],
    [packaging]
  );

  const supportsCarbChoice = packageId !== 'fampack';
  const effectiveCarbChoice = supportsCarbChoice ? carbChoice : null;

  const handleSelectPackage = (nextPkgId: MenuPackageId) => {
    setPackageId(nextPkgId);
    if (!hasManualCarbSelection) {
      const defCarb = getDefaultCarbForPackage(nextPkgId);
      if (defCarb) {
        setCarbChoice(defCarb);
      }
    }
  };

  const handleSelectCarb = (nextCarb: CarbChoiceId) => {
    setCarbChoice(nextCarb);
    setHasManualCarbSelection(true);
  };

  const handleSelectTier = (nextTierId: PricelistTierId) => {
    setTierId(nextTierId);
    const tierInfo = PRICELIST_TIERS.find((t) => t.id === nextTierId);
    if (tierInfo && !tierInfo.supportsReusable && packaging === 'reusable') {
      setPackaging('disposable');
    }
    if (
      tierInfo &&
      !tierInfo.supportsLunchAndDinner &&
      mealSession === 'Lunch & Dinner'
    ) {
      setMealSession('Lunch');
    }
  };

  const handleSwitchPackaging = (mode: PackagingMode) => {
    setPackaging(mode);
    if (mode === 'reusable' && !activeTier.supportsReusable) {
      setTierId('makan5');
    }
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

  const unitPackagePrice = selectedPkg[packaging][tierId];
  const packageSubtotal = unitPackagePrice * portions;

  const selectedAddOns = useMemo(
    () =>
      addOnItems
        .map((item) => ({ ...item, quantity: addOnQuantities[item.id] ?? 0 }))
        .filter((item) => item.quantity > 0),
    [addOnItems, addOnQuantities]
  );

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

  const totalEstimate = packageSubtotal + addOnsTotal;

  const resolvedAddress = useMemo(() => {
    const cleanAddr = deliveryAddress.trim();
    if (cleanAddr) return cleanAddr;
    return selectedArea || '';
  }, [deliveryAddress, selectedArea]);

  const officialWhatsAppText = useMemo(
    () =>
      buildOfficialWhatsAppOrderText({
        customerName,
        customerPhone,
        deliveryAddress: resolvedAddress,
        zoneArea: selectedArea ?? undefined,
        houseLandmark,
        dropOffSpot,
        mapsLink,
        packageName: selectedPkg.name,
        tierLabel: activeTier.label,
        mealSession,
        portions,
        packageSubtotal,
        totalPrice: totalEstimate,
        packagingLabel: activePackaging.label,
        selectedAddOns,
        carbChoice: effectiveCarbChoice,
        allergies,
        notes,
      }),
    [
      customerName,
      customerPhone,
      resolvedAddress,
      selectedArea,
      houseLandmark,
      dropOffSpot,
      mapsLink,
      selectedPkg.name,
      activeTier.label,
      mealSession,
      portions,
      packageSubtotal,
      totalEstimate,
      activePackaging.label,
      selectedAddOns,
      effectiveCarbChoice,
      allergies,
      notes,
    ]
  );

  const officialWaUrl = useMemo(
    () => buildWhatsAppOrderUrl(officialWhatsAppText),
    [officialWhatsAppText]
  );

  const cleanPhone = customerPhone.replace(/[^\d+]/g, '');
  const isDeliveryFormComplete =
    customerName.trim().length >= 2 &&
    cleanPhone.length >= 9 &&
    cleanPhone.length <= 15 &&
    deliveryAddress.trim().length >= 5 &&
    houseLandmark.trim().length > 0 &&
    dropOffSpot.trim().length > 0 &&
    mapsLink.trim().length > 0;

  const validateDeliveryForm = (): boolean => {
    if (customerName.trim().length < 2) {
      setModalError('Mohon masukkan nama penerima Dailycious terlebih dahulu.');
      return false;
    }
    if (cleanPhone.length < 9 || cleanPhone.length > 15) {
      setModalError(
        'Mohon masukkan nomor WhatsApp aktif yang valid (9–15 digit).'
      );
      return false;
    }
    if (deliveryAddress.trim().length < 5) {
      setModalError(
        'Mohon lengkapi alamat pengiriman (jalan, nomor rumah/kos, kelurahan/kecamatan).'
      );
      return false;
    }
    if (houseLandmark.trim().length === 0) {
      setModalError(
        'Mohon isi ciri-ciri kos / rumah agar kurir mudah menemukan lokasi.'
      );
      return false;
    }
    if (dropOffSpot.trim().length === 0) {
      setModalError(
        'Mohon isi tempat peletakkan catering (misal: meja teras, pos satpam).'
      );
      return false;
    }
    if (mapsLink.trim().length === 0) {
      setModalError(
        'Mohon isi Link Maps (atau klik Cek Peta / pilih suggest alamat Google Maps).'
      );
      return false;
    }
    setModalError('');
    return true;
  };

  const handleValidateIncompleteSend = (e: React.FormEvent) => {
    e.preventDefault();
    validateDeliveryForm();
  };

  const handleCopyFormat = async () => {
    if (!validateDeliveryForm()) {
      setModalOpen(true);
      return;
    }
    try {
      await navigator.clipboard.writeText(officialWhatsAppText);
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 2200);
    } catch {
      setCopiedSummary(false);
    }
  };

  const formatResolvedAddressText = (
    label: string,
    address?: string
  ): string => {
    const cleanLabel = label.trim();
    const cleanAddress = address?.trim();
    if (!cleanAddress) return cleanLabel;
    if (cleanAddress.toLowerCase().includes(cleanLabel.toLowerCase())) {
      return cleanAddress;
    }
    return `${cleanLabel}, ${cleanAddress}`;
  };

  const handlePickAddressSuggestion = async (
    suggestion: google.maps.places.AutocompleteSuggestion
  ) => {
    setAddressDropdownOpen(false);
    const resolved = await resolveSuggestion(suggestion);
    if (!resolved) return;

    const fullAddress = formatResolvedAddressText(
      resolved.label,
      resolved.address
    );
    const covered = isPointInCoveragePolygon(resolved.point, coveragePolygon);

    setDeliveryAddress(fullAddress);
    setLastAutoAddress(fullAddress);
    setMapsLink(resolved.mapsUrl);
    setActiveMapPoint({
      label: resolved.label,
      address: resolved.address,
      point: resolved.point,
      covered,
      mapsUrl: resolved.mapsUrl,
    });
    onSelectArea?.(resolved.label);
    if (modalError) setModalError('');
  };

  const handleConfirmFromMapModal = (loc: CheckedMapLocation) => {
    const resolvedMapsUrl = loc.mapsUrl || buildGoogleMapsPointUrl(loc.point);
    const isDirectMapPin = Boolean(
      loc.address?.startsWith('Dipilih langsung') ||
        loc.label.startsWith('Titik Peta (')
    );

    setMapsLink(resolvedMapsUrl);
    setActiveMapPoint({ ...loc, mapsUrl: resolvedMapsUrl });
    onSelectArea?.(loc.label);

    const trimmedCurrent = deliveryAddress.trim();
    if (!isDirectMapPin) {
      const formattedPlaceAddress = formatResolvedAddressText(
        loc.label,
        loc.address
      );
      if (
        trimmedCurrent.length === 0 ||
        trimmedCurrent === lastAutoAddress ||
        !trimmedCurrent.includes(',')
      ) {
        setDeliveryAddress(formattedPlaceAddress);
        setLastAutoAddress(formattedPlaceAddress);
      }
    } else if (trimmedCurrent.length === 0) {
      setDeliveryAddress(loc.label);
      setLastAutoAddress(loc.label);
    }

    if (modalError) setModalError('');
    setMapModalOpen(false);
  };

  return (
    <section
      id="order"
      ref={sectionRef}
      aria-label="Pemesanan dan Form Order Daily Catering Jogja"
      className="relative min-h-[100dvh] w-full overflow-x-clip bg-white border-t border-[#0A2210]/[0.07] flex flex-col justify-center pt-20 pb-20 sm:py-24 snap-start scroll-mt-0"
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
              'radial-gradient(ellipse at center, rgba(216, 255, 158, 0.28) 0%, rgba(27, 110, 58, 0.08) 55%, rgba(255, 255, 255, 0) 82%)',
          }}
        />
      </motion.div>

      <motion.div
        style={prefersReducedMotion ? undefined : { opacity: sectionOpacity }}
        className="relative z-10 w-full max-w-4xl mx-auto px-4 sm:px-8"
      >
        <div className="w-full max-w-3xl mx-auto space-y-4 sm:space-y-7">
          {/* Section Header */}
          <div className="text-center">
            <h2
              className="text-[#06140A] tracking-[-0.03em] leading-[1.08]"
              style={{
                fontSize: 'clamp(1.45rem, 3.6vw, 2.75rem)',
                textWrap: 'balance',
              }}
            >
              <span className="font-editorial italic font-normal tracking-[-0.02em]">
                Pemesanan &amp;{' '}
              </span>
              <span className="font-sans font-extrabold not-italic tracking-[-0.04em]">
                Form Order
              </span>
            </h2>
          </div>

          {/* Clean Frosted Glass Configurator Card */}
          <div className="w-full min-w-0">
            <div className="w-full min-w-0 rounded-[18px] sm:rounded-[24px] bg-[#EFF3EF]/58 backdrop-blur-2xl backdrop-saturate-150 border border-white/90 ring-1 ring-[#0A2210]/[0.07] shadow-[0_20px_56px_-16px_rgba(11,56,28,0.12),inset_0_1px_1.5px_rgba(255,255,255,0.95)] p-4 sm:p-7 space-y-4 sm:space-y-5">
              <div className="flex items-center justify-between gap-2.5 sm:gap-3 pb-3 sm:pb-3.5 border-b border-[#0A2210]/10">
                <div>
                  <h3 className="font-sans text-[15px] sm:text-lg font-bold text-[#06140A]">
                    Atur Pesanan WhatsApp
                  </h3>
                </div>
                <span className="px-2.5 sm:px-3 py-1 rounded-full bg-[#D8FF9E] border border-[#1B6E3A]/15 text-[11px] sm:text-[13px] font-bold text-[#06140A] tabular-nums shrink-0">
                  {formatRupiah(totalEstimate)}
                </span>
              </div>

              {/* Pilih Paket Catering */}
              <div>
                <span className="block text-[11px] sm:text-xs font-semibold text-[#06140A] mb-1.5 sm:mb-2">
                  Paket Catering
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {packages.map((pkg) => {
                    const active = packageId === pkg.id;
                    return (
                      <button
                        key={pkg.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => handleSelectPackage(pkg.id)}
                        className={`px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full text-[11px] sm:text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                          active
                            ? 'bg-[#06140A] border-[#06140A] text-[#D8FF9E] font-semibold'
                            : 'bg-white/85 border-[#0A2210]/12 text-[#06140A]/80 hover:bg-white hover:border-[#1B6E3A]/40'
                        }`}
                      >
                        {pkg.name.replace(/^Paket\s+/i, '')}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Durasi Paket */}
              <div>
                <span className="block text-[11px] sm:text-xs font-semibold text-[#06140A] mb-1.5 sm:mb-2">
                  Durasi Paket ({selectedPkg.name})
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 sm:gap-2 tabular-nums">
                  {PRICELIST_TIERS.map((tier) => {
                    const effectiveMode =
                      !tier.supportsReusable && packaging === 'reusable'
                        ? 'disposable'
                        : packaging;
                    const price = selectedPkg[effectiveMode][tier.id];
                    const active = tierId === tier.id;
                    return (
                      <button
                        key={tier.id}
                        type="button"
                        onClick={() => handleSelectTier(tier.id)}
                        className={`px-2.5 sm:px-3 py-1.5 sm:py-2 text-left rounded-xl border transition-all cursor-pointer ${
                          active
                            ? 'bg-[#0E5C32] text-white border-[#0E5C32] shadow-xs'
                            : 'bg-white/85 text-[#06140A] border-[#0A2210]/12 hover:bg-white hover:border-[#1B6E3A]/45'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span
                            className={`text-[10px] sm:text-[11px] font-medium ${
                              active ? 'text-white/85' : 'text-[#0A200F]/60'
                            }`}
                          >
                            {tier.label}
                          </span>
                          <span
                            className={`text-[9px] sm:text-[10px] ${
                              active ? 'text-white/70' : 'text-[#0A200F]/45'
                            }`}
                          >
                            {tier.sublabel}
                          </span>
                        </div>
                        <span
                          className={`block text-[11px] sm:text-xs font-bold mt-0.5 ${
                            active ? 'text-[#D8FF9E]' : 'text-[#06140A]'
                          }`}
                        >
                          {price > 0 ? formatRupiah(price) : '—'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Sesi Antar (Lunch / Dinner / Lunch & Dinner) */}
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5 sm:mb-2">
                  <span className="text-[11px] sm:text-xs font-semibold text-[#06140A]">
                    Sesi Antar (Lunch / Dinner)
                  </span>
                  {!activeTier.supportsLunchAndDinner && (
                    <span className="text-[10px] sm:text-[11px] text-[#0A200F]/60">
                      Durasi {activeTier.label}: Lunch only atau Dinner only
                    </span>
                  )}
                </div>
                <div
                  className={`grid gap-1.5 sm:gap-2 ${
                    availableSessions.length === 2
                      ? 'grid-cols-2'
                      : 'grid-cols-3'
                  }`}
                >
                  {availableSessions.map((session) => {
                    const active = mealSession === session.id;
                    const displayLabel = activeTier.supportsLunchAndDinner
                      ? session.label
                      : `${session.label} Only`;
                    return (
                      <button
                        key={session.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setMealSession(session.id)}
                        className={`rounded-xl border px-2 sm:px-3 py-1.5 sm:py-2 text-left transition-all cursor-pointer min-w-0 ${
                          active
                            ? 'bg-[#06140A] border-[#06140A] text-white shadow-xs'
                            : 'bg-white/85 border-[#0A2210]/12 text-[#06140A] hover:bg-white hover:border-[#1B6E3A]/45'
                        }`}
                      >
                        <span className="block text-[10.5px] sm:text-xs font-semibold truncate">
                          {displayLabel}
                        </span>
                        <span
                          className={`block text-[9.5px] sm:text-[11px] mt-0.5 tabular-nums truncate ${
                            active ? 'text-[#D8FF9E]' : 'text-[#0A200F]/60'
                          }`}
                        >
                          {session.shortRange}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Kemasan + Jumlah Porsi */}
              <div className="flex flex-wrap sm:grid sm:grid-cols-12 gap-2.5 sm:gap-3.5 items-end">
                <div className="flex-1 min-w-[200px] sm:col-span-8">
                  <span className="block text-[11px] sm:text-xs font-semibold text-[#06140A] mb-1.5">
                    Pilihan Kemasan
                  </span>
                  <div
                    role="group"
                    aria-label="Pilih Jenis Kemasan"
                    className="inline-flex w-full p-0.5 sm:p-1 rounded-xl bg-white/90 border border-[#0A2210]/12"
                  >
                    {PACKAGING_OPTIONS.map((opt) => {
                      const disabled =
                        opt.id === 'reusable' && !activeTier.supportsReusable;
                      const active = packaging === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={disabled}
                          aria-pressed={active}
                          onClick={() => handleSwitchPackaging(opt.id)}
                          className={`flex-1 px-2 py-1.5 sm:py-2 rounded-lg text-[10.5px] sm:text-xs font-semibold transition-colors whitespace-nowrap ${
                            disabled
                              ? 'opacity-40 cursor-not-allowed text-[#0A200F]/50'
                              : active
                                ? 'bg-[#0E5C32] text-[#D8FF9E] cursor-pointer'
                                : 'text-[#0A200F]/70 hover:text-[#06140A] cursor-pointer'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="w-[108px] sm:w-auto sm:col-span-4 shrink-0">
                  <span className="block text-[11px] sm:text-xs font-semibold text-[#06140A] mb-1.5">
                    Jumlah Porsi
                  </span>
                  <div className="flex items-center justify-between rounded-xl bg-white/90 border border-[#0A2210]/12 px-1.5 sm:px-2.5 py-1 sm:py-1.5 tabular-nums">
                    <button
                      type="button"
                      onClick={() =>
                        setPortions((prev) => Math.max(1, prev - 1))
                      }
                      disabled={portions <= 1}
                      aria-label="Kurangi jumlah porsi"
                      className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg hover:bg-[#EFF5F0] disabled:opacity-40 text-[#06140A] flex items-center justify-center cursor-pointer disabled:cursor-default"
                    >
                      <Minus className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                    </button>
                    <span className="text-xs sm:text-sm font-bold text-[#06140A]">
                      {portions}x
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setPortions((prev) => Math.min(20, prev + 1))
                      }
                      disabled={portions >= 20}
                      aria-label="Tambah jumlah porsi"
                      className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg hover:bg-[#EFF5F0] disabled:opacity-40 text-[#06140A] flex items-center justify-center cursor-pointer disabled:cursor-default"
                    >
                      <Plus className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Pilihan Karbo (Otomatis masuk ke Notes WA) */}
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <span className="text-[11px] sm:text-xs font-semibold text-[#06140A]">
                    Pilihan Karbo (Gratis)
                  </span>
                  <span className="text-[10px] sm:text-[11px] text-[#0A200F]/55">
                    {supportsCarbChoice
                      ? 'Otomatis masuk ke Notes WA'
                      : 'Tanpa nasi (khusus Lauk & Sayur)'}
                  </span>
                </div>
                {supportsCarbChoice ? (
                  <div
                    role="group"
                    aria-label="Pilih Jenis Karbohidrat"
                    className="flex flex-wrap gap-1.5"
                  >
                    {CARB_OPTIONS.map((opt) => {
                      const active = carbChoice === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => handleSelectCarb(opt.id)}
                          className={`px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full text-[11px] sm:text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                            active
                              ? 'bg-[#06140A] border-[#06140A] text-[#D8FF9E] font-semibold'
                              : 'bg-white/85 border-[#0A2210]/12 text-[#06140A]/80 hover:bg-white hover:border-[#1B6E3A]/40'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="rounded-xl border border-[#0A2210]/10 bg-white/75 px-3 py-2 text-[11px] text-[#0A200F]/65">
                    Paket Fampack berisi lauk &amp; sayur porsi keluarga tanpa
                    nasi.
                  </div>
                )}
              </div>

              {/* Menu Add On Opsional */}
              <div className="rounded-xl border border-[#0A2210]/12 bg-white/80 overflow-hidden">
                <div className="px-3 sm:px-3.5 py-2 sm:py-2.5 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setAddOnOpen((prev) => !prev)}
                    aria-expanded={addOnOpen}
                    className="flex items-center gap-2 text-left cursor-pointer min-w-0 flex-1"
                  >
                    <ShoppingBag
                      className="w-3.5 h-3.5 text-[#1B6E3A] shrink-0"
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <span className="block text-[11px] sm:text-xs font-semibold text-[#06140A]">
                        Menu Add On (Opsional)
                      </span>
                      <span className="block text-[10px] sm:text-[11px] text-[#0A200F]/55 truncate">
                        {selectedAddOnCount > 0
                          ? `${selectedAddOns
                              .map((i) => `${i.name} ×${i.quantity}`)
                              .join(', ')} (+${formatRupiah(addOnsTotal)})`
                          : 'Klik untuk pilih pelengkap (Lauk, Karbo, Jus, dll.)'}
                      </span>
                    </div>
                  </button>

                  <div className="flex items-center gap-2 shrink-0">
                    {selectedAddOnCount > 0 && (
                      <button
                        type="button"
                        onClick={() => setAddOnQuantities({})}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-[#1B6E3A] hover:underline cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" aria-hidden="true" />
                        <span>Reset</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setAddOnOpen((prev) => !prev)}
                      aria-label={addOnOpen ? 'Tutup Add On' : 'Buka Add On'}
                      className="w-7 h-7 rounded-lg hover:bg-[#F1F5F1] text-[#06140A]/70 flex items-center justify-center cursor-pointer"
                    >
                      <ChevronDown
                        className={`w-4 h-4 transition-transform duration-200 ${
                          addOnOpen ? 'rotate-180' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  </div>
                </div>

                <AnimatePresence initial={false}>
                  {addOnOpen && (
                    <motion.div
                      initial={
                        prefersReducedMotion
                          ? { opacity: 1 }
                          : { height: 0, opacity: 0 }
                      }
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={
                        prefersReducedMotion
                          ? { opacity: 0 }
                          : { height: 0, opacity: 0 }
                      }
                      transition={{
                        duration: 0.2,
                        ease: [0.16, 1, 0.3, 1],
                      }}
                      className="overflow-hidden border-t border-[#0A2210]/10"
                    >
                      <div className="p-2.5 sm:p-3 grid grid-cols-2 sm:grid-cols-3 gap-1.5 tabular-nums">
                        {addOnItems.map((item) => {
                          const qty = addOnQuantities[item.id] ?? 0;
                          const added = qty > 0;
                          return (
                            <div
                              key={item.id}
                              className={`rounded-xl px-2 sm:px-2.5 py-1.5 sm:py-2 border flex items-center justify-between gap-1.5 transition-colors ${
                                added
                                  ? 'bg-[#EFF6F0] border-[#1B6E3A]/35'
                                  : 'bg-[#F8FAF8] border-[#0A2210]/10'
                              }`}
                            >
                              <div className="min-w-0">
                                <p className="text-[10.5px] sm:text-[11px] font-semibold text-[#06140A] truncate">
                                  {item.name}
                                </p>
                                <p className="text-[9.5px] sm:text-[10px] font-medium text-[#1B6E3A]">
                                  +{formatRupiah(item.price)}
                                </p>
                              </div>

                              {added ? (
                                <div className="inline-flex items-center gap-1 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleAddOnQtyChange(item.id, -1)
                                    }
                                    aria-label={`Kurangi ${item.name}`}
                                    className="w-5 h-5 rounded-full bg-white border border-[#0A2210]/15 text-[#06140A] flex items-center justify-center cursor-pointer"
                                  >
                                    <Minus className="w-2.5 h-2.5" />
                                  </button>
                                  <span className="min-w-[14px] text-center text-[11px] font-bold text-[#06140A]">
                                    {qty}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleAddOnQtyChange(item.id, 1)
                                    }
                                    aria-label={`Tambah ${item.name}`}
                                    className="w-5 h-5 rounded-full bg-white border border-[#0A2210]/15 text-[#06140A] flex items-center justify-center cursor-pointer"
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
                                  className="w-6 h-6 rounded-full bg-white hover:bg-[#D8FF9E] border border-[#0A2210]/12 text-[#06140A] flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                                >
                                  <Plus className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Action Buttons Opening Pop Up Delivery Form + Live Preview */}
              <div className="pt-2.5 sm:pt-3 border-t border-[#0A2210]/10 space-y-2.5 sm:space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setModalError('');
                      setModalOpen(true);
                    }}
                    className="flex-1 min-w-0 inline-flex items-center justify-center gap-2 px-4 sm:px-6 py-2.5 sm:py-3.5 rounded-full bg-[#06140A] hover:bg-[#144D29] text-white text-xs sm:text-sm font-semibold shadow-[0_10px_24px_-8px_rgba(6,20,10,0.28)] transition-colors active:scale-[0.98] cursor-pointer"
                  >
                    <MessageCircle
                      className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#D8FF9E] shrink-0"
                      aria-hidden="true"
                    />
                    <span className="truncate">Buat &amp; Preview Pesanan WA</span>
                    <ArrowRight
                      className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#D8FF9E] shrink-0"
                      aria-hidden="true"
                    />
                  </button>

                  <button
                    type="button"
                    onClick={handleCopyFormat}
                    className="inline-flex items-center justify-center gap-1.5 px-4 sm:px-5 py-2.5 sm:py-3.5 rounded-full bg-white hover:bg-[#F5F8F5] border border-[#0A2210]/15 text-[#06140A] text-[11px] sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {copiedSummary ? (
                      <>
                        <Check
                          className="w-3.5 h-3.5 text-[#1B6E3A]"
                          aria-hidden="true"
                        />
                        <span className="text-[#1B6E3A]">Format Tersalin</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Salin Format</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="flex flex-row items-center justify-between gap-2 text-[11px] sm:text-xs text-[#0A200F]/60">
                  <span className="truncate">
                    {isDeliveryFormComplete
                      ? `Data penerima siap kirim: ${customerName.trim()}`
                      : 'Klik tombol di atas untuk melengkapi data wajib & preview WA.'}
                  </span>
                  {isDeliveryFormComplete ? (
                    <a
                      href={officialWaUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-[#1B6E3A] hover:underline whitespace-nowrap shrink-0"
                    >
                      Langsung ke WA
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        validateDeliveryForm();
                        setModalOpen(true);
                      }}
                      className="font-semibold text-[#1B6E3A] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Langsung ke WA
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Pop-up Modal: Form Pengisian Data Pengiriman + Live Preview Pesanan WA */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {modalOpen && (
              <motion.div
                initial={prefersReducedMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                onClick={() => setModalOpen(false)}
                role="dialog"
                aria-modal="true"
                aria-labelledby="order-modal-title"
                className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-[#06140A]/35 backdrop-blur-md"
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
                  className="relative w-full max-w-[920px] rounded-[20px] sm:rounded-[24px] bg-white/95 backdrop-blur-2xl border border-white shadow-[0_32px_80px_-14px_rgba(6,20,10,0.38)] overflow-hidden max-h-[92dvh] flex flex-col"
                >
                  {/* Modal Header */}
                  <div className="bg-[#06140A] text-white px-4 sm:px-7 py-3.5 sm:py-4 flex items-center justify-between gap-3 sm:gap-4 shrink-0">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-[10.5px] sm:text-[11px] text-[#D8FF9E]">
                        <MessageCircle
                          className="w-3.5 h-3.5 shrink-0"
                          aria-hidden="true"
                        />
                        <span>{WHATSAPP_ORDER_CONFIG.accountName}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          {WHATSAPP_ORDER_CONFIG.displayNumber}
                        </span>
                      </div>
                      <h3
                        id="order-modal-title"
                        className="font-sans text-sm sm:text-lg font-bold truncate mt-0.5"
                      >
                        Form Pemesanan · {selectedPkg.name} ({activeTier.label}{' '}
                        · {mealSession})
                      </h3>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <span className="hidden sm:inline-block text-xs font-bold bg-[#D8FF9E] text-[#06140A] px-3 py-1 rounded-full tabular-nums">
                        {formatRupiah(totalEstimate)}
                      </span>
                      <button
                        type="button"
                        onClick={() => setModalOpen(false)}
                        aria-label="Tutup form pemesanan"
                        className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer transition-colors"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Modal Body: Left Delivery Form + Right Live WA Preview */}
                  <div className="p-4 sm:p-7 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-stretch">
                    {/* Left: Lengkapi Data Pengiriman */}
                    <form
                      id="order-delivery-modal-form"
                      onSubmit={handleValidateIncompleteSend}
                      noValidate
                      className="lg:col-span-7 space-y-3.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#0A2210]/10">
                        <span className="text-xs font-bold text-[#06140A]">
                          Lengkapi Data Pengiriman
                        </span>
                        <span className="text-[11px] text-[#0A200F]/60 tabular-nums">
                          {activePackaging.label} · {portions} porsi
                          {effectiveCarbChoice
                            ? ` · ${effectiveCarbChoice}`
                            : ' · Tanpa Nasi'}
                          {selectedAddOnCount > 0
                            ? ` · +${selectedAddOnCount} Add On (${formatRupiah(addOnsTotal)})`
                            : ''}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label
                            htmlFor="modal-order-name"
                            className="block text-[11px] font-semibold text-[#06140A]/80 mb-1"
                          >
                            Nama Penerima <span className="text-red-600">*</span>
                          </label>
                          <input
                            id="modal-order-name"
                            type="text"
                            required
                            value={customerName}
                            onChange={(e) => {
                              setCustomerName(e.target.value);
                              if (modalError) setModalError('');
                            }}
                            placeholder="Nama lengkap Dailycious"
                            className="w-full rounded-xl bg-[#F5F8F5] focus:bg-white border border-[#0A2210]/15 px-3 py-2 text-xs sm:text-sm text-[#06140A] placeholder:text-[#0A200F]/40 focus:outline-none focus:border-[#1B6E3A] focus:ring-2 focus:ring-[#D8FF9E] transition-colors"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="modal-order-phone"
                            className="block text-[11px] font-semibold text-[#06140A]/80 mb-1"
                          >
                            No Hp / WA <span className="text-red-600">*</span>
                          </label>
                          <input
                            id="modal-order-phone"
                            type="tel"
                            required
                            value={customerPhone}
                            onChange={(e) => {
                              setCustomerPhone(e.target.value);
                              if (modalError) setModalError('');
                            }}
                            placeholder="Contoh: 0812xxxxxxxx"
                            className="w-full rounded-xl bg-[#F5F8F5] focus:bg-white border border-[#0A2210]/15 px-3 py-2 text-xs sm:text-sm text-[#06140A] placeholder:text-[#0A200F]/40 tabular-nums focus:outline-none focus:border-[#1B6E3A] focus:ring-2 focus:ring-[#D8FF9E] transition-colors"
                          />
                        </div>
                      </div>

                      <div ref={addressWrapperRef} className="relative">
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <label
                            htmlFor="modal-order-address"
                            className="block text-[11px] font-semibold text-[#06140A]/80"
                          >
                            Alamat Pengiriman{' '}
                            <span className="text-red-600">*</span>
                          </label>
                          {hasMapsApiKey && (
                            <span className="text-[10px] text-[#1B6E3A]/80 font-medium">
                              Ketik nama tempat/jalan untuk suggest Maps
                            </span>
                          )}
                        </div>
                        <textarea
                          id="modal-order-address"
                          rows={2}
                          required
                          value={deliveryAddress}
                          onFocus={() => {
                            if (
                              hasMapsApiKey &&
                              deliveryAddress.trim().length >= 2
                            ) {
                              setAddressDropdownOpen(true);
                            }
                          }}
                          onChange={(e) => {
                            const nextVal = e.target.value;
                            setDeliveryAddress(nextVal);
                            setAddressDropdownOpen(true);
                            if (!nextVal.trim()) {
                              setActiveMapPoint(null);
                              setLastAutoAddress(null);
                              resetSession();
                            }
                            if (modalError) setModalError('');
                          }}
                          placeholder="Ketik nama tempat, jalan, kos, atau kecamatan..."
                          className="w-full rounded-xl bg-[#F5F8F5] focus:bg-white border border-[#0A2210]/15 px-3 py-2 text-xs sm:text-sm text-[#06140A] placeholder:text-[#0A200F]/40 focus:outline-none focus:border-[#1B6E3A] focus:ring-2 focus:ring-[#D8FF9E] transition-colors resize-none"
                        />

                        {addressDropdownOpen &&
                          hasMapsApiKey &&
                          deliveryAddress.trim().length >= 2 &&
                          (isLoadingSuggestions ||
                            googleSuggestions.length > 0) && (
                            <div className="absolute left-0 right-0 top-full mt-1 rounded-2xl bg-white/98 backdrop-blur-xl border border-[#1B6E3A]/18 shadow-[0_18px_40px_-10px_rgba(6,20,10,0.22)] p-1.5 max-h-52 overflow-y-auto z-30">
                              {isLoadingSuggestions &&
                              googleSuggestions.length === 0 ? (
                                <div className="px-3 py-2.5 text-xs text-[#0A200F]/60 flex items-center gap-2">
                                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#1B6E3A]" />
                                  <span>Mencari lokasi di Google Maps...</span>
                                </div>
                              ) : (
                                googleSuggestions.map((suggestion) => {
                                  const pred = suggestion.placePrediction;
                                  if (!pred) return null;
                                  return (
                                    <button
                                      key={pred.placeId || pred.text.text}
                                      type="button"
                                      onMouseDown={(e) => e.preventDefault()}
                                      onClick={() =>
                                        void handlePickAddressSuggestion(
                                          suggestion
                                        )
                                      }
                                      className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl hover:bg-[#EFF6F0] text-left cursor-pointer transition-colors"
                                    >
                                      <MapPin
                                        className="w-3.5 h-3.5 text-[#1B6E3A] shrink-0"
                                        aria-hidden="true"
                                      />
                                      <div className="min-w-0 flex-1">
                                        <p className="text-xs font-semibold text-[#06140A] truncate">
                                          {pred.mainText?.text ||
                                            pred.text.text}
                                        </p>
                                        {pred.secondaryText?.text && (
                                          <p className="text-[11px] text-[#0A200F]/55 truncate">
                                            {pred.secondaryText.text}
                                          </p>
                                        )}
                                      </div>
                                    </button>
                                  );
                                })
                              )}
                            </div>
                          )}

                        {isResolvingPlace ? (
                          <div className="mt-1.5 flex items-center gap-1.5 text-[11px] text-[#0A200F]/65">
                            <Loader2 className="w-3 h-3 animate-spin text-[#1B6E3A]" />
                            <span>
                              Mengambil alamat &amp; Link Maps otomatis...
                            </span>
                          </div>
                        ) : activeMapPoint ? (
                          <div
                            className={`mt-1.5 flex items-center gap-1.5 text-[11px] font-medium ${
                              activeMapPoint.covered
                                ? 'text-[#1B6E3A]'
                                : 'text-[#B91C1C]'
                            }`}
                          >
                            {activeMapPoint.covered ? (
                              <CheckCircle2
                                className="w-3.5 h-3.5 shrink-0"
                                aria-hidden="true"
                              />
                            ) : (
                              <AlertCircle
                                className="w-3.5 h-3.5 shrink-0"
                                aria-hidden="true"
                              />
                            )}
                            <span className="truncate">
                              {activeMapPoint.covered
                                ? `${activeMapPoint.label} · Tercover gratis ongkir`
                                : `${activeMapPoint.label} · Di luar batas merah (konfirmasi ongkir ke Minday)`}
                            </span>
                          </div>
                        ) : null}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label
                            htmlFor="modal-order-landmark"
                            className="block text-[11px] font-semibold text-[#06140A]/80 mb-1 truncate"
                          >
                            Ciri-ciri Kos / Rumah{' '}
                            <span className="text-red-600">*</span>
                          </label>
                          <input
                            id="modal-order-landmark"
                            type="text"
                            required
                            value={houseLandmark}
                            onChange={(e) => {
                              setHouseLandmark(e.target.value);
                              if (modalError) setModalError('');
                            }}
                            placeholder="Misal: Pagar hitam..."
                            className="w-full rounded-xl bg-[#F5F8F5] focus:bg-white border border-[#0A2210]/15 px-3 py-2 text-xs sm:text-sm text-[#06140A] placeholder:text-[#0A200F]/40 focus:outline-none focus:border-[#1B6E3A] focus:ring-2 focus:ring-[#D8FF9E] transition-colors"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="modal-order-dropoff"
                            className="block text-[11px] font-semibold text-[#06140A]/80 mb-1 truncate"
                          >
                            Tempat Peletakkan{' '}
                            <span className="text-red-600">*</span>
                          </label>
                          <input
                            id="modal-order-dropoff"
                            type="text"
                            required
                            value={dropOffSpot}
                            onChange={(e) => {
                              setDropOffSpot(e.target.value);
                              if (modalError) setModalError('');
                            }}
                            placeholder="Misal: Meja teras..."
                            className="w-full rounded-xl bg-[#F5F8F5] focus:bg-white border border-[#0A2210]/15 px-3 py-2 text-xs sm:text-sm text-[#06140A] placeholder:text-[#0A200F]/40 focus:outline-none focus:border-[#1B6E3A] focus:ring-2 focus:ring-[#D8FF9E] transition-colors"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <label
                              htmlFor="modal-order-maps"
                              className="block text-[11px] font-semibold text-[#06140A]/80"
                            >
                              Link Maps <span className="text-red-600">*</span>
                            </label>
                            <button
                              type="button"
                              onClick={() => {
                                setAddressDropdownOpen(false);
                                setMapModalOpen(true);
                              }}
                              className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#1B6E3A] hover:underline cursor-pointer shrink-0"
                            >
                              <MapPin className="w-3 h-3" aria-hidden="true" />
                              <span>Cek Peta</span>
                            </button>
                          </div>
                          <input
                            id="modal-order-maps"
                            type="url"
                            required
                            value={mapsLink}
                            onChange={(e) => {
                              setMapsLink(e.target.value);
                              if (modalError) setModalError('');
                            }}
                            placeholder="https://maps.app.goo.gl/..."
                            className="w-full rounded-xl bg-[#F5F8F5] focus:bg-white border border-[#0A2210]/15 px-3 py-2 text-xs sm:text-sm text-[#06140A] placeholder:text-[#0A200F]/40 focus:outline-none focus:border-[#1B6E3A] focus:ring-2 focus:ring-[#D8FF9E] transition-colors"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="modal-order-allergies"
                            className="block text-[11px] font-semibold text-[#06140A]/80 mb-1"
                          >
                            Alergi{' '}
                            <span className="font-normal text-[#0A200F]/50">
                              (Opsional)
                            </span>
                          </label>
                          <input
                            id="modal-order-allergies"
                            type="text"
                            value={allergies}
                            onChange={(e) => setAllergies(e.target.value)}
                            placeholder="Kosongkan jika tidak ada"
                            className="w-full rounded-xl bg-[#F5F8F5] focus:bg-white border border-[#0A2210]/15 px-3 py-2 text-xs sm:text-sm text-[#06140A] placeholder:text-[#0A200F]/40 focus:outline-none focus:border-[#1B6E3A] focus:ring-2 focus:ring-[#D8FF9E] transition-colors"
                          />
                        </div>
                      </div>

                      {supportsCarbChoice && (
                        <div>
                          <span className="block text-[11px] font-semibold text-[#06140A]/80 mb-1.5">
                            Pilihan Karbo (Masuk ke Notes WA)
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {CARB_OPTIONS.map((opt) => {
                              const active = carbChoice === opt.id;
                              return (
                                <button
                                  key={opt.id}
                                  type="button"
                                  aria-pressed={active}
                                  onClick={() => handleSelectCarb(opt.id)}
                                  className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                                    active
                                      ? 'bg-[#06140A] border-[#06140A] text-[#D8FF9E] font-semibold'
                                      : 'bg-[#F5F8F5] border-[#0A2210]/15 text-[#06140A]/80 hover:bg-white hover:border-[#1B6E3A]/40'
                                  }`}
                                >
                                  {opt.label}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      <div>
                        <label
                          htmlFor="modal-order-notes"
                          className="block text-[11px] font-semibold text-[#06140A]/80 mb-1"
                        >
                          Notes (Jadwal Mulai / Request Khusus){' '}
                          <span className="font-normal text-[#0A200F]/50">
                            (Opsional)
                          </span>
                        </label>
                        <textarea
                          id="modal-order-notes"
                          rows={2}
                          value={notes}
                          onChange={(e) => setNotes(e.target.value)}
                          placeholder="Contoh: Mulai Senin, tanpa sambal (kosongkan jika tidak ada)"
                          className="w-full rounded-xl bg-[#F5F8F5] focus:bg-white border border-[#0A2210]/15 px-3 py-2 text-xs sm:text-sm text-[#06140A] placeholder:text-[#0A200F]/40 focus:outline-none focus:border-[#1B6E3A] focus:ring-2 focus:ring-[#D8FF9E] transition-colors resize-none"
                        />
                      </div>

                      {modalError && (
                        <p
                          role="alert"
                          className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2"
                        >
                          {modalError}
                        </p>
                      )}
                    </form>

                    {/* Right: Preview Pesan Otomatis WA */}
                    <div className="lg:col-span-5 rounded-[20px] border border-[#0A2210]/10 bg-[#EFF3EF]/70 backdrop-blur-xl p-4 sm:p-5 flex flex-col justify-between gap-4">
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-bold text-[#06140A]">
                            Preview Pesan Otomatis WA
                          </span>
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1B6E3A]">
                            <Check className="w-3 h-3" aria-hidden="true" />
                            <span>Siap Kirim</span>
                          </span>
                        </div>

                        <pre className="whitespace-pre-wrap font-sans text-[11px] sm:text-xs text-[#06140A]/85 leading-relaxed bg-white border border-[#0A2210]/10 rounded-xl p-3.5 max-h-[295px] overflow-y-auto tabular-nums">
                          {officialWhatsAppText}
                        </pre>
                      </div>

                      <div className="space-y-2">
                        {isDeliveryFormComplete ? (
                          <a
                            href={officialWaUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-full bg-[#06140A] hover:bg-[#144D29] text-white text-xs sm:text-sm font-semibold shadow-[0_8px_20px_rgba(6,20,10,0.2)] transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <MessageCircle
                              className="w-4 h-4 text-[#D8FF9E]"
                              aria-hidden="true"
                            />
                            <span>Kirim ke WhatsApp Sekarang</span>
                            <ArrowRight
                              className="w-4 h-4 text-[#D8FF9E]"
                              aria-hidden="true"
                            />
                          </a>
                        ) : (
                          <button
                            type="submit"
                            form="order-delivery-modal-form"
                            className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-full bg-[#06140A] hover:bg-[#144D29] text-white text-xs sm:text-sm font-semibold shadow-[0_8px_20px_rgba(6,20,10,0.2)] transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <MessageCircle
                              className="w-4 h-4 text-[#D8FF9E]"
                              aria-hidden="true"
                            />
                            <span>Kirim ke WhatsApp Sekarang</span>
                            <ArrowRight
                              className="w-4 h-4 text-[#D8FF9E]"
                              aria-hidden="true"
                            />
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={handleCopyFormat}
                          className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-full border border-[#0A2210]/15 bg-white hover:bg-[#F5F8F5] text-xs font-semibold text-[#06140A] transition-colors cursor-pointer whitespace-nowrap"
                        >
                          {copiedSummary ? (
                            <>
                              <Check
                                className="w-3.5 h-3.5 text-[#1B6E3A]"
                                aria-hidden="true"
                              />
                              <span className="text-[#1B6E3A]">
                                Format Tersalin
                              </span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Salin Format</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
      <CoverageMapModal
        open={mapModalOpen}
        onClose={() => setMapModalOpen(false)}
        polygonPoints={coveragePolygon}
        syncedLive={coverageSyncedLive}
        hasMapsApiKey={hasMapsApiKey}
        initialLocation={activeMapPoint}
        confirmContext="order-form"
        onConfirmLocation={(loc) => handleConfirmFromMapModal(loc)}
      />
    </section>
  );
}

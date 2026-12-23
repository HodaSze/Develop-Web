import {
  AdvancedMarker,
  Map,
  MapMouseEvent,
  Pin,
  useMap,
} from '@vis.gl/react-google-maps';
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  Loader2,
  MapPin,
  MousePointerClick,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useCateringData } from '../context/CateringDataContext';
import { buildWhatsAppOrderUrl } from '../data/packagePricelistData';
import { extractFriendlyFirestoreError } from '../firebase';
import { useCoveragePlacesSearch } from '../hooks/useCoveragePlacesSearch';
import {
  DEFAULT_COVERAGE_POLYGON,
  LatLngPoint,
  YOGYA_CENTER,
  buildGoogleMapsPointUrl,
  isPointInCoveragePolygon,
  parseLocationInput,
} from '../utils/coverageBoundary';

function buildMindayConsultWaUrl(loc: CheckedMapLocation): string {
  const mapsUrl = loc.mapsUrl || buildGoogleMapsPointUrl(loc.point);
  const locationDetail =
    loc.address && !loc.address.startsWith('Dipilih langsung')
      ? `${loc.label} (${loc.address})`
      : loc.label;
  const message = [
    'Halo Minday Daily Catering Jogja,',
    'Saya ingin konsultasi ketersediaan & ongkir pengantaran untuk lokasi di luar batas area utama berikut:',
    `Lokasi: ${locationDetail}`,
    `Link Maps: ${mapsUrl}`,
  ].join('\n');
  return buildWhatsAppOrderUrl(message);
}

export interface CheckedMapLocation {
  label: string;
  address?: string;
  point: LatLngPoint;
  covered: boolean;
  mapsUrl?: string;
}

type BoundaryEditTool = 'drag' | 'append' | 'remove';

interface CoverageMapModalProps {
  open: boolean;
  onClose: () => void;
  polygonPoints: LatLngPoint[];
  syncedLive: boolean;
  hasMapsApiKey: boolean;
  initialLocation: CheckedMapLocation | null;
  onConfirmLocation: (
    location: CheckedMapLocation,
    proceedToOrder: boolean
  ) => void;
  confirmContext?: 'checker' | 'order-form';
  defaultEditMode?: boolean;
  onSavedBoundary?: (points: LatLngPoint[]) => void;
}

interface BoundaryPolygonOverlayProps {
  polygonPoints: LatLngPoint[];
  editable: boolean;
  editTool: BoundaryEditTool;
  onPolygonChange?: (nextPoints: LatLngPoint[]) => void;
  onMinVertexGuard?: () => void;
}

function pointsMatch(a: LatLngPoint[], b: LatLngPoint[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (
      Math.abs(a[i].lat - b[i].lat) > 1e-6 ||
      Math.abs(a[i].lng - b[i].lng) > 1e-6
    ) {
      return false;
    }
  }
  return true;
}

function readPathPoints(polygon: google.maps.Polygon): LatLngPoint[] {
  const path = polygon.getPath();
  const next: LatLngPoint[] = [];
  for (let i = 0; i < path.getLength(); i++) {
    const pt = path.getAt(i);
    next.push({
      lat: Math.round(pt.lat() * 1_000_000) / 1_000_000,
      lng: Math.round(pt.lng() * 1_000_000) / 1_000_000,
    });
  }
  return next;
}

function BoundaryPolygonOverlay({
  polygonPoints,
  editable,
  editTool,
  onPolygonChange,
  onMinVertexGuard,
}: BoundaryPolygonOverlayProps) {
  const map = useMap();
  const polygonRef = useRef<google.maps.Polygon | null>(null);
  const pathListenersRef = useRef<google.maps.MapsEventListener[]>([]);
  const polyListenersRef = useRef<google.maps.MapsEventListener[]>([]);
  const isSyncingRef = useRef(false);

  const editableRef = useRef(editable);
  const editToolRef = useRef(editTool);
  const onPolygonChangeRef = useRef(onPolygonChange);
  const onMinVertexGuardRef = useRef(onMinVertexGuard);

  editableRef.current = editable;
  editToolRef.current = editTool;
  onPolygonChangeRef.current = onPolygonChange;
  onMinVertexGuardRef.current = onMinVertexGuard;

  const clearPathListeners = useCallback(() => {
    for (const listener of pathListenersRef.current) {
      listener.remove();
    }
    pathListenersRef.current = [];
  }, []);

  const bindPathListeners = useCallback(
    (polygon: google.maps.Polygon) => {
      clearPathListeners();
      const path = polygon.getPath();
      const emitChange = () => {
        if (isSyncingRef.current) return;
        onPolygonChangeRef.current?.(readPathPoints(polygon));
      };
      pathListenersRef.current = [
        path.addListener('set_at', emitChange),
        path.addListener('insert_at', emitChange),
        path.addListener('remove_at', emitChange),
      ];
    },
    [clearPathListeners]
  );

  // Create/destroy Polygon per Map lifecycle
  useEffect(() => {
    if (!map) return;

    const polygon = new google.maps.Polygon({
      paths: polygonPoints,
      strokeColor: '#DC2626',
      strokeOpacity: 0.92,
      strokeWeight: editableRef.current ? 3 : 2.5,
      fillColor: '#EF4444',
      fillOpacity: editableRef.current ? 0.16 : 0.14,
      clickable: editableRef.current,
      editable: editableRef.current,
    });
    polygon.setMap(map);
    polygonRef.current = polygon;
    bindPathListeners(polygon);

    const handleVertexDelete = (ev: google.maps.PolyMouseEvent) => {
      if (!editableRef.current || ev.vertex === undefined) return;
      const path = polygon.getPath();
      if (path.getLength() <= 3) {
        onMinVertexGuardRef.current?.();
        return;
      }
      path.removeAt(ev.vertex);
    };

    const rightClickListener = polygon.addListener(
      'rightclick',
      handleVertexDelete
    );
    const clickListener = polygon.addListener(
      'click',
      (ev: google.maps.PolyMouseEvent) => {
        if (editToolRef.current === 'remove' && ev.vertex !== undefined) {
          handleVertexDelete(ev);
        }
      }
    );

    polyListenersRef.current = [rightClickListener, clickListener];

    return () => {
      clearPathListeners();
      for (const listener of polyListenersRef.current) {
        listener.remove();
      }
      polyListenersRef.current = [];
      polygon.setMap(null);
      polygonRef.current = null;
    };
    // Only recreate when the underlying google.maps.Map instance changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map]);

  // Sync polygon paths when external state changes (e.g., Undo, Reset, Append, DB update)
  useEffect(() => {
    const polygon = polygonRef.current;
    if (!polygon) return;
    const current = readPathPoints(polygon);
    if (!pointsMatch(current, polygonPoints)) {
      isSyncingRef.current = true;
      polygon.setPaths(polygonPoints);
      bindPathListeners(polygon);
      isSyncingRef.current = false;
    }
  }, [polygonPoints, bindPathListeners]);

  // Update editability & styling without recreating the Polygon
  useEffect(() => {
    const polygon = polygonRef.current;
    if (!polygon) return;
    polygon.setOptions({
      editable,
      clickable: editable,
      strokeWeight: editable ? 3 : 2.5,
      fillOpacity: editable ? 0.16 : 0.14,
    });
  }, [editable]);

  return null;
}

function MapCameraSync({
  targetPoint,
}: {
  targetPoint: LatLngPoint | null;
}) {
  const map = useMap();
  const lastPannedRef = useRef<string | null>(null);

  useEffect(() => {
    if (!map || !targetPoint) return;
    const key = `${targetPoint.lat.toFixed(6)},${targetPoint.lng.toFixed(6)}`;
    if (lastPannedRef.current === key) return;
    lastPannedRef.current = key;
    map.panTo(targetPoint);
    const currentZoom = map.getZoom();
    if (typeof currentZoom === 'number' && currentZoom < 13) {
      map.setZoom(14);
    }
  }, [map, targetPoint]);

  return null;
}

export default function CoverageMapModal({
  open,
  onClose,
  polygonPoints,
  syncedLive,
  hasMapsApiKey,
  initialLocation,
  onConfirmLocation,
  confirmContext = 'checker',
  defaultEditMode = false,
  onSavedBoundary,
}: CoverageMapModalProps) {
  const prefersReducedMotion = useReducedMotion();
  const { isAdmin, saveCoverageArea } = useCateringData();

  const [checkedLocation, setCheckedLocation] =
    useState<CheckedMapLocation | null>(initialLocation);
  const [modalQuery, setModalQuery] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [hintMsg, setHintMsg] = useState<string | null>(null);

  // Admin boundary edit state
  const [isEditingBoundary, setIsEditingBoundary] = useState(false);
  const [editTool, setEditTool] = useState<BoundaryEditTool>('drag');
  const [draftPoints, setDraftPoints] = useState<LatLngPoint[]>(polygonPoints);
  const [historyStack, setHistoryStack] = useState<LatLngPoint[][]>([]);
  const [saveBoundaryBusy, setSaveBoundaryBusy] = useState(false);
  const [boundaryNotice, setBoundaryNotice] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const searchRef = useRef<HTMLDivElement>(null);

  const {
    suggestions,
    isLoadingSuggestions,
    isResolvingPlace,
    resolveSuggestion,
    searchPlaceByText,
    resetSession,
  } = useCoveragePlacesSearch(modalQuery, open && hasMapsApiKey);

  useEffect(() => {
    if (open) {
      setCheckedLocation(initialLocation);
      setHintMsg(null);
      setModalQuery('');
      setDropdownOpen(false);
      setDraftPoints(polygonPoints);
      setHistoryStack([]);
      setEditTool('drag');
      setBoundaryNotice(null);
      setIsEditingBoundary(Boolean(defaultEditMode && isAdmin));
    }
  }, [open, initialLocation, defaultEditMode, isAdmin, polygonPoints]);

  useEffect(() => {
    if (!isAdmin && isEditingBoundary) {
      setIsEditingBoundary(false);
    }
  }, [isAdmin, isEditingBoundary]);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleEsc);
    };
  }, [open, onClose]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const activePolygon = isEditingBoundary ? draftPoints : polygonPoints;

  const handleStartEditBoundary = () => {
    if (!isAdmin) return;
    setDraftPoints(polygonPoints);
    setHistoryStack([]);
    setEditTool('drag');
    setBoundaryNotice(null);
    setIsEditingBoundary(true);
  };

  const handleCancelEditBoundary = () => {
    setDraftPoints(polygonPoints);
    setHistoryStack([]);
    setEditTool('drag');
    setBoundaryNotice(null);
    setIsEditingBoundary(false);
  };

  const commitDraftChange = useCallback((nextPoints: LatLngPoint[]) => {
    setDraftPoints((prev) => {
      if (pointsMatch(prev, nextPoints)) return prev;
      setHistoryStack((hist) => [...hist.slice(-29), prev]);
      return nextPoints;
    });
    setBoundaryNotice(null);
  }, []);

  const handleUndoEdit = () => {
    setHistoryStack((hist) => {
      if (hist.length === 0) return hist;
      const previous = hist[hist.length - 1];
      setDraftPoints(previous);
      setBoundaryNotice(null);
      return hist.slice(0, -1);
    });
  };

  const handleResetDefaultBoundary = () => {
    commitDraftChange(DEFAULT_COVERAGE_POLYGON);
    setBoundaryNotice({
      type: 'success',
      text: 'Batas dikembalikan ke 86 titik default. Klik Simpan Batas untuk menerapkan.',
    });
  };

  const handleSaveBoundary = async () => {
    if (!isAdmin || saveBoundaryBusy) return;
    if (draftPoints.length < 3) {
      setBoundaryNotice({
        type: 'error',
        text: 'Garis batas minimal harus memiliki 3 titik koordinat.',
      });
      return;
    }
    if (draftPoints.length > 500) {
      setBoundaryNotice({
        type: 'error',
        text: 'Maksimal 500 titik koordinat pada garis batas area.',
      });
      return;
    }

    setSaveBoundaryBusy(true);
    setBoundaryNotice(null);
    try {
      const saved = await saveCoverageArea(draftPoints);
      setDraftPoints(saved);
      setHistoryStack([]);
      setIsEditingBoundary(false);
      setBoundaryNotice({
        type: 'success',
        text: `Garis batas area (${saved.length} titik) berhasil disimpan permanen.`,
      });
      if (checkedLocation) {
        setCheckedLocation({
          ...checkedLocation,
          covered: isPointInCoveragePolygon(checkedLocation.point, saved),
        });
      }
      onSavedBoundary?.(saved);
    } catch (err) {
      setBoundaryNotice({
        type: 'error',
        text: extractFriendlyFirestoreError(err),
      });
    } finally {
      setSaveBoundaryBusy(false);
    }
  };

  const handleMapClick = useCallback(
    (ev: MapMouseEvent) => {
      const latLng = ev.detail.latLng;
      if (!latLng) return;

      const point = {
        lat: Math.round(latLng.lat * 1_000_000) / 1_000_000,
        lng: Math.round(latLng.lng * 1_000_000) / 1_000_000,
      };

      if (isEditingBoundary) {
        if (editTool === 'append') {
          if (draftPoints.length >= 500) {
            setBoundaryNotice({
              type: 'error',
              text: 'Batas maksimal 500 titik koordinat sudah tercapai.',
            });
            return;
          }
          commitDraftChange([...draftPoints, point]);
        }
        return;
      }

      const covered = isPointInCoveragePolygon(point, polygonPoints);
      setHintMsg(null);
      setDropdownOpen(false);
      setCheckedLocation({
        label: `Titik Peta (${point.lat.toFixed(5)}, ${point.lng.toFixed(5)})`,
        address: 'Dipilih langsung pada Google Maps',
        point,
        covered,
        mapsUrl: buildGoogleMapsPointUrl(point),
      });
    },
    [
      isEditingBoundary,
      editTool,
      draftPoints,
      commitDraftChange,
      polygonPoints,
    ]
  );

  const handlePickSuggestion = async (
    suggestion: google.maps.places.AutocompleteSuggestion
  ) => {
    setDropdownOpen(false);
    setHintMsg(null);
    const resolved = await resolveSuggestion(suggestion);
    if (!resolved) {
      setHintMsg('Lokasi tidak dapat dimuat dari Google Maps saat ini.');
      return;
    }
    const covered = isPointInCoveragePolygon(resolved.point, activePolygon);
    setModalQuery(resolved.label);
    setCheckedLocation({
      label: resolved.label,
      address: resolved.address,
      point: resolved.point,
      covered,
      mapsUrl: resolved.mapsUrl,
    });
  };

  const handleModalSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = modalQuery.trim();
    if (!cleaned) return;
    setDropdownOpen(false);
    setHintMsg(null);

    const parsed = parseLocationInput(cleaned);
    if (parsed.kind === 'coords') {
      const covered = isPointInCoveragePolygon(parsed.point, activePolygon);
      setCheckedLocation({
        label: parsed.label,
        point: parsed.point,
        covered,
        mapsUrl: buildGoogleMapsPointUrl(parsed.point),
      });
      return;
    }

    if (parsed.kind === 'short_link') {
      setHintMsg(
        'Tautan pendek maps.app.goo.gl tidak memuat koordinat langsung. Klik titik lokasi Dailycious langsung di peta di bawah ini.'
      );
      return;
    }

    const searchText =
      parsed.kind === 'place_query' ? parsed.query : parsed.query;
    if (!hasMapsApiKey) {
      setHintMsg('Klik titik lokasi Dailycious langsung pada peta.');
      return;
    }

    const resolved = await searchPlaceByText(searchText);
    if (!resolved) {
      setHintMsg(
        `Lokasi "${searchText}" tidak ditemukan. Coba ketik alamat lebih spesifik atau klik titik langsung di peta.`
      );
      return;
    }

    const covered = isPointInCoveragePolygon(resolved.point, activePolygon);
    setCheckedLocation({
      label: resolved.label,
      address: resolved.address,
      point: resolved.point,
      covered,
      mapsUrl: resolved.mapsUrl,
    });
    resetSession();
  };

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-0 z-[60] flex items-center justify-center p-3 sm:p-6 bg-[#06140A]/28 backdrop-blur-md"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-labelledby="coverage-map-modal-title"
        >
          <motion.div
            initial={
              prefersReducedMotion ? false : { opacity: 0, scale: 0.97, y: 10 }
            }
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={
              prefersReducedMotion ? undefined : { opacity: 0, scale: 0.98, y: 6 }
            }
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-3xl rounded-[28px] bg-[#ECEFED]/88 backdrop-blur-2xl backdrop-saturate-150 border border-white/90 ring-1 ring-[#1B6E3A]/14 shadow-[0_32px_80px_-14px_rgba(11,56,28,0.24),inset_0_1px_1.5px_rgba(255,255,255,0.98)] overflow-hidden flex flex-col max-h-[92dvh]"
          >
            {/* Subtle Ambient Emerald Wash Inside Frosted Glass Modal */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-70"
              style={{
                background:
                  'radial-gradient(380px circle at 18% 8%, rgba(27, 110, 58, 0.14) 0%, rgba(216, 255, 158, 0.12) 45%, rgba(255, 255, 255, 0) 80%)',
              }}
            />

            {/* Minimalist Glass Modal Header */}
            <div className="relative z-10 flex items-start justify-between gap-3 px-5 sm:px-6 pt-5 pb-3">
              <div className="min-w-0">
                <h3
                  id="coverage-map-modal-title"
                  className="text-lg sm:text-xl text-[#06140A] tracking-[-0.02em] leading-tight"
                >
                  <span className="font-editorial italic font-normal">
                    Maps{' '}
                  </span>
                  <span className="font-sans font-extrabold not-italic tracking-[-0.03em]">
                    Area Tercover
                  </span>
                </h3>
                <p className="text-[11px] sm:text-xs text-[#0A200F]/60 mt-1 tabular-nums">
                  {isEditingBoundary
                    ? `Mode Editor Admin · ${draftPoints.length}/500 titik batas`
                    : `Klik titik di peta atau cari alamat · ${polygonPoints.length} titik batas${syncedLive ? ' · Live' : ''}`}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {isAdmin && (
                  <button
                    type="button"
                    onClick={
                      isEditingBoundary
                        ? handleCancelEditBoundary
                        : handleStartEditBoundary
                    }
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                      isEditingBoundary
                        ? 'bg-[#06140A] text-[#D8FF9E] border-[#06140A]'
                        : 'bg-white/80 hover:bg-[#D8FF9E] text-[#06140A] border-white/90 ring-1 ring-[#1B6E3A]/15'
                    }`}
                  >
                    <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>
                      {isEditingBoundary ? 'Batal Edit' : 'Edit Garis Batas'}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Tutup peta batas area"
                  className="w-8 h-8 rounded-full bg-white/75 hover:bg-[#D8FF9E] border border-white/90 ring-1 ring-[#0A2210]/8 text-[#06140A] flex items-center justify-center shrink-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B6E3A]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Minimalist Frosted Pill Search Inside Modal */}
            <div
              ref={searchRef}
              className="relative px-5 sm:px-6 pb-3 z-20"
            >
              <form
                onSubmit={handleModalSearch}
                className="flex items-center gap-1.5 p-1 rounded-full bg-white/65 focus-within:bg-white/90 border border-white/90 ring-1 ring-[#1B6E3A]/10 shadow-[inset_0_1px_1px_rgba(255,255,255,0.9)] transition-colors"
              >
                <div className="relative flex-1 min-w-0 flex items-center">
                  <Search
                    className="w-3.5 h-3.5 text-[#1B6E3A] ml-3 shrink-0 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={modalQuery}
                    onFocus={() => setDropdownOpen(true)}
                    onChange={(e) => {
                      setModalQuery(e.target.value);
                      setDropdownOpen(true);
                    }}
                    placeholder={
                      isEditingBoundary
                        ? 'Arahkan peta ke lokasi/kampus untuk edit batas...'
                        : 'Cari kos, jalan, kampus, atau tempel koordinat...'
                    }
                    className="w-full bg-transparent px-2.5 py-1.5 text-xs sm:text-[13px] text-[#06140A] placeholder:text-[#0A200F]/45 focus:outline-none min-w-0"
                  />
                </div>
                <button
                  type="submit"
                  disabled={!modalQuery.trim() || isResolvingPlace}
                  className="px-4 py-1.5 rounded-full bg-[#D8FF9E]/90 hover:bg-[#CBFC85] disabled:opacity-45 border border-white/80 text-[#1F3F09] text-xs font-semibold transition-colors cursor-pointer shrink-0 inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  {isResolvingPlace ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : null}
                  <span>{isEditingBoundary ? 'Fokus Peta' : 'Cek Titik'}</span>
                </button>
              </form>

              {hintMsg && (
                <p className="mt-2 text-xs text-amber-900 bg-amber-50/90 backdrop-blur-md border border-amber-200/80 rounded-xl px-3 py-1.5">
                  {hintMsg}
                </p>
              )}

              {boundaryNotice && (
                <div
                  role="status"
                  className={`mt-2 rounded-xl border px-3 py-1.5 text-xs flex items-center justify-between gap-2 ${
                    boundaryNotice.type === 'success'
                      ? 'bg-[#EFF6F0]/95 border-[#1B6E3A]/25 text-[#144D29]'
                      : 'bg-red-50/95 border-red-200 text-red-800'
                  }`}
                >
                  <span>{boundaryNotice.text}</span>
                  <button
                    type="button"
                    onClick={() => setBoundaryNotice(null)}
                    aria-label="Tutup pemberitahuan editor batas"
                    className="p-0.5 rounded-full hover:bg-black/5 cursor-pointer shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {dropdownOpen &&
                (isLoadingSuggestions || suggestions.length > 0) && (
                  <div className="absolute left-5 right-5 sm:left-6 sm:right-6 top-full mt-1 rounded-[20px] bg-[#ECEFED]/92 backdrop-blur-2xl border border-white/90 ring-1 ring-[#1B6E3A]/12 shadow-[0_20px_48px_-12px_rgba(11,56,28,0.22)] p-1.5 max-h-52 overflow-y-auto z-30">
                    {isLoadingSuggestions && suggestions.length === 0 ? (
                      <div className="px-3 py-2.5 text-xs text-[#0A200F]/60 flex items-center gap-2">
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-[#1B6E3A]" />
                        <span>Mencari lokasi di Yogyakarta...</span>
                      </div>
                    ) : (
                      suggestions.map((suggestion) => {
                        const pred = suggestion.placePrediction;
                        if (!pred) return null;
                        return (
                          <button
                            key={pred.placeId || pred.text.text}
                            type="button"
                            onClick={() => void handlePickSuggestion(suggestion)}
                            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-white/80 text-left cursor-pointer transition-colors"
                          >
                            <MapPin className="w-3.5 h-3.5 text-[#1B6E3A] shrink-0" />
                            <div className="min-w-0">
                              <p className="text-xs sm:text-[13px] font-medium text-[#06140A] truncate">
                                {pred.mainText?.text || pred.text.text}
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
            </div>

            {/* Admin Boundary Editor Controls Bar */}
            {isAdmin && isEditingBoundary && (
              <div className="relative z-10 mx-4 sm:mx-5 mb-2.5 px-3 py-2 rounded-[16px] bg-white/80 border border-[#1B6E3A]/18 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setEditTool('drag')}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
                      editTool === 'drag'
                        ? 'bg-[#06140A] text-[#D8FF9E]'
                        : 'bg-[#F2F6F3] hover:bg-[#E4EDE6] text-[#06140A]'
                    }`}
                  >
                    <MousePointerClick className="w-3 h-3" aria-hidden="true" />
                    <span>Geser Titik</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditTool('append')}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
                      editTool === 'append'
                        ? 'bg-[#06140A] text-[#D8FF9E]'
                        : 'bg-[#F2F6F3] hover:bg-[#E4EDE6] text-[#06140A]'
                    }`}
                  >
                    <Plus className="w-3 h-3" aria-hidden="true" />
                    <span>Tambah Titik</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditTool('remove')}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
                      editTool === 'remove'
                        ? 'bg-red-700 text-white'
                        : 'bg-[#F2F6F3] hover:bg-red-50 text-[#06140A]'
                    }`}
                  >
                    <Trash2 className="w-3 h-3" aria-hidden="true" />
                    <span>Hapus Titik</span>
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleUndoEdit}
                    disabled={historyStack.length === 0 || saveBoundaryBusy}
                    title="Urungkan perubahan terakhir"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-[#0A2210]/15 bg-white hover:bg-[#F3F6F3] disabled:opacity-40 text-[11px] font-semibold text-[#06140A] transition-colors cursor-pointer"
                  >
                    <Undo2 className="w-3 h-3" aria-hidden="true" />
                    <span>Undo</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleResetDefaultBoundary}
                    disabled={saveBoundaryBusy}
                    title="Kembalikan ke 86 titik default awal"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-[#0A2210]/15 bg-white hover:bg-[#F3F6F3] disabled:opacity-40 text-[11px] font-semibold text-[#06140A] transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" aria-hidden="true" />
                    <span>Reset Default</span>
                  </button>
                </div>
              </div>
            )}

            {/* Nested Glass-Framed Interactive Google Map */}
            <div className="relative z-10 mx-4 sm:mx-5 rounded-[20px] overflow-hidden border border-white/85 ring-1 ring-[#1B6E3A]/10 bg-[#E6EFE9] h-[300px] sm:h-[380px]">
              {hasMapsApiKey ? (
                <Map
                  mapId="DEMO_MAP_ID"
                  defaultCenter={checkedLocation?.point ?? YOGYA_CENTER}
                  defaultZoom={checkedLocation ? 14 : 12}
                  gestureHandling="greedy"
                  disableDefaultUI={false}
                  streetViewControl={false}
                  mapTypeControl={false}
                  onClick={handleMapClick}
                  internalUsageAttributionIds={[
                    'gmp_mcp_codeassist_v1_aistudio',
                  ]}
                  style={{ width: '100%', height: '100%' }}
                >
                  <BoundaryPolygonOverlay
                    polygonPoints={activePolygon}
                    editable={isEditingBoundary && isAdmin}
                    editTool={editTool}
                    onPolygonChange={commitDraftChange}
                    onMinVertexGuard={() =>
                      setBoundaryNotice({
                        type: 'error',
                        text: 'Garis batas minimal harus menyisakan 3 titik koordinat.',
                      })
                    }
                  />
                  <MapCameraSync targetPoint={checkedLocation?.point ?? null} />

                  {checkedLocation && (
                    <AdvancedMarker
                      position={checkedLocation.point}
                      title={checkedLocation.label}
                    >
                      <Pin
                        background={
                          checkedLocation.covered ? '#1B6E3A' : '#DC2626'
                        }
                        borderColor={
                          checkedLocation.covered ? '#06140A' : '#991B1B'
                        }
                        glyphColor="#FFFFFF"
                      />
                    </AdvancedMarker>
                  )}
                </Map>
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center text-sm text-[#0A200F]/70">
                  <MapPin className="w-7 h-7 text-[#1B6E3A] mb-2" />
                  <p>Peta interaktif memerlukan kunci Google Maps API aktif.</p>
                </div>
              )}
            </div>

            {/* Footer: Admin Save Bar OR Standard Location Confirmation Bar */}
            <div className="relative z-10 px-5 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              {isEditingBoundary && isAdmin ? (
                <>
                  <p className="text-[11px] sm:text-xs text-[#0A200F]/70 leading-relaxed">
                    {editTool === 'append'
                      ? 'Klik pada peta untuk menambah titik sudut baru di akhir garis batas.'
                      : editTool === 'remove'
                        ? 'Klik titik putih pada garis batas merah untuk menghapusnya (min. 3 titik).'
                        : 'Seret titik putih untuk menggeser batas, seret titik transparan untuk menambah lekukan, atau klik kanan titik untuk hapus.'}
                  </p>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={handleCancelEditBoundary}
                      disabled={saveBoundaryBusy}
                      className="px-4 py-2 rounded-full border border-white/85 bg-white/70 hover:bg-white text-xs font-medium text-[#06140A] transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleSaveBoundary()}
                      disabled={saveBoundaryBusy}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#1B6E3A] hover:bg-[#144D29] text-white text-xs font-semibold shadow-[0_4px_14px_rgba(27,110,58,0.22)] transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
                    >
                      {saveBoundaryBusy ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      <span>
                        {saveBoundaryBusy ? 'Menyimpan...' : 'Simpan Batas'}
                      </span>
                    </button>
                  </div>
                </>
              ) : checkedLocation ? (
                <>
                  <div className="flex items-start gap-2.5 min-w-0">
                    {checkedLocation.covered ? (
                      <CheckCircle2 className="w-4 h-4 text-[#1B6E3A] shrink-0 mt-0.5" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-[#DC2626] shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0">
                      <p className="text-xs sm:text-[13px] font-semibold text-[#06140A] truncate">
                        {checkedLocation.label}
                      </p>
                      <p
                        className={`text-[11px] sm:text-xs font-medium ${
                          checkedLocation.covered
                            ? 'text-[#1B6E3A]'
                            : 'text-[#B91C1C]'
                        }`}
                      >
                        {checkedLocation.covered
                          ? 'Masuk batas area utama (Gratis Ongkir)'
                          : 'Di luar garis batas merah (Konfirmasi Minday untuk ongkir)'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {confirmContext === 'order-form' ? (
                      <>
                        <button
                          type="button"
                          onClick={onClose}
                          className="px-4 py-2 rounded-full border border-white/85 bg-white/70 hover:bg-white text-xs font-medium text-[#06140A] transition-colors cursor-pointer whitespace-nowrap"
                        >
                          Batal
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onConfirmLocation(checkedLocation, true)
                          }
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#D8FF9E]/90 hover:bg-[#CBFC85] border border-white/80 text-xs font-semibold text-[#1F3F09] shadow-[0_4px_14px_rgba(27,110,58,0.16)] transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Gunakan Titik Ini</span>
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            onConfirmLocation(checkedLocation, false)
                          }
                          className="px-4 py-2 rounded-full border border-white/85 bg-white/70 hover:bg-white text-xs font-medium text-[#06140A] transition-colors cursor-pointer whitespace-nowrap"
                        >
                          Simpan Titik
                        </button>
                        {checkedLocation.covered ? (
                          <button
                            type="button"
                            onClick={() =>
                              onConfirmLocation(checkedLocation, true)
                            }
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#D8FF9E]/90 hover:bg-[#CBFC85] border border-white/80 text-xs font-semibold text-[#1F3F09] shadow-[0_4px_14px_rgba(27,110,58,0.16)] transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <span>Lanjut Pesan</span>
                            <ArrowRight
                              className="w-3.5 h-3.5"
                              aria-hidden="true"
                            />
                          </button>
                        ) : (
                          <a
                            href={buildMindayConsultWaUrl(checkedLocation)}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() =>
                              onConfirmLocation(checkedLocation, false)
                            }
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#D8FF9E]/90 hover:bg-[#CBFC85] border border-white/80 text-xs font-semibold text-[#1F3F09] shadow-[0_4px_14px_rgba(27,110,58,0.16)] transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <span>Tanya Minday</span>
                            <ArrowRight
                              className="w-3.5 h-3.5"
                              aria-hidden="true"
                            />
                          </a>
                        )}
                      </>
                    )}
                  </div>
                </>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-2 w-full text-[11px] sm:text-xs text-[#0A200F]/60">
                  <span>
                    Garis merah menandai batas gratis ongkir · Klik peta untuk
                    cek titik
                  </span>
                  <span className="font-medium text-[#1B6E3A]">
                    Gratis Ongkir Jogja
                  </span>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}

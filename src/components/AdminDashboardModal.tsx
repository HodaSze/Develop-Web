import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowDown,
  AtSign,
  Check,
  ChevronRight,
  Copy,
  Database,
  Film,
  ImagePlus,
  KeyRound,
  Loader2,
  Lock,
  LogOut,
  Map as MapIcon,
  MessageSquareQuote,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  ShieldCheck,
  Trash2,
  Upload,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useCateringData } from '../context/CateringDataContext';
import {
  FoodGalleryVideo,
  GALLERY_CATEGORIES,
  getGalleryThumbnailCandidates,
} from '../data/galleryData';
import {
  AddOnItem,
  DEFAULT_ADD_ON_ITEMS,
  PRICELIST_TIERS,
  PackagePricelistItem,
  PricelistTierId,
} from '../data/packagePricelistData';
import { TestimonialItem } from '../data/testimonialsData';
import {
  DEFAULT_WEEKLY_MENUS,
  MenuDay,
  MenuPackageId,
  MenuSession,
  WEEKLY_MENU_DAYS,
  WEEKLY_MENU_PACKAGES,
  WeeklyMenuItem,
} from '../data/weeklyMenuData';
import { BOOTSTRAP_ADMIN_EMAIL, extractFriendlyFirestoreError } from '../firebase';
import { AdminUserRecord, buildValidDocId } from '../services/cateringFirestore';
import { processDroppedCoverFile } from '../utils/coverImageProcessor';
import { DEFAULT_COVERAGE_POLYGON } from '../utils/coverageBoundary';
import {
  PACKAGE_PELENGKAP_SPECS,
  composeMenuDescription,
  formatMenuDescriptionForDisplay,
  getLockedPelengkapTokens,
  normalizeJuiceFlavor,
  parseMenuPelengkap,
} from '../utils/menuPelengkap';
import CoverageMapModal from './CoverageMapModal';

interface AdminDashboardModalProps {
  open: boolean;
  onClose: () => void;
  hasMapsApiKey?: boolean;
}

type AdminTabId =
  | 'menus'
  | 'packages'
  | 'gallery'
  | 'testimonials'
  | 'coverage'
  | 'admins';

const DEFAULT_MENU_IDS = new Set(DEFAULT_WEEKLY_MENUS.map((m) => m.id));
const DEFAULT_ADDON_IDS = new Set(DEFAULT_ADD_ON_ITEMS.map((a) => a.id));

function formatRupiah(value: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(value);
}

function GoogleLogoIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.65Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.93-2.9l-3.87-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.1A11.99 11.99 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1.28a12 12 0 0 0 0 10.8l4-3.1Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A11.99 11.99 0 0 0 1.28 6.6l4 3.1C6.23 6.86 8.88 4.75 12 4.75Z"
      />
    </svg>
  );
}

export default function AdminDashboardModal({
  open,
  onClose,
  hasMapsApiKey = true,
}: AdminDashboardModalProps) {
  const prefersReducedMotion = useReducedMotion();
  const {
    menus,
    packages,
    addOnItems,
    galleryVideos,
    testimonials,
    coveragePolygon,
    coverageSyncedLive,
    countsInFirestore,
    authReady,
    user,
    isAdmin,
    adminCheckLoading,
    authError,
    signInWithGoogle,
    signOutAdmin,
    saveMenu,
    saveMenuBatch,
    removeMenu,
    savePackage,
    saveAddOn,
    removeAddOn,
    saveGallery,
    removeGallery,
    saveTestimonialItem,
    removeTestimonialItem,
    saveCoverageArea,
    seedInitialData,
    loadAdmins,
    grantAdminAccess,
    revokeAdminAccess,
  } = useCateringData();

  const [activeTab, setActiveTab] = useState<AdminTabId>('menus');
  const [mapEditorOpen, setMapEditorOpen] = useState(false);
  const [statusNotice, setStatusNotice] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [copiedUid, setCopiedUid] = useState(false);
  const workspaceRef = useRef<HTMLDivElement>(null);

  // --- Tab 1: Menus state ---
  const [menuFilterPkg, setMenuFilterPkg] = useState<MenuPackageId>('reguler');
  const [menuFilterDay, setMenuFilterDay] = useState<MenuDay | 'Semua'>('Semua');
  const [menuCreateOpen, setMenuCreateOpen] = useState(false);
  const [newMenuDraft, setNewMenuDraft] = useState<WeeklyMenuItem>({
    id: '',
    packageId: 'reguler',
    day: 'Senin',
    session: 'Lunch',
    name: '',
    description: '',
    note: '*Free pilih carb (nasi putih, nasi merah, & kentang rebus)',
  });
  const [newMenuVeg, setNewMenuVeg] = useState('');
  const [newMenuJuice, setNewMenuJuice] = useState('');
  const [inlineEditId, setInlineEditId] = useState<string | null>(null);
  const [inlineEditDraft, setInlineEditDraft] = useState<WeeklyMenuItem | null>(
    null
  );
  const [inlineMenuVeg, setInlineMenuVeg] = useState('');
  const [inlineMenuJuice, setInlineMenuJuice] = useState('');
  const [quickEditMode, setQuickEditMode] = useState(false);
  const [quickMenuEdits, setQuickMenuEdits] = useState<
    Record<string, WeeklyMenuItem>
  >({});
  const [quickPelengkapEdits, setQuickPelengkapEdits] = useState<
    Record<string, { veg: string; juice: string }>
  >({});
  const bulkSyncSectionRef = useRef<HTMLFormElement>(null);
  const [bulkSourcePkg, setBulkSourcePkg] = useState<MenuPackageId>('reguler');
  const [bulkSourceDays, setBulkSourceDays] = useState<MenuDay[]>(['Senin']);
  const [bulkSourceSessions, setBulkSourceSessions] = useState<MenuSession[]>([
    'Lunch',
  ]);
  const [bulkFields, setBulkFields] = useState<{
    name: boolean;
    description: boolean;
    note: boolean;
  }>({
    name: true,
    description: true,
    note: false,
  });
  const [bulkTargetPkgs, setBulkTargetPkgs] = useState<MenuPackageId[]>(
    WEEKLY_MENU_PACKAGES.filter((p) => p.id !== 'reguler').map((p) => p.id)
  );
  const [bulkTargetDays, setBulkTargetDays] = useState<MenuDay[]>(['Senin']);
  const [bulkTargetSessions, setBulkTargetSessions] = useState<MenuSession[]>([
    'Lunch',
  ]);

  // --- Tab 2: Packages & Add-ons state ---
  const [selectedPkgEditId, setSelectedPkgEditId] =
    useState<MenuPackageId>('reguler');
  const [pkgDraft, setPkgDraft] = useState<PackagePricelistItem>(packages[0]);
  const [addOnFormOpen, setAddOnFormOpen] = useState(false);
  const [addOnDraft, setAddOnDraft] = useState<AddOnItem>({
    id: '',
    name: '',
    price: 5000,
    sortOrder: 10,
  });

  // --- Tab 3: Gallery state ---
  const [galleryFormOpen, setGalleryFormOpen] = useState(false);
  const [isDraggingCover, setIsDraggingCover] = useState(false);
  const [coverUploadBusy, setCoverUploadBusy] = useState(false);
  const coverFileInputRef = useRef<HTMLInputElement>(null);
  const [galleryDraft, setGalleryDraft] = useState<FoodGalleryVideo>({
    id: '',
    title: '',
    caption: '',
    category: 'Paket Reguler',
    duration: 'Story',
    packageTag: 'Lunch',
    videoUrl: '',
    thumbnailUrl: '',
    sortOrder: galleryVideos.length,
  });

  // --- Tab 4: Testimonials state ---
  const [testiFormOpen, setTestiFormOpen] = useState(false);
  const [testiDraft, setTestiDraft] = useState<TestimonialItem>({
    id: '',
    name: '',
    initials: '',
    area: 'Pogung · UGM',
    packageName: 'Paket Reguler',
    badgeText: 'DAILYCIOUS',
    rating: '5.0 ★',
    chatTime: '12.10',
    replyTime: '12.12',
    waMessage: '',
    mindayReply: '',
    quote: '',
    sortOrder: testimonials.length,
  });

  // --- Tab 5: Admin users state ---
  const [adminRecords, setAdminRecords] = useState<AdminUserRecord[]>([]);
  const [adminLoadBusy, setAdminLoadBusy] = useState(false);
  const [newAdminUid, setNewAdminUid] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminName, setNewAdminName] = useState('');

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !mapEditorOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleEsc);
    };
  }, [open, onClose, mapEditorOpen]);

  useEffect(() => {
    const matched =
      packages.find((p) => p.id === selectedPkgEditId) ?? packages[0];
    if (matched) {
      setPkgDraft({
        ...matched,
        reusable: { ...matched.reusable },
        disposable: { ...matched.disposable },
      });
    }
  }, [packages, selectedPkgEditId]);

  const refreshAdminsList = useCallback(async () => {
    if (!isAdmin) return;
    setAdminLoadBusy(true);
    try {
      const list = await loadAdmins();
      setAdminRecords(list);
    } catch (err) {
      setStatusNotice({
        type: 'error',
        text: extractFriendlyFirestoreError(err),
      });
    } finally {
      setAdminLoadBusy(false);
    }
  }, [isAdmin, loadAdmins]);

  useEffect(() => {
    if (open && isAdmin && activeTab === 'admins') {
      void refreshAdminsList();
    }
  }, [open, isAdmin, activeTab, refreshAdminsList]);

  useEffect(() => {
    setConfirmDeleteId(null);
    setStatusNotice(null);
  }, [activeTab]);

  const filteredMenus = useMemo(() => {
    const dayIndex = new Map<string, number>(
      WEEKLY_MENU_DAYS.map((d, idx) => [d, idx])
    );
    return menus
      .filter(
        (m) =>
          m.packageId === menuFilterPkg &&
          (menuFilterDay === 'Semua' || m.day === menuFilterDay)
      )
      .sort((a, b) => {
        const dDiff = (dayIndex.get(a.day) ?? 9) - (dayIndex.get(b.day) ?? 9);
        if (dDiff !== 0) return dDiff;
        if (a.session !== b.session) return a.session === 'Lunch' ? -1 : 1;
        return a.name.localeCompare(b.name);
      });
  }, [menus, menuFilterPkg, menuFilterDay]);

  const showSuccess = (text: string) =>
    setStatusNotice({ type: 'success', text });
  const showError = (err: unknown) =>
    setStatusNotice({
      type: 'error',
      text: extractFriendlyFirestoreError(err),
    });

  const handleSeedAllDefaults = async () => {
    setBusyAction('seed');
    setStatusNotice(null);
    try {
      const count = await seedInitialData();
      showSuccess(
        count > 0
          ? `Berhasil menyinkronkan ${count} data awal ke database Firestore.`
          : 'Seluruh data awal sudah sinkron di database Firestore.'
      );
    } catch (err) {
      showError(err);
    } finally {
      setBusyAction(null);
    }
  };

  // --- Handlers: Menu ---
  const findSlotMenu = useCallback(
    (
      pkgId: MenuPackageId,
      day: MenuDay,
      session: MenuSession
    ): WeeklyMenuItem | null => {
      const standardId = `${pkgId}-${day.toLowerCase()}-${session.toLowerCase()}`;
      return (
        menus.find((m) => m.id === standardId) ??
        menus.find(
          (m) => m.packageId === pkgId && m.day === day && m.session === session
        ) ??
        null
      );
    },
    [menus]
  );

  const isSingleBulkSource =
    bulkSourceDays.length === 1 && bulkSourceSessions.length === 1;

  const singleBulkSourceItem = useMemo(() => {
    if (!isSingleBulkSource) return null;
    return findSlotMenu(bulkSourcePkg, bulkSourceDays[0], bulkSourceSessions[0]);
  }, [
    isSingleBulkSource,
    findSlotMenu,
    bulkSourcePkg,
    bulkSourceDays,
    bulkSourceSessions,
  ]);

  const bulkTargetMenuItems = useMemo(() => {
    if (!bulkFields.name && !bulkFields.description && !bulkFields.note) {
      return [];
    }
    if (
      bulkSourceDays.length === 0 ||
      bulkSourceSessions.length === 0 ||
      bulkTargetPkgs.length === 0
    ) {
      return [];
    }

    const results: WeeklyMenuItem[] = [];
    const mergeMenu = (
      source: WeeklyMenuItem,
      targetPkg: MenuPackageId,
      targetDay: MenuDay,
      targetSession: MenuSession
    ) => {
      const standardId = `${targetPkg}-${targetDay.toLowerCase()}-${targetSession.toLowerCase()}`;
      const existing = findSlotMenu(targetPkg, targetDay, targetSession);
      const sourceName = source.name.trim();
      const sourceDesc = source.description.trim();
      const sourceNote = source.note.trim();

      const targetExistingDesc = existing?.description?.trim() || '';
      const targetParsed = parseMenuPelengkap(targetPkg, targetExistingDesc);
      const sourceParsed = parseMenuPelengkap(source.packageId, sourceDesc);

      const mergedDescription = bulkFields.description
        ? composeMenuDescription(
            targetPkg,
            sourceParsed.vegetableText,
            sourceParsed.juiceFlavor || targetParsed.juiceFlavor,
            targetDay,
            targetSession
          )
        : targetExistingDesc ||
          composeMenuDescription(
            targetPkg,
            sourceParsed.vegetableText,
            sourceParsed.juiceFlavor,
            targetDay,
            targetSession
          );

      results.push({
        id: existing?.id ?? standardId,
        packageId: targetPkg,
        day: targetDay,
        session: targetSession,
        name: bulkFields.name
          ? sourceName
          : existing?.name?.trim() || sourceName,
        description: mergedDescription,
        note: bulkFields.note ? sourceNote : existing?.note ?? sourceNote,
      });
    };

    if (isSingleBulkSource) {
      const sourceDay = bulkSourceDays[0];
      const sourceSession = bulkSourceSessions[0];
      const source = findSlotMenu(bulkSourcePkg, sourceDay, sourceSession);
      if (!source || bulkTargetDays.length === 0 || bulkTargetSessions.length === 0) {
        return [];
      }

      for (const targetPkg of bulkTargetPkgs) {
        for (const targetDay of bulkTargetDays) {
          for (const targetSession of bulkTargetSessions) {
            if (
              targetPkg === bulkSourcePkg &&
              targetDay === sourceDay &&
              targetSession === sourceSession
            ) {
              continue;
            }
            mergeMenu(source, targetPkg, targetDay, targetSession);
          }
        }
      }
      return results;
    }

    for (const srcDay of bulkSourceDays) {
      for (const srcSess of bulkSourceSessions) {
        const source = findSlotMenu(bulkSourcePkg, srcDay, srcSess);
        if (!source) continue;
        for (const targetPkg of bulkTargetPkgs) {
          if (targetPkg === bulkSourcePkg) continue;
          mergeMenu(source, targetPkg, srcDay, srcSess);
        }
      }
    }

    return results;
  }, [
    bulkFields,
    bulkSourcePkg,
    bulkSourceDays,
    bulkSourceSessions,
    bulkTargetPkgs,
    bulkTargetDays,
    bulkTargetSessions,
    isSingleBulkSource,
    findSlotMenu,
  ]);

  const hasAnyBulkFieldSelected =
    bulkFields.name || bulkFields.description || bulkFields.note;

  const toggleBulkSourceDay = (day: MenuDay) => {
    setBulkSourceDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const toggleBulkSourceSession = (session: MenuSession) => {
    setBulkSourceSessions((prev) =>
      prev.includes(session)
        ? prev.filter((s) => s !== session)
        : [...prev, session]
    );
  };

  const toggleBulkTargetPkg = (pkgId: MenuPackageId) => {
    setBulkTargetPkgs((prev) =>
      prev.includes(pkgId) ? prev.filter((id) => id !== pkgId) : [...prev, pkgId]
    );
  };

  const toggleBulkTargetDay = (day: MenuDay) => {
    setBulkTargetDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const toggleBulkTargetSession = (session: MenuSession) => {
    setBulkTargetSessions((prev) =>
      prev.includes(session)
        ? prev.filter((s) => s !== session)
        : [...prev, session]
    );
  };

  const menuByIdMap = useMemo(
    () => new Map(menus.map((m) => [m.id, m])),
    [menus]
  );

  const getQuickMenuFinalDescription = useCallback(
    (item: WeeklyMenuItem): { changed: boolean; description: string } => {
      const pelEdit = quickPelengkapEdits[item.id];
      if (!pelEdit) {
        return { changed: false, description: item.description.trim() };
      }
      const origParsed = parseMenuPelengkap(item.packageId, item.description);
      const spec = PACKAGE_PELENGKAP_SPECS[item.packageId];
      const nextVeg = pelEdit.veg.trim();
      const nextJuice = spec.hasJuice
        ? normalizeJuiceFlavor(pelEdit.juice)
        : '';
      const vegChanged = nextVeg !== origParsed.vegetableText.trim();
      const juiceChanged =
        spec.hasJuice && nextJuice !== origParsed.juiceFlavor.trim();
      if (!vegChanged && !juiceChanged) {
        return { changed: false, description: item.description.trim() };
      }
      return {
        changed: true,
        description: composeMenuDescription(
          item.packageId,
          nextVeg,
          nextJuice,
          item.day,
          item.session
        ),
      };
    },
    [quickPelengkapEdits]
  );

  const dirtyQuickMenus = useMemo(() => {
    const candidateIds = new Set([
      ...Object.keys(quickMenuEdits),
      ...Object.keys(quickPelengkapEdits),
    ]);
    const changed: WeeklyMenuItem[] = [];
    for (const id of candidateIds) {
      const orig = menuByIdMap.get(id);
      if (!orig) continue;
      const draft = quickMenuEdits[id] ?? orig;
      const descCheck = getQuickMenuFinalDescription(orig);
      if (
        draft.name.trim() !== orig.name.trim() ||
        draft.note.trim() !== orig.note.trim() ||
        descCheck.changed
      ) {
        changed.push({
          ...draft,
          description: descCheck.changed
            ? descCheck.description
            : orig.description,
        });
      }
    }
    return changed;
  }, [
    quickMenuEdits,
    quickPelengkapEdits,
    menuByIdMap,
    getQuickMenuFinalDescription,
  ]);

  const updateQuickMenuField = (
    item: WeeklyMenuItem,
    field: 'name' | 'note',
    value: string
  ) => {
    setQuickMenuEdits((prev) => {
      const base = prev[item.id] ?? item;
      return {
        ...prev,
        [item.id]: {
          ...base,
          [field]: value,
        },
      };
    });
  };

  const updateQuickPelengkapField = (
    item: WeeklyMenuItem,
    field: 'veg' | 'juice',
    value: string
  ) => {
    setQuickPelengkapEdits((prev) => {
      const current =
        prev[item.id] ??
        (() => {
          const parsed = parseMenuPelengkap(item.packageId, item.description);
          return { veg: parsed.vegetableText, juice: parsed.juiceFlavor };
        })();
      return {
        ...prev,
        [item.id]: {
          ...current,
          [field]: value,
        },
      };
    });
  };

  const resetQuickMenuItem = (menuId: string) => {
    setQuickMenuEdits((prev) => {
      if (!(menuId in prev)) return prev;
      const next = { ...prev };
      delete next[menuId];
      return next;
    });
    setQuickPelengkapEdits((prev) => {
      if (!(menuId in prev)) return prev;
      const next = { ...prev };
      delete next[menuId];
      return next;
    });
  };

  const handleSaveQuickMenus = async () => {
    if (dirtyQuickMenus.length === 0) return;
    setBusyAction('save-quick-menus');
    setStatusNotice(null);
    try {
      const count = await saveMenuBatch(dirtyQuickMenus);
      setQuickMenuEdits((prev) => {
        const next = { ...prev };
        for (const item of dirtyQuickMenus) {
          delete next[item.id];
        }
        return next;
      });
      setQuickPelengkapEdits((prev) => {
        const next = { ...prev };
        for (const item of dirtyQuickMenus) {
          delete next[item.id];
        }
        return next;
      });
      showSuccess(`${count} menu berhasil disimpan sekaligus.`);
    } catch (err) {
      showError(err);
    } finally {
      setBusyAction(null);
    }
  };

  const openCreateMenu = () => {
    const startDay = menuFilterDay === 'Semua' ? 'Senin' : menuFilterDay;
    setNewMenuDraft({
      id: '',
      packageId: menuFilterPkg,
      day: startDay,
      session: 'Lunch',
      name: '',
      description: '',
      note:
        menuFilterPkg === 'fampack'
          ? 'Paket sayur tanpa karbo'
          : '*Free pilih carb (nasi putih, nasi merah, & kentang rebus)',
    });
    setNewMenuVeg('');
    setNewMenuJuice('');
    setMenuCreateOpen(true);
    setInlineEditId(null);
    setInlineEditDraft(null);
    setInlineMenuVeg('');
    setInlineMenuJuice('');
    setStatusNotice(null);
    workspaceRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openEditMenuInline = (item: WeeklyMenuItem) => {
    const parsed = parseMenuPelengkap(item.packageId, item.description);
    setInlineEditId(item.id);
    setInlineEditDraft({ ...item });
    setInlineMenuVeg(parsed.vegetableText);
    setInlineMenuJuice(parsed.juiceFlavor);
    setMenuCreateOpen(false);
    setConfirmDeleteId(null);
    setStatusNotice(null);
  };

  const closeInlineEdit = () => {
    setInlineEditId(null);
    setInlineEditDraft(null);
    setInlineMenuVeg('');
    setInlineMenuJuice('');
  };

  const handleCreateMenuSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyAction('save-menu');
    setStatusNotice(null);
    try {
      const targetId = buildValidDocId(
        `${newMenuDraft.packageId}-${newMenuDraft.day}-${newMenuDraft.session}-${newMenuDraft.name}`,
        'menu',
        100
      );
      const composedDescription = composeMenuDescription(
        newMenuDraft.packageId,
        newMenuVeg,
        newMenuJuice,
        newMenuDraft.day,
        newMenuDraft.session
      );
      await saveMenu({
        ...newMenuDraft,
        id: targetId,
        description: composedDescription,
      });
      setMenuCreateOpen(false);
      setNewMenuVeg('');
      setNewMenuJuice('');
      showSuccess(`Menu "${newMenuDraft.name.trim()}" berhasil ditambahkan.`);
    } catch (err) {
      showError(err);
    } finally {
      setBusyAction(null);
    }
  };

  const handleSaveInlineMenu = async (advanceToNext = false) => {
    if (!inlineEditDraft) return;
    setBusyAction(`save-inline-${inlineEditDraft.id}`);
    setStatusNotice(null);
    try {
      const orig = menuByIdMap.get(inlineEditDraft.id);
      const origParsed = orig
        ? parseMenuPelengkap(orig.packageId, orig.description)
        : null;
      const spec = PACKAGE_PELENGKAP_SPECS[inlineEditDraft.packageId];
      const vegChanged =
        !origParsed ||
        inlineMenuVeg.trim() !== origParsed.vegetableText.trim();
      const juiceChanged =
        spec.hasJuice &&
        (!origParsed ||
          normalizeJuiceFlavor(inlineMenuJuice) !==
            origParsed.juiceFlavor.trim());
      const pkgChanged = !orig || orig.packageId !== inlineEditDraft.packageId;
      const slotChanged =
        !orig ||
        orig.day !== inlineEditDraft.day ||
        orig.session !== inlineEditDraft.session;

      const finalDescription =
        vegChanged || juiceChanged || pkgChanged || slotChanged
          ? composeMenuDescription(
              inlineEditDraft.packageId,
              inlineMenuVeg,
              inlineMenuJuice,
              inlineEditDraft.day,
              inlineEditDraft.session
            )
          : inlineEditDraft.description.trim();

      const payloadToSave: WeeklyMenuItem = {
        ...inlineEditDraft,
        description: finalDescription,
      };

      const isUnchanged =
        orig &&
        orig.packageId === payloadToSave.packageId &&
        orig.day === payloadToSave.day &&
        orig.session === payloadToSave.session &&
        orig.name.trim() === payloadToSave.name.trim() &&
        orig.description.trim() === payloadToSave.description.trim() &&
        orig.note.trim() === payloadToSave.note.trim();

      if (!isUnchanged) {
        await saveMenu(payloadToSave);
      }

      if (advanceToNext) {
        const idx = filteredMenus.findIndex((m) => m.id === inlineEditDraft.id);
        const nextItem = idx >= 0 ? filteredMenus[idx + 1] : undefined;
        if (nextItem) {
          const nextParsed = parseMenuPelengkap(
            nextItem.packageId,
            nextItem.description
          );
          setInlineEditId(nextItem.id);
          setInlineEditDraft({ ...nextItem });
          setInlineMenuVeg(nextParsed.vegetableText);
          setInlineMenuJuice(nextParsed.juiceFlavor);
          showSuccess(
            isUnchanged
              ? `Lanjut ke ${nextItem.day} (${nextItem.session}).`
              : `"${payloadToSave.name.trim()}" tersimpan · lanjut ke ${nextItem.day} (${nextItem.session}).`
          );
          return;
        }
      }

      setInlineEditId(null);
      setInlineEditDraft(null);
      setInlineMenuVeg('');
      setInlineMenuJuice('');
      showSuccess(`Menu "${payloadToSave.name.trim()}" berhasil disimpan.`);
    } catch (err) {
      showError(err);
    } finally {
      setBusyAction(null);
    }
  };

  const handleApplyBulkMenuSync = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyAction('apply-menu-sync');
    setStatusNotice(null);
    try {
      if (!hasAnyBulkFieldSelected) {
        throw new Error(
          'Centang minimal satu bagian (Lauk, Keterangan, atau Catatan) yang ingin disamakan.'
        );
      }
      if (bulkTargetMenuItems.length === 0) {
        throw new Error(
          'Pilih sumber dan tujuan paket/hari yang berbeda agar ada menu yang diperbarui.'
        );
      }

      const updatedCount = await saveMenuBatch(bulkTargetMenuItems);
      const parts: string[] = [];
      if (bulkFields.name) parts.push('Lauk');
      if (bulkFields.description) parts.push('Keterangan');
      if (bulkFields.note) parts.push('Catatan');

      const sourcePkgLabel =
        WEEKLY_MENU_PACKAGES.find((p) => p.id === bulkSourcePkg)?.name ??
        bulkSourcePkg;
      showSuccess(
        `${parts.join(' & ')} dari ${sourcePkgLabel} berhasil diterapkan ke ${updatedCount} slot menu.`
      );
    } catch (err) {
      showError(err);
    } finally {
      setBusyAction(null);
    }
  };

  const handleDeleteMenu = async (menuId: string) => {
    setBusyAction(`del-menu-${menuId}`);
    setStatusNotice(null);
    try {
      await removeMenu(menuId);
      setConfirmDeleteId(null);
      showSuccess('Item menu berhasil dihapus.');
    } catch (err) {
      showError(err);
    } finally {
      setBusyAction(null);
    }
  };

  // --- Handlers: Package & Add-Ons ---
  const handleSavePackageSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyAction('save-package');
    setStatusNotice(null);
    try {
      await savePackage(pkgDraft);
      showSuccess(`Informasi & pricelist ${pkgDraft.name} berhasil diperbarui.`);
    } catch (err) {
      showError(err);
    } finally {
      setBusyAction(null);
    }
  };

  const handleSaveAddOnSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyAction('save-addon');
    setStatusNotice(null);
    try {
      const id = addOnDraft.id.trim()
        ? addOnDraft.id
        : buildValidDocId(addOnDraft.name, 'addon', 80);
      await saveAddOn({ ...addOnDraft, id });
      setAddOnFormOpen(false);
      showSuccess(`Add-On "${addOnDraft.name.trim()}" berhasil disimpan.`);
    } catch (err) {
      showError(err);
    } finally {
      setBusyAction(null);
    }
  };

  const handleDeleteAddOn = async (addOnId: string) => {
    setBusyAction(`del-addon-${addOnId}`);
    setStatusNotice(null);
    try {
      await removeAddOn(addOnId);
      setConfirmDeleteId(null);
      showSuccess('Item Add-On berhasil dihapus.');
    } catch (err) {
      showError(err);
    } finally {
      setBusyAction(null);
    }
  };

  // --- Handlers: Gallery ---
  const openCreateGallery = () => {
    setGalleryDraft({
      id: '',
      title: '',
      caption: '',
      category: 'Paket Reguler',
      duration: 'Story',
      packageTag: 'Lunch',
      videoUrl: '',
      thumbnailUrl: '',
      sortOrder: galleryVideos.length,
    });
    setIsDraggingCover(false);
    setCoverUploadBusy(false);
    setGalleryFormOpen(true);
    setStatusNotice(null);
  };

  const openEditGallery = (item: FoodGalleryVideo) => {
    setGalleryDraft({ ...item });
    setIsDraggingCover(false);
    setCoverUploadBusy(false);
    setGalleryFormOpen(true);
    setStatusNotice(null);
    workspaceRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleProcessCoverFile = async (file: File) => {
    setCoverUploadBusy(true);
    setStatusNotice(null);
    try {
      const compressedDataUrl = await processDroppedCoverFile(file);
      setGalleryDraft((prev) => ({
        ...prev,
        thumbnailUrl: compressedDataUrl,
      }));
      showSuccess('Cover video siap disimpan.');
    } catch (err) {
      showError(err);
    } finally {
      setCoverUploadBusy(false);
    }
  };

  const handleCoverDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.dataTransfer) {
      e.dataTransfer.dropEffect = 'copy';
    }
    if (!isDraggingCover) {
      setIsDraggingCover(true);
    }
  };

  const handleCoverDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
      setIsDraggingCover(false);
    }
  };

  const handleCoverDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingCover(false);

    const droppedFile = e.dataTransfer?.files?.[0];
    if (droppedFile) {
      await handleProcessCoverFile(droppedFile);
      return;
    }

    const droppedUri =
      e.dataTransfer?.getData('text/uri-list') ||
      e.dataTransfer?.getData('text/plain') ||
      '';
    const trimmedUri = droppedUri.trim().split('\n')[0]?.trim() ?? '';
    if (/^https?:\/\/.+/i.test(trimmedUri)) {
      setGalleryDraft((prev) => ({
        ...prev,
        thumbnailUrl: trimmedUri.slice(0, 500),
      }));
      showSuccess('Tautan cover video berhasil ditempel.');
      return;
    }

    showError('Tarik & lepas file gambar (JPG, PNG, WEBP) atau tautan https://.');
  };

  const handleSaveGallerySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (coverUploadBusy) return;
    setBusyAction('save-gallery');
    setStatusNotice(null);
    try {
      const id = galleryDraft.id.trim()
        ? galleryDraft.id
        : buildValidDocId(`vid-${galleryDraft.title}`, 'vid', 100);
      await saveGallery({ ...galleryDraft, id });
      setGalleryFormOpen(false);
      showSuccess(`Galeri "${galleryDraft.title.trim()}" berhasil disimpan.`);
    } catch (err) {
      showError(err);
    } finally {
      setBusyAction(null);
    }
  };

  const handleDeleteGallery = async (videoId: string) => {
    setBusyAction(`del-gallery-${videoId}`);
    setStatusNotice(null);
    try {
      await removeGallery(videoId);
      setConfirmDeleteId(null);
      showSuccess('Item galeri makanan berhasil dihapus.');
    } catch (err) {
      showError(err);
    } finally {
      setBusyAction(null);
    }
  };

  // --- Handlers: Testimonials ---
  const openCreateTestimonial = () => {
    setTestiDraft({
      id: '',
      name: '',
      initials: '',
      area: 'Pogung · UGM',
      packageName: 'Paket Reguler',
      badgeText: 'DAILYCIOUS',
      rating: '5.0 ★',
      chatTime: '12.10',
      replyTime: '12.12',
      waMessage: '',
      mindayReply: '',
      quote: '',
      sortOrder: testimonials.length,
    });
    setTestiFormOpen(true);
    setStatusNotice(null);
  };

  const openEditTestimonial = (item: TestimonialItem) => {
    setTestiDraft({ ...item });
    setTestiFormOpen(true);
    setStatusNotice(null);
    workspaceRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveTestimonialSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyAction('save-testi');
    setStatusNotice(null);
    try {
      const id = testiDraft.id.trim()
        ? testiDraft.id
        : buildValidDocId(`testi-${testiDraft.name}`, 'testi', 100);
      await saveTestimonialItem({ ...testiDraft, id });
      setTestiFormOpen(false);
      showSuccess(`Testimoni "${testiDraft.name.trim()}" berhasil disimpan.`);
    } catch (err) {
      showError(err);
    } finally {
      setBusyAction(null);
    }
  };

  const handleDeleteTestimonial = async (testimonialId: string) => {
    setBusyAction(`del-testi-${testimonialId}`);
    setStatusNotice(null);
    try {
      await removeTestimonialItem(testimonialId);
      setConfirmDeleteId(null);
      showSuccess('Testimoni berhasil dihapus.');
    } catch (err) {
      showError(err);
    } finally {
      setBusyAction(null);
    }
  };

  // --- Handlers: Admin Users ---
  const handleAddAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyAction('add-admin');
    setStatusNotice(null);
    try {
      await grantAdminAccess({
        uid: newAdminUid,
        email: newAdminEmail,
        displayName: newAdminName,
      });
      setNewAdminUid('');
      setNewAdminEmail('');
      setNewAdminName('');
      await refreshAdminsList();
      showSuccess('Akses admin berhasil ditambahkan.');
    } catch (err) {
      showError(err);
    } finally {
      setBusyAction(null);
    }
  };

  const handleRevokeAdmin = async (uid: string) => {
    setBusyAction(`del-admin-${uid}`);
    setStatusNotice(null);
    try {
      await revokeAdminAccess(uid);
      setConfirmDeleteId(null);
      await refreshAdminsList();
      showSuccess('Akses admin berhasil dicabut.');
    } catch (err) {
      showError(err);
    } finally {
      setBusyAction(null);
    }
  };

  const galleryPreviewCandidates = useMemo(
    () => getGalleryThumbnailCandidates(galleryDraft),
    [galleryDraft]
  );

  const needsInitialSync =
    countsInFirestore.menus === 0 ||
    countsInFirestore.packages === 0 ||
    countsInFirestore.addOns === 0 ||
    countsInFirestore.gallery === 0 ||
    countsInFirestore.testimonials === 0;

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-dashboard-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-[#06140A]/45 backdrop-blur-md"
        >
          {!authReady || adminCheckLoading || !user || !isAdmin ? (
            <motion.div
              initial={
                prefersReducedMotion
                  ? false
                  : { opacity: 0, scale: 0.97, y: 12 }
              }
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={
                prefersReducedMotion
                  ? undefined
                  : { opacity: 0, scale: 0.98, y: 8 }
              }
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-[404px]"
            >
              {/* Frosted Blurry Glass Login Card */}
              <div
                data-glass-login="card"
                className="relative overflow-hidden rounded-[28px] bg-white/64 backdrop-blur-2xl backdrop-saturate-150 border border-white/75 ring-1 ring-[#0A2210]/[0.08] shadow-[0_28px_72px_-16px_rgba(6,20,10,0.34),inset_0_1px_1.5px_rgba(255,255,255,0.92)] p-6 sm:p-7 text-[#06140A]"
              >
                {/* Soft Internal Botanical Glow */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 opacity-85"
                  style={{
                    background:
                      'radial-gradient(ellipse at 18% 14%, rgba(216, 255, 158, 0.42) 0%, rgba(216, 255, 158, 0) 56%), radial-gradient(ellipse at 88% 88%, rgba(27, 110, 58, 0.16) 0%, rgba(27, 110, 58, 0) 60%)',
                  }}
                />

                <div className="relative z-10">
                  {/* Quiet Top Card Row */}
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-sans text-xs sm:text-[13px] font-medium text-[#06140A]/60 tracking-[-0.01em] whitespace-nowrap shrink-0">
                      Daily Catering
                    </span>
                    <button
                      type="button"
                      onClick={onClose}
                      className="font-sans text-xs sm:text-[13px] font-semibold text-[#06140A] hover:text-[#1B6E3A] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      Tutup
                    </button>
                  </div>

                  {!authReady || adminCheckLoading ? (
                    <div className="py-16 flex flex-col items-center justify-center text-center">
                      <Loader2 className="w-6 h-6 animate-spin text-[#1B6E3A]" />
                      <p className="font-sans text-xs sm:text-sm text-[#0A200F]/65 mt-3">
                        Memeriksa sesi akun Google admin...
                      </p>
                    </div>
                  ) : !user ? (
                    <>
                      {/* Heading + Google Chip Row */}
                      <div className="mt-7 flex items-center justify-between gap-3">
                        <h2
                          id="admin-dashboard-title"
                          className="font-sans text-[28px] sm:text-[31px] font-normal tracking-[-0.03em] leading-none text-[#06140A]"
                        >
                          Log in
                        </h2>
                        <button
                          type="button"
                          onClick={() => void signInWithGoogle()}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-[#0A2210]/20 bg-white/40 hover:bg-white/75 text-xs font-medium text-[#06140A] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                        >
                          <GoogleLogoIcon />
                          <span>Google</span>
                        </button>
                      </div>

                      {/* Two Frosted Capsule Rows */}
                      <div className="mt-6 space-y-2.5">
                        <button
                          type="button"
                          onClick={() => void signInWithGoogle()}
                          className="w-full rounded-full bg-white/48 hover:bg-white/75 border border-white/70 px-2 py-2 flex items-center gap-3 text-left transition-colors cursor-pointer"
                        >
                          <span className="w-8 h-8 rounded-full bg-white/85 flex items-center justify-center shrink-0 text-[#06140A]">
                            <AtSign className="w-3.5 h-3.5" aria-hidden="true" />
                          </span>
                          <span className="font-sans text-xs sm:text-[13px] font-medium text-[#06140A]/80 truncate">
                            Akun Google Admin
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => void signInWithGoogle()}
                          className="w-full rounded-full bg-white/48 hover:bg-white/75 border border-white/70 px-2 py-2 flex items-center justify-between gap-2 text-left transition-colors cursor-pointer"
                        >
                          <span className="flex items-center gap-3 min-w-0">
                            <span className="w-8 h-8 rounded-full bg-white/85 flex items-center justify-center shrink-0 text-[#06140A]">
                              <KeyRound
                                className="w-3.5 h-3.5"
                                aria-hidden="true"
                              />
                            </span>
                            <span className="font-sans text-xs sm:text-[13px] font-medium text-[#06140A]/80 truncate">
                              Akses Terverifikasi
                            </span>
                          </span>
                          <span className="px-3 py-1 rounded-full bg-white/90 text-[11px] font-semibold text-[#06140A] shadow-2xs whitespace-nowrap shrink-0">
                            Google Auth
                          </span>
                        </button>
                      </div>

                      {authError && (
                        <div className="mt-4 rounded-2xl bg-red-50/90 border border-red-200 px-3.5 py-2.5 text-xs text-red-800">
                          {authError}
                        </div>
                      )}

                      {/* Fine Print + Dark Sculpted Arrow CTA */}
                      <div className="mt-6 flex items-center justify-between gap-4">
                        <p className="font-sans text-[10.5px] leading-[1.45] text-[#0A200F]/65">
                          Khusus pengelola Daily Catering Jogja untuk mengelola
                          menu, paket, galeri makanan, dan testimoni.
                        </p>
                        <button
                          type="button"
                          onClick={() => void signInWithGoogle()}
                          aria-label="Masuk dengan Akun Google"
                          className="inline-flex items-center justify-center gap-1.5 pl-4 pr-3 py-2.5 rounded-full bg-[#06140A] hover:bg-[#144D29] text-white text-xs font-semibold shadow-[0_10px_24px_rgba(6,20,10,0.22)] transition-all active:scale-95 cursor-pointer whitespace-nowrap shrink-0"
                        >
                          <span>Masuk</span>
                          <ChevronRight
                            className="w-4 h-4 text-[#D8FF9E]"
                            aria-hidden="true"
                          />
                        </button>
                      </div>

                      <p className="mt-6 text-center font-sans text-[11px] font-medium text-[#06140A]/75">
                        Daily Catering Jogja · Panel Pengelola
                      </p>
                    </>
                  ) : (
                    <div className="mt-6 space-y-4">
                      <div>
                        <h2
                          id="admin-dashboard-title"
                          className="font-sans text-xl font-semibold tracking-[-0.02em] text-[#06140A]"
                        >
                          Akun Belum Terdaftar
                        </h2>
                        <p className="font-sans text-xs text-[#0A200F]/70 mt-1.5 leading-relaxed">
                          Anda masuk sebagai{' '}
                          <span className="font-semibold text-[#06140A]">
                            {user.email}
                          </span>
                          , namun belum memiliki akses admin katalog.
                        </p>
                      </div>

                      <div className="rounded-2xl bg-white/60 border border-white/80 p-3.5 space-y-1.5">
                        <span className="block text-[10.5px] font-semibold text-[#0A200F]/60">
                          UID Akun Google Anda:
                        </span>
                        <div className="flex items-center justify-between gap-2">
                          <code className="text-[11px] font-mono text-[#06140A] break-all">
                            {user.uid}
                          </code>
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await navigator.clipboard.writeText(user.uid);
                                setCopiedUid(true);
                                setTimeout(() => setCopiedUid(false), 1800);
                              } catch {
                                setCopiedUid(false);
                              }
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/85 border border-[#0A2210]/12 text-[11px] font-semibold text-[#06140A] hover:bg-[#D8FF9E] cursor-pointer shrink-0 whitespace-nowrap"
                          >
                            {copiedUid ? (
                              <>
                                <Check className="w-3 h-3 text-[#1B6E3A]" />
                                <span>Tersalin</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3" />
                                <span>Salin</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2.5 pt-1">
                        <button
                          type="button"
                          onClick={() => void signOutAdmin()}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/75 hover:bg-white border border-[#0A2210]/15 text-[#06140A] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                        >
                          <LogOut className="w-3.5 h-3.5" />
                          <span>Keluar</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void signInWithGoogle()}
                          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#06140A] hover:bg-[#144D29] text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                        >
                          <GoogleLogoIcon />
                          <span>Ganti Akun</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Paired Bottom Dark Anchor Card (Matching Reference Silhouette) */}
              <div className="mt-3 rounded-[28px] bg-[#06140A] text-white border border-white/12 px-6 py-5 shadow-[0_24px_60px_-14px_rgba(6,20,10,0.45)] flex items-end justify-between gap-4">
                <div className="min-w-0">
                  <p className="font-sans text-[22px] sm:text-[24px] font-normal tracking-[-0.02em] leading-tight text-white">
                    Kelola Katalog
                  </p>
                  <p className="font-sans text-xs sm:text-[13px] text-white/55 mt-0.5 truncate">
                    Menu, Paket, Galeri &amp; Testimoni
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void signInWithGoogle()}
                  className="font-sans text-xs sm:text-[13px] font-semibold text-[#D8FF9E] hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  {user ? 'Ganti Akun' : 'Masuk Google'}
                </button>
              </div>
            </motion.div>
          ) : (
            <motion.div
              initial={
                prefersReducedMotion
                  ? false
                  : { opacity: 0, scale: 0.97, y: 12 }
              }
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={
                prefersReducedMotion
                  ? undefined
                  : { opacity: 0, scale: 0.98, y: 8 }
              }
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-[1040px] max-h-[92dvh] rounded-[24px] bg-white/96 backdrop-blur-2xl border border-[#0A2210]/12 shadow-[0_32px_80px_-14px_rgba(6,20,10,0.42)] flex flex-col overflow-hidden text-[#06140A]"
            >
              {/* Top Bar */}
              <div className="bg-[#06140A] text-white px-5 sm:px-7 py-4 flex items-center justify-between gap-4 shrink-0">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-[11px] text-[#D8FF9E] font-medium">
                    <ShieldCheck
                      className="w-3.5 h-3.5 shrink-0"
                      aria-hidden="true"
                    />
                    <span>Panel Pengelolaan Konten</span>
                    <span aria-hidden="true">·</span>
                    <span className="truncate text-white/75">{user.email}</span>
                  </div>
                  <h2
                    id="admin-dashboard-title"
                    className="font-sans text-base sm:text-lg font-bold tracking-[-0.02em] truncate mt-0.5"
                  >
                    Admin Daily Catering Jogja
                  </h2>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {needsInitialSync && (
                    <button
                      type="button"
                      disabled={busyAction === 'seed'}
                      onClick={handleSeedAllDefaults}
                      className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#D8FF9E] hover:bg-[#CBFC85] text-[#06140A] text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
                    >
                      {busyAction === 'seed' ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Database className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      <span>Sinkronkan Data Awal</span>
                    </button>
                  )}

                  <a
                    href="#studio"
                    onClick={onClose}
                    className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 hover:bg-[#D8FF9E] hover:text-[#06140A] text-white text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span>Creative Studio</span>
                  </a>

                  <button
                    type="button"
                    onClick={() => void signOutAdmin()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                    <span className="hidden xs:inline sm:inline">Keluar</span>
                  </button>

                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Tutup panel admin"
                    className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <>
                {/* Navigation Tabs */}
                <div className="border-b border-[#0A2210]/10 px-5 sm:px-7 bg-[#F8FAF8] shrink-0">
                  <div
                    role="tablist"
                    aria-label="Bagian Pengelolaan Admin"
                    className="flex items-center gap-5 sm:gap-7 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                  >
                    {(
                      [
                        {
                          id: 'menus',
                          label: 'Menu Mingguan',
                          icon: UtensilsCrossed,
                          count: menus.length,
                        },
                        {
                          id: 'packages',
                          label: 'Paket & Pricelist',
                          icon: Package,
                          count: packages.length,
                        },
                        {
                          id: 'gallery',
                          label: 'Galeri Makanan',
                          icon: Film,
                          count: galleryVideos.length,
                        },
                        {
                          id: 'testimonials',
                          label: 'Testimoni',
                          icon: MessageSquareQuote,
                          count: testimonials.length,
                        },
                        {
                          id: 'coverage',
                          label: 'Peta Area',
                          icon: MapIcon,
                          count: coveragePolygon.length,
                        },
                        {
                          id: 'admins',
                          label: 'Akses Admin',
                          icon: ShieldCheck,
                          count: null,
                        },
                      ] as const
                    ).map((tab) => {
                      const Icon = tab.icon;
                      const active = activeTab === tab.id;
                      return (
                        <button
                          key={tab.id}
                          role="tab"
                          type="button"
                          aria-selected={active}
                          onClick={() => setActiveTab(tab.id)}
                          className={`relative py-3.5 inline-flex items-center gap-2 text-xs sm:text-[13px] transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                            active
                              ? 'font-bold text-[#06140A]'
                              : 'font-medium text-[#0A200F]/55 hover:text-[#06140A]'
                          }`}
                        >
                          <Icon
                            className={`w-3.5 h-3.5 shrink-0 ${
                              active ? 'text-[#1B6E3A]' : ''
                            }`}
                            aria-hidden="true"
                          />
                          <span>{tab.label}</span>
                          {tab.count !== null && (
                            <span className="text-[11px] text-[#0A200F]/45 tabular-nums">
                              {tab.count}
                            </span>
                          )}
                          {active && (
                            <span className="absolute inset-x-0 bottom-0 h-[2px] bg-[#1B6E3A]" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {statusNotice && (
                  <div
                    role="status"
                    className={`border-b px-5 sm:px-7 py-2.5 text-xs sm:text-sm flex items-center justify-between gap-3 shrink-0 ${
                      statusNotice.type === 'success'
                        ? 'bg-[#EFF6F0] border-[#1B6E3A]/20 text-[#144D29]'
                        : 'bg-red-50 border-red-200 text-red-800'
                    }`}
                  >
                    <span className="font-medium">{statusNotice.text}</span>
                    <button
                      type="button"
                      onClick={() => setStatusNotice(null)}
                      aria-label="Tutup notifikasi"
                      className="p-1 hover:opacity-70 cursor-pointer shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                {/* Scrollable Content Workspace */}
                <div
                  ref={workspaceRef}
                  className="flex-1 overflow-y-auto p-5 sm:p-7 space-y-5"
                >
                  {needsInitialSync && (
                    <div className="sm:hidden rounded-xl bg-[#EFF6F0] border border-[#1B6E3A]/20 p-3 flex items-center justify-between gap-3">
                      <span className="text-xs text-[#06140A]">
                        Sinkronkan data bawaan ke Firestore agar seluruh editor
                        tersimpan permanen.
                      </span>
                      <button
                        type="button"
                        disabled={busyAction === 'seed'}
                        onClick={handleSeedAllDefaults}
                        className="px-3 py-1.5 rounded-full bg-[#D8FF9E] text-[#06140A] text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {busyAction === 'seed' ? 'Menyimpan...' : 'Sinkronkan'}
                      </button>
                    </div>
                  )}

                  {/* TAB 1: MENU MINGGUAN */}
                  {activeTab === 'menus' && (
                    <div className="space-y-4">
                      {/* Sticky Compact Toolbar: 1-Click Package + Day Filter + Quick Edit Mode */}
                      <div className="sticky -top-5 sm:-top-7 z-20 -mx-5 sm:-mx-7 px-5 sm:px-7 py-2.5 bg-white/95 backdrop-blur-md border-b border-[#0A2210]/10 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          {/* Mobile compact selectors */}
                          <div className="flex sm:hidden items-center gap-1.5 min-w-0 flex-1">
                            <select
                              aria-label="Filter paket menu"
                              value={menuFilterPkg}
                              onChange={(e) =>
                                setMenuFilterPkg(e.target.value as MenuPackageId)
                              }
                              className="min-w-0 flex-1 rounded-xl bg-[#F5F8F5] border border-[#0A2210]/15 px-2.5 py-1.5 text-xs font-semibold text-[#06140A] focus:outline-none focus:border-[#1B6E3A]"
                            >
                              {WEEKLY_MENU_PACKAGES.map((pkg) => (
                                <option key={pkg.id} value={pkg.id}>
                                  {pkg.name}
                                </option>
                              ))}
                            </select>

                            <select
                              aria-label="Filter hari menu"
                              value={menuFilterDay}
                              onChange={(e) =>
                                setMenuFilterDay(
                                  e.target.value as MenuDay | 'Semua'
                                )
                              }
                              className="rounded-xl bg-[#F5F8F5] border border-[#0A2210]/15 px-2.5 py-1.5 text-xs font-medium text-[#06140A] focus:outline-none focus:border-[#1B6E3A]"
                            >
                              <option value="Semua">Semua</option>
                              {WEEKLY_MENU_DAYS.map((day) => (
                                <option key={day} value={day}>
                                  {day}
                                </option>
                              ))}
                            </select>
                          </div>

                          {/* Desktop 1-click Package Strip + Day Select */}
                          <div className="hidden sm:flex flex-wrap items-center gap-1.5">
                            <div className="flex flex-wrap items-center gap-1 p-0.5 bg-[#F2F6F2] rounded-xl border border-[#0A2210]/10">
                              {WEEKLY_MENU_PACKAGES.map((pkg) => {
                                const active = menuFilterPkg === pkg.id;
                                return (
                                  <button
                                    key={pkg.id}
                                    type="button"
                                    onClick={() => setMenuFilterPkg(pkg.id)}
                                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                                      active
                                        ? 'bg-[#06140A] text-[#D8FF9E] shadow-2xs'
                                        : 'text-[#06140A]/70 hover:text-[#06140A] hover:bg-white/70'
                                    }`}
                                  >
                                    {pkg.name.replace('Paket ', '')}
                                  </button>
                                );
                              })}
                            </div>

                            <select
                              aria-label="Filter hari menu"
                              value={menuFilterDay}
                              onChange={(e) =>
                                setMenuFilterDay(
                                  e.target.value as MenuDay | 'Semua'
                                )
                              }
                              className="rounded-xl bg-[#F5F8F5] border border-[#0A2210]/15 px-2.5 py-1.5 text-xs font-medium text-[#06140A] focus:outline-none focus:border-[#1B6E3A]"
                            >
                              <option value="Semua">Semua Hari</option>
                              {WEEKLY_MENU_DAYS.map((day) => (
                                <option key={day} value={day}>
                                  {day}
                                </option>
                              ))}
                            </select>
                          </div>

                          {/* Right Actions: Edit Semua Sekaligus + Samakan + Menu Baru */}
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setQuickEditMode((prev) => !prev);
                                setInlineEditId(null);
                                setInlineEditDraft(null);
                              }}
                              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                                quickEditMode
                                  ? 'bg-[#D8FF9E] border-[#1B6E3A]/45 text-[#06140A]'
                                  : 'bg-[#F5F8F5] border-[#0A2210]/15 text-[#06140A] hover:border-[#1B6E3A]/45'
                              }`}
                            >
                              <Pencil className="w-3 h-3" aria-hidden="true" />
                              <span>
                                {quickEditMode ? 'Edit Cepat Aktif' : 'Edit Semua'}
                              </span>
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                bulkSyncSectionRef.current?.scrollIntoView({
                                  behavior: 'smooth',
                                  block: 'start',
                                })
                              }
                              className="hidden md:inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-[#0A2210]/15 bg-white hover:bg-[#EFF6F0] text-xs font-semibold text-[#06140A] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                            >
                              <ArrowDown className="w-3 h-3 text-[#1B6E3A]" aria-hidden="true" />
                              <span>Samakan</span>
                            </button>

                            <button
                              type="button"
                              onClick={openCreateMenu}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#06140A] hover:bg-[#144D29] text-white text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                            >
                              <Plus className="w-3.5 h-3.5 text-[#D8FF9E]" aria-hidden="true" />
                              <span>Menu Baru</span>
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Optional Create Menu Form (only for adding custom menu slot) */}
                      {menuCreateOpen && (
                        <form
                          onSubmit={handleCreateMenuSubmit}
                          className="rounded-[18px] bg-[#EFF3EF]/85 border border-[#1B6E3A]/25 p-4 sm:p-5 space-y-4"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="font-sans text-sm font-bold text-[#06140A]">
                              Input Menu Baru
                            </h3>
                            <button
                              type="button"
                              onClick={() => setMenuCreateOpen(false)}
                              className="text-xs font-medium text-[#0A200F]/60 hover:text-[#06140A] cursor-pointer"
                            >
                              Batal
                            </button>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <div>
                              <label className="block text-[11px] font-semibold text-[#06140A]/80 mb-1">
                                Paket
                              </label>
                              <select
                                value={newMenuDraft.packageId}
                                onChange={(e) =>
                                  setNewMenuDraft((prev) => ({
                                    ...prev,
                                    packageId: e.target.value as MenuPackageId,
                                  }))
                                }
                                className="w-full rounded-xl bg-white border border-[#0A2210]/15 px-3 py-2 text-xs sm:text-sm text-[#06140A]"
                              >
                                {WEEKLY_MENU_PACKAGES.map((pkg) => (
                                  <option key={pkg.id} value={pkg.id}>
                                    {pkg.name}
                                  </option>
                                ))}
                              </select>
                            </div>

                            <div>
                              <label className="block text-[11px] font-semibold text-[#06140A]/80 mb-1">
                                Hari
                              </label>
                              <select
                                value={newMenuDraft.day}
                                onChange={(e) =>
                                  setNewMenuDraft((prev) => ({
                                    ...prev,
                                    day: e.target.value as MenuDay,
                                  }))
                                }
                                className="w-full rounded-xl bg-white border border-[#0A2210]/15 px-3 py-2 text-xs sm:text-sm text-[#06140A]"
                              >
                                {WEEKLY_MENU_DAYS.map((day) => (
                                  <option key={day} value={day}>
                                    {day}
                                  </option>
                                ))}
                              </select>
                            </div>

                            <div>
                              <label className="block text-[11px] font-semibold text-[#06140A]/80 mb-1">
                                Sesi Makan
                              </label>
                              <select
                                value={newMenuDraft.session}
                                onChange={(e) =>
                                  setNewMenuDraft((prev) => ({
                                    ...prev,
                                    session: e.target.value as MenuSession,
                                  }))
                                }
                                className="w-full rounded-xl bg-white border border-[#0A2210]/15 px-3 py-2 text-xs sm:text-sm text-[#06140A]"
                              >
                                <option value="Lunch">Lunch</option>
                                <option value="Dinner">Dinner</option>
                              </select>
                            </div>
                          </div>

                          <div>
                            <div className="flex justify-between text-[11px] mb-1">
                              <label className="font-semibold text-[#06140A]/80">
                                Nama Hidangan Utama
                              </label>
                              <span className="text-[#0A200F]/45 tabular-nums">
                                {newMenuDraft.name.length}/120
                              </span>
                            </div>
                            <input
                              type="text"
                              required
                              maxLength={120}
                              value={newMenuDraft.name}
                              onChange={(e) =>
                                setNewMenuDraft((prev) => ({
                                  ...prev,
                                  name: e.target.value,
                                }))
                              }
                              placeholder="Misal: Ayam Teriyaki Wijen"
                              className="w-full rounded-xl bg-white border border-[#0A2210]/15 px-3 py-2 text-xs sm:text-sm text-[#06140A]"
                            />
                          </div>

                          {(() => {
                            const spec =
                              PACKAGE_PELENGKAP_SPECS[newMenuDraft.packageId];
                            const lockedTokens = getLockedPelengkapTokens(
                              newMenuDraft.packageId,
                              newMenuDraft.day,
                              newMenuDraft.session
                            );
                            const previewDesc = composeMenuDescription(
                              newMenuDraft.packageId,
                              newMenuVeg,
                              newMenuJuice,
                              newMenuDraft.day,
                              newMenuDraft.session
                            );

                            return (
                              <div className="rounded-xl bg-white/90 border border-[#0A2210]/12 p-3 sm:p-3.5 space-y-3">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#06140A]">
                                    <Lock
                                      className="w-3.5 h-3.5 text-[#1B6E3A]"
                                      aria-hidden="true"
                                    />
                                    <span>Pelengkap Tetap Paket (Terkunci)</span>
                                  </span>
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    {lockedTokens.map((token) => (
                                      <span
                                        key={token}
                                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#EFF6F0] border border-[#1B6E3A]/20 text-[11px] font-semibold text-[#144D29]"
                                      >
                                        <Lock
                                          className="w-2.5 h-2.5 opacity-70"
                                          aria-hidden="true"
                                        />
                                        <span>{token}</span>
                                      </span>
                                    ))}
                                  </div>
                                </div>

                                <div
                                  className={`grid grid-cols-1 gap-3 ${
                                    spec.hasJuice ? 'sm:grid-cols-3' : ''
                                  }`}
                                >
                                  <div
                                    className={
                                      spec.hasJuice ? 'sm:col-span-2' : ''
                                    }
                                  >
                                    <div className="flex justify-between text-[11px] mb-1">
                                      <label className="font-semibold text-[#06140A]/80">
                                        Sayur / Pelengkap Berubah
                                      </label>
                                      <span className="text-[#0A200F]/45 tabular-nums">
                                        {newMenuVeg.length}/250
                                      </span>
                                    </div>
                                    <input
                                      type="text"
                                      required
                                      maxLength={250}
                                      value={newMenuVeg}
                                      onChange={(e) =>
                                        setNewMenuVeg(e.target.value)
                                      }
                                      placeholder={spec.variablePlaceholder}
                                      className="w-full rounded-xl bg-white border border-[#0A2210]/15 px-3 py-2 text-xs sm:text-sm text-[#06140A] focus:outline-none focus:border-[#1B6E3A]"
                                    />
                                  </div>

                                  {spec.hasJuice && (
                                    <div>
                                      <label className="block text-[11px] font-semibold text-[#06140A]/80 mb-1">
                                        Varian Jus (Opsional)
                                      </label>
                                      <div className="flex items-center rounded-xl bg-white border border-[#0A2210]/15 overflow-hidden focus-within:border-[#1B6E3A]">
                                        <span className="px-2.5 py-2 bg-[#EFF6F0] border-r border-[#0A2210]/10 text-xs font-semibold text-[#144D29] shrink-0">
                                          jus
                                        </span>
                                        <input
                                          type="text"
                                          maxLength={60}
                                          value={newMenuJuice}
                                          onChange={(e) =>
                                            setNewMenuJuice(e.target.value)
                                          }
                                          placeholder="jambu / jeruk"
                                          className="w-full px-2.5 py-2 text-xs sm:text-sm text-[#06140A] bg-transparent focus:outline-none"
                                        />
                                      </div>
                                    </div>
                                  )}
                                </div>

                                <p className="text-[11px] text-[#0A200F]/70 bg-[#F6FAF6] rounded-lg px-2.5 py-1.5 border border-[#1B6E3A]/12">
                                  <span className="font-semibold text-[#144D29]">
                                    Hasil Keterangan:{' '}
                                  </span>
                                  <span>{previewDesc}</span>
                                </p>
                              </div>
                            );
                          })()}

                          <div>
                            <div className="flex justify-between text-[11px] mb-1">
                              <label className="font-semibold text-[#06140A]/80">
                                Catatan Tambahan (Opsional)
                              </label>
                              <span className="text-[#0A200F]/45 tabular-nums">
                                {newMenuDraft.note.length}/200
                              </span>
                            </div>
                            <input
                              type="text"
                              maxLength={200}
                              value={newMenuDraft.note}
                              onChange={(e) =>
                                setNewMenuDraft((prev) => ({
                                  ...prev,
                                  note: e.target.value,
                                }))
                              }
                              placeholder="*Free pilih carb (nasi putih, nasi merah, & kentang rebus)"
                              className="w-full rounded-xl bg-white border border-[#0A2210]/15 px-3 py-2 text-xs sm:text-sm text-[#06140A]"
                            />
                          </div>

                          <div className="flex items-center justify-end gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => setMenuCreateOpen(false)}
                              className="px-4 py-2 rounded-full border border-[#0A2210]/15 bg-white text-xs font-semibold text-[#06140A] cursor-pointer"
                            >
                              Batal
                            </button>
                            <button
                              type="submit"
                              disabled={busyAction === 'save-menu'}
                              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#06140A] hover:bg-[#144D29] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                            >
                              {busyAction === 'save-menu' && (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              )}
                              <span>Simpan Menu Baru</span>
                            </button>
                          </div>
                        </form>
                      )}

                      {/* List Menu (In-Place Inline Edit OR Edit Semua Sekaligus) */}
                      <div className="divide-y divide-[#0A2210]/10 rounded-[18px] border border-[#0A2210]/10 bg-white overflow-hidden">
                        {filteredMenus.map((item, idx) => {
                          const isCustom = !DEFAULT_MENU_IDS.has(item.id);
                          const isConfirming = confirmDeleteId === item.id;

                          if (quickEditMode) {
                            const draft = quickMenuEdits[item.id] ?? item;
                            const spec = PACKAGE_PELENGKAP_SPECS[item.packageId];
                            const lockedTokens = getLockedPelengkapTokens(
                              item.packageId,
                              item.day,
                              item.session
                            );
                            const origParsed = parseMenuPelengkap(
                              item.packageId,
                              item.description
                            );
                            const pelDraft = quickPelengkapEdits[item.id] ?? {
                              veg: origParsed.vegetableText,
                              juice: origParsed.juiceFlavor,
                            };
                            const descCheck = getQuickMenuFinalDescription(item);
                            const isDirty =
                              draft.name.trim() !== item.name.trim() ||
                              draft.note.trim() !== item.note.trim() ||
                              descCheck.changed;

                            return (
                              <div
                                key={item.id}
                                className={`p-3.5 sm:p-4 transition-colors ${
                                  isDirty ? 'bg-[#EFF6F0]/80' : 'bg-white'
                                }`}
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-[#1B6E3A]">
                                    <span>{item.day}</span>
                                    <span aria-hidden="true">·</span>
                                    <span>{item.session}</span>
                                    <span aria-hidden="true">·</span>
                                    <span className="inline-flex items-center gap-1 text-[#144D29]/80 font-medium">
                                      <Lock
                                        className="w-3 h-3 text-[#1B6E3A]"
                                        aria-hidden="true"
                                      />
                                      <span>
                                        Tetap: {lockedTokens.join(', ')}
                                      </span>
                                    </span>
                                    {isDirty && (
                                      <>
                                        <span aria-hidden="true">·</span>
                                        <span className="text-[#06140A] font-bold">
                                          Belum disimpan
                                        </span>
                                      </>
                                    )}
                                  </div>

                                  {isDirty && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        resetQuickMenuItem(item.id)
                                      }
                                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0A200F]/60 hover:text-[#06140A] cursor-pointer"
                                    >
                                      <RotateCcw className="w-3 h-3" />
                                      <span>Batalkan ubahan</span>
                                    </button>
                                  )}
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
                                  <div className="md:col-span-4">
                                    <label className="block text-[10.5px] font-semibold text-[#06140A]/70 mb-1">
                                      Lauk / Hidangan Utama
                                    </label>
                                    <input
                                      type="text"
                                      maxLength={120}
                                      value={draft.name}
                                      onChange={(e) =>
                                        updateQuickMenuField(
                                          item,
                                          'name',
                                          e.target.value
                                        )
                                      }
                                      className="w-full rounded-xl bg-white border border-[#0A2210]/15 px-3 py-1.5 text-xs sm:text-sm font-semibold text-[#06140A] focus:outline-none focus:border-[#1B6E3A]"
                                    />
                                  </div>

                                  <div
                                    className={
                                      spec.hasJuice
                                        ? 'md:col-span-3'
                                        : 'md:col-span-5'
                                    }
                                  >
                                    <label className="block text-[10.5px] font-semibold text-[#06140A]/70 mb-1">
                                      Sayur / Pelengkap Berubah
                                    </label>
                                    <input
                                      type="text"
                                      maxLength={250}
                                      value={pelDraft.veg}
                                      placeholder={spec.variablePlaceholder}
                                      onChange={(e) =>
                                        updateQuickPelengkapField(
                                          item,
                                          'veg',
                                          e.target.value
                                        )
                                      }
                                      className="w-full rounded-xl bg-white border border-[#0A2210]/15 px-3 py-1.5 text-xs text-[#06140A] focus:outline-none focus:border-[#1B6E3A]"
                                    />
                                  </div>

                                  {spec.hasJuice && (
                                    <div className="md:col-span-2">
                                      <label className="block text-[10.5px] font-semibold text-[#06140A]/70 mb-1">
                                        Varian Jus
                                      </label>
                                      <div className="flex items-center rounded-xl bg-white border border-[#0A2210]/15 overflow-hidden focus-within:border-[#1B6E3A]">
                                        <span className="px-2 py-1.5 bg-[#EFF6F0] border-r border-[#0A2210]/10 text-[11px] font-semibold text-[#144D29] shrink-0">
                                          jus
                                        </span>
                                        <input
                                          type="text"
                                          maxLength={60}
                                          value={pelDraft.juice}
                                          placeholder="opsional"
                                          onChange={(e) =>
                                            updateQuickPelengkapField(
                                              item,
                                              'juice',
                                              e.target.value
                                            )
                                          }
                                          className="w-full px-2 py-1.5 text-xs text-[#06140A] bg-transparent focus:outline-none"
                                        />
                                      </div>
                                    </div>
                                  )}

                                  <div className="md:col-span-3">
                                    <label className="block text-[10.5px] font-semibold text-[#06140A]/70 mb-1">
                                      Catatan
                                    </label>
                                    <input
                                      type="text"
                                      maxLength={200}
                                      value={draft.note}
                                      onChange={(e) =>
                                        updateQuickMenuField(
                                          item,
                                          'note',
                                          e.target.value
                                        )
                                      }
                                      className="w-full rounded-xl bg-white border border-[#0A2210]/15 px-3 py-1.5 text-xs text-[#0A200F]/80 focus:outline-none focus:border-[#1B6E3A]"
                                    />
                                  </div>
                                </div>

                                {descCheck.changed && (
                                  <p className="mt-2 text-[11px] text-[#144D29]">
                                    <span className="font-semibold">
                                      Preview lengkap:{' '}
                                    </span>
                                    <span>{descCheck.description}</span>
                                  </p>
                                )}
                              </div>
                            );
                          }

                          const isEditingRow =
                            inlineEditId === item.id &&
                            inlineEditDraft !== null;
                          const isSavingRow =
                            busyAction === `save-inline-${item.id}`;
                          const hasNextRow = idx < filteredMenus.length - 1;

                          if (isEditingRow && inlineEditDraft) {
                            return (
                              <div
                                key={item.id}
                                className="p-4 sm:p-5 bg-[#EFF6F0] space-y-3"
                                onKeyDown={(e) => {
                                  if (
                                    (e.metaKey || e.ctrlKey) &&
                                    e.key === 'Enter'
                                  ) {
                                    e.preventDefault();
                                    void handleSaveInlineMenu(false);
                                  } else if (e.key === 'Escape') {
                                    e.preventDefault();
                                    closeInlineEdit();
                                  }
                                }}
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div className="flex items-center gap-2 text-xs font-bold text-[#1B6E3A]">
                                    <span>
                                      Edit Langsung · {inlineEditDraft.day} ·{' '}
                                      {inlineEditDraft.session}
                                    </span>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={closeInlineEdit}
                                    className="text-xs font-semibold text-[#0A200F]/60 hover:text-[#06140A] cursor-pointer"
                                  >
                                    Tutup
                                  </button>
                                </div>

                                {!DEFAULT_MENU_IDS.has(inlineEditDraft.id) && (
                                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                                    <select
                                      value={inlineEditDraft.packageId}
                                      onChange={(e) =>
                                        setInlineEditDraft((prev) =>
                                          prev
                                            ? {
                                                ...prev,
                                                packageId: e.target
                                                  .value as MenuPackageId,
                                              }
                                            : prev
                                        )
                                      }
                                      className="rounded-xl bg-white border border-[#0A2210]/15 px-3 py-1.5 text-xs text-[#06140A]"
                                    >
                                      {WEEKLY_MENU_PACKAGES.map((pkg) => (
                                        <option key={pkg.id} value={pkg.id}>
                                          {pkg.name}
                                        </option>
                                      ))}
                                    </select>
                                    <select
                                      value={inlineEditDraft.day}
                                      onChange={(e) =>
                                        setInlineEditDraft((prev) =>
                                          prev
                                            ? {
                                                ...prev,
                                                day: e.target.value as MenuDay,
                                              }
                                            : prev
                                        )
                                      }
                                      className="rounded-xl bg-white border border-[#0A2210]/15 px-3 py-1.5 text-xs text-[#06140A]"
                                    >
                                      {WEEKLY_MENU_DAYS.map((day) => (
                                        <option key={day} value={day}>
                                          {day}
                                        </option>
                                      ))}
                                    </select>
                                    <select
                                      value={inlineEditDraft.session}
                                      onChange={(e) =>
                                        setInlineEditDraft((prev) =>
                                          prev
                                            ? {
                                                ...prev,
                                                session: e.target
                                                  .value as MenuSession,
                                              }
                                            : prev
                                        )
                                      }
                                      className="rounded-xl bg-white border border-[#0A2210]/15 px-3 py-1.5 text-xs text-[#06140A]"
                                    >
                                      <option value="Lunch">Lunch</option>
                                      <option value="Dinner">Dinner</option>
                                    </select>
                                  </div>
                                )}

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                  <div>
                                    <div className="flex justify-between text-[11px] mb-1">
                                      <label className="font-semibold text-[#06140A]/80">
                                        Nama Hidangan Utama
                                      </label>
                                      <span className="text-[#0A200F]/45 tabular-nums">
                                        {inlineEditDraft.name.length}/120
                                      </span>
                                    </div>
                                    <input
                                      type="text"
                                      autoFocus
                                      required
                                      maxLength={120}
                                      value={inlineEditDraft.name}
                                      onChange={(e) =>
                                        setInlineEditDraft((prev) =>
                                          prev
                                            ? { ...prev, name: e.target.value }
                                            : prev
                                        )
                                      }
                                      className="w-full rounded-xl bg-white border border-[#1B6E3A]/35 px-3 py-2 text-xs sm:text-sm font-semibold text-[#06140A] focus:outline-none focus:border-[#1B6E3A]"
                                    />
                                  </div>

                                  <div>
                                    <div className="flex justify-between text-[11px] mb-1">
                                      <label className="font-semibold text-[#06140A]/80">
                                        Catatan (Opsional)
                                      </label>
                                      <span className="text-[#0A200F]/45 tabular-nums">
                                        {inlineEditDraft.note.length}/200
                                      </span>
                                    </div>
                                    <input
                                      type="text"
                                      maxLength={200}
                                      value={inlineEditDraft.note}
                                      onChange={(e) =>
                                        setInlineEditDraft((prev) =>
                                          prev
                                            ? { ...prev, note: e.target.value }
                                            : prev
                                        )
                                      }
                                      className="w-full rounded-xl bg-white border border-[#0A2210]/15 px-3 py-2 text-xs sm:text-sm text-[#06140A] focus:outline-none focus:border-[#1B6E3A]"
                                    />
                                  </div>
                                </div>

                                {(() => {
                                  const spec =
                                    PACKAGE_PELENGKAP_SPECS[
                                      inlineEditDraft.packageId
                                    ];
                                  const lockedTokens = getLockedPelengkapTokens(
                                    inlineEditDraft.packageId,
                                    inlineEditDraft.day,
                                    inlineEditDraft.session
                                  );
                                  const previewDesc = composeMenuDescription(
                                    inlineEditDraft.packageId,
                                    inlineMenuVeg,
                                    inlineMenuJuice,
                                    inlineEditDraft.day,
                                    inlineEditDraft.session
                                  );

                                  return (
                                    <div className="rounded-xl bg-white/95 border border-[#0A2210]/12 p-3 sm:p-3.5 space-y-2.5">
                                      <div className="flex flex-wrap items-center justify-between gap-2">
                                        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#06140A]">
                                          <Lock
                                            className="w-3.5 h-3.5 text-[#1B6E3A]"
                                            aria-hidden="true"
                                          />
                                          <span>
                                            Pelengkap Tetap Paket (Terkunci)
                                          </span>
                                        </span>
                                        <div className="flex flex-wrap items-center gap-1.5">
                                          {lockedTokens.map((token) => (
                                            <span
                                              key={token}
                                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#EFF6F0] border border-[#1B6E3A]/20 text-[11px] font-semibold text-[#144D29]"
                                            >
                                              <Lock
                                                className="w-2.5 h-2.5 opacity-70"
                                                aria-hidden="true"
                                              />
                                              <span>{token}</span>
                                            </span>
                                          ))}
                                        </div>
                                      </div>

                                      <div
                                        className={`grid grid-cols-1 gap-3 ${
                                          spec.hasJuice ? 'sm:grid-cols-3' : ''
                                        }`}
                                      >
                                        <div
                                          className={
                                            spec.hasJuice
                                              ? 'sm:col-span-2'
                                              : ''
                                          }
                                        >
                                          <div className="flex justify-between text-[11px] mb-1">
                                            <label className="font-semibold text-[#06140A]/80">
                                              Sayur / Pelengkap Berubah
                                            </label>
                                            <span className="text-[#0A200F]/45 tabular-nums">
                                              {inlineMenuVeg.length}/250
                                            </span>
                                          </div>
                                          <input
                                            type="text"
                                            maxLength={250}
                                            value={inlineMenuVeg}
                                            onChange={(e) =>
                                              setInlineMenuVeg(e.target.value)
                                            }
                                            placeholder={
                                              spec.variablePlaceholder
                                            }
                                            className="w-full rounded-xl bg-white border border-[#0A2210]/15 px-3 py-2 text-xs sm:text-sm text-[#06140A] focus:outline-none focus:border-[#1B6E3A]"
                                          />
                                        </div>

                                        {spec.hasJuice && (
                                          <div>
                                            <label className="block text-[11px] font-semibold text-[#06140A]/80 mb-1">
                                              Varian Jus (Opsional)
                                            </label>
                                            <div className="flex items-center rounded-xl bg-white border border-[#0A2210]/15 overflow-hidden focus-within:border-[#1B6E3A]">
                                              <span className="px-2.5 py-2 bg-[#EFF6F0] border-r border-[#0A2210]/10 text-xs font-semibold text-[#144D29] shrink-0">
                                                jus
                                              </span>
                                              <input
                                                type="text"
                                                maxLength={60}
                                                value={inlineMenuJuice}
                                                onChange={(e) =>
                                                  setInlineMenuJuice(
                                                    e.target.value
                                                  )
                                                }
                                                placeholder="jambu / jeruk"
                                                className="w-full px-2.5 py-2 text-xs sm:text-sm text-[#06140A] bg-transparent focus:outline-none"
                                              />
                                            </div>
                                          </div>
                                        )}
                                      </div>

                                      <p className="text-[11px] text-[#0A200F]/70 bg-[#F6FAF6] rounded-lg px-2.5 py-1.5 border border-[#1B6E3A]/12">
                                        <span className="font-semibold text-[#144D29]">
                                          Hasil Keterangan:{' '}
                                        </span>
                                        <span>{previewDesc}</span>
                                      </p>
                                    </div>
                                  );
                                })()}

                                <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                                  <button
                                    type="button"
                                    onClick={closeInlineEdit}
                                    className="px-3.5 py-1.5 rounded-full border border-[#0A2210]/15 bg-white text-xs font-semibold text-[#06140A] cursor-pointer"
                                  >
                                    Batal
                                  </button>

                                  {hasNextRow && (
                                    <button
                                      type="button"
                                      disabled={isSavingRow}
                                      onClick={() =>
                                        void handleSaveInlineMenu(true)
                                      }
                                      className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#1B6E3A] hover:bg-[#144D29] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                                    >
                                      {isSavingRow && (
                                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                      )}
                                      <span>Simpan &amp; Lanjut</span>
                                    </button>
                                  )}

                                  <button
                                    type="button"
                                    disabled={isSavingRow}
                                    onClick={() =>
                                      void handleSaveInlineMenu(false)
                                    }
                                    className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#06140A] hover:bg-[#144D29] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                                  >
                                    {isSavingRow && (
                                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                    )}
                                    <span>Simpan</span>
                                  </button>
                                </div>
                              </div>
                            );
                          }

                          return (
                            <div
                              key={item.id}
                              className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F8FAF8]/80 transition-colors"
                            >
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-[#1B6E3A]">
                                  <span>{item.day}</span>
                                  <span aria-hidden="true">·</span>
                                  <span>{item.session}</span>
                                  {isCustom && (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span className="text-[#0A200F]/55">
                                        Tambahan Admin
                                      </span>
                                    </>
                                  )}
                                </div>
                                <h4 className="font-sans text-sm sm:text-base font-bold text-[#06140A] mt-0.5">
                                  {item.name}
                                </h4>
                                <p className="font-sans text-xs text-[#0A200F]/65 mt-0.5">
                                  {formatMenuDescriptionForDisplay(item)}
                                </p>
                              </div>

                              <div className="flex items-center gap-2 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => openEditMenuInline(item)}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-[#0A2210]/15 bg-[#F5F8F5] hover:bg-[#D8FF9E] text-xs font-semibold text-[#06140A] transition-colors cursor-pointer whitespace-nowrap"
                                >
                                  <Pencil className="w-3 h-3" />
                                  <span>Edit</span>
                                </button>

                                {isCustom &&
                                  (isConfirming ? (
                                    <div className="inline-flex items-center gap-1">
                                      <button
                                        type="button"
                                        disabled={
                                          busyAction === `del-menu-${item.id}`
                                        }
                                        onClick={() =>
                                          void handleDeleteMenu(item.id)
                                        }
                                        className="px-3 py-1.5 rounded-full bg-red-600 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                                      >
                                        Ya, Hapus
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setConfirmDeleteId(null)}
                                        className="px-2.5 py-1.5 rounded-full border border-[#0A2210]/15 text-xs font-medium cursor-pointer"
                                      >
                                        Batal
                                      </button>
                                    </div>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteId(item.id)}
                                      aria-label={`Hapus menu ${item.name}`}
                                      className="p-1.5 rounded-full border border-[#0A2210]/12 text-[#0A200F]/55 hover:text-red-700 hover:border-red-200 cursor-pointer"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  ))}
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Sticky Batch Save Bar when quickMenuEdits has unsaved changes */}
                      {dirtyQuickMenus.length > 0 && (
                        <div className="sticky -bottom-5 sm:-bottom-7 z-20 -mx-5 sm:-mx-7 px-5 sm:px-7 py-3 bg-[#06140A] text-white border-t border-white/15 flex items-center justify-between gap-3 shadow-[0_-12px_28px_rgba(6,20,10,0.22)]">
                          <div className="text-xs sm:text-sm font-medium min-w-0">
                            <span className="font-bold text-[#D8FF9E] tabular-nums">
                              {dirtyQuickMenus.length}
                            </span>{' '}
                            menu diubah dan siap disimpan
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              disabled={busyAction === 'save-quick-menus'}
                              onClick={() => {
                                setQuickMenuEdits({});
                                setQuickPelengkapEdits({});
                              }}
                              className="px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                            >
                              Reset
                            </button>
                            <button
                              type="button"
                              disabled={busyAction === 'save-quick-menus'}
                              onClick={() => void handleSaveQuickMenus()}
                              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#D8FF9E] hover:bg-[#CBFC85] text-[#06140A] text-xs font-bold transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
                            >
                              {busyAction === 'save-quick-menus' ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Save className="w-3.5 h-3.5" aria-hidden="true" />
                              )}
                              <span>
                                Simpan {dirtyQuickMenus.length} Menu
                              </span>
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Bottom Checklist Panel: Terapkan / Samakan Menu Antar Paket & Hari */}
                      <form
                        ref={bulkSyncSectionRef}
                        onSubmit={handleApplyBulkMenuSync}
                        className="rounded-[20px] bg-[#EFF6F0] border border-[#1B6E3A]/25 p-4 sm:p-6 space-y-5 scroll-mt-16"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                          <div>
                            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#1B6E3A]">
                              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Samakan Menu Massal</span>
                            </span>
                            <h3 className="font-sans text-sm sm:text-base font-bold text-[#06140A] mt-0.5">
                              Terapkan Lauk / Keterangan ke Paket &amp; Hari
                              Lain
                            </h3>
                            <p className="text-xs text-[#0A200F]/65 mt-0.5">
                              Tinggal centang menu asal (dari paket &amp; hari
                              apa) lalu centang tujuan (ke paket &amp; hari apa
                              saja) tanpa membuka menu satu per satu.
                            </p>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                          {/* Kolom Kiri: DARI (Sumber Menu) */}
                          <div className="rounded-2xl bg-white border border-[#0A2210]/10 p-4 space-y-3.5">
                            <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#0A2210]/8">
                              <span className="text-xs font-bold text-[#06140A]">
                                1. Dari Menu Sumber
                              </span>
                              <span className="text-[11px] text-[#1B6E3A] font-semibold">
                                {bulkSourceDays.length} hari ·{' '}
                                {bulkSourceSessions.length} sesi
                              </span>
                            </div>

                            {/* Dari Paket */}
                            <div>
                              <label className="block text-[11px] font-semibold text-[#06140A]/80 mb-1.5">
                                Dari Paket
                              </label>
                              <div className="flex flex-wrap gap-1.5">
                                {WEEKLY_MENU_PACKAGES.map((pkg) => {
                                  const selected = bulkSourcePkg === pkg.id;
                                  return (
                                    <button
                                      key={pkg.id}
                                      type="button"
                                      onClick={() => setBulkSourcePkg(pkg.id)}
                                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors cursor-pointer ${
                                        selected
                                          ? 'bg-[#06140A] border-[#06140A] text-[#D8FF9E]'
                                          : 'bg-[#F5F8F5] border-[#0A2210]/12 text-[#06140A]/75 hover:border-[#1B6E3A]/40'
                                      }`}
                                    >
                                      {pkg.name.replace('Paket ', '')}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>

                            {/* Dari Hari (Checklist) */}
                            <div>
                              <div className="flex items-center justify-between gap-2 mb-1.5">
                                <span className="text-[11px] font-semibold text-[#06140A]/80">
                                  Dari Hari
                                </span>
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setBulkSourceDays([...WEEKLY_MENU_DAYS])
                                    }
                                    className="text-[10.5px] font-semibold text-[#1B6E3A] hover:underline cursor-pointer"
                                  >
                                    Semua Hari
                                  </button>
                                  <span className="text-[#0A200F]/25">·</span>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setBulkSourceDays([
                                        menuFilterDay === 'Semua'
                                          ? 'Senin'
                                          : menuFilterDay,
                                      ])
                                    }
                                    className="text-[10.5px] font-semibold text-[#0A200F]/60 hover:text-[#06140A] cursor-pointer"
                                  >
                                    1 Hari Saja
                                  </button>
                                </div>
                              </div>
                              <div className="flex flex-wrap gap-1.5">
                                {WEEKLY_MENU_DAYS.map((day) => {
                                  const checked = bulkSourceDays.includes(day);
                                  return (
                                    <label
                                      key={day}
                                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border cursor-pointer transition-colors ${
                                        checked
                                          ? 'bg-[#D8FF9E]/85 border-[#1B6E3A]/40 text-[#06140A]'
                                          : 'bg-[#F5F8F5] border-[#0A2210]/12 text-[#0A200F]/65'
                                      }`}
                                    >
                                      <input
                                        type="checkbox"
                                        checked={checked}
                                        onChange={() => toggleBulkSourceDay(day)}
                                        className="w-3.5 h-3.5 accent-[#1B6E3A] cursor-pointer"
                                      />
                                      <span>{day}</span>
                                    </label>
                                  );
                                })}
                              </div>
                            </div>

                            {/* Dari Sesi (Checklist) */}
                            <div>
                              <span className="block text-[11px] font-semibold text-[#06140A]/80 mb-1.5">
                                Dari Sesi
                              </span>
                              <div className="flex flex-wrap gap-1.5">
                                {(['Lunch', 'Dinner'] as const).map((sess) => {
                                  const checked =
                                    bulkSourceSessions.includes(sess);
                                  return (
                                    <label
                                      key={sess}
                                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border cursor-pointer transition-colors ${
                                        checked
                                          ? 'bg-[#D8FF9E]/85 border-[#1B6E3A]/40 text-[#06140A]'
                                          : 'bg-[#F5F8F5] border-[#0A2210]/12 text-[#0A200F]/65'
                                      }`}
                                    >
                                      <input
                                        type="checkbox"
                                        checked={checked}
                                        onChange={() =>
                                          toggleBulkSourceSession(sess)
                                        }
                                        className="w-3.5 h-3.5 accent-[#1B6E3A] cursor-pointer"
                                      />
                                      <span>{sess}</span>
                                    </label>
                                  );
                                })}
                              </div>
                            </div>

                            {/* Preview Isi Sumber */}
                            <div className="rounded-xl bg-[#F6FAF6] border border-[#1B6E3A]/15 p-3">
                              {isSingleBulkSource ? (
                                singleBulkSourceItem ? (
                                  <div className="space-y-0.5">
                                    <p className="text-[10.5px] font-semibold text-[#1B6E3A]">
                                      Preview Sumber ({bulkSourceDays[0]} ·{' '}
                                      {bulkSourceSessions[0]})
                                    </p>
                                    <p className="text-xs font-bold text-[#06140A]">
                                      {singleBulkSourceItem.name}
                                    </p>
                                    <p className="text-[11px] text-[#0A200F]/70">
                                      {formatMenuDescriptionForDisplay(
                                        singleBulkSourceItem
                                      )}
                                    </p>
                                  </div>
                                ) : (
                                  <p className="text-[11px] text-amber-800">
                                    Slot menu belum tersedia untuk paket, hari,
                                    dan sesi ini.
                                  </p>
                                )
                              ) : bulkSourceDays.length === 0 ||
                                bulkSourceSessions.length === 0 ? (
                                <p className="text-[11px] text-amber-800">
                                  Centang minimal satu hari dan sesi sumber di
                                  atas.
                                </p>
                              ) : (
                                <p className="text-[11px] text-[#144D29] leading-relaxed">
                                  Mode multi-hari/sesi aktif:{' '}
                                  <strong>
                                    {bulkSourceDays.length} hari ×{' '}
                                    {bulkSourceSessions.length} sesi
                                  </strong>{' '}
                                  dari{' '}
                                  <strong>
                                    {WEEKLY_MENU_PACKAGES.find(
                                      (p) => p.id === bulkSourcePkg
                                    )?.name ?? bulkSourcePkg}
                                  </strong>{' '}
                                  akan disamakan sesuai hari &amp; sesi yang
                                  sama ke paket tujuan.
                                </p>
                              )}
                            </div>
                          </div>

                          {/* Kolom Kanan: KE (Tujuan Paket & Hari) */}
                          <div className="rounded-2xl bg-white border border-[#0A2210]/10 p-4 space-y-3.5">
                            <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#0A2210]/8">
                              <span className="text-xs font-bold text-[#06140A]">
                                2. Terapkan ke Tujuan
                              </span>
                              <span className="text-[11px] text-[#1B6E3A] font-semibold">
                                {bulkTargetPkgs.length} paket
                              </span>
                            </div>

                            {/* Bagian yang Disamakan */}
                            <div>
                              <span className="block text-[11px] font-semibold text-[#06140A]/80 mb-1.5">
                                Bagian yang Disamakan
                              </span>
                              <div className="flex flex-wrap gap-1.5">
                                {(
                                  [
                                    { key: 'name', label: 'Lauk (Hidangan)' },
                                    {
                                      key: 'description',
                                      label: 'Keterangan (Pelengkap)',
                                    },
                                    { key: 'note', label: 'Catatan' },
                                  ] as const
                                ).map((field) => (
                                  <label
                                    key={field.key}
                                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border cursor-pointer transition-colors ${
                                      bulkFields[field.key]
                                        ? 'bg-[#D8FF9E]/85 border-[#1B6E3A]/40 text-[#06140A]'
                                        : 'bg-[#F5F8F5] border-[#0A2210]/12 text-[#0A200F]/60'
                                    }`}
                                  >
                                    <input
                                      type="checkbox"
                                      checked={bulkFields[field.key]}
                                      onChange={(e) =>
                                        setBulkFields((prev) => ({
                                          ...prev,
                                          [field.key]: e.target.checked,
                                        }))
                                      }
                                      className="w-3.5 h-3.5 accent-[#1B6E3A] cursor-pointer"
                                    />
                                    <span>{field.label}</span>
                                  </label>
                                ))}
                              </div>
                              {bulkFields.description && (
                                <p className="mt-1.5 text-[10.5px] text-[#144D29]/80 leading-relaxed">
                                  Hanya sayur &amp; varian jus yang disalin;
                                  pelengkap tetap masing-masing paket (Nasi
                                  putih/merah, jus, buah, sambal, kerupuk, serta
                                  FREE SNACK khusus Jumat siang) tetap terjaga
                                  otomatis.
                                </p>
                              )}
                            </div>

                            {/* Ke Paket Mana Saja (Checklist) */}
                            <div>
                              <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                                <span className="text-[11px] font-semibold text-[#06140A]/80">
                                  Ke Paket Mana Saja
                                </span>
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setBulkTargetPkgs(
                                        WEEKLY_MENU_PACKAGES.filter(
                                          (p) => p.id !== bulkSourcePkg
                                        ).map((p) => p.id)
                                      )
                                    }
                                    className="text-[10.5px] font-semibold text-[#1B6E3A] hover:underline cursor-pointer"
                                  >
                                    Semua Paket Lain
                                  </button>
                                  <span className="text-[#0A200F]/25">·</span>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setBulkTargetPkgs([bulkSourcePkg])
                                    }
                                    className="text-[10.5px] font-semibold text-[#0A200F]/70 hover:text-[#06140A] cursor-pointer"
                                  >
                                    Paket Sama
                                  </button>
                                  <span className="text-[#0A200F]/25">·</span>
                                  <button
                                    type="button"
                                    onClick={() => setBulkTargetPkgs([])}
                                    className="text-[10.5px] font-semibold text-[#0A200F]/55 hover:text-[#06140A] cursor-pointer"
                                  >
                                    Kosongkan
                                  </button>
                                </div>
                              </div>
                              <div className="flex flex-wrap gap-1.5">
                                {WEEKLY_MENU_PACKAGES.map((pkg) => {
                                  const checked = bulkTargetPkgs.includes(
                                    pkg.id
                                  );
                                  const disabled =
                                    !isSingleBulkSource &&
                                    pkg.id === bulkSourcePkg;
                                  return (
                                    <label
                                      key={pkg.id}
                                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors ${
                                        disabled
                                          ? 'bg-[#F5F8F5] border-[#0A2210]/8 text-[#0A200F]/35 cursor-not-allowed'
                                          : checked
                                            ? 'bg-[#06140A] border-[#06140A] text-[#D8FF9E] cursor-pointer'
                                            : 'bg-[#F5F8F5] border-[#0A2210]/12 text-[#06140A]/75 hover:border-[#1B6E3A]/40 cursor-pointer'
                                      }`}
                                    >
                                      <input
                                        type="checkbox"
                                        disabled={disabled}
                                        checked={checked && !disabled}
                                        onChange={() =>
                                          toggleBulkTargetPkg(pkg.id)
                                        }
                                        className="w-3.5 h-3.5 accent-[#1B6E3A] cursor-pointer disabled:cursor-not-allowed"
                                      />
                                      <span>
                                        {pkg.name.replace('Paket ', '')}
                                      </span>
                                    </label>
                                  );
                                })}
                              </div>
                            </div>

                            {/* Ke Hari & Sesi Tujuan (Checklist saat 1 sumber dipilih) */}
                            {isSingleBulkSource ? (
                              <>
                                <div>
                                  <div className="flex items-center justify-between gap-2 mb-1.5">
                                    <span className="text-[11px] font-semibold text-[#06140A]/80">
                                      Ke Hari Apa Saja
                                    </span>
                                    <div className="flex items-center gap-1.5">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setBulkTargetDays([bulkSourceDays[0]])
                                        }
                                        className="text-[10.5px] font-semibold text-[#1B6E3A] hover:underline cursor-pointer"
                                      >
                                        Hari Sama ({bulkSourceDays[0]})
                                      </button>
                                      <span className="text-[#0A200F]/25">
                                        ·
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setBulkTargetDays([
                                            ...WEEKLY_MENU_DAYS,
                                          ])
                                        }
                                        className="text-[10.5px] font-semibold text-[#0A200F]/70 hover:text-[#06140A] cursor-pointer"
                                      >
                                        Semua Hari
                                      </button>
                                    </div>
                                  </div>
                                  <div className="flex flex-wrap gap-1.5">
                                    {WEEKLY_MENU_DAYS.map((day) => {
                                      const checked =
                                        bulkTargetDays.includes(day);
                                      return (
                                        <label
                                          key={day}
                                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border cursor-pointer transition-colors ${
                                            checked
                                              ? 'bg-[#06140A] border-[#06140A] text-[#D8FF9E]'
                                              : 'bg-[#F5F8F5] border-[#0A2210]/12 text-[#06140A]/75 hover:border-[#1B6E3A]/40'
                                          }`}
                                        >
                                          <input
                                            type="checkbox"
                                            checked={checked}
                                            onChange={() =>
                                              toggleBulkTargetDay(day)
                                            }
                                            className="w-3.5 h-3.5 accent-[#1B6E3A] cursor-pointer"
                                          />
                                          <span>{day}</span>
                                        </label>
                                      );
                                    })}
                                  </div>
                                </div>

                                <div>
                                  <span className="block text-[11px] font-semibold text-[#06140A]/80 mb-1.5">
                                    Ke Sesi Apa Saja
                                  </span>
                                  <div className="flex flex-wrap gap-1.5">
                                    {(['Lunch', 'Dinner'] as const).map(
                                      (sess) => {
                                        const checked =
                                          bulkTargetSessions.includes(sess);
                                        return (
                                          <label
                                            key={sess}
                                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border cursor-pointer transition-colors ${
                                              checked
                                                ? 'bg-[#06140A] border-[#06140A] text-[#D8FF9E]'
                                                : 'bg-[#F5F8F5] border-[#0A2210]/12 text-[#06140A]/75 hover:border-[#1B6E3A]/40'
                                            }`}
                                          >
                                            <input
                                              type="checkbox"
                                              checked={checked}
                                              onChange={() =>
                                                toggleBulkTargetSession(sess)
                                              }
                                              className="w-3.5 h-3.5 accent-[#1B6E3A] cursor-pointer"
                                            />
                                            <span>{sess}</span>
                                          </label>
                                        );
                                      }
                                    )}
                                  </div>
                                </div>
                              </>
                            ) : (
                              <div className="rounded-xl bg-[#F5F8F5] border border-[#0A2210]/10 p-3 text-[11px] text-[#0A200F]/70 leading-relaxed">
                                Karena beberapa hari/sesi sumber dicentang, menu
                                diterapkan ke hari &amp; sesi yang sama pada
                                setiap paket tujuan yang dicentang.
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1 border-t border-[#1B6E3A]/15">
                          <p
                            className={`text-xs font-medium ${
                              !hasAnyBulkFieldSelected ||
                              bulkTargetMenuItems.length === 0
                                ? 'text-amber-800'
                                : 'text-[#144D29]'
                            }`}
                          >
                            {!hasAnyBulkFieldSelected
                              ? 'Centang minimal satu bagian (Lauk, Keterangan, atau Catatan).'
                              : bulkTargetMenuItems.length === 0
                                ? 'Pilih sumber dan tujuan paket/hari yang berbeda untuk diterapkan.'
                                : `Siap menerapkan ke ${bulkTargetMenuItems.length} slot menu tujuan sekaligus.`}
                          </p>

                          <button
                            type="submit"
                            disabled={
                              busyAction === 'apply-menu-sync' ||
                              !hasAnyBulkFieldSelected ||
                              bulkTargetMenuItems.length === 0
                            }
                            className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-full bg-[#1B6E3A] hover:bg-[#144D29] text-white text-xs font-semibold shadow-sm transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
                          >
                            {busyAction === 'apply-menu-sync' ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                            )}
                            <span>
                              Terapkan ke {bulkTargetMenuItems.length} Slot Menu
                            </span>
                          </button>
                        </div>
                      </form>
                    </div>
                  )}

                  {/* TAB 2: PAKET & PRICELIST */}
                  {activeTab === 'packages' && (
                    <div className="space-y-6">
                      {/* Package Selector Strip */}
                      <div className="flex flex-wrap gap-1.5">
                        {packages.map((pkg) => {
                          const active = pkg.id === selectedPkgEditId;
                          return (
                            <button
                              key={pkg.id}
                              type="button"
                              onClick={() => setSelectedPkgEditId(pkg.id)}
                              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                                active
                                  ? 'bg-[#06140A] border-[#06140A] text-[#D8FF9E]'
                                  : 'bg-[#F5F8F5] border-[#0A2210]/12 text-[#06140A]/75 hover:border-[#1B6E3A]/40'
                              }`}
                            >
                              {pkg.name}
                            </button>
                          );
                        })}
                      </div>

                      <form
                        onSubmit={handleSavePackageSubmit}
                        className="rounded-[18px] bg-[#EFF3EF]/75 border border-[#0A2210]/10 p-4 sm:p-5 space-y-5"
                      >
                        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
                          <div className="md:col-span-8 space-y-3">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <div>
                                <label className="block text-[11px] font-semibold text-[#06140A]/80 mb-1">
                                  Nama Paket
                                </label>
                                <input
                                  type="text"
                                  required
                                  maxLength={80}
                                  value={pkgDraft.name}
                                  onChange={(e) =>
                                    setPkgDraft((prev) => ({
                                      ...prev,
                                      name: e.target.value,
                                    }))
                                  }
                                  className="w-full rounded-xl bg-white border border-[#0A2210]/15 px-3 py-2 text-xs sm:text-sm text-[#06140A]"
                                />
                              </div>

                              <div>
                                <label className="block text-[11px] font-semibold text-[#06140A]/80 mb-1">
                                  Tagline Paket
                                </label>
                                <input
                                  type="text"
                                  required
                                  maxLength={120}
                                  value={pkgDraft.tagline}
                                  onChange={(e) =>
                                    setPkgDraft((prev) => ({
                                      ...prev,
                                      tagline: e.target.value,
                                    }))
                                  }
                                  className="w-full rounded-xl bg-white border border-[#0A2210]/15 px-3 py-2 text-xs sm:text-sm text-[#06140A]"
                                />
                              </div>
                            </div>

                            <div>
                              <label className="block text-[11px] font-semibold text-[#06140A]/80 mb-1">
                                Ringkasan Komposisi Isi
                              </label>
                              <textarea
                                rows={2}
                                required
                                maxLength={400}
                                value={pkgDraft.summary}
                                onChange={(e) =>
                                  setPkgDraft((prev) => ({
                                    ...prev,
                                    summary: e.target.value,
                                  }))
                                }
                                className="w-full rounded-xl bg-white border border-[#0A2210]/15 px-3 py-2 text-xs sm:text-sm text-[#06140A] resize-none"
                              />
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <div>
                                <label className="block text-[11px] font-semibold text-[#06140A]/80 mb-1">
                                  URL Foto Paket
                                </label>
                                <input
                                  type="text"
                                  maxLength={500}
                                  value={pkgDraft.image}
                                  onChange={(e) =>
                                    setPkgDraft((prev) => ({
                                      ...prev,
                                      image: e.target.value,
                                    }))
                                  }
                                  className="w-full rounded-xl bg-white border border-[#0A2210]/15 px-3 py-2 text-xs text-[#06140A]"
                                />
                              </div>
                              <div>
                                <label className="block text-[11px] font-semibold text-[#06140A]/80 mb-1">
                                  Alt Text Foto
                                </label>
                                <input
                                  type="text"
                                  maxLength={200}
                                  value={pkgDraft.imageAlt}
                                  onChange={(e) =>
                                    setPkgDraft((prev) => ({
                                      ...prev,
                                      imageAlt: e.target.value,
                                    }))
                                  }
                                  className="w-full rounded-xl bg-white border border-[#0A2210]/15 px-3 py-2 text-xs text-[#06140A]"
                                />
                              </div>
                            </div>
                          </div>

                          {/* Preview Image */}
                          <div className="md:col-span-4 rounded-2xl bg-white border border-[#0A2210]/10 p-3 flex flex-col items-center justify-center min-h-[172px]">
                            {pkgDraft.image ? (
                              <img
                                src={pkgDraft.image}
                                alt={pkgDraft.imageAlt || pkgDraft.name}
                                referrerPolicy="no-referrer"
                                className="max-h-36 w-auto object-contain rounded-lg"
                              />
                            ) : (
                              <span className="text-xs text-[#0A200F]/45">
                                Belum ada foto paket
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Tier Price Grid */}
                        <div className="rounded-xl bg-white border border-[#0A2210]/10 overflow-hidden tabular-nums">
                          <div className="px-4 py-2.5 bg-[#F5F8F5] border-b border-[#0A2210]/10 flex items-center justify-between">
                            <span className="text-xs font-bold text-[#06140A]">
                              Daftar Harga Paket (IDR)
                            </span>
                            <span className="text-[11px] text-[#0A200F]/55">
                              Isi 0 jika tidak tersedia di kemasan tersebut
                            </span>
                          </div>
                          <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                              <thead>
                                <tr className="border-b border-[#0A2210]/10 text-[11px] text-[#0A200F]/60">
                                  <th className="py-2 px-4">Durasi</th>
                                  <th className="py-2 px-4">Box Reusable (Rp)</th>
                                  <th className="py-2 px-4">Disposable (Rp)</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-[#0A2210]/8 text-xs">
                                {PRICELIST_TIERS.map((tier) => (
                                  <tr key={tier.id}>
                                    <td className="py-2 px-4 font-semibold text-[#06140A]">
                                      {tier.label}{' '}
                                      <span className="text-[11px] font-normal text-[#0A200F]/50">
                                        ({tier.sublabel})
                                      </span>
                                    </td>
                                    <td className="py-1.5 px-4">
                                      <input
                                        type="number"
                                        min={0}
                                        max={100000000}
                                        step={500}
                                        value={pkgDraft.reusable[tier.id]}
                                        onChange={(e) => {
                                          const val = Math.max(
                                            0,
                                            Number(e.target.value || 0)
                                          );
                                          setPkgDraft((prev) => ({
                                            ...prev,
                                            reusable: {
                                              ...prev.reusable,
                                              [tier.id as PricelistTierId]: val,
                                            },
                                          }));
                                        }}
                                        className="w-36 rounded-lg bg-[#F5F8F5] border border-[#0A2210]/12 px-2.5 py-1.5 text-xs font-semibold text-[#06140A] tabular-nums"
                                      />
                                    </td>
                                    <td className="py-1.5 px-4">
                                      <input
                                        type="number"
                                        min={0}
                                        max={100000000}
                                        step={500}
                                        value={pkgDraft.disposable[tier.id]}
                                        onChange={(e) => {
                                          const val = Math.max(
                                            0,
                                            Number(e.target.value || 0)
                                          );
                                          setPkgDraft((prev) => ({
                                            ...prev,
                                            disposable: {
                                              ...prev.disposable,
                                              [tier.id as PricelistTierId]: val,
                                            },
                                          }));
                                        }}
                                        className="w-36 rounded-lg bg-[#F5F8F5] border border-[#0A2210]/12 px-2.5 py-1.5 text-xs font-semibold text-[#06140A] tabular-nums"
                                      />
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>

                        <div className="flex justify-end">
                          <button
                            type="submit"
                            disabled={busyAction === 'save-package'}
                            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#06140A] hover:bg-[#144D29] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                          >
                            {busyAction === 'save-package' && (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            )}
                            <span>Simpan Perubahan {pkgDraft.name}</span>
                          </button>
                        </div>
                      </form>

                      {/* Menu Add-On Management */}
                      <div className="rounded-[18px] border border-[#0A2210]/10 bg-white p-4 sm:p-5 space-y-4">
                        <div className="flex items-center justify-between gap-3">
                          <div>
                            <h3 className="font-sans text-sm font-bold text-[#06140A]">
                              Menu Add On (Pelengkap)
                            </h3>
                            <p className="text-xs text-[#0A200F]/60">
                              Harga add-on otomatis tersinkron di kalkulator
                              paket dan Form Order.
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setAddOnDraft({
                                id: '',
                                name: '',
                                price: 5000,
                                sortOrder: addOnItems.length,
                              });
                              setAddOnFormOpen(true);
                            }}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#D8FF9E] hover:bg-[#CBFC85] text-[#06140A] text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Tambah Add On</span>
                          </button>
                        </div>

                        {addOnFormOpen && (
                          <form
                            onSubmit={handleSaveAddOnSubmit}
                            className="rounded-xl bg-[#F5F8F5] border border-[#1B6E3A]/25 p-3.5 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
                          >
                            <div className="sm:col-span-5">
                              <label className="block text-[11px] font-semibold text-[#06140A]/80 mb-1">
                                Nama Item Add On
                              </label>
                              <input
                                type="text"
                                required
                                maxLength={80}
                                value={addOnDraft.name}
                                onChange={(e) =>
                                  setAddOnDraft((prev) => ({
                                    ...prev,
                                    name: e.target.value,
                                  }))
                                }
                                placeholder="Misal: Telur Rebus"
                                className="w-full rounded-xl bg-white border border-[#0A2210]/15 px-3 py-2 text-xs text-[#06140A]"
                              />
                            </div>
                            <div className="sm:col-span-3">
                              <label className="block text-[11px] font-semibold text-[#06140A]/80 mb-1">
                                Harga (Rp)
                              </label>
                              <input
                                type="number"
                                min={0}
                                max={100000000}
                                step={500}
                                value={addOnDraft.price}
                                onChange={(e) =>
                                  setAddOnDraft((prev) => ({
                                    ...prev,
                                    price: Math.max(
                                      0,
                                      Number(e.target.value || 0)
                                    ),
                                  }))
                                }
                                className="w-full rounded-xl bg-white border border-[#0A2210]/15 px-3 py-2 text-xs text-[#06140A] tabular-nums"
                              />
                            </div>
                            <div className="sm:col-span-2">
                              <label className="block text-[11px] font-semibold text-[#06140A]/80 mb-1">
                                Urutan
                              </label>
                              <input
                                type="number"
                                min={0}
                                max={9999}
                                value={addOnDraft.sortOrder}
                                onChange={(e) =>
                                  setAddOnDraft((prev) => ({
                                    ...prev,
                                    sortOrder: Math.max(
                                      0,
                                      Number(e.target.value || 0)
                                    ),
                                  }))
                                }
                                className="w-full rounded-xl bg-white border border-[#0A2210]/15 px-3 py-2 text-xs text-[#06140A] tabular-nums"
                              />
                            </div>
                            <div className="sm:col-span-2 flex items-center gap-1.5">
                              <button
                                type="submit"
                                disabled={busyAction === 'save-addon'}
                                className="flex-1 px-3 py-2 rounded-xl bg-[#06140A] text-white text-xs font-semibold cursor-pointer"
                              >
                                Simpan
                              </button>
                              <button
                                type="button"
                                onClick={() => setAddOnFormOpen(false)}
                                className="px-2.5 py-2 rounded-xl border border-[#0A2210]/15 text-xs cursor-pointer"
                              >
                                Batal
                              </button>
                            </div>
                          </form>
                        )}

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 tabular-nums">
                          {addOnItems.map((item) => {
                            const isCustom = !DEFAULT_ADDON_IDS.has(item.id);
                            return (
                              <div
                                key={item.id}
                                className="rounded-xl border border-[#0A2210]/10 bg-[#F8FAF8] px-3 py-2.5 flex items-center justify-between gap-2"
                              >
                                <div className="min-w-0">
                                  <p className="text-xs font-semibold text-[#06140A] truncate">
                                    {item.name}
                                  </p>
                                  <p className="text-[11px] font-bold text-[#1B6E3A]">
                                    {formatRupiah(item.price)}
                                  </p>
                                </div>
                                <div className="flex items-center gap-1 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setAddOnDraft({ ...item });
                                      setAddOnFormOpen(true);
                                    }}
                                    aria-label={`Edit ${item.name}`}
                                    className="p-1.5 rounded-lg border border-[#0A2210]/12 bg-white hover:bg-[#D8FF9E] text-[#06140A] cursor-pointer"
                                  >
                                    <Pencil className="w-3 h-3" />
                                  </button>
                                  {isCustom &&
                                    (confirmDeleteId === item.id ? (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          void handleDeleteAddOn(item.id)
                                        }
                                        className="px-2 py-1 rounded-lg bg-red-600 text-white text-[10px] font-semibold cursor-pointer"
                                      >
                                        Hapus
                                      </button>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setConfirmDeleteId(item.id)
                                        }
                                        aria-label={`Hapus ${item.name}`}
                                        className="p-1.5 rounded-lg border border-[#0A2210]/12 bg-white text-[#0A200F]/55 hover:text-red-700 cursor-pointer"
                                      >
                                        <Trash2 className="w-3 h-3" />
                                      </button>
                                    ))}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* TAB 3: GALERI MAKANAN */}
                  {activeTab === 'gallery' && (
                    <div className="space-y-5">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <p className="text-xs sm:text-sm text-[#0A200F]/65">
                          Mendukung tautan Google Drive, YouTube Shorts,
                          Instagram Reels, TikTok, atau file video MP4.
                        </p>
                        <button
                          type="button"
                          onClick={openCreateGallery}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#06140A] hover:bg-[#144D29] text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-auto"
                        >
                          <Plus className="w-3.5 h-3.5 text-[#D8FF9E]" />
                          <span>Input Galeri Baru</span>
                        </button>
                      </div>

                      {galleryFormOpen && (
                        <form
                          onSubmit={handleSaveGallerySubmit}
                          className="rounded-[18px] bg-[#EFF3EF]/85 border border-[#1B6E3A]/25 p-4 sm:p-5 space-y-4"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="font-sans text-sm font-bold text-[#06140A]">
                              {galleryDraft.id
                                ? 'Edit Kartu Galeri Makanan'
                                : 'Input Galeri Makanan Baru'}
                            </h3>
                            <button
                              type="button"
                              onClick={() => setGalleryFormOpen(false)}
                              className="text-xs font-medium text-[#0A200F]/60 hover:text-[#06140A] cursor-pointer"
                            >
                              Batal
                            </button>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
                            <div className="md:col-span-9 space-y-3">
                              <div>
                                <label className="block text-[11px] font-semibold text-[#06140A]/80 mb-1">
                                  Judul Video / Sajian
                                </label>
                                <input
                                  type="text"
                                  required
                                  maxLength={160}
                                  value={galleryDraft.title}
                                  onChange={(e) =>
                                    setGalleryDraft((prev) => ({
                                      ...prev,
                                      title: e.target.value,
                                    }))
                                  }
                                  placeholder="Misal: Menu Harian Paket Reguler — Ayam Mentega"
                                  className="w-full rounded-xl bg-white border border-[#0A2210]/15 px-3 py-2 text-xs sm:text-sm text-[#06140A]"
                                />
                              </div>

                              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                                <div className="sm:col-span-2">
                                  <label className="block text-[11px] font-semibold text-[#06140A]/80 mb-1">
                                    Kategori Paket
                                  </label>
                                  <select
                                    value={galleryDraft.category}
                                    onChange={(e) =>
                                      setGalleryDraft((prev) => ({
                                        ...prev,
                                        category: e.target.value,
                                      }))
                                    }
                                    className="w-full rounded-xl bg-white border border-[#0A2210]/15 px-3 py-2 text-xs sm:text-sm text-[#06140A]"
                                  >
                                    {GALLERY_CATEGORIES.filter(
                                      (c) => c !== 'Semua'
                                    ).map((cat) => (
                                      <option key={cat} value={cat}>
                                        {cat}
                                      </option>
                                    ))}
                                  </select>
                                </div>

                                <div>
                                  <label className="block text-[11px] font-semibold text-[#06140A]/80 mb-1">
                                    Label Sesi
                                  </label>
                                  <input
                                    type="text"
                                    maxLength={60}
                                    value={galleryDraft.packageTag}
                                    onChange={(e) =>
                                      setGalleryDraft((prev) => ({
                                        ...prev,
                                        packageTag: e.target.value,
                                      }))
                                    }
                                    placeholder="Lunch / Dinner"
                                    className="w-full rounded-xl bg-white border border-[#0A2210]/15 px-3 py-2 text-xs sm:text-sm text-[#06140A]"
                                  />
                                </div>

                                <div>
                                  <label className="block text-[11px] font-semibold text-[#06140A]/80 mb-1">
                                    Urutan
                                  </label>
                                  <input
                                    type="number"
                                    min={0}
                                    max={9999}
                                    value={galleryDraft.sortOrder}
                                    onChange={(e) =>
                                      setGalleryDraft((prev) => ({
                                        ...prev,
                                        sortOrder: Math.max(
                                          0,
                                          Number(e.target.value || 0)
                                        ),
                                      }))
                                    }
                                    className="w-full rounded-xl bg-white border border-[#0A2210]/15 px-3 py-2 text-xs sm:text-sm text-[#06140A] tabular-nums"
                                  />
                                </div>
                              </div>

                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                  <label className="block text-[11px] font-semibold text-[#06140A]/80 mb-1">
                                    Link Video (Google Drive / YouTube / IG / TikTok)
                                  </label>
                                  <input
                                    type="text"
                                    maxLength={500}
                                    value={galleryDraft.videoUrl}
                                    onChange={(e) =>
                                      setGalleryDraft((prev) => ({
                                        ...prev,
                                        videoUrl: e.target.value,
                                      }))
                                    }
                                    placeholder="https://drive.google.com/file/d/..."
                                    className="w-full rounded-xl bg-white border border-[#0A2210]/15 px-3 py-2 text-xs text-[#06140A]"
                                  />
                                </div>

                                <div
                                  onDragEnter={handleCoverDragOver}
                                  onDragOver={handleCoverDragOver}
                                  onDragLeave={handleCoverDragLeave}
                                  onDrop={(e) => void handleCoverDrop(e)}
                                >
                                  <div className="flex items-center justify-between gap-2 mb-1">
                                    <label className="block text-[11px] font-semibold text-[#06140A]/80">
                                      Cover Video (Drag &amp; Drop / URL)
                                    </label>
                                    {galleryDraft.thumbnailUrl && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setGalleryDraft((prev) => ({
                                            ...prev,
                                            thumbnailUrl: '',
                                          }))
                                        }
                                        className="text-[11px] font-semibold text-red-700 hover:underline cursor-pointer whitespace-nowrap shrink-0"
                                      >
                                        Reset Cover
                                      </button>
                                    )}
                                  </div>

                                  {galleryDraft.thumbnailUrl.startsWith('data:image/') ? (
                                    <div className="w-full rounded-xl bg-white border border-[#1B6E3A]/35 px-3 py-1.5 flex items-center justify-between gap-2">
                                      <span className="text-xs font-medium text-[#144D29] truncate">
                                        Cover diunggah (
                                        {Math.max(
                                          1,
                                          Math.round(
                                            (galleryDraft.thumbnailUrl.length * 0.75) / 1024
                                          )
                                        )}{' '}
                                        KB)
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => coverFileInputRef.current?.click()}
                                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#EFF3EF] hover:bg-[#D8FF9E] text-[11px] font-semibold text-[#06140A] cursor-pointer whitespace-nowrap shrink-0"
                                      >
                                        <Upload className="w-3 h-3" aria-hidden="true" />
                                        <span>Ganti</span>
                                      </button>
                                    </div>
                                  ) : (
                                    <div className="flex items-center gap-1.5">
                                      <input
                                        type="text"
                                        maxLength={500}
                                        value={galleryDraft.thumbnailUrl}
                                        onChange={(e) =>
                                          setGalleryDraft((prev) => ({
                                            ...prev,
                                            thumbnailUrl: e.target.value,
                                          }))
                                        }
                                        placeholder="Tempel link atau drag foto ke preview 9:16"
                                        className="w-full min-w-0 rounded-xl bg-white border border-[#0A2210]/15 px-3 py-2 text-xs text-[#06140A]"
                                      />
                                      <button
                                        type="button"
                                        onClick={() => coverFileInputRef.current?.click()}
                                        title="Pilih file gambar cover"
                                        className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-white hover:bg-[#D8FF9E] border border-[#0A2210]/15 text-[11px] font-semibold text-[#06140A] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                                      >
                                        <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                                        <span>Pilih</span>
                                      </button>
                                    </div>
                                  )}
                                </div>
                              </div>

                              <div>
                                <label className="block text-[11px] font-semibold text-[#06140A]/80 mb-1">
                                  Deskripsi Sajian
                                </label>
                                <textarea
                                  rows={2}
                                  required
                                  maxLength={500}
                                  value={galleryDraft.caption}
                                  onChange={(e) =>
                                    setGalleryDraft((prev) => ({
                                      ...prev,
                                      caption: e.target.value,
                                    }))
                                  }
                                  placeholder="Jelaskan komposisi lauk, sayur, buah, dan kemasan..."
                                  className="w-full rounded-xl bg-white border border-[#0A2210]/15 px-3 py-2 text-xs sm:text-sm text-[#06140A] resize-none"
                                />
                              </div>
                            </div>

                            {/* 9:16 Cover Video Drag & Drop Preview */}
                            <div className="md:col-span-3 flex flex-col items-center">
                              <span className="text-[11px] font-semibold text-[#0A200F]/65 mb-1.5">
                                Cover Video (9:16)
                              </span>

                              <input
                                ref={coverFileInputRef}
                                type="file"
                                accept="image/jpeg,image/png,image/webp,image/gif,image/avif,video/mp4,video/webm,video/quicktime"
                                className="hidden"
                                onChange={(e) => {
                                  const picked = e.target.files?.[0];
                                  e.target.value = '';
                                  if (picked) {
                                    void handleProcessCoverFile(picked);
                                  }
                                }}
                              />

                              <div
                                role="button"
                                tabIndex={0}
                                aria-label="Tarik dan lepas atau klik untuk memilih gambar cover video"
                                onClick={() => coverFileInputRef.current?.click()}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter' || e.key === ' ') {
                                    e.preventDefault();
                                    coverFileInputRef.current?.click();
                                  }
                                }}
                                onDragEnter={handleCoverDragOver}
                                onDragOver={handleCoverDragOver}
                                onDragLeave={handleCoverDragLeave}
                                onDrop={(e) => void handleCoverDrop(e)}
                                className={`group relative w-36 aspect-[9/16] rounded-2xl overflow-hidden flex items-center justify-center transition-all cursor-pointer select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B6E3A] ${
                                  isDraggingCover
                                    ? 'border-2 border-dashed border-[#1B6E3A] bg-[#D8FF9E]/45 scale-[1.02] shadow-[0_12px_28px_-8px_rgba(27,110,58,0.28)]'
                                    : 'border-2 border-dashed border-[#0A2210]/18 hover:border-[#1B6E3A]/60 bg-white'
                                }`}
                              >
                                {coverUploadBusy ? (
                                  <div className="flex flex-col items-center justify-center gap-1.5 px-3 text-center">
                                    <Loader2 className="w-5 h-5 animate-spin text-[#1B6E3A]" />
                                    <span className="text-[11px] font-medium text-[#06140A]/75">
                                      Memproses cover...
                                    </span>
                                  </div>
                                ) : galleryPreviewCandidates[0] ? (
                                  <>
                                    <img
                                      src={galleryPreviewCandidates[0]}
                                      alt="Preview cover video galeri"
                                      referrerPolicy="no-referrer"
                                      className="w-full h-full object-cover"
                                    />
                                    <div
                                      className={`absolute inset-0 flex flex-col items-center justify-end p-2.5 transition-opacity ${
                                        isDraggingCover
                                          ? 'bg-[#06140A]/55 opacity-100'
                                          : 'bg-gradient-to-t from-[#06140A]/75 via-[#06140A]/15 to-transparent opacity-90 sm:opacity-0 sm:group-hover:opacity-100'
                                      }`}
                                    >
                                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/95 text-[#06140A] text-[10px] font-semibold shadow-sm whitespace-nowrap">
                                        <Upload className="w-3 h-3 text-[#1B6E3A]" aria-hidden="true" />
                                        <span>
                                          {isDraggingCover
                                            ? 'Lepas di sini'
                                            : 'Drop / Ganti'}
                                        </span>
                                      </span>
                                    </div>
                                    {galleryDraft.thumbnailUrl && (
                                      <button
                                        type="button"
                                        aria-label="Hapus cover kustom"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          setGalleryDraft((prev) => ({
                                            ...prev,
                                            thumbnailUrl: '',
                                          }));
                                        }}
                                        className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-[#06140A]/75 hover:bg-red-600 text-white flex items-center justify-center transition-colors cursor-pointer"
                                      >
                                        <X className="w-3.5 h-3.5" aria-hidden="true" />
                                      </button>
                                    )}
                                  </>
                                ) : (
                                  <div className="flex flex-col items-center justify-center gap-1.5 px-3 text-center">
                                    <div className="w-9 h-9 rounded-full bg-[#EFF3EF] group-hover:bg-[#D8FF9E] flex items-center justify-center text-[#1B6E3A] transition-colors">
                                      <ImagePlus className="w-4 h-4" aria-hidden="true" />
                                    </div>
                                    <span className="text-[11px] font-semibold text-[#06140A]/80 leading-tight">
                                      {isDraggingCover
                                        ? 'Lepaskan gambar cover'
                                        : 'Drag & drop cover'}
                                    </span>
                                    <span className="text-[10px] text-[#0A200F]/50 leading-tight">
                                      atau klik pilih JPG/PNG/WEBP
                                    </span>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setGalleryFormOpen(false)}
                              className="px-4 py-2 rounded-full border border-[#0A2210]/15 bg-white text-xs font-semibold text-[#06140A] cursor-pointer"
                            >
                              Batal
                            </button>
                            <button
                              type="submit"
                              disabled={busyAction === 'save-gallery' || coverUploadBusy}
                              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#06140A] hover:bg-[#144D29] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                            >
                              {busyAction === 'save-gallery' && (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              )}
                              <span>Simpan Galeri</span>
                            </button>
                          </div>
                        </form>
                      )}

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {galleryVideos.map((item) => {
                          const thumb = getGalleryThumbnailCandidates(item)[0];
                          const isConfirming = confirmDeleteId === item.id;
                          return (
                            <div
                              key={item.id}
                              className="rounded-[18px] border border-[#0A2210]/10 bg-white p-3.5 flex gap-3.5 items-start"
                            >
                              <div className="w-16 aspect-[9/16] rounded-xl overflow-hidden bg-[#EFF3EF] shrink-0 border border-[#0A2210]/8">
                                {thumb ? (
                                  <img
                                    src={thumb}
                                    alt={item.title}
                                    referrerPolicy="no-referrer"
                                    className="w-full h-full object-cover"
                                  />
                                ) : null}
                              </div>

                              <div className="min-w-0 flex-1">
                                <div className="text-[11px] font-semibold text-[#1B6E3A] truncate">
                                  #{item.sortOrder} · {item.category}{' '}
                                  {item.packageTag ? `· ${item.packageTag}` : ''}
                                </div>
                                <h4 className="font-sans text-xs sm:text-sm font-bold text-[#06140A] mt-0.5 line-clamp-2">
                                  {item.title}
                                </h4>
                                <p className="font-sans text-[11px] text-[#0A200F]/60 mt-1 line-clamp-2">
                                  {item.caption}
                                </p>

                                <div className="mt-2.5 flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => openEditGallery(item)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-[#0A2210]/15 bg-[#F5F8F5] hover:bg-[#D8FF9E] text-[11px] font-semibold text-[#06140A] cursor-pointer"
                                  >
                                    <Pencil className="w-3 h-3" />
                                    <span>Edit</span>
                                  </button>

                                  {isConfirming ? (
                                    <div className="inline-flex items-center gap-1">
                                      <button
                                        type="button"
                                        disabled={
                                          busyAction === `del-gallery-${item.id}`
                                        }
                                        onClick={() =>
                                          void handleDeleteGallery(item.id)
                                        }
                                        className="px-2.5 py-1 rounded-full bg-red-600 text-white text-[11px] font-semibold cursor-pointer"
                                      >
                                        Ya, Hapus
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setConfirmDeleteId(null)}
                                        className="px-2 py-1 rounded-full border border-[#0A2210]/15 text-[11px] cursor-pointer"
                                      >
                                        Batal
                                      </button>
                                    </div>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteId(item.id)}
                                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-[#0A2210]/12 text-[11px] font-medium text-[#0A200F]/60 hover:text-red-700 hover:border-red-200 cursor-pointer"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                      <span>Hapus</span>
                                    </button>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* TAB 4: TESTIMONI */}
                  {activeTab === 'testimonials' && (
                    <div className="space-y-5">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <p className="text-xs sm:text-sm text-[#0A200F]/65">
                          Testimoni tampil di layar chat WhatsApp iPhone dan
                          tumpukan kartu bagian Testimoni Dailycious.
                        </p>
                        <button
                          type="button"
                          onClick={openCreateTestimonial}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#06140A] hover:bg-[#144D29] text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-auto"
                        >
                          <Plus className="w-3.5 h-3.5 text-[#D8FF9E]" />
                          <span>Input Testimoni Baru</span>
                        </button>
                      </div>

                      {testiFormOpen && (
                        <form
                          onSubmit={handleSaveTestimonialSubmit}
                          className="rounded-[18px] bg-[#EFF3EF]/85 border border-[#1B6E3A]/25 p-4 sm:p-5 space-y-3.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="font-sans text-sm font-bold text-[#06140A]">
                              {testiDraft.id
                                ? 'Edit Testimoni Pelanggan'
                                : 'Input Testimoni Baru'}
                            </h3>
                            <button
                              type="button"
                              onClick={() => setTestiFormOpen(false)}
                              className="text-xs font-medium text-[#0A200F]/60 hover:text-[#06140A] cursor-pointer"
                            >
                              Batal
                            </button>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                            <div className="sm:col-span-2">
                              <label className="block text-[11px] font-semibold text-[#06140A]/80 mb-1">
                                Nama Pelanggan
                              </label>
                              <input
                                type="text"
                                required
                                maxLength={80}
                                value={testiDraft.name}
                                onChange={(e) => {
                                  const nextName = e.target.value;
                                  setTestiDraft((prev) => ({
                                    ...prev,
                                    name: nextName,
                                    initials:
                                      prev.initials ||
                                      nextName
                                        .split(/\s+/)
                                        .filter(Boolean)
                                        .slice(0, 2)
                                        .map((p) => p[0]?.toUpperCase() ?? '')
                                        .join('')
                                        .slice(0, 4),
                                  }));
                                }}
                                placeholder="Misal: Nadia Putri"
                                className="w-full rounded-xl bg-white border border-[#0A2210]/15 px-3 py-2 text-xs sm:text-sm text-[#06140A]"
                              />
                            </div>

                            <div>
                              <label className="block text-[11px] font-semibold text-[#06140A]/80 mb-1">
                                Inisial (Maks 4)
                              </label>
                              <input
                                type="text"
                                required
                                maxLength={4}
                                value={testiDraft.initials}
                                onChange={(e) =>
                                  setTestiDraft((prev) => ({
                                    ...prev,
                                    initials: e.target.value.toUpperCase(),
                                  }))
                                }
                                placeholder="NP"
                                className="w-full rounded-xl bg-white border border-[#0A2210]/15 px-3 py-2 text-xs sm:text-sm text-[#06140A]"
                              />
                            </div>

                            <div>
                              <label className="block text-[11px] font-semibold text-[#06140A]/80 mb-1">
                                Area / Kampus
                              </label>
                              <input
                                type="text"
                                required
                                maxLength={80}
                                value={testiDraft.area}
                                onChange={(e) =>
                                  setTestiDraft((prev) => ({
                                    ...prev,
                                    area: e.target.value,
                                  }))
                                }
                                placeholder="Pogung · UGM"
                                className="w-full rounded-xl bg-white border border-[#0A2210]/15 px-3 py-2 text-xs sm:text-sm text-[#06140A]"
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                            <div className="col-span-2 sm:col-span-2">
                              <label className="block text-[11px] font-semibold text-[#06140A]/80 mb-1">
                                Paket yang Dipesan
                              </label>
                              <input
                                type="text"
                                required
                                maxLength={80}
                                value={testiDraft.packageName}
                                onChange={(e) =>
                                  setTestiDraft((prev) => ({
                                    ...prev,
                                    packageName: e.target.value,
                                  }))
                                }
                                placeholder="Paket Diet"
                                className="w-full rounded-xl bg-white border border-[#0A2210]/15 px-3 py-2 text-xs sm:text-sm text-[#06140A]"
                              />
                            </div>

                            <div>
                              <label className="block text-[11px] font-semibold text-[#06140A]/80 mb-1">
                                Badge Singkat
                              </label>
                              <input
                                type="text"
                                required
                                maxLength={30}
                                value={testiDraft.badgeText}
                                onChange={(e) =>
                                  setTestiDraft((prev) => ({
                                    ...prev,
                                    badgeText: e.target.value,
                                  }))
                                }
                                placeholder="REPEAT 2×"
                                className="w-full rounded-xl bg-white border border-[#0A2210]/15 px-3 py-2 text-xs sm:text-sm text-[#06140A]"
                              />
                            </div>

                            <div>
                              <label className="block text-[11px] font-semibold text-[#06140A]/80 mb-1">
                                Rating
                              </label>
                              <input
                                type="text"
                                required
                                maxLength={20}
                                value={testiDraft.rating}
                                onChange={(e) =>
                                  setTestiDraft((prev) => ({
                                    ...prev,
                                    rating: e.target.value,
                                  }))
                                }
                                placeholder="5.0 ★"
                                className="w-full rounded-xl bg-white border border-[#0A2210]/15 px-3 py-2 text-xs sm:text-sm text-[#06140A]"
                              />
                            </div>

                            <div>
                              <label className="block text-[11px] font-semibold text-[#06140A]/80 mb-1">
                                Urutan
                              </label>
                              <input
                                type="number"
                                min={0}
                                max={9999}
                                value={testiDraft.sortOrder}
                                onChange={(e) =>
                                  setTestiDraft((prev) => ({
                                    ...prev,
                                    sortOrder: Math.max(
                                      0,
                                      Number(e.target.value || 0)
                                    ),
                                  }))
                                }
                                className="w-full rounded-xl bg-white border border-[#0A2210]/15 px-3 py-2 text-xs sm:text-sm text-[#06140A] tabular-nums"
                              />
                            </div>
                          </div>

                          <div>
                            <label className="block text-[11px] font-semibold text-[#06140A]/80 mb-1">
                              Kutipan Ulasan Kartu Utama
                            </label>
                            <textarea
                              rows={2}
                              required
                              maxLength={600}
                              value={testiDraft.quote}
                              onChange={(e) =>
                                setTestiDraft((prev) => ({
                                  ...prev,
                                  quote: e.target.value,
                                }))
                              }
                              placeholder="Ringkasan ulasan pelanggan untuk kartu kaca..."
                              className="w-full rounded-xl bg-white border border-[#0A2210]/15 px-3 py-2 text-xs sm:text-sm text-[#06140A] resize-none"
                            />
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <div className="flex items-center justify-between mb-1">
                                <label className="text-[11px] font-semibold text-[#06140A]/80">
                                  Chat WhatsApp Pelanggan
                                </label>
                                <input
                                  type="text"
                                  maxLength={20}
                                  value={testiDraft.chatTime}
                                  onChange={(e) =>
                                    setTestiDraft((prev) => ({
                                      ...prev,
                                      chatTime: e.target.value,
                                    }))
                                  }
                                  aria-label="Jam chat pelanggan"
                                  className="w-16 rounded-md bg-white border border-[#0A2210]/15 px-1.5 py-0.5 text-[11px] text-center tabular-nums"
                                />
                              </div>
                              <textarea
                                rows={2}
                                required
                                maxLength={600}
                                value={testiDraft.waMessage}
                                onChange={(e) =>
                                  setTestiDraft((prev) => ({
                                    ...prev,
                                    waMessage: e.target.value,
                                  }))
                                }
                                placeholder="Isi pesan WA dari pelanggan..."
                                className="w-full rounded-xl bg-white border border-[#0A2210]/15 px-3 py-2 text-xs sm:text-sm text-[#06140A] resize-none"
                              />
                            </div>

                            <div>
                              <div className="flex items-center justify-between mb-1">
                                <label className="text-[11px] font-semibold text-[#06140A]/80">
                                  Balasan Minday
                                </label>
                                <input
                                  type="text"
                                  maxLength={20}
                                  value={testiDraft.replyTime}
                                  onChange={(e) =>
                                    setTestiDraft((prev) => ({
                                      ...prev,
                                      replyTime: e.target.value,
                                    }))
                                  }
                                  aria-label="Jam balasan Minday"
                                  className="w-16 rounded-md bg-white border border-[#0A2210]/15 px-1.5 py-0.5 text-[11px] text-center tabular-nums"
                                />
                              </div>
                              <textarea
                                rows={2}
                                required
                                maxLength={600}
                                value={testiDraft.mindayReply}
                                onChange={(e) =>
                                  setTestiDraft((prev) => ({
                                    ...prev,
                                    mindayReply: e.target.value,
                                  }))
                                }
                                placeholder="Balasan ramah Minday di WhatsApp..."
                                className="w-full rounded-xl bg-white border border-[#0A2210]/15 px-3 py-2 text-xs sm:text-sm text-[#06140A] resize-none"
                              />
                            </div>
                          </div>

                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setTestiFormOpen(false)}
                              className="px-4 py-2 rounded-full border border-[#0A2210]/15 bg-white text-xs font-semibold text-[#06140A] cursor-pointer"
                            >
                              Batal
                            </button>
                            <button
                              type="submit"
                              disabled={busyAction === 'save-testi'}
                              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#06140A] hover:bg-[#144D29] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                            >
                              {busyAction === 'save-testi' && (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              )}
                              <span>Simpan Testimoni</span>
                            </button>
                          </div>
                        </form>
                      )}

                      <div className="space-y-2.5">
                        {testimonials.map((item) => {
                          const isConfirming = confirmDeleteId === item.id;
                          return (
                            <div
                              key={item.id}
                              className="rounded-[18px] border border-[#0A2210]/10 bg-white p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
                            >
                              <div className="min-w-0 flex-1 space-y-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-sans text-sm font-bold text-[#06140A]">
                                    {item.name}
                                  </span>
                                  <span className="text-[11px] font-medium text-[#1B6E3A]">
                                    {item.packageName}
                                  </span>
                                  <span className="text-[11px] text-[#0A200F]/50 tabular-nums">
                                    {item.area} · {item.rating} · {item.badgeText}
                                  </span>
                                </div>
                                <p className="font-sans text-xs text-[#0A200F]/75 leading-relaxed">
                                  “{item.quote}”
                                </p>
                                <p className="font-sans text-[11px] text-[#0A200F]/50">
                                  Chat ({item.chatTime}): {item.waMessage}
                                </p>
                              </div>

                              <div className="flex items-center gap-2 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => openEditTestimonial(item)}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-[#0A2210]/15 bg-[#F5F8F5] hover:bg-[#D8FF9E] text-xs font-semibold text-[#06140A] cursor-pointer"
                                >
                                  <Pencil className="w-3 h-3" />
                                  <span>Edit</span>
                                </button>

                                {isConfirming ? (
                                  <div className="inline-flex items-center gap-1">
                                    <button
                                      type="button"
                                      disabled={
                                        busyAction === `del-testi-${item.id}`
                                      }
                                      onClick={() =>
                                        void handleDeleteTestimonial(item.id)
                                      }
                                      className="px-2.5 py-1.5 rounded-full bg-red-600 text-white text-xs font-semibold cursor-pointer"
                                    >
                                      Ya, Hapus
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteId(null)}
                                      className="px-2 py-1.5 rounded-full border border-[#0A2210]/15 text-xs cursor-pointer"
                                    >
                                      Batal
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(item.id)}
                                    aria-label={`Hapus testimoni ${item.name}`}
                                    className="p-1.5 rounded-full border border-[#0A2210]/12 text-[#0A200F]/55 hover:text-red-700 hover:border-red-200 cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* TAB 5: PETA AREA TERCOVER */}
                  {activeTab === 'coverage' && (
                    <div className="space-y-5">
                      <div className="rounded-[20px] bg-[#EFF6F0] border border-[#1B6E3A]/20 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="space-y-1.5">
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#1B6E3A]">
                            <MapIcon className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>
                              {coverageSyncedLive
                                ? 'Aktif · Tersinkron di Firestore'
                                : 'Menggunakan Batas Default (86 Titik)'}
                            </span>
                          </span>
                          <h4 className="font-sans text-base sm:text-lg font-bold text-[#06140A]">
                            Garis Batas Area Tercover Yogyakarta
                          </h4>
                          <p className="text-xs sm:text-[13px] text-[#0A200F]/70 max-w-xl leading-relaxed">
                            Saat ini garis batas merah memiliki{' '}
                            <strong className="font-semibold text-[#06140A] tabular-nums">
                              {coveragePolygon.length} titik koordinat
                            </strong>
                            . Perubahan garis batas langsung memperbarui peta
                            area dan kalkulator cek lokasi pelanggan di seluruh
                            situs.
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => setMapEditorOpen(true)}
                            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#1B6E3A] hover:bg-[#144D29] text-white text-xs font-semibold shadow-sm transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Buka Editor Peta Batas</span>
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="rounded-[18px] bg-[#F8FAF8] border border-[#0A2210]/10 p-4">
                          <p className="text-xs font-bold text-[#06140A]">
                            1. Geser &amp; Tambah Lekukan
                          </p>
                          <p className="text-[11px] sm:text-xs text-[#0A200F]/65 mt-1 leading-relaxed">
                            Tarik titik putih untuk menggeser batas, atau tarik
                            titik semi-transparan di tengah garis untuk menambah
                            lekukan baru.
                          </p>
                        </div>
                        <div className="rounded-[18px] bg-[#F8FAF8] border border-[#0A2210]/10 p-4">
                          <p className="text-xs font-bold text-[#06140A]">
                            2. Tambah &amp; Hapus Titik
                          </p>
                          <p className="text-[11px] sm:text-xs text-[#0A200F]/65 mt-1 leading-relaxed">
                            Gunakan mode <strong>+ Tambah Titik</strong> atau{' '}
                            <strong>Hapus Titik</strong> di bagian atas peta
                            (atau klik kanan titik di desktop).
                          </p>
                        </div>
                        <div className="rounded-[18px] bg-[#F8FAF8] border border-[#0A2210]/10 p-4 flex flex-col justify-between gap-3">
                          <div>
                            <p className="text-xs font-bold text-[#06140A]">
                              3. Pulihkan Batas Default
                            </p>
                            <p className="text-[11px] sm:text-xs text-[#0A200F]/65 mt-1 leading-relaxed">
                              Kembalikan garis batas area ke 86 titik standar
                              Yogyakarta kapan saja.
                            </p>
                          </div>
                          <button
                            type="button"
                            disabled={busyAction === 'reset-coverage'}
                            onClick={async () => {
                              setBusyAction('reset-coverage');
                              setStatusNotice(null);
                              try {
                                const saved = await saveCoverageArea(
                                  DEFAULT_COVERAGE_POLYGON
                                );
                                setStatusNotice({
                                  type: 'success',
                                  text: `Garis batas dikembalikan ke ${saved.length} titik default dan tersimpan di Firestore.`,
                                });
                              } catch (err) {
                                setStatusNotice({
                                  type: 'error',
                                  text: extractFriendlyFirestoreError(err),
                                });
                              } finally {
                                setBusyAction(null);
                              }
                            }}
                            className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-full border border-[#0A2210]/15 bg-white hover:bg-[#D8FF9E] text-[11px] font-semibold text-[#06140A] transition-colors cursor-pointer disabled:opacity-50 self-start"
                          >
                            {busyAction === 'reset-coverage' ? (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            ) : (
                              <RotateCcw className="w-3 h-3" aria-hidden="true" />
                            )}
                            <span>Reset ke 86 Titik Default</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* TAB 6: AKSES ADMIN */}
                  {activeTab === 'admins' && (
                    <div className="space-y-5">
                      <div className="rounded-[18px] bg-[#EFF6F0] border border-[#1B6E3A]/20 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                          <span className="text-[11px] font-semibold text-[#1B6E3A]">
                            Admin Utama (Pemilik)
                          </span>
                          <p className="font-sans text-sm font-bold text-[#06140A]">
                            {BOOTSTRAP_ADMIN_EMAIL}
                          </p>
                          <p className="text-xs text-[#0A200F]/60 mt-0.5">
                            Tambahkan akun Google anggota tim lain di bawah jika
                            diperlukan akses edit katalog.
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={handleSeedAllDefaults}
                          disabled={busyAction === 'seed'}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white hover:bg-[#D8FF9E] border border-[#0A2210]/15 text-xs font-semibold text-[#06140A] cursor-pointer whitespace-nowrap shrink-0"
                        >
                          {busyAction === 'seed' ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <RefreshCw className="w-3.5 h-3.5" />
                          )}
                          <span>Sinkronkan Semua Data Default</span>
                        </button>
                      </div>

                      <form
                        onSubmit={handleAddAdminSubmit}
                        className="rounded-[18px] bg-[#EFF3EF]/75 border border-[#0A2210]/10 p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
                      >
                        <div className="sm:col-span-4">
                          <label className="block text-[11px] font-semibold text-[#06140A]/80 mb-1">
                            UID Akun Google
                          </label>
                          <input
                            type="text"
                            required
                            value={newAdminUid}
                            onChange={(e) => setNewAdminUid(e.target.value)}
                            placeholder="UID dari halaman login admin"
                            className="w-full rounded-xl bg-white border border-[#0A2210]/15 px-3 py-2 text-xs text-[#06140A]"
                          />
                        </div>
                        <div className="sm:col-span-4">
                          <label className="block text-[11px] font-semibold text-[#06140A]/80 mb-1">
                            Email Google
                          </label>
                          <input
                            type="email"
                            required
                            value={newAdminEmail}
                            onChange={(e) => setNewAdminEmail(e.target.value)}
                            placeholder="staf@gmail.com"
                            className="w-full rounded-xl bg-white border border-[#0A2210]/15 px-3 py-2 text-xs text-[#06140A]"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="block text-[11px] font-semibold text-[#06140A]/80 mb-1">
                            Nama (Opsional)
                          </label>
                          <input
                            type="text"
                            maxLength={120}
                            value={newAdminName}
                            onChange={(e) => setNewAdminName(e.target.value)}
                            placeholder="Minday 2"
                            className="w-full rounded-xl bg-white border border-[#0A2210]/15 px-3 py-2 text-xs text-[#06140A]"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <button
                            type="submit"
                            disabled={busyAction === 'add-admin'}
                            className="w-full px-3.5 py-2 rounded-xl bg-[#06140A] hover:bg-[#144D29] text-white text-xs font-semibold cursor-pointer"
                          >
                            Tambah Admin
                          </button>
                        </div>
                      </form>

                      <div className="rounded-[18px] border border-[#0A2210]/10 bg-white divide-y divide-[#0A2210]/10 overflow-hidden">
                        {adminLoadBusy ? (
                          <div className="p-6 text-center text-xs text-[#0A200F]/55">
                            Memuat daftar admin tambahan...
                          </div>
                        ) : adminRecords.length === 0 ? (
                          <div className="p-6 text-center text-xs text-[#0A200F]/55">
                            Belum ada admin tambahan terdaftar.
                          </div>
                        ) : (
                          adminRecords.map((rec) => (
                            <div
                              key={rec.uid}
                              className="p-4 flex items-center justify-between gap-3"
                            >
                              <div className="min-w-0">
                                <p className="text-xs sm:text-sm font-bold text-[#06140A] truncate">
                                  {rec.displayName || rec.email}
                                </p>
                                <p className="text-[11px] text-[#0A200F]/60 truncate">
                                  {rec.email} · UID: {rec.uid}
                                </p>
                              </div>
                              {rec.uid !== user.uid && (
                                <button
                                  type="button"
                                  disabled={busyAction === `del-admin-${rec.uid}`}
                                  onClick={() => void handleRevokeAdmin(rec.uid)}
                                  className="px-3 py-1.5 rounded-full border border-red-200 text-red-700 hover:bg-red-50 text-xs font-semibold cursor-pointer shrink-0"
                                >
                                  Cabut Akses
                                </button>
                              )}
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </>
            </motion.div>
          )}

          <CoverageMapModal
            open={mapEditorOpen}
            onClose={() => setMapEditorOpen(false)}
            polygonPoints={coveragePolygon}
            syncedLive={coverageSyncedLive}
            hasMapsApiKey={hasMapsApiKey}
            initialLocation={null}
            onConfirmLocation={() => setMapEditorOpen(false)}
            defaultEditMode={true}
            onSavedBoundary={(savedPoints) => {
              setStatusNotice({
                type: 'success',
                text: `Garis batas area (${savedPoints.length} titik) berhasil disimpan ke Firestore.`,
              });
            }}
          />
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}

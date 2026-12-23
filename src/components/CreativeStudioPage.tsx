import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Compass,
  Copy,
  Loader2,
  LogOut,
  Plus,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useCateringData } from '../context/CateringDataContext';
import {
  BrandGuidelineRecord,
  CREATIVE_CHANNELS,
  CREATIVE_STATUS_FLOW,
  CreativeAssetRecord,
  CreativeChannel,
  CreativeContentItem,
  CreativeContentStatus,
  DEFAULT_BRAND_GUIDELINE,
  STATUS_META_MAP,
  STUDIO_DIVISIONS,
  StudioMemberRecord,
  createStarterContentTemplates,
  getTodayIsoDate,
} from '../data/creativeStudioData';
import {
  MenuPackageId,
  WEEKLY_MENU_DAYS,
  WEEKLY_MENU_PACKAGES,
  WeeklyMenuItem,
} from '../data/weeklyMenuData';
import { extractFriendlyFirestoreError } from '../firebase';
import {
  checkStudioMemberRecord,
  deleteCreativeAsset,
  deleteCreativeContent,
  deleteStudioMember,
  fetchBrandGuideline,
  fetchCreativeAssets,
  fetchCreativeContents,
  fetchStudioMembers,
  saveBrandGuideline,
  saveCreativeAsset,
  saveCreativeContent,
  saveStudioMember,
  seedStarterCreativeContents,
} from '../services/creativeStudioFirestore';
import {
  formatMenuDescriptionWithoutFridaySnack,
  isFridayLunchSlot,
} from '../utils/menuPelengkap';
import {
  StudioAssetsPanel,
  StudioBrandKitPanel,
  StudioTeamPanel,
} from './studio/StudioBrandAndAssets';
import StudioBriefsPanel from './studio/StudioBriefsPanel';
import StudioContentDrawer, {
  ContentDraft,
} from './studio/StudioContentDrawer';
import StudioQuickDock from './studio/StudioQuickDock';

interface CreativeStudioPageProps {
  onExitStudio: () => void;
}

type StudioNavId =
  | 'pipeline'
  | 'briefs'
  | 'calendar'
  | 'menus'
  | 'brand'
  | 'assets'
  | 'team';

const MONTH_NAMES = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

const WEEKDAY_SHORT = ['SEN', 'SEL', 'RAB', 'KAM', 'JUM', 'SAB', 'MIN'];

function StudioMark({ isDark }: { isDark: boolean }) {
  return (
    <span
      className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 transition-colors ${
        isDark
          ? 'bg-[#D8FF9E] text-[#07140B]'
          : 'bg-[#0B2214] text-[#E6F7D8]'
      }`}
      aria-hidden="true"
    >
      <Compass className="w-3 h-3 stroke-[2]" />
    </span>
  );
}

function formatShortDate(iso: string): string {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return 'Belum dijadwalkan';
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${MONTH_NAMES[(m || 1) - 1]?.slice(0, 3) ?? ''} ${y}`;
}

function getChannelBadge(channel: CreativeChannel): {
  code: string;
  lightCls: string;
  darkCls: string;
} {
  switch (channel) {
    case 'Instagram Feed':
      return {
        code: 'IG',
        lightCls: 'bg-[#E3F1E5] text-[#174D2B]',
        darkCls: 'bg-[#1D4029] text-[#B8F29B]',
      };
    case 'Instagram Reels':
      return {
        code: 'IR',
        lightCls: 'bg-[#E7F4DB] text-[#28541A]',
        darkCls: 'bg-[#253F1C] text-[#D8FF9E]',
      };
    case 'Instagram Story':
      return {
        code: 'IS',
        lightCls: 'bg-[#E5ECEF] text-[#224A56]',
        darkCls: 'bg-[#1C3840] text-[#9EE4F5]',
      };
    case 'TikTok':
      return {
        code: 'TT',
        lightCls: 'bg-[#E9E7F2] text-[#352C5A]',
        darkCls: 'bg-[#2B2642] text-[#CFC7F7]',
      };
    case 'WhatsApp Broadcast':
      return {
        code: 'WA',
        lightCls: 'bg-[#DDF3E4] text-[#0E572C]',
        darkCls: 'bg-[#143D25] text-[#8EF0B1]',
      };
    case 'Website & Ads':
    default:
      return {
        code: 'WB',
        lightCls: 'bg-[#F0ECE0] text-[#5B4920]',
        darkCls: 'bg-[#3A321C] text-[#F5DC9C]',
      };
  }
}

function getStatusDotCls(status: CreativeContentStatus, isDark: boolean): string {
  switch (status) {
    case 'ready':
      return isDark ? 'bg-[#D8FF9E]' : 'bg-[#2F9E54]';
    case 'posted':
      return isDark ? 'bg-[#7EE89D]' : 'bg-[#0F2A1A]';
    case 'review':
      return 'bg-amber-500';
    case 'design':
      return 'bg-sky-500';
    case 'copy':
      return 'bg-emerald-500';
    case 'brief':
      return 'bg-teal-500';
    case 'idea':
    default:
      return isDark ? 'bg-[#EDF5EE]/45' : 'bg-[#7B9283]';
  }
}

export default function CreativeStudioPage({
  onExitStudio,
}: CreativeStudioPageProps) {
  const isDark = false;
  const {
    menus,
    authReady,
    user,
    isAdmin,
    adminCheckLoading,
    authError,
    signInWithGoogle,
    signOutAdmin,
  } = useCateringData();

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const workspaceRef = useRef<HTMLElement | null>(null);

  const [memberChecking, setMemberChecking] = useState(false);
  const [memberRecord, setMemberRecord] = useState<StudioMemberRecord | null>(
    null
  );
  const [activeNav, setActiveNav] = useState<StudioNavId>('pipeline');

  // Studio Firestore state
  const [dataLoading, setDataLoading] = useState(false);
  const [contents, setContents] = useState<CreativeContentItem[]>([]);
  const [brandGuideline, setBrandGuideline] = useState<BrandGuidelineRecord>(
    DEFAULT_BRAND_GUIDELINE
  );
  const [assets, setAssets] = useState<CreativeAssetRecord[]>([]);
  const [members, setMembers] = useState<StudioMemberRecord[]>([]);
  const [notice, setNotice] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [copiedIdentity, setCopiedIdentity] = useState(false);

  // Pipeline filters & view
  const [pipelineView, setPipelineView] = useState<'board' | 'table'>('board');
  const [searchQuery, setSearchQuery] = useState('');
  const [divisionFilter, setDivisionFilter] = useState<string>('Semua');
  const [channelFilter, setChannelFilter] = useState<string>('Semua');

  // Menu reference filter
  const [menuPkgTab, setMenuPkgTab] = useState<MenuPackageId>('reguler');

  // Calendar cursor
  const [calendarCursor, setCalendarCursor] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });

  // Content Drawer state
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerDraft, setDrawerDraft] = useState<ContentDraft | null>(null);
  const [drawerIsNew, setDrawerIsNew] = useState(true);

  const hasStudioAccess = Boolean(
    user && user.emailVerified && (isAdmin || memberRecord)
  );
  const actorName =
    memberRecord?.displayName ||
    user?.displayName ||
    user?.email?.split('@')[0] ||
    'Tim Kreatif';
  const actorDivision = isAdmin
    ? 'Admin'
    : memberRecord?.division || 'Tim Kreatif';

  const scrollToWorkspace = useCallback(() => {
    workspaceRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const selectChapter = useCallback(
    (id: StudioNavId, shouldScroll = true) => {
      setActiveNav(id);
      if (shouldScroll) {
        window.setTimeout(() => {
          workspaceRef.current?.scrollIntoView({
            behavior: 'smooth',
            block: 'start',
          });
        }, 20);
      }
    },
    []
  );

  // Keyboard shortcut: Cmd/Ctrl + K jumps straight to search in Pipeline
  useEffect(() => {
    if (!hasStudioAccess) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setActiveNav('pipeline');
        workspaceRef.current?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        });
        window.setTimeout(() => {
          searchInputRef.current?.focus();
        }, 120);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [hasStudioAccess]);

  // Verify studio membership for non-admin signed-in verified users
  useEffect(() => {
    let active = true;
    if (!authReady || !user || !user.emailVerified || isAdmin) {
      setMemberRecord(null);
      setMemberChecking(false);
      return;
    }

    setMemberChecking(true);
    void (async () => {
      try {
        const rec = await checkStudioMemberRecord(user.uid);
        if (active) setMemberRecord(rec);
      } catch {
        if (active) setMemberRecord(null);
      } finally {
        if (active) setMemberChecking(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [authReady, user, isAdmin]);

  const loadStudioData = useCallback(async () => {
    if (!hasStudioAccess) return;
    setDataLoading(true);
    try {
      const [nextContents, nextBrand, nextAssets, nextMembers] =
        await Promise.all([
          fetchCreativeContents(),
          fetchBrandGuideline(),
          fetchCreativeAssets(),
          isAdmin ? fetchStudioMembers() : Promise.resolve([]),
        ]);
      setContents(nextContents);
      setBrandGuideline(nextBrand);
      setAssets(nextAssets);
      if (isAdmin) setMembers(nextMembers);
    } catch (err) {
      setNotice({ type: 'error', text: extractFriendlyFirestoreError(err) });
    } finally {
      setDataLoading(false);
    }
  }, [hasStudioAccess, isAdmin]);

  useEffect(() => {
    if (hasStudioAccess) {
      void loadStudioData();
    }
  }, [hasStudioAccess, loadStudioData]);

  const showToast = (type: 'success' | 'error', text: string) => {
    setNotice({ type, text });
    if (type === 'success') {
      window.setTimeout(() => {
        setNotice((prev) => (prev?.text === text ? null : prev));
      }, 3200);
    }
  };

  // Filtered pipeline items
  const filteredContents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return contents.filter((item) => {
      if (divisionFilter !== 'Semua' && item.divisionOwner !== divisionFilter) {
        return false;
      }
      if (channelFilter !== 'Semua' && item.channel !== channelFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.pillar.toLowerCase().includes(q) ||
        item.hook.toLowerCase().includes(q) ||
        item.caption.toLowerCase().includes(q) ||
        item.assigneeName.toLowerCase().includes(q) ||
        item.menuRefLabel.toLowerCase().includes(q)
      );
    });
  }, [contents, searchQuery, divisionFilter, channelFilter]);

  const stats = useMemo(() => {
    const inProgress = contents.filter(
      (c) =>
        c.status === 'brief' ||
        c.status === 'copy' ||
        c.status === 'design' ||
        c.status === 'review'
    ).length;
    const ready = contents.filter((c) => c.status === 'ready').length;
    const posted = contents.filter((c) => c.status === 'posted').length;
    return {
      total: contents.length,
      inProgress,
      ready,
      posted,
      assets: assets.length,
    };
  }, [contents, assets]);

  // Content creators
  const openNewContentDrawer = (prefill?: Partial<ContentDraft>) => {
    if (!user) return;
    setDrawerDraft({
      id: '',
      title: prefill?.title ?? '',
      pillar: prefill?.pillar ?? 'Menu Mingguan',
      channel: prefill?.channel ?? 'Instagram Feed',
      format: prefill?.format ?? '4:5 Carousel',
      status: prefill?.status ?? 'idea',
      publishDate: prefill?.publishDate ?? getTodayIsoDate(),
      divisionOwner: prefill?.divisionOwner ?? 'Branding & Marketing',
      assigneeName: prefill?.assigneeName ?? '',
      menuRefId: prefill?.menuRefId ?? '',
      menuRefLabel: prefill?.menuRefLabel ?? '',
      brief: prefill?.brief ?? '',
      hook: prefill?.hook ?? '',
      caption: prefill?.caption ?? '',
      cta: prefill?.cta ?? '',
      hashtags:
        prefill?.hashtags ??
        '#DailyCateringJogja #CateringJogja #KateringHarianJogja',
      designBrief: prefill?.designBrief ?? '',
      referenceAssetUrl: prefill?.referenceAssetUrl ?? '',
      assetUrl: prefill?.assetUrl ?? '',
      notes: prefill?.notes ?? '',
      createdByUid: user.uid,
      createdByName: actorName,
      updatedByUid: user.uid,
      updatedByName: actorName,
    });
    setDrawerIsNew(true);
    setDrawerOpen(true);
  };

  const openEditContentDrawer = (item: CreativeContentItem) => {
    setDrawerDraft({
      id: item.id,
      title: item.title,
      pillar: item.pillar,
      channel: item.channel,
      format: item.format,
      status: item.status,
      publishDate: item.publishDate,
      divisionOwner: item.divisionOwner,
      assigneeName: item.assigneeName,
      menuRefId: item.menuRefId,
      menuRefLabel: item.menuRefLabel,
      brief: item.brief,
      hook: item.hook,
      caption: item.caption,
      cta: item.cta,
      hashtags: item.hashtags,
      designBrief: item.designBrief,
      referenceAssetUrl: item.referenceAssetUrl ?? '',
      assetUrl: item.assetUrl,
      notes: item.notes,
      createdByUid: item.createdByUid,
      createdByName: item.createdByName,
      updatedByUid: item.updatedByUid,
      updatedByName: item.updatedByName,
    });
    setDrawerIsNew(false);
    setDrawerOpen(true);
  };

  const openContentFromMenu = (menu: WeeklyMenuItem) => {
    const pkgName =
      WEEKLY_MENU_PACKAGES.find((p) => p.id === menu.packageId)?.name ??
      menu.packageId;
    const isFriLunch = isFridayLunchSlot(menu.day, menu.session);
    const descBase = isFriLunch
      ? formatMenuDescriptionWithoutFridaySnack(menu)
      : menu.description;
    const freeSnackLine = isFriLunch ? '\n\nFREE SNACK' : '';
    openNewContentDrawer({
      title: `${menu.name} (${pkgName} · ${menu.day} ${menu.session})`,
      pillar: 'Menu Mingguan',
      channel: 'Instagram Story',
      format: '9:16 Story / Reels',
      status: 'brief',
      divisionOwner: 'Content Writer',
      menuRefId: menu.id,
      menuRefLabel: `${pkgName} · ${menu.day} ${menu.session}`,
      brief: `Promosikan menu ${menu.name} untuk sesi ${menu.session} hari ${menu.day} (${pkgName}).${isFriLunch ? ' Tekankan bonus tetap FREE SNACK khusus Jumat siang di urutan paling akhir.' : ''}`,
      hook: isFriLunch
        ? `Jumat siang makin lengkap! ${menu.name} + FREE SNACK.`
        : `Menu ${menu.day} ${menu.session}: ${menu.name}!`,
      caption: `${menu.name}\n${descBase}${menu.note ? `\n${menu.note}` : ''}${freeSnackLine}`,
      cta: 'Pesan sekarang lewat form order atau chat Minday!',
      designBrief: `Tampilkan foto asli ${menu.name} dengan label "${menu.day} · ${menu.session}".`,
    });
  };

  const handleSaveContent = async (next: ContentDraft) => {
    if (!user) return;
    setBusyAction('save-content');
    try {
      const saved = await saveCreativeContent(next, {
        uid: user.uid,
        displayName: actorName,
      });
      setContents((prev) => {
        const exists = prev.some((c) => c.id === saved.id);
        return exists
          ? prev.map((c) => (c.id === saved.id ? saved : c))
          : [saved, ...prev];
      });
      setDrawerOpen(false);
      showToast(
        'success',
        drawerIsNew
          ? `Konten "${saved.title}" berhasil dibuat.`
          : `Perubahan "${saved.title}" tersimpan.`
      );
    } catch (err) {
      showToast('error', extractFriendlyFirestoreError(err));
    } finally {
      setBusyAction(null);
    }
  };

  const handleQuickStatusChange = async (
    item: CreativeContentItem,
    nextStatus: CreativeContentStatus
  ) => {
    if (!user || item.status === nextStatus) return;
    setBusyAction(`status-${item.id}`);
    try {
      const saved = await saveCreativeContent(
        {
          ...item,
          status: nextStatus,
        },
        { uid: user.uid, displayName: actorName }
      );
      setContents((prev) => prev.map((c) => (c.id === saved.id ? saved : c)));
    } catch (err) {
      showToast('error', extractFriendlyFirestoreError(err));
    } finally {
      setBusyAction(null);
    }
  };

  const handleDeleteContent = async (contentId: string) => {
    setBusyAction('delete-content');
    try {
      await deleteCreativeContent(contentId);
      setContents((prev) => prev.filter((c) => c.id !== contentId));
      setDrawerOpen(false);
      showToast('success', 'Konten berhasil dihapus.');
    } catch (err) {
      showToast('error', extractFriendlyFirestoreError(err));
    } finally {
      setBusyAction(null);
    }
  };

  const handleSeedStarters = async () => {
    if (!user) return;
    setBusyAction('seed-starters');
    try {
      const starters = createStarterContentTemplates(user.uid, actorName);
      await seedStarterCreativeContents(starters, {
        uid: user.uid,
        displayName: actorName,
      });
      await loadStudioData();
      showToast('success', '3 contoh konten awal berhasil ditambahkan.');
    } catch (err) {
      showToast('error', extractFriendlyFirestoreError(err));
    } finally {
      setBusyAction(null);
    }
  };

  const handleSaveBrand = async (
    next: Omit<
      BrandGuidelineRecord,
      'updatedByUid' | 'updatedByName' | 'updatedAtMs'
    >
  ) => {
    if (!user) return;
    setBusyAction('save-brand');
    try {
      const saved = await saveBrandGuideline(next, {
        uid: user.uid,
        displayName: actorName,
      });
      setBrandGuideline(saved);
      showToast('success', 'Brand Kit berhasil diperbarui.');
    } catch (err) {
      showToast('error', extractFriendlyFirestoreError(err));
    } finally {
      setBusyAction(null);
    }
  };

  const handleSaveAsset = async (
    next: Omit<CreativeAssetRecord, 'createdAtMs' | 'updatedAtMs'>
  ) => {
    if (!user) return;
    setBusyAction('save-asset');
    try {
      const saved = await saveCreativeAsset(next, {
        uid: user.uid,
        displayName: actorName,
      });
      setAssets((prev) => {
        const exists = prev.some((a) => a.id === saved.id);
        return exists
          ? prev.map((a) => (a.id === saved.id ? saved : a))
          : [saved, ...prev];
      });
      showToast('success', `Aset "${saved.title}" berhasil disimpan.`);
    } catch (err) {
      showToast('error', extractFriendlyFirestoreError(err));
    } finally {
      setBusyAction(null);
    }
  };

  const handleDeleteAsset = async (assetId: string) => {
    try {
      await deleteCreativeAsset(assetId);
      setAssets((prev) => prev.filter((a) => a.id !== assetId));
      showToast('success', 'Aset berhasil dihapus.');
    } catch (err) {
      showToast('error', extractFriendlyFirestoreError(err));
    }
  };

  const handleSaveMember = async (member: StudioMemberRecord) => {
    setBusyAction('save-member');
    try {
      const saved = await saveStudioMember(member);
      setMembers((prev) => {
        const exists = prev.some((m) => m.uid === saved.uid);
        return (
          exists
            ? prev.map((m) => (m.uid === saved.uid ? saved : m))
            : [...prev, saved]
        ).sort((a, b) => a.displayName.localeCompare(b.displayName));
      });
      showToast('success', `Akses untuk ${saved.displayName} berhasil disimpan.`);
    } catch (err) {
      showToast('error', extractFriendlyFirestoreError(err));
    } finally {
      setBusyAction(null);
    }
  };

  const handleRemoveMember = async (uid: string) => {
    try {
      await deleteStudioMember(uid);
      setMembers((prev) => prev.filter((m) => m.uid !== uid));
      showToast('success', 'Akses anggota telah dicabut.');
    } catch (err) {
      showToast('error', extractFriendlyFirestoreError(err));
    }
  };

  // Calendar calculation (Monday-first grid)
  const calendarDays = useMemo(() => {
    const { year, month } = calendarCursor;
    const firstDay = new Date(year, month, 1);
    const startWeekday = (firstDay.getDay() + 6) % 7;
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const cells: { iso: string; dayNum: number; inMonth: boolean }[] = [];
    for (let i = startWeekday - 1; i >= 0; i--) {
      const d = new Date(year, month, -i);
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      cells.push({ iso, dayNum: d.getDate(), inMonth: false });
    }
    for (let day = 1; day <= daysInMonth; day++) {
      const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      cells.push({ iso, dayNum: day, inMonth: true });
    }
    while (cells.length % 7 !== 0) {
      const extra = cells.length - (startWeekday + daysInMonth) + 1;
      const d = new Date(year, month + 1, extra);
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      cells.push({ iso, dayNum: d.getDate(), inMonth: false });
    }
    return cells;
  }, [calendarCursor]);

  const contentsByDate = useMemo(() => {
    const map = new Map<string, CreativeContentItem[]>();
    for (const item of contents) {
      if (!item.publishDate) continue;
      const list = map.get(item.publishDate) ?? [];
      list.push(item);
      map.set(item.publishDate, list);
    }
    return map;
  }, [contents]);

  const menuRefSchedule = useMemo(() => {
    return WEEKLY_MENU_DAYS.map((day) => ({
      day,
      lunch: menus.find(
        (m) => m.packageId === menuPkgTab && m.day === day && m.session === 'Lunch'
      ),
      dinner: menus.find(
        (m) => m.packageId === menuPkgTab && m.day === day && m.session === 'Dinner'
      ),
    }));
  }, [menus, menuPkgTab]);

  // Shared quiet agency palette tokens (same Daily Catering Jogja botanical palette)
  const pageBg = isDark
    ? 'bg-[#07110A] text-[#EDF5EE]'
    : 'bg-white text-[#08190E]';
  const mutedCls = isDark ? 'text-[#EDF5EE]/58' : 'text-[#253B2E]/62';
  const faintCls = isDark ? 'text-[#EDF5EE]/40' : 'text-[#253B2E]/42';
  const dividerCls = isDark ? 'border-[#D8FF9E]/12' : 'border-[#081C0F]/10';
  const accentTextCls = isDark ? 'text-[#D8FF9E]' : 'text-[#1B6E3A]';
  const primaryBtnCls = isDark
    ? 'bg-[#D8FF9E] hover:bg-[#C9F983] text-[#07140B]'
    : 'bg-[#0A2212] hover:bg-[#1B6E3A] text-white';
  const underlineSelectCls = isDark
    ? 'bg-transparent border-b border-[#D8FF9E]/20 py-2 pr-6 text-xs font-medium text-[#EDF5EE] focus:outline-none focus:border-[#D8FF9E] cursor-pointer'
    : 'bg-transparent border-b border-[#0A2210]/16 py-2 pr-6 text-xs font-medium text-[#08190E] focus:outline-none focus:border-[#1B6E3A] cursor-pointer';

  const chapters: { id: StudioNavId; index: string; label: string }[] = [
    { id: 'pipeline', index: '01', label: 'Pipeline' },
    { id: 'briefs', index: '02', label: 'Brief' },
    { id: 'calendar', index: '03', label: 'Kalender' },
    { id: 'menus', index: '04', label: 'Menu' },
    { id: 'brand', index: '05', label: 'Brand Kit' },
    { id: 'assets', index: '06', label: 'Aset' },
    ...(isAdmin ? [{ id: 'team' as StudioNavId, index: '07', label: 'Tim' }] : []),
  ];

  /* ----------------------------- AUTH GATES ----------------------------- */
  if (!authReady || adminCheckLoading || memberChecking) {
    return (
      <div
        className={`relative min-h-screen flex items-center justify-center overflow-hidden ${pageBg}`}
      >
        <div className="relative z-10 flex items-center gap-2.5 text-xs tracking-[-0.01em]">
          <Loader2 className={`w-3.5 h-3.5 animate-spin ${accentTextCls}`} />
          <span className={mutedCls}>Membuka ruang Creative Studio...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div
        className={`relative min-h-screen flex flex-col justify-between overflow-hidden ${pageBg}`}
      >
        {/* Symmetric Top Breathing Space */}
        <div className="h-14 sm:h-16" aria-hidden="true" />

        {/* Proportional Center Lockup: DAILY CATERING JOGJA -> CREATIVE STUDIO (hidden sign-in trigger) -> Subheadline -> Single AI Icon */}
        <main className="relative z-10 w-full max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-14 pb-10 sm:pb-12 flex flex-col items-center text-center">
          <p
            className="font-studio font-bold uppercase tracking-[0.14em] mb-3 sm:mb-4 text-[#08190E]"
            style={{ fontSize: 'clamp(0.84rem, 1.15vw, 1.05rem)' }}
          >
            DAILY CATERING JOGJA
          </p>

          <button
            type="button"
            onClick={() => void signInWithGoogle()}
            aria-label="Masuk ke Creative Studio"
            title="Creative Studio"
            className="group cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1B6E3A]/35 rounded-xl px-2 py-1"
          >
            <h1
              className="font-studio font-extrabold uppercase tracking-[-0.032em] leading-[0.94] select-none transition-colors duration-500 ease-out text-[#08190E] group-hover:text-[#1B6E3A] active:text-[#2F9E54]"
              style={{ fontSize: 'clamp(2.45rem, 6.2vw, 5.4rem)' }}
            >
              CREATIVE STUDIO
            </h1>
          </button>

          <p
            className="font-studio font-normal mt-4 sm:mt-5 tracking-[0.025em] max-w-xl leading-relaxed text-[#183321]/68"
            style={{ fontSize: 'clamp(0.84rem, 1.15vw, 1.05rem)' }}
          >
            Branding, marketing, visual design, copywriting
          </p>

          <StudioQuickDock />

          {authError && (
            <div
              role="alert"
              className="mt-6 rounded-xl border border-red-300/70 bg-red-50/95 px-4 py-2.5 text-xs font-medium text-red-800 max-w-sm"
            >
              {authError}
            </div>
          )}
        </main>

        <footer className="relative z-10 w-full max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-14 h-14 sm:h-16 flex items-center justify-between text-[10.5px] font-studio tracking-[0.08em] uppercase">
          <button
            type="button"
            onClick={onExitStudio}
            className={`hover:underline cursor-pointer ${faintCls}`}
          >
            Kembali
          </button>
          <span className={faintCls}>Yogyakarta</span>
        </footer>
      </div>
    );
  }

  if (!hasStudioAccess) {
    const copyText = `Akses Creative Studio\nNama: ${user.displayName || '-'}\nEmail: ${user.email || '-'}\nUID: ${user.uid}`;
    return (
      <div
        className={`relative min-h-screen flex flex-col justify-between overflow-hidden ${pageBg}`}
      >
        <header className="relative z-10 w-full max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-14 py-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <img
              src="/assets/aistudio/icon_4x_2d0b0f1e.webp"
              alt="Creative Studio"
              referrerPolicy="no-referrer"
              className={`w-5 h-5 object-contain ${
                isDark ? 'brightness-0 invert' : 'brightness-0'
              }`}
            />
            <span className="font-studio text-[11px] font-bold tracking-[0.12em] uppercase">
              Creative Studio
            </span>
          </div>
          <button
            type="button"
            onClick={onExitStudio}
            className={`text-xs font-medium hover:underline cursor-pointer ${mutedCls}`}
          >
            Landing Page
          </button>
        </header>

        <main className="relative z-10 w-full max-w-xl mx-auto px-6 sm:px-10 py-10 space-y-5">
          <p className={`text-[10.5px] uppercase tracking-[0.2em] font-semibold ${accentTextCls}`}>
            Akses Belum Terdaftar
          </p>
          <h1 className="font-studio text-2xl sm:text-3xl font-extrabold uppercase tracking-[-0.025em] leading-[1.08]">
            Akun belum memiliki izin studio
          </h1>
          <p className={`text-xs sm:text-sm leading-relaxed ${mutedCls}`}>
            Anda masuk sebagai <strong>{user.email}</strong>. Kirimkan identitas
            berikut kepada Admin untuk diaktifkan pada ruang tim Creative Studio.
          </p>

          <div className={`py-3.5 border-y font-mono text-xs space-y-1.5 break-all ${dividerCls}`}>
            <p>Email · {user.email}</p>
            <p>UID · {user.uid}</p>
          </div>

          <div className="flex flex-wrap items-center gap-5 pt-1">
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard.writeText(copyText);
                setCopiedIdentity(true);
                window.setTimeout(() => setCopiedIdentity(false), 1800);
              }}
              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${primaryBtnCls}`}
            >
              {copiedIdentity ? (
                <Check className="w-3.5 h-3.5" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>
                {copiedIdentity ? 'UID & Email Tersalin' : 'Salin UID & Email'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => void signOutAdmin()}
              className={`text-xs font-semibold underline underline-offset-4 decoration-current/35 hover:decoration-current cursor-pointer ${mutedCls}`}
            >
              Ganti Akun
            </button>
          </div>
        </main>

        <div className="h-12" aria-hidden="true" />
      </div>
    );
  }

  /* -------------------------- AGENCY STUDIO PAGE -------------------------- */
  return (
    <div className={`min-h-screen flex flex-col transition-colors ${pageBg}`}>
      {/* SECTION 1: PURE MINIMAL OPENING HERO (NO HEADER, NO BOTTOM INDEX) */}
      <section
        aria-label="Pembuka Creative Studio"
        className="relative min-h-[100svh] flex flex-col justify-between overflow-hidden"
      >
        {/* Symmetric Top Spacer */}
        <div className="h-14 sm:h-16" aria-hidden="true" />

        {/* Centered Lockup: DAILY CATERING JOGJA -> CREATIVE STUDIO -> Subheadline -> Single AI Icon */}
        <div className="relative z-10 flex-1 w-full max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-14 flex flex-col items-center justify-center text-center pb-10 sm:pb-12">
          <p
            className="font-studio font-bold uppercase tracking-[0.14em] mb-3 sm:mb-4 text-[#08190E]"
            style={{ fontSize: 'clamp(0.84rem, 1.15vw, 1.05rem)' }}
          >
            DAILY CATERING JOGJA
          </p>

          <h1
            className="font-studio font-extrabold uppercase tracking-[-0.032em] leading-[0.94] select-none transition-colors duration-500 ease-out cursor-default text-[#08190E] hover:text-[#1B6E3A] active:text-[#2F9E54]"
            style={{ fontSize: 'clamp(2.45rem, 6.2vw, 5.4rem)' }}
          >
            CREATIVE STUDIO
          </h1>

          <p
            className="font-studio font-normal mt-4 sm:mt-5 tracking-[0.025em] max-w-xl leading-relaxed text-[#183321]/68"
            style={{ fontSize: 'clamp(0.84rem, 1.15vw, 1.05rem)' }}
          >
            Branding, marketing, visual design, copywriting
          </p>

          <StudioQuickDock />
        </div>

        {/* Minimal Scroll Cue */}
        <div className="relative z-10 h-14 sm:h-16 flex items-center justify-center">
          <button
            type="button"
            onClick={scrollToWorkspace}
            className="group inline-flex items-center gap-1.5 text-[10.5px] font-studio font-semibold tracking-[0.14em] uppercase transition-colors duration-200 cursor-pointer text-[#092B15]/62 hover:text-[#092B15]"
          >
            <span>Content Draft</span>
            <ArrowDown className="w-3 h-3 transition-transform duration-200 group-hover:translate-y-0.5" />
          </button>
        </div>
      </section>

      {/* SECTION 2: PURE WHITE MINIMALIST WORKSPACE */}
      <div className="w-full bg-white">
        <main
          id="studio-workspace"
          ref={workspaceRef}
          className="font-studio flex-1 w-full max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-14 pt-14 sm:pt-18 pb-24 space-y-10 scroll-mt-4"
        >
        {/* Notice Banner */}
        {notice && (
          <div
            role="status"
            className={`rounded-xl border px-4 py-3 flex items-center justify-between gap-3 text-xs font-medium ${
              notice.type === 'error'
                ? 'bg-red-50 border-red-200 text-red-800'
                : isDark
                  ? 'bg-[#122B1C] border-[#D8FF9E]/25 text-[#D8FF9E]'
                  : 'bg-[#EFF6F0] border-[#1B6E3A]/20 text-[#144D29]'
            }`}
          >
            <span>{notice.text}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              aria-label="Tutup notifikasi"
              className="cursor-pointer opacity-70 hover:opacity-100"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Minimalist Chapter Switcher (Pure Typography, No Index Numbers) */}
        <div
          className={`flex items-end justify-between gap-6 border-b pb-0 overflow-x-auto [scrollbar-width:none] ${dividerCls}`}
        >
          <div className="flex items-center gap-6 sm:gap-9">
            {chapters.map((ch) => {
              const active = activeNav === ch.id;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => selectChapter(ch.id, false)}
                  className={`relative pb-3.5 text-sm tracking-[-0.01em] whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    active
                      ? 'text-[#08190E] font-semibold'
                      : 'text-[#253B2E]/50 font-medium hover:text-[#08190E]'
                  }`}
                >
                  {ch.label}
                  <span
                    className={`absolute inset-x-0 bottom-0 h-[1.5px] transition-transform duration-300 origin-left bg-[#08190E] ${
                      active ? 'scale-x-100' : 'scale-x-0'
                    }`}
                  />
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-5 shrink-0 pb-3.5">
            <button
              type="button"
              onClick={() => void loadStudioData()}
              disabled={dataLoading}
              className={`hidden sm:inline-flex items-center gap-1.5 text-[11.5px] font-medium whitespace-nowrap cursor-pointer transition-colors ${mutedCls} hover:opacity-100`}
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${dataLoading ? 'animate-spin' : ''}`}
              />
              <span>Segarkan</span>
            </button>

            <button
              type="button"
              onClick={() => openNewContentDrawer()}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[11.5px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${primaryBtnCls}`}
            >
              <Plus className="w-3 h-3" />
              <span>Konten Baru</span>
            </button>
          </div>
        </div>

        {/* -------------------- CHAPTER 01: PIPELINE KONTEN -------------------- */}
        {activeNav === 'pipeline' && (
          <section aria-label="Pipeline Konten" className="space-y-9">
            {/* Editorial Section Heading */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <h2 className="font-studio text-2xl sm:text-4xl font-bold tracking-[-0.03em] leading-[1.05] text-[#08190E]">
                  Pipeline Konten
                </h2>
                <p className={`text-sm mt-2 max-w-xl ${mutedCls}`}>
                  {divisionFilter === 'Semua'
                    ? `${stats.posted} sudah tayang · ${stats.ready} siap tayang · ${stats.inProgress} dalam proses`
                    : `Menampilkan konten divisi ${divisionFilter}.`}
                </p>
              </div>

              {/* Minimal View Toggle: Kanban / Tabel */}
              <div className="flex items-center gap-5 shrink-0">
                {(
                  [
                    { id: 'board', label: 'Papan Kanban' },
                    { id: 'table', label: 'Indeks Tabel' },
                  ] as const
                ).map((mode) => {
                  const active = pipelineView === mode.id;
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => setPipelineView(mode.id)}
                      className={`pb-1 text-xs font-semibold tracking-[0.02em] border-b transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? isDark
                            ? 'text-[#D8FF9E] border-[#D8FF9E]'
                            : 'text-[#0A2212] border-[#0A2212]'
                          : `${mutedCls} border-transparent hover:opacity-100`
                      }`}
                    >
                      {mode.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Open Hairline Search & Filter Strip */}
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
              <div className="relative flex-1 max-w-lg">
                <Search
                  className={`w-4 h-4 absolute left-0 top-1/2 -translate-y-1/2 pointer-events-none ${faintCls}`}
                />
                <input
                  ref={searchInputRef}
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari judul, hook, caption, atau PIC..."
                  aria-label="Cari konten Creative Studio"
                  className={`w-full bg-transparent border-b pl-7 pr-12 py-2.5 text-sm transition-colors focus:outline-none ${
                    isDark
                      ? 'border-[#D8FF9E]/20 text-[#EDF5EE] placeholder:text-[#EDF5EE]/38 focus:border-[#D8FF9E]'
                      : 'border-[#0A2210]/18 text-[#08190E] placeholder:text-[#253B2E]/42 focus:border-[#1B6E3A]'
                  }`}
                />
                <kbd
                  className={`hidden sm:inline font-mono text-[10px] absolute right-0 top-1/2 -translate-y-1/2 pointer-events-none ${faintCls}`}
                >
                  ⌘K
                </kbd>
              </div>

              <div className="flex flex-wrap items-center gap-6">
                <select
                  value={divisionFilter}
                  onChange={(e) => setDivisionFilter(e.target.value)}
                  aria-label="Filter divisi"
                  className={underlineSelectCls}
                >
                  <option value="Semua">Semua Divisi</option>
                  {STUDIO_DIVISIONS.map((div) => (
                    <option key={div} value={div}>
                      {div}
                    </option>
                  ))}
                </select>

                <select
                  value={channelFilter}
                  onChange={(e) => setChannelFilter(e.target.value)}
                  aria-label="Filter kanal"
                  className={underlineSelectCls}
                >
                  <option value="Semua">Semua Kanal</option>
                  {CREATIVE_CHANNELS.map((ch) => (
                    <option key={ch} value={ch}>
                      {ch}
                    </option>
                  ))}
                </select>

                {(divisionFilter !== 'Semua' ||
                  channelFilter !== 'Semua' ||
                  searchQuery.trim() !== '') && (
                  <button
                    type="button"
                    onClick={() => {
                      setDivisionFilter('Semua');
                      setChannelFilter('Semua');
                      setSearchQuery('');
                    }}
                    className={`text-xs font-medium underline underline-offset-4 cursor-pointer ${mutedCls}`}
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>

            {dataLoading ? (
              <div className={`py-24 flex items-center justify-center gap-2.5 text-sm ${mutedCls}`}>
                <Loader2 className={`w-4 h-4 animate-spin ${accentTextCls}`} />
                <span>Memuat pipeline konten...</span>
              </div>
            ) : contents.length === 0 ? (
              <div className={`py-20 border-y text-center space-y-5 ${dividerCls}`}>
                <h3 className="font-studio text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-[#08190E]">
                  Kanvas kolaborasi siap dimulai
                </h3>
                <p className={`text-sm max-w-md mx-auto leading-relaxed ${mutedCls}`}>
                  Belum ada kartu konten tersimpan. Buat brief pertama Anda, atau
                  muat 3 contoh alur kerja untuk seluruh tim.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
                  <button
                    type="button"
                    onClick={() => openNewContentDrawer()}
                    className={`inline-flex items-center gap-1.5 px-6 py-3 rounded-full text-xs font-semibold cursor-pointer ${primaryBtnCls}`}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Buat Konten Pertama</span>
                  </button>
                  <button
                    type="button"
                    disabled={busyAction === 'seed-starters'}
                    onClick={() => void handleSeedStarters()}
                    className={`inline-flex items-center gap-1.5 px-6 py-3 rounded-full border text-xs font-semibold cursor-pointer disabled:opacity-60 transition-colors ${
                      isDark
                        ? 'border-[#D8FF9E]/28 text-[#D8FF9E] hover:bg-[#D8FF9E]/10'
                        : 'border-[#0A2210]/18 text-[#0A2212] hover:bg-[#EFF5F0]'
                    }`}
                  >
                    {busyAction === 'seed-starters' && (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    )}
                    <span>Muat 3 Contoh Konten</span>
                  </button>
                </div>
              </div>
            ) : filteredContents.length === 0 ? (
              <div className={`py-16 border-y text-center text-sm ${dividerCls} ${mutedCls}`}>
                Tidak ada konten yang cocok dengan filter saat ini.
              </div>
            ) : pipelineView === 'board' ? (
              /* Open Gallery Kanban Columns (Hairline Separators, No Boxy Chrome) */
              <div className="flex overflow-x-auto pb-6 items-start -mx-2 px-2">
                {CREATIVE_STATUS_FLOW.map((col, colIdx) => {
                  const colItems = filteredContents.filter(
                    (c) => c.status === col.id
                  );
                  const prevStatus = CREATIVE_STATUS_FLOW[colIdx - 1]?.id;
                  const nextStatus = CREATIVE_STATUS_FLOW[colIdx + 1]?.id;
                  return (
                    <section
                      key={col.id}
                      aria-label={`Kolom ${col.label}`}
                      className={`w-[292px] shrink-0 px-4 first:pl-0 last:pr-0 space-y-4 ${
                        colIdx > 0 ? `border-l ${dividerCls}` : ''
                      }`}
                    >
                      <div className={`flex items-center justify-between pb-3 border-b ${dividerCls}`}>
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className={`w-1.5 h-1.5 rounded-full shrink-0 ${getStatusDotCls(
                              col.id,
                              isDark
                            )}`}
                            aria-hidden="true"
                          />
                          <h3 className="text-xs font-semibold uppercase tracking-[0.12em] truncate">
                            {col.label}
                          </h3>
                        </div>
                        <span className={`text-xs tabular-nums ${faintCls}`}>
                          {colItems.length}
                        </span>
                      </div>

                      <div className="space-y-3">
                        {colItems.map((item) => {
                          const stagePercent = Math.round(
                            (colIdx / Math.max(1, CREATIVE_STATUS_FLOW.length - 1)) *
                              100
                          );
                          return (
                            <article
                              key={item.id}
                              onClick={() => openEditContentDrawer(item)}
                              className="group relative rounded-[20px] p-4 sm:p-5 space-y-3.5 cursor-pointer transition-all duration-300 backdrop-blur-2xl backdrop-saturate-150 bg-white/75 hover:bg-white/95 border border-[#0A2210]/[0.08] text-[#08190E] shadow-[0_14px_34px_-20px_rgba(9,28,16,0.14),inset_0_1px_0_rgba(255,255,255,0.95)] hover:shadow-[0_18px_40px_-20px_rgba(9,28,16,0.2)] hover:-translate-y-0.5"
                            >
                              <div className="flex items-center justify-between gap-2 text-[11px] text-[#253B2E]/55">
                                <span className="truncate">{item.channel}</span>
                                <span className="tabular-nums shrink-0 text-[#253B2E]/45">
                                  {item.publishDate
                                    ? formatShortDate(item.publishDate)
                                    : 'Draft'}
                                </span>
                              </div>

                              <h4 className="font-studio text-[14.5px] font-semibold tracking-[-0.015em] leading-snug text-[#08190E] line-clamp-2">
                                {item.title}
                              </h4>

                              {/* Minimalist Hairline Stage Progress */}
                              <div className="relative h-px w-full bg-[#0A2210]/12 flex items-center">
                                <span
                                  aria-hidden="true"
                                  className="h-px bg-[#1B6E3A]/55 absolute left-0 transition-all duration-300"
                                  style={{ width: `${stagePercent}%` }}
                                />
                                <span
                                  aria-hidden="true"
                                  className="w-2 h-2 rounded-full bg-[#1B6E3A] shadow-[0_0_8px_rgba(27,110,58,0.35)] absolute -translate-x-1/2 transition-all duration-300"
                                  style={{ left: `${stagePercent}%` }}
                                />
                              </div>

                              <div
                                className="pt-2.5 border-t border-[#0A2210]/[0.06] flex items-center justify-between gap-2"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <span className="text-[11px] text-[#253B2E]/55 truncate">
                                  {item.assigneeName || item.pillar || 'Umum'}
                                </span>
                                <div className="flex items-center gap-0.5 shrink-0">
                                  {prevStatus && (
                                    <button
                                      type="button"
                                      disabled={busyAction === `status-${item.id}`}
                                      onClick={() =>
                                        void handleQuickStatusChange(
                                          item,
                                          prevStatus
                                        )
                                      }
                                      aria-label={`Mundurkan status ${item.title}`}
                                      className="w-6 h-6 rounded-full flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40 text-[#253B2E]/55 hover:text-[#08190E] hover:bg-[#0A2210]/[0.05]"
                                    >
                                      <ArrowLeft className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                  {nextStatus && (
                                    <button
                                      type="button"
                                      disabled={busyAction === `status-${item.id}`}
                                      onClick={() =>
                                        void handleQuickStatusChange(
                                          item,
                                          nextStatus
                                        )
                                      }
                                      aria-label={`Majukan status ${item.title}`}
                                      className="w-6 h-6 rounded-full flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40 text-[#1B6E3A] hover:bg-[#1B6E3A]/10"
                                    >
                                      <ArrowRight className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </div>
                              </div>
                            </article>
                          );
                        })}

                        <button
                          type="button"
                          onClick={() =>
                            openNewContentDrawer({ status: col.id })
                          }
                          className={`w-full py-2.5 text-left text-xs font-medium transition-colors cursor-pointer flex items-center gap-1.5 ${faintCls} hover:opacity-100`}
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Tambah di {col.shortLabel}</span>
                        </button>
                      </div>
                    </section>
                  );
                })}
              </div>
            ) : (
              /* Editorial Agency Index Table (Hairline Rows, Maximum Breathability) */
              <div className="overflow-x-auto">
                <div className="min-w-[820px]">
                  <div
                    className={`grid grid-cols-12 gap-4 pb-3 border-b text-[11px] uppercase tracking-[0.14em] font-medium ${dividerCls} ${faintCls}`}
                  >
                    <div className="col-span-5">Proyek / Konten</div>
                    <div className="col-span-2">Kanal</div>
                    <div className="col-span-2">Jadwal</div>
                    <div className="col-span-1">PIC</div>
                    <div className="col-span-2 text-right">Status</div>
                  </div>

                  <div className={`divide-y ${dividerCls}`}>
                    {filteredContents.map((item) => {
                      const badge = getChannelBadge(item.channel);
                      return (
                        <div
                          key={item.id}
                          onClick={() => openEditContentDrawer(item)}
                          className={`group grid grid-cols-12 gap-4 items-center py-5 transition-colors cursor-pointer ${
                            isDark
                              ? 'hover:bg-[#0E1E14]/70'
                              : 'hover:bg-[#EFF5F0]/65'
                          }`}
                        >
                          <div className="col-span-5 flex items-center gap-4 min-w-0 pr-2">
                            <span
                              className={`w-10 h-10 rounded-xl flex items-center justify-center text-[11px] font-bold tracking-[0.04em] shrink-0 ${
                                isDark ? badge.darkCls : badge.lightCls
                              }`}
                              aria-hidden="true"
                            >
                              {badge.code}
                            </span>
                            <div className="min-w-0">
                              <p className="text-[15px] font-semibold tracking-[-0.01em] truncate group-hover:underline underline-offset-4 decoration-current/25">
                                {item.title}
                              </p>
                              <p className={`text-xs mt-0.5 truncate ${mutedCls}`}>
                                {item.pillar || 'Umum'}
                                {item.format ? ` · ${item.format}` : ''}
                              </p>
                            </div>
                          </div>

                          <div className={`col-span-2 text-xs truncate ${mutedCls}`}>
                            {item.channel}
                          </div>

                          <div
                            className={`col-span-2 text-xs tabular-nums whitespace-nowrap ${mutedCls}`}
                          >
                            {formatShortDate(item.publishDate)}
                          </div>

                          <div className={`col-span-1 text-xs truncate ${mutedCls}`}>
                            {item.assigneeName || item.divisionOwner.split(' ')[0]}
                          </div>

                          <div
                            className="col-span-2 flex justify-end"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <select
                              value={item.status}
                              disabled={busyAction === `status-${item.id}`}
                              onChange={(e) =>
                                void handleQuickStatusChange(
                                  item,
                                  e.target.value as CreativeContentStatus
                                )
                              }
                              aria-label={`Ubah status ${item.title}`}
                              className={`${underlineSelectCls} text-right`}
                            >
                              {CREATIVE_STATUS_FLOW.map((st) => (
                                <option key={st.id} value={st.id}>
                                  {st.label}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </section>
        )}

        {/* -------------------- CHAPTER 02: KALENDER JADWAL -------------------- */}
        {activeNav === 'calendar' && (
          <section aria-label="Kalender Jadwal" className="space-y-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="text-3xl sm:text-5xl tracking-[-0.035em] leading-[1.02]">
                  <span className="font-sans font-bold">
                    {MONTH_NAMES[calendarCursor.month]}{' '}
                  </span>
                  <span className="font-editorial italic font-normal">
                    {calendarCursor.year}
                  </span>
                </h2>
                <p className={`text-sm mt-2 ${mutedCls}`}>
                  Klik tanggal untuk menambah jadwal baru, atau klik judul
                  konten untuk membuka detail brief.
                </p>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    setCalendarCursor((prev) =>
                      prev.month === 0
                        ? { year: prev.year - 1, month: 11 }
                        : { year: prev.year, month: prev.month - 1 }
                    )
                  }
                  aria-label="Bulan sebelumnya"
                  className={`w-10 h-10 rounded-full border flex items-center justify-center cursor-pointer transition-colors ${dividerCls} ${
                    isDark ? 'hover:bg-white/6' : 'hover:bg-[#EFF5F0]'
                  }`}
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const now = new Date();
                    setCalendarCursor({
                      year: now.getFullYear(),
                      month: now.getMonth(),
                    });
                  }}
                  className={`px-4 py-2 rounded-full border text-xs font-semibold cursor-pointer transition-colors ${dividerCls} ${
                    isDark ? 'hover:bg-white/6' : 'hover:bg-[#EFF5F0]'
                  }`}
                >
                  Hari Ini
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setCalendarCursor((prev) =>
                      prev.month === 11
                        ? { year: prev.year + 1, month: 0 }
                        : { year: prev.year, month: prev.month + 1 }
                    )
                  }
                  aria-label="Bulan berikutnya"
                  className={`w-10 h-10 rounded-full border flex items-center justify-center cursor-pointer transition-colors ${dividerCls} ${
                    isDark ? 'hover:bg-white/6' : 'hover:bg-[#EFF5F0]'
                  }`}
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="overflow-x-auto pb-2">
              <div className="min-w-[780px] space-y-2.5">
                <div className="grid grid-cols-7 gap-2.5 pb-1">
                  {WEEKDAY_SHORT.map((w) => (
                    <div
                      key={w}
                      className={`text-left px-2 text-[10.5px] font-semibold tracking-[0.14em] ${faintCls}`}
                    >
                      {w}
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-7 gap-2.5">
                  {calendarDays.map((cell) => {
                    const dayItems = contentsByDate.get(cell.iso) ?? [];
                    const isToday = cell.iso === getTodayIsoDate();
                    const leadStatus = dayItems[0]?.status;
                    return (
                      <div
                        key={cell.iso}
                        onClick={() =>
                          openNewContentDrawer({ publishDate: cell.iso })
                        }
                        className={`relative min-h-[124px] p-3 rounded-2xl border space-y-2 cursor-pointer transition-all ${
                          isToday
                            ? isDark
                              ? 'bg-[#142D1E] border-[#D8FF9E]/50'
                              : 'bg-[#E9F5E3] border-[#2E7D4A]/40'
                            : cell.inMonth
                              ? isDark
                                ? 'bg-[#0C1911] border-[#D8FF9E]/10 hover:border-[#D8FF9E]/35'
                                : 'bg-white border-[#0A2210]/[0.06] hover:border-[#1B6E3A]/35'
                              : isDark
                                ? 'bg-transparent border-transparent opacity-35'
                                : 'bg-transparent border-transparent opacity-40'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span
                            className={`text-xs font-semibold tabular-nums ${
                              isToday ? `${accentTextCls} font-bold` : ''
                            }`}
                          >
                            {cell.dayNum}
                          </span>
                          {leadStatus && (
                            <span
                              className={`w-1.5 h-1.5 rounded-full shrink-0 ${getStatusDotCls(
                                leadStatus,
                                isDark
                              )}`}
                              aria-hidden="true"
                            />
                          )}
                        </div>

                        <div className="space-y-1.5">
                          {dayItems.slice(0, 3).map((item) => (
                            <button
                              key={item.id}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                openEditContentDrawer(item);
                              }}
                              className={`w-full text-left px-2 py-1.5 rounded-lg text-[10.5px] leading-tight truncate cursor-pointer transition-colors ${
                                isDark
                                  ? 'bg-[#163120] text-[#EDF5EE] hover:bg-[#1E442D]'
                                  : 'bg-[#EFF6F0] text-[#08190E] hover:bg-[#D8FF9E]/75'
                              }`}
                            >
                              <span className="font-semibold">{item.title}</span>
                              <span className={`ml-1 ${mutedCls}`}>
                                · {STATUS_META_MAP[item.status].shortLabel}
                              </span>
                            </button>
                          ))}
                          {dayItems.length > 3 && (
                            <p className={`text-[10px] px-1 ${mutedCls}`}>
                              +{dayItems.length - 3} lainnya
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* -------------------- CHAPTER 03: REFERENSI MENU -------------------- */}
        {activeNav === 'menus' && (
          <section aria-label="Referensi Menu" className="space-y-8">
            <div>
              <h2 className="text-3xl sm:text-5xl tracking-[-0.035em] leading-[1.02]">
                <span className="font-sans font-bold">Referensi </span>
                <span className="font-editorial italic font-normal">Menu</span>
              </h2>
              <p className={`text-sm mt-2 max-w-xl ${mutedCls}`}>
                Tersinkron langsung dengan jadwal menu aktif. Pilih menu untuk
                menyiapkan brief &amp; draf caption otomatis.
              </p>
            </div>

            {/* Minimal Package Underline Tabs */}
            <div
              className={`flex items-center gap-6 overflow-x-auto pb-0 [scrollbar-width:none] border-b ${dividerCls}`}
            >
              {WEEKLY_MENU_PACKAGES.map((pkg) => {
                const active = menuPkgTab === pkg.id;
                return (
                  <button
                    key={pkg.id}
                    type="button"
                    onClick={() => setMenuPkgTab(pkg.id)}
                    className={`relative pb-3.5 text-sm whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      active
                        ? `${isDark ? 'text-[#D8FF9E]' : 'text-[#0A2212]'} font-semibold`
                        : mutedCls
                    }`}
                  >
                    {pkg.name}
                    <span
                      className={`absolute inset-x-0 bottom-0 h-[1.5px] transition-transform origin-left duration-300 ${
                        isDark ? 'bg-[#D8FF9E]' : 'bg-[#1B6E3A]'
                      } ${active ? 'scale-x-100' : 'scale-x-0'}`}
                    />
                  </button>
                );
              })}
            </div>

            <div className={`divide-y ${dividerCls}`}>
              {menuRefSchedule.map(({ day, lunch, dinner }) => (
                <div
                  key={day}
                  className="py-8 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-start"
                >
                  <div className="lg:col-span-2">
                    <p className="font-editorial italic text-2xl leading-none">
                      {day}
                    </p>
                  </div>

                  {(['Lunch', 'Dinner'] as const).map((sess) => {
                    const entry = sess === 'Lunch' ? lunch : dinner;
                    const isFriLunch =
                      entry && isFridayLunchSlot(entry.day, entry.session);
                    return (
                      <div key={sess} className="lg:col-span-5 space-y-2">
                        <div className="flex items-start justify-between gap-4">
                          <div className="min-w-0">
                            <p
                              className={`text-[11px] uppercase tracking-[0.16em] font-semibold ${accentTextCls}`}
                            >
                              {sess}
                            </p>
                            <h3 className="text-lg font-semibold tracking-[-0.015em] mt-1">
                              {entry?.name || 'Menu belum diisi'}
                            </h3>
                          </div>
                          {entry && (
                            <button
                              type="button"
                              onClick={() => openContentFromMenu(entry)}
                              className={`inline-flex items-center gap-1 text-xs font-semibold underline underline-offset-4 decoration-current/30 hover:decoration-current whitespace-nowrap shrink-0 cursor-pointer pt-1 ${accentTextCls}`}
                            >
                              <Plus className="w-3 h-3" />
                              <span>Buat Konten</span>
                            </button>
                          )}
                        </div>

                        {entry?.description && (
                          <p className={`text-sm leading-relaxed ${mutedCls}`}>
                            {isFriLunch
                              ? formatMenuDescriptionWithoutFridaySnack(entry)
                              : entry.description}
                          </p>
                        )}
                        {entry?.note && (
                          <p className={`text-xs ${faintCls}`}>{entry.note}</p>
                        )}
                        {isFriLunch && (
                          <p
                            className={`text-xs font-bold tracking-[0.06em] pt-1 ${accentTextCls}`}
                          >
                            FREE SNACK
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* -------------------- CHAPTER 02: BRIEF KONTEN -------------------- */}
        {activeNav === 'briefs' && (
          <StudioBriefsPanel
            contents={contents}
            onCreateBrief={() => openNewContentDrawer({ status: 'brief' })}
            onEditContent={openEditContentDrawer}
          />
        )}

        {/* -------------------- CHAPTER 05: BRAND KIT -------------------- */}
        {activeNav === 'brand' && (
          <StudioBrandKitPanel
            isDark={isDark}
            guideline={brandGuideline}
            saving={busyAction === 'save-brand'}
            onSave={handleSaveBrand}
          />
        )}

        {/* -------------------- CHAPTER 05: ASET VISUAL -------------------- */}
        {activeNav === 'assets' && (
          <StudioAssetsPanel
            isDark={isDark}
            assets={assets}
            currentUserUid={user.uid}
            isAdmin={isAdmin}
            saving={busyAction === 'save-asset'}
            onSave={handleSaveAsset}
            onDelete={handleDeleteAsset}
          />
        )}

        {/* -------------------- CHAPTER 06: AKSES TIM -------------------- */}
        {activeNav === 'team' && isAdmin && (
          <StudioTeamPanel
            isDark={isDark}
            members={members}
            saving={busyAction === 'save-member'}
            onSaveMember={handleSaveMember}
            onRemoveMember={handleRemoveMember}
          />
        )}
      </main>
      </div>

      {/* QUIET MINIMALIST AGENCY FOOTER */}
      <footer className={`w-full border-t ${dividerCls}`}>
        <div className="w-full max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-14 py-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-3 min-w-0">
            <StudioMark isDark={isDark} />
            <span className="font-semibold truncate">{actorName}</span>
            <span className={mutedCls}>· {actorDivision}</span>
          </div>

          <div className="flex flex-wrap items-center gap-6">
            <button
              type="button"
              onClick={onExitStudio}
              className={`cursor-pointer transition-colors ${mutedCls} hover:opacity-100`}
            >
              Landing Page
            </button>

            <button
              type="button"
              onClick={() => void signOutAdmin()}
              className={`inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                isDark
                  ? 'text-[#EDF5EE]/65 hover:text-red-400'
                  : 'text-[#253B2E]/65 hover:text-red-600'
              }`}
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Keluar</span>
            </button>
          </div>
        </div>
      </footer>

      {/* Collaborative Content Slide-Over Drawer */}
      <StudioContentDrawer
        open={drawerOpen}
        isDark={isDark}
        draft={drawerDraft}
        isNew={drawerIsNew}
        canDelete={Boolean(
          isAdmin || (drawerDraft && drawerDraft.createdByUid === user.uid)
        )}
        saving={busyAction === 'save-content'}
        deleting={busyAction === 'delete-content'}
        onClose={() => setDrawerOpen(false)}
        onSave={handleSaveContent}
        onDelete={handleDeleteContent}
      />
    </div>
  );
}

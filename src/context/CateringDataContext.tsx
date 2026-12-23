import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  ReactNode,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  AddOnItem,
  DEFAULT_ADD_ON_ITEMS,
  DEFAULT_PACKAGE_PRICELISTS,
  PackagePricelistItem,
} from '../data/packagePricelistData';
import {
  DEFAULT_GALLERY_VIDEOS,
  FoodGalleryVideo,
} from '../data/galleryData';
import {
  DEFAULT_TESTIMONIALS,
  TestimonialItem,
} from '../data/testimonialsData';
import {
  DEFAULT_WEEKLY_MENUS,
  WeeklyMenuItem,
} from '../data/weeklyMenuData';
import {
  BOOTSTRAP_ADMIN_EMAIL,
  auth,
  extractFriendlyFirestoreError,
  googleProvider,
} from '../firebase';
import {
  AdminUserRecord,
  CateringCatalogSnapshot,
  CmsConfigState,
  addAdminUserRecord,
  checkAdminDocumentExists,
  deleteAddOnItem,
  deleteGalleryVideo,
  deleteTestimonial,
  deleteWeeklyMenuItem,
  fetchAdminUsers,
  fetchCateringCatalog,
  removeAdminUserRecord,
  saveAddOnItem,
  saveCoveragePolygon,
  saveGalleryVideo,
  savePackagePricelist,
  saveTestimonial,
  saveWeeklyMenuItem,
  saveWeeklyMenuItemsBatch,
  seedMissingDefaultsToFirestore,
} from '../services/cateringFirestore';
import {
  DEFAULT_COVERAGE_POLYGON,
  LatLngPoint,
} from '../utils/coverageBoundary';

interface CateringDataContextValue {
  menus: WeeklyMenuItem[];
  packages: PackagePricelistItem[];
  addOnItems: AddOnItem[];
  galleryVideos: FoodGalleryVideo[];
  testimonials: TestimonialItem[];
  coveragePolygon: LatLngPoint[];
  coverageSyncedLive: boolean;
  cmsConfig: CmsConfigState;
  countsInFirestore: CateringCatalogSnapshot['countsInFirestore'];
  catalogLoading: boolean;
  catalogError: string | null;
  authReady: boolean;
  user: User | null;
  isAdmin: boolean;
  adminCheckLoading: boolean;
  authError: string | null;
  signInWithGoogle: () => Promise<void>;
  signOutAdmin: () => Promise<void>;
  refreshCatalog: () => Promise<void>;
  saveMenu: (item: WeeklyMenuItem) => Promise<string>;
  saveMenuBatch: (items: WeeklyMenuItem[]) => Promise<number>;
  removeMenu: (menuId: string) => Promise<void>;
  savePackage: (pkg: PackagePricelistItem) => Promise<void>;
  saveAddOn: (item: AddOnItem) => Promise<string>;
  removeAddOn: (addOnId: string) => Promise<void>;
  saveGallery: (video: FoodGalleryVideo) => Promise<string>;
  removeGallery: (videoId: string) => Promise<void>;
  saveTestimonialItem: (item: TestimonialItem) => Promise<string>;
  removeTestimonialItem: (testimonialId: string) => Promise<void>;
  saveCoverageArea: (points: LatLngPoint[]) => Promise<LatLngPoint[]>;
  seedInitialData: () => Promise<number>;
  loadAdmins: () => Promise<AdminUserRecord[]>;
  grantAdminAccess: (input: {
    uid: string;
    email: string;
    displayName?: string;
  }) => Promise<void>;
  revokeAdminAccess: (uid: string) => Promise<void>;
}

const DEFAULT_SNAPSHOT: CateringCatalogSnapshot = {
  menus: DEFAULT_WEEKLY_MENUS,
  packages: DEFAULT_PACKAGE_PRICELISTS,
  addOnItems: DEFAULT_ADD_ON_ITEMS,
  galleryVideos: DEFAULT_GALLERY_VIDEOS,
  testimonials: DEFAULT_TESTIMONIALS,
  coveragePolygon: DEFAULT_COVERAGE_POLYGON,
  coverageSyncedLive: false,
  cmsConfig: {
    galleryInitialized: false,
    testimonialsInitialized: false,
  },
  countsInFirestore: {
    menus: 0,
    packages: 0,
    addOns: 0,
    gallery: 0,
    testimonials: 0,
  },
};

const CateringDataContext = createContext<CateringDataContextValue | null>(null);

export function CateringDataProvider({ children }: { children: ReactNode }) {
  const [snapshot, setSnapshot] =
    useState<CateringCatalogSnapshot>(DEFAULT_SNAPSHOT);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState<string | null>(null);

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminCheckLoading, setAdminCheckLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const refreshCatalog = useCallback(async () => {
    setCatalogLoading(true);
    setCatalogError(null);
    try {
      const next = await fetchCateringCatalog();
      setSnapshot(next);
    } catch (err) {
      setCatalogError(extractFriendlyFirestoreError(err));
    } finally {
      setCatalogLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshCatalog();
  }, [refreshCatalog]);

  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      if (!active) return;
      setUser(nextUser);
      setAuthReady(true);
      setAuthError(null);

      if (!nextUser) {
        setIsAdmin(false);
        setAdminCheckLoading(false);
        return;
      }

      if (!nextUser.emailVerified) {
        setIsAdmin(false);
        setAdminCheckLoading(false);
        return;
      }

      if (
        nextUser.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase()
      ) {
        setIsAdmin(true);
        setAdminCheckLoading(false);
        return;
      }

      setAdminCheckLoading(true);
      try {
        const exists = await checkAdminDocumentExists(nextUser.uid);
        if (active) {
          setIsAdmin(exists);
        }
      } catch {
        if (active) {
          setIsAdmin(false);
        }
      } finally {
        if (active) {
          setAdminCheckLoading(false);
        }
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: string }).code)
          : '';
      if (code === 'auth/popup-closed-by-user') {
        return;
      }
      if (code === 'auth/popup-blocked') {
        setAuthError(
          'Popup login diblokir oleh browser. Mohon izinkan popup untuk situs ini lalu coba lagi.'
        );
        return;
      }
      setAuthError(extractFriendlyFirestoreError(err));
    }
  }, []);

  const signOutAdmin = useCallback(async () => {
    setAuthError(null);
    await signOut(auth);
  }, []);

  const saveMenu = useCallback(async (item: WeeklyMenuItem) => {
    const saved = await saveWeeklyMenuItem(item);
    setSnapshot((prev) => {
      const exists = prev.menus.some((m) => m.id === saved.id);
      const nextMenus = exists
        ? prev.menus.map((m) => (m.id === saved.id ? saved : m))
        : [...prev.menus, saved];
      return {
        ...prev,
        menus: nextMenus,
        countsInFirestore: {
          ...prev.countsInFirestore,
          menus: Math.max(prev.countsInFirestore.menus, exists ? prev.countsInFirestore.menus : prev.countsInFirestore.menus + 1, 1),
        },
      };
    });
    return saved.id;
  }, []);

  const saveMenuBatch = useCallback(async (items: WeeklyMenuItem[]) => {
    const savedItems = await saveWeeklyMenuItemsBatch(items);
    if (savedItems.length === 0) return 0;
    setSnapshot((prev) => {
      const byId = new Map(prev.menus.map((m) => [m.id, m]));
      for (const saved of savedItems) {
        byId.set(saved.id, saved);
      }
      return {
        ...prev,
        menus: Array.from(byId.values()),
        countsInFirestore: {
          ...prev.countsInFirestore,
          menus: Math.max(prev.countsInFirestore.menus, savedItems.length),
        },
      };
    });
    return savedItems.length;
  }, []);

  const removeMenu = useCallback(async (menuId: string) => {
    await deleteWeeklyMenuItem(menuId);
    setSnapshot((prev) => {
      const nextMenus = prev.menus.filter((m) => m.id !== menuId);
      return {
        ...prev,
        menus: nextMenus,
        countsInFirestore: {
          ...prev.countsInFirestore,
          menus: Math.max(0, prev.countsInFirestore.menus - 1),
        },
      };
    });
  }, []);

  const savePackage = useCallback(async (pkg: PackagePricelistItem) => {
    const saved = await savePackagePricelist(pkg);
    setSnapshot((prev) => ({
      ...prev,
      packages: prev.packages.map((p) => (p.id === saved.id ? saved : p)),
      countsInFirestore: {
        ...prev.countsInFirestore,
        packages: Math.max(prev.countsInFirestore.packages, 1),
      },
    }));
  }, []);

  const saveAddOn = useCallback(async (item: AddOnItem) => {
    const saved = await saveAddOnItem(item);
    setSnapshot((prev) => {
      const exists = prev.addOnItems.some((a) => a.id === saved.id);
      const nextAddOns = (
        exists
          ? prev.addOnItems.map((a) => (a.id === saved.id ? saved : a))
          : [...prev.addOnItems, saved]
      ).sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));
      return {
        ...prev,
        addOnItems: nextAddOns,
        countsInFirestore: {
          ...prev.countsInFirestore,
          addOns: Math.max(prev.countsInFirestore.addOns, 1),
        },
      };
    });
    return saved.id;
  }, []);

  const removeAddOn = useCallback(async (addOnId: string) => {
    await deleteAddOnItem(addOnId);
    setSnapshot((prev) => ({
      ...prev,
      addOnItems: prev.addOnItems.filter((a) => a.id !== addOnId),
      countsInFirestore: {
        ...prev.countsInFirestore,
        addOns: Math.max(0, prev.countsInFirestore.addOns - 1),
      },
    }));
  }, []);

  const saveGallery = useCallback(
    async (video: FoodGalleryVideo) => {
      const saved = await saveGalleryVideo(video, snapshot.cmsConfig);
      setSnapshot((prev) => {
        const baseList = prev.cmsConfig.galleryInitialized
          ? prev.galleryVideos
          : DEFAULT_GALLERY_VIDEOS;
        const exists = baseList.some((v) => v.id === saved.id);
        const nextGallery = (
          exists
            ? baseList.map((v) => (v.id === saved.id ? saved : v))
            : [...baseList, saved]
        ).sort((a, b) => a.sortOrder - b.sortOrder || a.id.localeCompare(b.id));
        return {
          ...prev,
          galleryVideos: nextGallery,
          cmsConfig: {
            ...prev.cmsConfig,
            galleryInitialized: true,
          },
          countsInFirestore: {
            ...prev.countsInFirestore,
            gallery: nextGallery.length,
          },
        };
      });
      return saved.id;
    },
    [snapshot.cmsConfig]
  );

  const removeGallery = useCallback(
    async (videoId: string) => {
      await deleteGalleryVideo(videoId, snapshot.cmsConfig);
      setSnapshot((prev) => {
        const baseList = prev.cmsConfig.galleryInitialized
          ? prev.galleryVideos
          : DEFAULT_GALLERY_VIDEOS;
        const nextGallery = baseList.filter((v) => v.id !== videoId);
        return {
          ...prev,
          galleryVideos: nextGallery,
          cmsConfig: {
            ...prev.cmsConfig,
            galleryInitialized: true,
          },
          countsInFirestore: {
            ...prev.countsInFirestore,
            gallery: nextGallery.length,
          },
        };
      });
    },
    [snapshot.cmsConfig]
  );

  const saveTestimonialItem = useCallback(
    async (item: TestimonialItem) => {
      const saved = await saveTestimonial(item, snapshot.cmsConfig);
      setSnapshot((prev) => {
        const baseList = prev.cmsConfig.testimonialsInitialized
          ? prev.testimonials
          : DEFAULT_TESTIMONIALS;
        const exists = baseList.some((t) => t.id === saved.id);
        const nextTestimonials = (
          exists
            ? baseList.map((t) => (t.id === saved.id ? saved : t))
            : [...baseList, saved]
        ).sort((a, b) => a.sortOrder - b.sortOrder || a.id.localeCompare(b.id));
        return {
          ...prev,
          testimonials: nextTestimonials,
          cmsConfig: {
            ...prev.cmsConfig,
            testimonialsInitialized: true,
          },
          countsInFirestore: {
            ...prev.countsInFirestore,
            testimonials: nextTestimonials.length,
          },
        };
      });
      return saved.id;
    },
    [snapshot.cmsConfig]
  );

  const removeTestimonialItem = useCallback(
    async (testimonialId: string) => {
      await deleteTestimonial(testimonialId, snapshot.cmsConfig);
      setSnapshot((prev) => {
        const baseList = prev.cmsConfig.testimonialsInitialized
          ? prev.testimonials
          : DEFAULT_TESTIMONIALS;
        const nextTestimonials = baseList.filter((t) => t.id !== testimonialId);
        return {
          ...prev,
          testimonials: nextTestimonials,
          cmsConfig: {
            ...prev.cmsConfig,
            testimonialsInitialized: true,
          },
          countsInFirestore: {
            ...prev.countsInFirestore,
            testimonials: nextTestimonials.length,
          },
        };
      });
    },
    [snapshot.cmsConfig]
  );

  const saveCoverageArea = useCallback(async (points: LatLngPoint[]) => {
    const savedPoints = await saveCoveragePolygon(points);
    setSnapshot((prev) => ({
      ...prev,
      coveragePolygon: savedPoints,
      coverageSyncedLive: true,
    }));
    return savedPoints;
  }, []);

  const seedInitialData = useCallback(async () => {
    const res = await seedMissingDefaultsToFirestore(snapshot);
    await refreshCatalog();
    return res.seededCount;
  }, [refreshCatalog, snapshot]);

  const loadAdmins = useCallback(() => fetchAdminUsers(), []);
  const grantAdminAccess = useCallback(
    (input: { uid: string; email: string; displayName?: string }) =>
      addAdminUserRecord(input),
    []
  );
  const revokeAdminAccess = useCallback(
    (uid: string) => removeAdminUserRecord(uid),
    []
  );

  const value = useMemo<CateringDataContextValue>(
    () => ({
      menus: snapshot.menus,
      packages: snapshot.packages,
      addOnItems: snapshot.addOnItems,
      galleryVideos: snapshot.galleryVideos,
      testimonials: snapshot.testimonials,
      coveragePolygon: snapshot.coveragePolygon,
      coverageSyncedLive: snapshot.coverageSyncedLive,
      cmsConfig: snapshot.cmsConfig,
      countsInFirestore: snapshot.countsInFirestore,
      catalogLoading,
      catalogError,
      authReady,
      user,
      isAdmin,
      adminCheckLoading,
      authError,
      signInWithGoogle,
      signOutAdmin,
      refreshCatalog,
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
    }),
    [
      snapshot,
      catalogLoading,
      catalogError,
      authReady,
      user,
      isAdmin,
      adminCheckLoading,
      authError,
      signInWithGoogle,
      signOutAdmin,
      refreshCatalog,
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
    ]
  );

  return (
    <CateringDataContext.Provider value={value}>
      {children}
    </CateringDataContext.Provider>
  );
}

export function useCateringData(): CateringDataContextValue {
  const ctx = useContext(CateringDataContext);
  if (!ctx) {
    throw new Error('useCateringData must be used inside CateringDataProvider');
  }
  return ctx;
}

import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  AddOnItem,
  DEFAULT_ADD_ON_ITEMS,
  DEFAULT_PACKAGE_PRICELISTS,
  PACKAGE_PRICELISTS_RUN_QUERY_URL,
  PackagePricelistItem,
  TierPriceMap,
  fetchLiveAddOnItems,
  fetchLivePackagePricelists,
} from '../data/packagePricelistData';
import {
  DEFAULT_GALLERY_VIDEOS,
  FoodGalleryVideo,
  fetchLiveGalleryVideos,
} from '../data/galleryData';
import {
  DEFAULT_TESTIMONIALS,
  TestimonialItem,
} from '../data/testimonialsData';
import {
  DEFAULT_WEEKLY_MENUS,
  MenuDay,
  MenuPackageId,
  MenuSession,
  WEEKLY_MENU_DAYS,
  WEEKLY_MENU_PACKAGES,
  WeeklyMenuItem,
  fetchLiveWeeklyMenus,
} from '../data/weeklyMenuData';
import {
  FIREBASE_PROJECT_ID,
  FIRESTORE_DATABASE_ID,
  OperationType,
  db,
  handleFirestoreError,
  isFirestoreOfflineError,
} from '../firebase';
import { restGetDocument } from './firestoreRestClient';
import {
  DEFAULT_COVERAGE_AREA_ID,
  DEFAULT_COVERAGE_AREA_NAME,
  DEFAULT_COVERAGE_POLYGON,
  LatLngPoint,
  fetchLiveCoveragePolygon,
  sanitizeCoveragePolygonPoints,
} from '../utils/coverageBoundary';

export interface AdminUserRecord {
  uid: string;
  email: string;
  displayName?: string;
  role: 'admin';
}

export interface CmsConfigState {
  galleryInitialized: boolean;
  testimonialsInitialized: boolean;
}

export interface CateringCatalogSnapshot {
  menus: WeeklyMenuItem[];
  packages: PackagePricelistItem[];
  addOnItems: AddOnItem[];
  galleryVideos: FoodGalleryVideo[];
  testimonials: TestimonialItem[];
  coveragePolygon: LatLngPoint[];
  coverageSyncedLive: boolean;
  cmsConfig: CmsConfigState;
  countsInFirestore: {
    menus: number;
    packages: number;
    addOns: number;
    gallery: number;
    testimonials: number;
  };
}

const VALID_PACKAGE_IDS = new Set<string>(
  WEEKLY_MENU_PACKAGES.map((p) => p.id)
);
const VALID_DAYS = new Set<string>(WEEKLY_MENU_DAYS);
const VALID_SESSIONS = new Set<string>(['Lunch', 'Dinner']);
const SAFE_ID_REGEX = /^[a-zA-Z0-9_-]+$/;

export function buildValidDocId(raw: string, prefix: string, maxLen = 96): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, maxLen);
  if (cleaned && SAFE_ID_REGEX.test(cleaned)) {
    return cleaned;
  }
  return `${prefix}-${Date.now().toString(36)}`;
}

function clampString(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

function clampNonNegInt(value: number, maxVal = 100_000_000): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(maxVal, Math.round(value)));
}

function normalizeTierMap(map: Partial<TierPriceMap> | undefined, fallback: TierPriceMap): TierPriceMap {
  return {
    harian1: clampNonNegInt(typeof map?.harian1 === 'number' ? map.harian1 : fallback.harian1),
    harian2: clampNonNegInt(typeof map?.harian2 === 'number' ? map.harian2 : fallback.harian2),
    makan5: clampNonNegInt(typeof map?.makan5 === 'number' ? map.makan5 : fallback.makan5),
    makan10: clampNonNegInt(typeof map?.makan10 === 'number' ? map.makan10 : fallback.makan10),
    makan20: clampNonNegInt(typeof map?.makan20 === 'number' ? map.makan20 : fallback.makan20),
    makan40: clampNonNegInt(typeof map?.makan40 === 'number' ? map.makan40 : fallback.makan40),
  };
}

function isSafeMediaRef(value: string): boolean {
  const v = value.trim();
  if (!v) return true;
  if (v.startsWith('/') && !v.startsWith('//')) return true;
  try {
    const parsed = new URL(v);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function isSafeImageRef(value: string): boolean {
  const v = value.trim();
  if (!v) return true;
  if (/^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/i.test(v)) {
    return true;
  }
  return isSafeMediaRef(v);
}

export async function checkAdminDocumentExists(uid: string): Promise<boolean> {
  const path = `admins/${uid}`;
  try {
    const restDoc = await restGetDocument('admins', uid);
    return restDoc !== null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchAdminUsers(): Promise<AdminUserRecord[]> {
  const path = 'admins';
  try {
    const q = query(collection(db, path), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        uid: String(data.uid ?? d.id),
        email: String(data.email ?? ''),
        displayName:
          typeof data.displayName === 'string' ? data.displayName : undefined,
        role: 'admin',
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addAdminUserRecord(input: {
  uid: string;
  email: string;
  displayName?: string;
}): Promise<void> {
  const uid = clampString(input.uid, 128);
  if (!uid || !SAFE_ID_REGEX.test(uid)) {
    throw new Error('UID harus berupa huruf, angka, "_" atau "-" (maks 128 karakter).');
  }
  const email = clampString(input.email, 200);
  if (email.length < 3 || !email.includes('@')) {
    throw new Error('Masukkan alamat email Google yang valid.');
  }

  const path = `admins/${uid}`;
  try {
    const ref = doc(db, 'admins', uid);
    const existing = await getDoc(ref);
    const payload: Record<string, unknown> = {
      uid,
      email,
      role: 'admin',
      updatedAt: serverTimestamp(),
      createdAt: existing.exists()
        ? existing.data().createdAt
        : serverTimestamp(),
    };
    const cleanName = input.displayName ? clampString(input.displayName, 120) : '';
    if (cleanName) {
      payload.displayName = cleanName;
    }
    await setDoc(ref, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function removeAdminUserRecord(uid: string): Promise<void> {
  const path = `admins/${uid}`;
  try {
    await deleteDoc(doc(db, 'admins', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

class FirestoreOfflineFallbackError extends Error {
  constructor() {
    super('Firestore client unavailable; using REST/local fallback.');
  }
}

function isOfflineOrUnavailableError(error: unknown): boolean {
  const msg = (
    error instanceof Error ? error.message : String(error)
  ).toLowerCase();
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code).toLowerCase()
      : '';
  return (
    code === 'unavailable' ||
    msg.includes('client is offline') ||
    msg.includes('could not reach cloud firestore') ||
    msg.includes('unavailable')
  );
}

function handleCatalogReadError(
  error: unknown,
  operationType: OperationType,
  path: string
): never {
  if (isOfflineOrUnavailableError(error)) {
    throw new FirestoreOfflineFallbackError();
  }
  handleFirestoreError(error, operationType, path);
}

interface RestFirestoreValue {
  stringValue?: string;
  booleanValue?: boolean;
  integerValue?: string;
  doubleValue?: number;
}

async function fetchCmsConfigAndTestimonialsViaRest(): Promise<{
  cmsConfig: CmsConfigState;
  testimonials: TestimonialItem[];
  testimonialCount: number;
}> {
  let cmsConfig: CmsConfigState = {
    galleryInitialized: false,
    testimonialsInitialized: false,
  };
  let testimonials = DEFAULT_TESTIMONIALS;
  let testimonialCount = 0;

  try {
    const cmsUrl = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/${FIRESTORE_DATABASE_ID}/documents/cms_config/status`;
    const [cmsRes, testiRes] = await Promise.all([
      fetch(cmsUrl),
      fetch(PACKAGE_PRICELISTS_RUN_QUERY_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          structuredQuery: {
            from: [{ collectionId: 'testimonials' }],
            limit: 80,
          },
        }),
      }),
    ]);

    if (cmsRes.ok) {
      const cmsDoc = (await cmsRes.json()) as {
        fields?: Record<string, RestFirestoreValue>;
      };
      if (cmsDoc.fields) {
        cmsConfig = {
          galleryInitialized: Boolean(
            cmsDoc.fields.galleryInitialized?.booleanValue
          ),
          testimonialsInitialized: Boolean(
            cmsDoc.fields.testimonialsInitialized?.booleanValue
          ),
        };
      }
    }

    if (testiRes.ok) {
      const rows = (await testiRes.json()) as Array<{
        document?: {
          name?: string;
          fields?: Record<string, RestFirestoreValue>;
        };
      }>;
      if (Array.isArray(rows)) {
        const parsed = rows
          .map((row) => {
            const fields = row.document?.fields;
            if (!fields) return null;
            const id =
              fields.id?.stringValue?.trim() ??
              row.document?.name?.split('/').pop() ??
              '';
            const name = fields.name?.stringValue?.trim() ?? '';
            const initials = fields.initials?.stringValue?.trim() ?? '';
            const waMessage = fields.waMessage?.stringValue?.trim() ?? '';
            const mindayReply = fields.mindayReply?.stringValue?.trim() ?? '';
            const quote = fields.quote?.stringValue?.trim() ?? '';
            if (!id || !name || !initials || !quote || !waMessage || !mindayReply) {
              return null;
            }
            const rawSort = fields.sortOrder;
            const sortOrder =
              typeof rawSort?.integerValue === 'string'
                ? clampNonNegInt(Number(rawSort.integerValue), 9999)
                : typeof rawSort?.doubleValue === 'number'
                  ? clampNonNegInt(rawSort.doubleValue, 9999)
                  : 99;
            return {
              id,
              name,
              initials,
              area: fields.area?.stringValue?.trim() || 'Yogyakarta',
              packageName:
                fields.packageName?.stringValue?.trim() || 'Paket Reguler',
              badgeText: fields.badgeText?.stringValue?.trim() || 'DAILYCIOUS',
              rating: fields.rating?.stringValue?.trim() || '5.0 ★',
              chatTime: fields.chatTime?.stringValue?.trim() || '12.00',
              replyTime: fields.replyTime?.stringValue?.trim() || '12.02',
              waMessage,
              mindayReply,
              quote,
              sortOrder,
            };
          })
          .filter((x): x is TestimonialItem => x !== null);

        testimonialCount = parsed.length;
        if (cmsConfig.testimonialsInitialized || parsed.length > 0) {
          testimonials = parsed.sort(
            (a, b) => a.sortOrder - b.sortOrder || a.id.localeCompare(b.id)
          );
        }
      }
    }
  } catch {
    // Keep bundled defaults when completely offline
  }

  return { cmsConfig, testimonials, testimonialCount };
}

async function fetchCatalogViaRestFallback(): Promise<CateringCatalogSnapshot> {
  const [menusRes, pkgRes, addOnRes, galleryRes, coverageRes, cmsAndTesti] =
    await Promise.all([
      fetchLiveWeeklyMenus(),
      fetchLivePackagePricelists(),
      fetchLiveAddOnItems(),
      fetchLiveGalleryVideos(),
      fetchLiveCoveragePolygon(),
      fetchCmsConfigAndTestimonialsViaRest(),
    ]);

  return {
    menus: menusRes.items,
    packages: pkgRes.items,
    addOnItems: addOnRes.items,
    galleryVideos:
      cmsAndTesti.cmsConfig.galleryInitialized || galleryRes.syncedLive
        ? galleryRes.items
        : DEFAULT_GALLERY_VIDEOS,
    testimonials: cmsAndTesti.testimonials,
    coveragePolygon: coverageRes.polygon,
    coverageSyncedLive: coverageRes.syncedLive,
    cmsConfig: cmsAndTesti.cmsConfig,
    countsInFirestore: {
      menus: menusRes.syncedLive ? menusRes.items.length : 0,
      packages: pkgRes.syncedLive ? pkgRes.items.length : 0,
      addOns: addOnRes.syncedLive ? addOnRes.items.length : 0,
      gallery: galleryRes.syncedLive ? galleryRes.items.length : 0,
      testimonials: cmsAndTesti.testimonialCount,
    },
  };
}

export async function fetchCateringCatalog(): Promise<CateringCatalogSnapshot> {
  // All catalog reads are public one-time queries (no onSnapshot needed).
  // Fetching via Firestore REST avoids opening WebChannel Listen streams that
  // log spurious [code=unavailable] errors in preview/proxy environments.
  return fetchCatalogViaRestFallback();
}

export async function fetchCateringCatalogViaSdk(): Promise<CateringCatalogSnapshot> {
  let snaps;
  try {
    snaps = await Promise.all([
      getDoc(doc(db, 'cms_config', 'status')).catch((error) =>
        handleCatalogReadError(error, OperationType.GET, 'cms_config/status')
      ),
      getDocs(query(collection(db, 'weekly_menus'), limit(150))).catch((error) =>
        handleCatalogReadError(error, OperationType.LIST, 'weekly_menus')
      ),
      getDocs(query(collection(db, 'package_pricelists'), limit(20))).catch(
        (error) =>
          handleCatalogReadError(error, OperationType.LIST, 'package_pricelists')
      ),
      getDocs(query(collection(db, 'add_on_items'), limit(40))).catch((error) =>
        handleCatalogReadError(error, OperationType.LIST, 'add_on_items')
      ),
      getDocs(
        query(
          collection(db, 'food_gallery_videos'),
          orderBy('sortOrder', 'asc'),
          limit(80)
        )
      ).catch((error) =>
        handleCatalogReadError(error, OperationType.LIST, 'food_gallery_videos')
      ),
      getDocs(
        query(
          collection(db, 'testimonials'),
          orderBy('sortOrder', 'asc'),
          limit(80)
        )
      ).catch((error) =>
        handleCatalogReadError(error, OperationType.LIST, 'testimonials')
      ),
      getDoc(doc(db, 'coverage_areas', DEFAULT_COVERAGE_AREA_ID)).catch(
        (error) =>
          handleCatalogReadError(
            error,
            OperationType.GET,
            `coverage_areas/${DEFAULT_COVERAGE_AREA_ID}`
          )
      ),
    ]);
  } catch (error) {
    if (error instanceof FirestoreOfflineFallbackError) {
      return fetchCatalogViaRestFallback();
    }
    throw error;
  }

  const [
    configSnap,
    menusSnap,
    packagesSnap,
    addOnsSnap,
    gallerySnap,
    testimonialsSnap,
    coverageSnap,
  ] = snaps;

  let cmsConfig: CmsConfigState = {
    galleryInitialized: false,
    testimonialsInitialized: false,
  };
  if (configSnap.exists()) {
    const data = configSnap.data();
    cmsConfig = {
      galleryInitialized: Boolean(data.galleryInitialized),
      testimonialsInitialized: Boolean(data.testimonialsInitialized),
    };
  }

  // 1. Weekly Menus
  const menuDocs: WeeklyMenuItem[] = menusSnap.docs
    .map((d) => {
      const data = d.data();
      const id = String(data.id ?? d.id).trim();
      const packageId = String(data.packageId ?? '').trim();
      const day = String(data.day ?? '').trim();
      const session = String(data.session ?? '').trim();
      const name = String(data.name ?? '').trim();
      const description = String(data.description ?? '').trim();
      const note = String(data.note ?? '').trim();
      if (
        !id ||
        !VALID_PACKAGE_IDS.has(packageId) ||
        !VALID_DAYS.has(day) ||
        !VALID_SESSIONS.has(session) ||
        !name ||
        !description
      ) {
        return null;
      }
      return {
        id,
        packageId: packageId as MenuPackageId,
        day: day as MenuDay,
        session: session as MenuSession,
        name,
        description,
        note,
      };
    })
    .filter((x): x is WeeklyMenuItem => x !== null);

  const menuMap = new Map<string, WeeklyMenuItem>();
  for (const base of DEFAULT_WEEKLY_MENUS) {
    menuMap.set(base.id, base);
  }
  for (const remote of menuDocs) {
    menuMap.set(remote.id, remote);
  }

  // 2. Package Pricelists
  const packageDocs: PackagePricelistItem[] = packagesSnap.docs
      .map((d) => {
        const data = d.data();
        const id = String(data.id ?? d.id).trim();
        if (!VALID_PACKAGE_IDS.has(id)) return null;
        const base =
          DEFAULT_PACKAGE_PRICELISTS.find((p) => p.id === id) ??
          DEFAULT_PACKAGE_PRICELISTS[0];
        const rawImage = typeof data.image === 'string' ? data.image.trim() : '';
        return {
          id: id as MenuPackageId,
          name:
            typeof data.name === 'string' && data.name.trim()
              ? data.name.trim()
              : base.name,
          tagline:
            typeof data.tagline === 'string' && data.tagline.trim()
              ? data.tagline.trim()
              : base.tagline,
          summary:
            typeof data.summary === 'string' && data.summary.trim()
              ? data.summary.trim()
              : base.summary,
          image: rawImage && isSafeMediaRef(rawImage) ? rawImage : base.image,
          imageAlt:
            typeof data.imageAlt === 'string' && data.imageAlt.trim()
              ? data.imageAlt.trim()
              : base.imageAlt,
          reusable: normalizeTierMap(
            data.reusable as Partial<TierPriceMap> | undefined,
            base.reusable
          ),
          disposable: normalizeTierMap(
            data.disposable as Partial<TierPriceMap> | undefined,
            base.disposable
          ),
        };
      })
      .filter((x): x is PackagePricelistItem => x !== null);

  const packageById = new Map<string, PackagePricelistItem>();
  for (const remote of packageDocs) {
    packageById.set(remote.id, remote);
  }
  const mergedPackages = DEFAULT_PACKAGE_PRICELISTS.map(
    (base) => packageById.get(base.id) ?? base
  );

  // 3. Add-On Items
  const addOnDocs: AddOnItem[] = addOnsSnap.docs
    .map((d) => {
      const data = d.data();
      const id = String(data.id ?? d.id).trim();
      const name = typeof data.name === 'string' ? data.name.trim() : '';
      const price =
        typeof data.price === 'number' && Number.isFinite(data.price)
          ? clampNonNegInt(data.price)
          : null;
      const sortOrder =
        typeof data.sortOrder === 'number' && Number.isFinite(data.sortOrder)
          ? clampNonNegInt(data.sortOrder, 9999)
          : 99;
      if (!id || !name || price === null) return null;
      return { id, name, price, sortOrder };
    })
    .filter((x): x is AddOnItem => x !== null);

  const addOnMap = new Map<string, AddOnItem>();
  for (const base of DEFAULT_ADD_ON_ITEMS) {
    addOnMap.set(base.id, base);
  }
  for (const remote of addOnDocs) {
    addOnMap.set(remote.id, remote);
  }
  const mergedAddOns = Array.from(addOnMap.values()).sort(
    (a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name)
  );

  // 4. Food Gallery Videos
  const galleryDocs: FoodGalleryVideo[] = gallerySnap.docs
    .map((d) => {
      const data = d.data();
      const id = String(data.id ?? d.id).trim();
      const title = typeof data.title === 'string' ? data.title.trim() : '';
      const caption =
        typeof data.caption === 'string' ? data.caption.trim() : '';
      const category =
        typeof data.category === 'string' && data.category.trim()
          ? data.category.trim()
          : 'Paket Reguler';
      const duration =
        typeof data.duration === 'string' && data.duration.trim()
          ? data.duration.trim()
          : 'Story';
      const packageTag =
        typeof data.packageTag === 'string' ? data.packageTag.trim() : '';
      const videoUrl =
        typeof data.videoUrl === 'string' ? data.videoUrl.trim() : '';
      const thumbnailUrl =
        typeof data.thumbnailUrl === 'string' ? data.thumbnailUrl.trim() : '';
      const sortOrder =
        typeof data.sortOrder === 'number' && Number.isFinite(data.sortOrder)
          ? clampNonNegInt(data.sortOrder, 9999)
          : 99;
      if (!id || !title || !caption) return null;
      return {
        id,
        title,
        caption,
        category,
        duration,
        packageTag,
        videoUrl: isSafeMediaRef(videoUrl) ? videoUrl : '',
        thumbnailUrl: isSafeImageRef(thumbnailUrl) ? thumbnailUrl : '',
        sortOrder,
      };
    })
    .filter((x): x is FoodGalleryVideo => x !== null);

  const finalGallery =
    cmsConfig.galleryInitialized || galleryDocs.length > 0
      ? galleryDocs.sort(
          (a, b) => a.sortOrder - b.sortOrder || a.id.localeCompare(b.id)
        )
      : DEFAULT_GALLERY_VIDEOS;

  // 5. Testimonials
  const testimonialDocs: TestimonialItem[] = testimonialsSnap.docs
    .map((d) => {
      const data = d.data();
      const id = String(data.id ?? d.id).trim();
      const name = typeof data.name === 'string' ? data.name.trim() : '';
      const initials =
        typeof data.initials === 'string' ? data.initials.trim() : '';
      const area = typeof data.area === 'string' ? data.area.trim() : '';
      const packageName =
        typeof data.packageName === 'string' ? data.packageName.trim() : '';
      const badgeText =
        typeof data.badgeText === 'string' ? data.badgeText.trim() : '';
      const rating =
        typeof data.rating === 'string' ? data.rating.trim() : '5.0 ★';
      const chatTime =
        typeof data.chatTime === 'string' ? data.chatTime.trim() : '12.00';
      const replyTime =
        typeof data.replyTime === 'string' ? data.replyTime.trim() : '12.02';
      const waMessage =
        typeof data.waMessage === 'string' ? data.waMessage.trim() : '';
      const mindayReply =
        typeof data.mindayReply === 'string' ? data.mindayReply.trim() : '';
      const quote = typeof data.quote === 'string' ? data.quote.trim() : '';
      const sortOrder =
        typeof data.sortOrder === 'number' && Number.isFinite(data.sortOrder)
          ? clampNonNegInt(data.sortOrder, 9999)
          : 99;
      if (!id || !name || !initials || !quote || !waMessage || !mindayReply) {
        return null;
      }
      return {
        id,
        name,
        initials,
        area: area || 'Yogyakarta',
        packageName: packageName || 'Paket Reguler',
        badgeText: badgeText || 'DAILYCIOUS',
        rating,
        chatTime,
        replyTime,
        waMessage,
        mindayReply,
        quote,
        sortOrder,
      };
    })
    .filter((x): x is TestimonialItem => x !== null);

  const finalTestimonials =
    cmsConfig.testimonialsInitialized || testimonialDocs.length > 0
      ? testimonialDocs.sort(
          (a, b) => a.sortOrder - b.sortOrder || a.id.localeCompare(b.id)
        )
      : DEFAULT_TESTIMONIALS;

  // 6. Coverage Area Polygon
  let coveragePolygon: LatLngPoint[] = DEFAULT_COVERAGE_POLYGON;
  let coverageSyncedLive = false;
  if (coverageSnap.exists()) {
    const cleaned = sanitizeCoveragePolygonPoints(coverageSnap.data().points);
    if (cleaned.length >= 3) {
      coveragePolygon = cleaned;
      coverageSyncedLive = true;
    }
  }

  return {
    menus: Array.from(menuMap.values()),
    packages: mergedPackages,
    addOnItems: mergedAddOns,
    galleryVideos: finalGallery,
    testimonials: finalTestimonials,
    coveragePolygon,
    coverageSyncedLive,
    cmsConfig,
    countsInFirestore: {
      menus: menuDocs.length,
      packages: packageDocs.length,
      addOns: addOnDocs.length,
      gallery: galleryDocs.length,
      testimonials: testimonialDocs.length,
    },
  };
}

// --- Admin Write Operations ---

export function normalizeWeeklyMenuItem(item: WeeklyMenuItem): WeeklyMenuItem {
  const id = buildValidDocId(
    item.id,
    `${item.packageId}-${item.day}-${item.session}`,
    100
  );
  if (!VALID_PACKAGE_IDS.has(item.packageId)) {
    throw new Error('Paket menu tidak valid.');
  }
  if (!VALID_DAYS.has(item.day)) {
    throw new Error('Hari menu tidak valid.');
  }
  if (!VALID_SESSIONS.has(item.session)) {
    throw new Error('Sesi makan tidak valid.');
  }
  const name = clampString(item.name, 120);
  const description = clampString(item.description, 400);
  const note = clampString(item.note ?? '', 200);
  if (!name || !description) {
    throw new Error('Nama hidangan dan deskripsi menu wajib diisi.');
  }
  return {
    id,
    packageId: item.packageId,
    day: item.day,
    session: item.session,
    name,
    description,
    note,
  };
}

function prepareWeeklyMenuPayload(item: WeeklyMenuItem) {
  const clean = normalizeWeeklyMenuItem(item);
  return {
    ...clean,
    updatedAt: serverTimestamp(),
  };
}

export async function saveWeeklyMenuItem(
  item: WeeklyMenuItem
): Promise<WeeklyMenuItem> {
  const clean = normalizeWeeklyMenuItem(item);
  const payload = {
    ...clean,
    updatedAt: serverTimestamp(),
  };
  const path = `weekly_menus/${clean.id}`;
  try {
    await setDoc(doc(db, 'weekly_menus', clean.id), payload);
    return clean;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveWeeklyMenuItemsBatch(
  items: WeeklyMenuItem[]
): Promise<WeeklyMenuItem[]> {
  if (!Array.isArray(items) || items.length === 0) {
    return [];
  }
  if (items.length > 400) {
    throw new Error('Maksimal 400 item menu per penyimpanan massal.');
  }

  const dedupedById = new Map<string, WeeklyMenuItem>();
  for (const item of items) {
    const clean = normalizeWeeklyMenuItem(item);
    dedupedById.set(clean.id, clean);
  }

  const path = 'weekly_menus';
  try {
    const batch = writeBatch(db);
    const savedItems: WeeklyMenuItem[] = [];
    for (const [id, clean] of dedupedById.entries()) {
      batch.set(doc(db, 'weekly_menus', id), {
        ...clean,
        updatedAt: serverTimestamp(),
      });
      savedItems.push(clean);
    }
    await batch.commit();
    return savedItems;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteWeeklyMenuItem(menuId: string): Promise<void> {
  const path = `weekly_menus/${menuId}`;
  try {
    await deleteDoc(doc(db, 'weekly_menus', menuId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function savePackagePricelist(
  pkg: PackagePricelistItem
): Promise<PackagePricelistItem> {
  if (!VALID_PACKAGE_IDS.has(pkg.id)) {
    throw new Error('ID paket tidak valid.');
  }
  const base =
    DEFAULT_PACKAGE_PRICELISTS.find((p) => p.id === pkg.id) ??
    DEFAULT_PACKAGE_PRICELISTS[0];
  const name = clampString(pkg.name, 80);
  const tagline = clampString(pkg.tagline, 120);
  const summary = clampString(pkg.summary, 400);
  const image = clampString(pkg.image ?? '', 500);
  const imageAlt = clampString(pkg.imageAlt ?? `Foto sajian ${name}`, 200);

  if (!name || !tagline || !summary) {
    throw new Error('Nama paket, tagline, dan ringkasan isi wajib diisi.');
  }
  if (image && !isSafeMediaRef(image)) {
    throw new Error('URL foto paket harus diawali https:// atau /.');
  }

  const cleanPkg: PackagePricelistItem = {
    id: pkg.id,
    name,
    tagline,
    summary,
    image,
    imageAlt,
    reusable: normalizeTierMap(pkg.reusable, base.reusable),
    disposable: normalizeTierMap(pkg.disposable, base.disposable),
  };

  const path = `package_pricelists/${pkg.id}`;
  try {
    await setDoc(doc(db, 'package_pricelists', pkg.id), {
      ...cleanPkg,
      updatedAt: serverTimestamp(),
    });
    return cleanPkg;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveAddOnItem(item: AddOnItem): Promise<AddOnItem> {
  const id = buildValidDocId(item.id, 'addon', 80);
  const name = clampString(item.name, 80);
  if (!name) {
    throw new Error('Nama item add-on wajib diisi.');
  }
  const cleanAddOn: AddOnItem = {
    id,
    name,
    price: clampNonNegInt(item.price, 100_000_000),
    sortOrder: clampNonNegInt(item.sortOrder, 9999),
  };
  const payload = {
    ...cleanAddOn,
    updatedAt: serverTimestamp(),
  };
  const path = `add_on_items/${id}`;
  try {
    await setDoc(doc(db, 'add_on_items', id), payload);
    return cleanAddOn;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteAddOnItem(addOnId: string): Promise<void> {
  const path = `add_on_items/${addOnId}`;
  try {
    await deleteDoc(doc(db, 'add_on_items', addOnId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

function normalizeGalleryVideoItem(video: FoodGalleryVideo): FoodGalleryVideo {
  const id = buildValidDocId(video.id, 'vid', 100);
  const title = clampString(video.title, 160);
  const caption = clampString(video.caption, 500);
  const category = clampString(video.category || 'Paket Reguler', 80);
  const duration = clampString(video.duration || 'Story', 40);
  const packageTag = clampString(video.packageTag ?? '', 60);
  const videoUrl = clampString(video.videoUrl ?? '', 500);
  const rawThumb = (video.thumbnailUrl ?? '').trim();

  if (!title || !caption || !category || !duration) {
    throw new Error('Judul, deskripsi, kategori, dan label durasi galeri wajib diisi.');
  }
  if (videoUrl && !isSafeMediaRef(videoUrl)) {
    throw new Error('Link video harus diawali https:// atau /.');
  }
  if (rawThumb && !isSafeImageRef(rawThumb)) {
    throw new Error('Cover video harus berupa file gambar (JPG/PNG/WEBP) atau link https:// atau /.');
  }
  if (rawThumb.startsWith('data:image/') && rawThumb.length > 120_000) {
    throw new Error('Ukuran file cover video terlalu besar setelah kompresi.');
  }
  if (!rawThumb.startsWith('data:image/') && rawThumb.length > 500) {
    throw new Error('Link URL cover video maksimal 500 karakter.');
  }

  return {
    id,
    title,
    caption,
    category,
    duration,
    packageTag,
    videoUrl,
    thumbnailUrl: rawThumb,
    sortOrder: clampNonNegInt(video.sortOrder, 9999),
  };
}

function prepareGalleryPayload(video: FoodGalleryVideo) {
  return {
    ...normalizeGalleryVideoItem(video),
    updatedAt: serverTimestamp(),
  };
}

export async function saveGalleryVideo(
  video: FoodGalleryVideo,
  cmsConfig: CmsConfigState
): Promise<FoodGalleryVideo> {
  const clean = normalizeGalleryVideoItem(video);
  const payload = {
    ...clean,
    updatedAt: serverTimestamp(),
  };
  const path = `food_gallery_videos/${clean.id}`;
  try {
    if (!cmsConfig.galleryInitialized) {
      const batch = writeBatch(db);
      for (const def of DEFAULT_GALLERY_VIDEOS) {
        if (def.id !== clean.id) {
          batch.set(
            doc(db, 'food_gallery_videos', def.id),
            prepareGalleryPayload(def)
          );
        }
      }
      batch.set(doc(db, 'food_gallery_videos', clean.id), payload);
      batch.set(doc(db, 'cms_config', 'status'), {
        galleryInitialized: true,
        testimonialsInitialized: cmsConfig.testimonialsInitialized,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
    } else {
      await setDoc(doc(db, 'food_gallery_videos', clean.id), payload);
    }
    return clean;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteGalleryVideo(
  videoId: string,
  cmsConfig: CmsConfigState
): Promise<void> {
  const path = `food_gallery_videos/${videoId}`;
  try {
    if (!cmsConfig.galleryInitialized) {
      const batch = writeBatch(db);
      for (const def of DEFAULT_GALLERY_VIDEOS) {
        if (def.id !== videoId) {
          batch.set(
            doc(db, 'food_gallery_videos', def.id),
            prepareGalleryPayload(def)
          );
        }
      }
      batch.set(doc(db, 'cms_config', 'status'), {
        galleryInitialized: true,
        testimonialsInitialized: cmsConfig.testimonialsInitialized,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
    } else {
      await deleteDoc(doc(db, 'food_gallery_videos', videoId));
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

function normalizeTestimonialItem(item: TestimonialItem): TestimonialItem {
  const id = buildValidDocId(item.id, 'testi', 100);
  const name = clampString(item.name, 80);
  const fallbackInitials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
    .slice(0, 4);
  const initials = clampString(
    item.initials || fallbackInitials || 'DC',
    4
  ).toUpperCase();
  const area = clampString(item.area || 'Yogyakarta', 80);
  const packageName = clampString(item.packageName || 'Paket Reguler', 80);
  const badgeText = clampString(item.badgeText || 'TERBUKTI', 30).toUpperCase();
  const rating = clampString(item.rating || '5.0 ★', 20);
  const chatTime = clampString(item.chatTime || '12.00', 20);
  const replyTime = clampString(item.replyTime || '12.02', 20);
  const waMessage = clampString(item.waMessage, 600);
  const mindayReply = clampString(item.mindayReply, 600);
  const quote = clampString(item.quote, 600);

  if (!name || !waMessage || !mindayReply || !quote) {
    throw new Error('Nama pelanggan, kutipan ulasan, chat pelanggan, dan balasan Minday wajib diisi.');
  }

  return {
    id,
    name,
    initials,
    area,
    packageName,
    badgeText,
    rating,
    chatTime,
    replyTime,
    waMessage,
    mindayReply,
    quote,
    sortOrder: clampNonNegInt(item.sortOrder, 9999),
  };
}

function prepareTestimonialPayload(item: TestimonialItem) {
  return {
    ...normalizeTestimonialItem(item),
    updatedAt: serverTimestamp(),
  };
}

export async function saveTestimonial(
  item: TestimonialItem,
  cmsConfig: CmsConfigState
): Promise<TestimonialItem> {
  const clean = normalizeTestimonialItem(item);
  const payload = {
    ...clean,
    updatedAt: serverTimestamp(),
  };
  const path = `testimonials/${clean.id}`;
  try {
    if (!cmsConfig.testimonialsInitialized) {
      const batch = writeBatch(db);
      for (const def of DEFAULT_TESTIMONIALS) {
        if (def.id !== clean.id) {
          batch.set(
            doc(db, 'testimonials', def.id),
            prepareTestimonialPayload(def)
          );
        }
      }
      batch.set(doc(db, 'testimonials', clean.id), payload);
      batch.set(doc(db, 'cms_config', 'status'), {
        galleryInitialized: cmsConfig.galleryInitialized,
        testimonialsInitialized: true,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
    } else {
      await setDoc(doc(db, 'testimonials', clean.id), payload);
    }
    return clean;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteTestimonial(
  testimonialId: string,
  cmsConfig: CmsConfigState
): Promise<void> {
  const path = `testimonials/${testimonialId}`;
  try {
    if (!cmsConfig.testimonialsInitialized) {
      const batch = writeBatch(db);
      for (const def of DEFAULT_TESTIMONIALS) {
        if (def.id !== testimonialId) {
          batch.set(
            doc(db, 'testimonials', def.id),
            prepareTestimonialPayload(def)
          );
        }
      }
      batch.set(doc(db, 'cms_config', 'status'), {
        galleryInitialized: cmsConfig.galleryInitialized,
        testimonialsInitialized: true,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
    } else {
      await deleteDoc(doc(db, 'testimonials', testimonialId));
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveCoveragePolygon(
  points: LatLngPoint[],
  name = DEFAULT_COVERAGE_AREA_NAME
): Promise<LatLngPoint[]> {
  if (!Array.isArray(points)) {
    throw new Error('Data titik poligon batas area tidak valid.');
  }
  if (points.length > 500) {
    throw new Error('Maksimal 500 titik koordinat pada garis batas area.');
  }
  const cleanPoints = sanitizeCoveragePolygonPoints(points);
  if (cleanPoints.length < 3) {
    throw new Error('Garis batas area minimal harus memiliki 3 titik koordinat.');
  }

  const areaName =
    clampString(name, 120) || DEFAULT_COVERAGE_AREA_NAME;
  const path = `coverage_areas/${DEFAULT_COVERAGE_AREA_ID}`;
  try {
    await setDoc(doc(db, 'coverage_areas', DEFAULT_COVERAGE_AREA_ID), {
      id: DEFAULT_COVERAGE_AREA_ID,
      name: areaName,
      points: cleanPoints,
      updatedAt: serverTimestamp(),
    });
    return cleanPoints;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function seedMissingDefaultsToFirestore(
  current: CateringCatalogSnapshot
): Promise<{ seededCount: number }> {
  const path = 'cms_config/status';
  try {
    const [
      existingMenusSnap,
      existingPkgsSnap,
      existingAddOnsSnap,
      existingGallerySnap,
      existingTestiSnap,
      existingCoverageSnap,
    ] = await Promise.all([
      getDocs(query(collection(db, 'weekly_menus'), limit(150))),
      getDocs(query(collection(db, 'package_pricelists'), limit(20))),
      getDocs(query(collection(db, 'add_on_items'), limit(40))),
      getDocs(query(collection(db, 'food_gallery_videos'), limit(80))),
      getDocs(query(collection(db, 'testimonials'), limit(80))),
      getDoc(doc(db, 'coverage_areas', DEFAULT_COVERAGE_AREA_ID)),
    ]);

    const menuIds = new Set(existingMenusSnap.docs.map((d) => d.id));
    const pkgIds = new Set(existingPkgsSnap.docs.map((d) => d.id));
    const addOnIds = new Set(existingAddOnsSnap.docs.map((d) => d.id));
    const galleryIds = new Set(existingGallerySnap.docs.map((d) => d.id));
    const testiIds = new Set(existingTestiSnap.docs.map((d) => d.id));

    const batch = writeBatch(db);
    let ops = 0;

    for (const m of DEFAULT_WEEKLY_MENUS) {
      if (!menuIds.has(m.id)) {
        batch.set(doc(db, 'weekly_menus', m.id), prepareWeeklyMenuPayload(m));
        ops++;
      }
    }

    for (const p of DEFAULT_PACKAGE_PRICELISTS) {
      if (!pkgIds.has(p.id)) {
        batch.set(doc(db, 'package_pricelists', p.id), {
          ...p,
          updatedAt: serverTimestamp(),
        });
        ops++;
      }
    }

    for (const a of DEFAULT_ADD_ON_ITEMS) {
      if (!addOnIds.has(a.id)) {
        batch.set(doc(db, 'add_on_items', a.id), {
          ...a,
          updatedAt: serverTimestamp(),
        });
        ops++;
      }
    }

    if (!current.cmsConfig.galleryInitialized && galleryIds.size === 0) {
      for (const g of DEFAULT_GALLERY_VIDEOS) {
        batch.set(doc(db, 'food_gallery_videos', g.id), prepareGalleryPayload(g));
        ops++;
      }
    }

    if (!current.cmsConfig.testimonialsInitialized && testiIds.size === 0) {
      for (const t of DEFAULT_TESTIMONIALS) {
        batch.set(doc(db, 'testimonials', t.id), prepareTestimonialPayload(t));
        ops++;
      }
    }

    if (!existingCoverageSnap.exists()) {
      batch.set(doc(db, 'coverage_areas', DEFAULT_COVERAGE_AREA_ID), {
        id: DEFAULT_COVERAGE_AREA_ID,
        name: DEFAULT_COVERAGE_AREA_NAME,
        points: sanitizeCoveragePolygonPoints(DEFAULT_COVERAGE_POLYGON),
        updatedAt: serverTimestamp(),
      });
      ops++;
    }

    batch.set(doc(db, 'cms_config', 'status'), {
      galleryInitialized: true,
      testimonialsInitialized: true,
      updatedAt: serverTimestamp(),
    });
    ops++;

    await batch.commit();
    return { seededCount: ops };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

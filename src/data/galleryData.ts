import { PACKAGE_PRICELISTS_RUN_QUERY_URL } from './packagePricelistData';
import { MenuPackageId } from './weeklyMenuData';

export interface FoodGalleryVideo {
  id: string;
  title: string;
  caption: string;
  category: string;
  duration: string;
  packageTag: string;
  videoUrl: string;
  thumbnailUrl: string;
  sortOrder: number;
}

export const GALLERY_CATEGORIES = [
  'Semua',
  'Paket Reguler',
  'Paket Funsize',
  'Paket Bigsize',
  'Paket Fampack',
  'Paket Diet',
  'Paket Funhealthy',
  'Paket Freshealthy',
] as const;

export const DEFAULT_GALLERY_VIDEOS: FoodGalleryVideo[] = [
  {
    id: 'vid_paket_reguler',
    title: 'Menu Harian Paket Reguler — Telur Puyuh Sambal Kemangi',
    caption:
      'Porsi makan harian seimbang dengan nasi putih, lauk utama, sayur kacang bumbu kuning, buah shine muscat, sambal, dan kerupuk.',
    category: 'Paket Reguler',
    duration: 'Story',
    packageTag: 'Lunch',
    videoUrl:
      'https://drive.google.com/file/d/1bHS5xOHRRriUftyRUFnqtZwK6Lg4x4TS/view?usp=sharing',
    thumbnailUrl:
      'https://drive.google.com/thumbnail?id=1bHS5xOHRRriUftyRUFnqtZwK6Lg4x4TS&sz=w1200',
    sortOrder: 0,
  },
  {
    id: 'vid_paket_funsize',
    title: 'Menu Harian Paket Funsize — Telur Dadar Kuah Mangut',
    caption:
      'Porsi pas untuk aktivitas harian dengan nasi, lauk, dan sayur oseng mie.',
    category: 'Paket Funsize',
    duration: 'Story',
    packageTag: 'Lunch',
    videoUrl:
      'https://drive.google.com/file/d/1hEzgaIkSlHZQKDZUulAhD2Okvk1GoHS7/view?usp=sharing',
    thumbnailUrl:
      'https://drive.google.com/thumbnail?id=1hEzgaIkSlHZQKDZUulAhD2Okvk1GoHS7&sz=w1200',
    sortOrder: 1,
  },
  {
    id: 'vid_paket_bigsize',
    title: 'Menu Harian Paket Bigsize — Rolade Kuah Cuka',
    caption:
      'Sajian porsi besar dengan karbo porsi besar, lauk porsi besar, 2 macam sayur orak-arik dan sayur kuah pakcoy, buah melon, dan juga sambal untuk kebutuhan energi harian maksimal.',
    category: 'Paket Bigsize',
    duration: 'Story',
    packageTag: 'Lunch',
    videoUrl:
      'https://drive.google.com/file/d/1FnMjUnhJsuX02fShdiHE01LmYS9msGwu/view?usp=sharing',
    thumbnailUrl:
      'https://drive.google.com/thumbnail?id=1FnMjUnhJsuX02fShdiHE01LmYS9msGwu&sz=w1200',
    sortOrder: 2,
  },
  {
    id: 'vid_paket_fampack',
    title: 'Menu Harian Paket Fampack — Ayam Lada Hitam',
    caption:
      'Paket lauk tanpa nasi dengan 2 macam sayur kuah kare dan capcay rasa rumahan siap santap.',
    category: 'Paket Fampack',
    duration: 'Story',
    packageTag: 'Lunch',
    videoUrl:
      'https://drive.google.com/file/d/1ayZaZ93iA20JZWh87DpDwvZB8yrKceow/view?usp=sharing',
    thumbnailUrl:
      'https://drive.google.com/thumbnail?id=1ayZaZ93iA20JZWh87DpDwvZB8yrKceow&sz=w1200',
    sortOrder: 3,
  },
  {
    id: 'vid_paket_diet',
    title: 'Menu Harian Paket Diet — Ayam Bumbu Rujak',
    caption:
      'Menu rendah lemak dan low calorie dengan nasi merah, lauk, rebusan sayur, dan juga sambal untuk kebutuhan diet tapi tidak hambar.',
    category: 'Paket Diet',
    duration: 'Story',
    packageTag: 'Dinner',
    videoUrl:
      'https://drive.google.com/file/d/1kLL0JAIPwa_89yXfk-yd8o_DHeRzcjKD/view?usp=sharing',
    thumbnailUrl:
      'https://drive.google.com/thumbnail?id=1kLL0JAIPwa_89yXfk-yd8o_DHeRzcjKD&sz=w1200',
    sortOrder: 4,
  },
  {
    id: 'vid_paket_funhealthy',
    title: 'Menu Harian Paket Funhealthy — Chicken Karage Saus Mayo',
    caption:
      'Kombinasi menu sehat rendah minyak dengan nasi merah, lauk, dan sayur oseng kol beserta jus blueberry sebagai pelengkap.',
    category: 'Paket Funhealthy',
    duration: 'Story',
    packageTag: 'Dinner',
    videoUrl:
      'https://drive.google.com/file/d/1hRQsWSqZz1v8p_DXNSkxa_dC4yyp6XtA/view?usp=sharing',
    thumbnailUrl:
      'https://drive.google.com/thumbnail?id=1hRQsWSqZz1v8p_DXNSkxa_dC4yyp6XtA&sz=w1200',
    sortOrder: 5,
  },
  {
    id: 'vid_paket_freshealthy',
    title: 'Menu Harian Paket Freshealthy — Perkedel',
    caption:
      'Perpaduan hidangan rendah lemak tapi tetap kenyang: nasi merah, lauk porsi besar, sayur sop baso, sambal, buah melon, dan asupan strawberry juice.',
    category: 'Paket Freshealthy',
    duration: 'Story',
    packageTag: 'Lunch',
    videoUrl:
      'https://drive.google.com/file/d/1H7b16SOxv0wRz0Y1ZHjJ12wGelPvDniT/view?usp=sharing',
    thumbnailUrl:
      'https://drive.google.com/thumbnail?id=1H7b16SOxv0wRz0Y1ZHjJ12wGelPvDniT&sz=w1200',
    sortOrder: 6,
  },
];

interface FirestoreValue {
  stringValue?: string;
  integerValue?: string;
  doubleValue?: number;
}

interface FirestoreRunQueryRow {
  document?: {
    name?: string;
    fields?: Record<string, FirestoreValue>;
  };
}

function cleanCopy(text: string): string {
  return text
    .replace(/\s{2,}/g, ' ')
    .replace(/\banda\b/gi, 'Dailycious')
    .replace(/\badmin\b/gi, 'Minday')
    .trim();
}

function parseSortOrder(val: FirestoreValue | undefined): number | null {
  if (!val) return null;
  if (typeof val.integerValue === 'string') {
    const num = Number(val.integerValue);
    return Number.isFinite(num)
      ? Math.max(0, Math.min(9999, Math.round(num)))
      : null;
  }
  if (typeof val.doubleValue === 'number' && Number.isFinite(val.doubleValue)) {
    return Math.max(0, Math.min(9999, Math.round(val.doubleValue)));
  }
  return null;
}

function isSafeMediaRef(value: string): boolean {
  if (!value) return true;
  if (value.startsWith('/') && !value.startsWith('//')) return true;
  if (/^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/i.test(value)) {
    return true;
  }
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export async function fetchLiveGalleryVideos(
  signal?: AbortSignal
): Promise<{ items: FoodGalleryVideo[]; syncedLive: boolean }> {
  try {
    const res = await fetch(PACKAGE_PRICELISTS_RUN_QUERY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: 'food_gallery_videos' }],
          limit: 60,
        },
      }),
      signal,
    });

    if (!res.ok) {
      return { items: DEFAULT_GALLERY_VIDEOS, syncedLive: false };
    }

    const rows = (await res.json()) as FirestoreRunQueryRow[];
    if (!Array.isArray(rows) || rows.length === 0) {
      return { items: DEFAULT_GALLERY_VIDEOS, syncedLive: false };
    }

    const list: FoodGalleryVideo[] = [];
    for (const row of rows) {
      const fields = row.document?.fields;
      if (!fields) continue;

      const id =
        fields.id?.stringValue?.trim() ??
        row.document?.name?.split('/').pop() ??
        '';
      const title = fields.title?.stringValue
        ? cleanCopy(fields.title.stringValue)
        : '';
      const caption = fields.caption?.stringValue
        ? cleanCopy(fields.caption.stringValue)
        : '';
      const category = fields.category?.stringValue
        ? cleanCopy(fields.category.stringValue)
        : 'Paket Reguler';
      const duration = fields.duration?.stringValue?.trim() || 'Story';
      const packageTag = fields.packageTag?.stringValue
        ? cleanCopy(fields.packageTag.stringValue)
        : '';
      const videoUrl = fields.videoUrl?.stringValue?.trim() ?? '';
      const thumbnailUrl = fields.thumbnailUrl?.stringValue?.trim() ?? '';
      const sortOrder = parseSortOrder(fields.sortOrder) ?? 99;

      if (!id || !title || !caption) continue;

      list.push({
        id,
        title,
        caption,
        category,
        duration,
        packageTag,
        videoUrl: isSafeMediaRef(videoUrl) ? videoUrl : '',
        thumbnailUrl: isSafeMediaRef(thumbnailUrl) ? thumbnailUrl : '',
        sortOrder,
      });
    }

    if (list.length === 0) {
      return { items: DEFAULT_GALLERY_VIDEOS, syncedLive: false };
    }

    list.sort((a, b) => a.sortOrder - b.sortOrder || a.id.localeCompare(b.id));
    return { items: list, syncedLive: true };
  } catch {
    return { items: DEFAULT_GALLERY_VIDEOS, syncedLive: false };
  }
}

export function extractGoogleDriveId(url: string): string | null {
  const trimmed = url.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase();
    if (host.includes('drive.google.com')) {
      const fileMatch = parsed.pathname.match(/\/file\/d\/([a-zA-Z0-9_-]{10,})/);
      if (fileMatch?.[1]) return fileMatch[1];
      const dMatch = parsed.pathname.match(/\/d\/([a-zA-Z0-9_-]{10,})/);
      if (dMatch?.[1]) return dMatch[1];
      const qId = parsed.searchParams.get('id');
      if (qId && /^[a-zA-Z0-9_-]{10,}$/.test(qId)) return qId;
    }
    if (host.includes('googleusercontent.com')) {
      const lhMatch = parsed.pathname.match(/\/d\/([a-zA-Z0-9_-]{10,})/);
      if (lhMatch?.[1]) return lhMatch[1];
    }
  } catch {
    return null;
  }
  return null;
}

export function extractYouTubeId(url: string): string | null {
  const trimmed = url.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
    if (host === 'youtu.be') {
      const seg = parsed.pathname.split('/').filter(Boolean)[0];
      return seg && /^[a-zA-Z0-9_-]{6,20}$/.test(seg) ? seg : null;
    }
    if (
      host === 'youtube.com' ||
      host === 'm.youtube.com' ||
      host === 'youtube-nocookie.com'
    ) {
      if (parsed.pathname === '/watch') {
        const v = parsed.searchParams.get('v');
        return v && /^[a-zA-Z0-9_-]{6,20}$/.test(v) ? v : null;
      }
      if (
        parsed.pathname.startsWith('/shorts/') ||
        parsed.pathname.startsWith('/embed/') ||
        parsed.pathname.startsWith('/live/')
      ) {
        const seg = parsed.pathname.split('/')[2];
        return seg && /^[a-zA-Z0-9_-]{6,20}$/.test(seg) ? seg : null;
      }
    }
  } catch {
    return null;
  }
  return null;
}

export function getGalleryThumbnailCandidates(item: FoodGalleryVideo): string[] {
  const candidates: string[] = [];
  const rawThumb = item.thumbnailUrl.trim();

  if (rawThumb) {
    const driveThumbId = extractGoogleDriveId(rawThumb);
    if (driveThumbId) {
      candidates.push(
        `https://drive.google.com/thumbnail?id=${driveThumbId}&sz=w1200`,
        `https://lh3.googleusercontent.com/d/${driveThumbId}=w1200`
      );
    } else {
      candidates.push(rawThumb);
    }
  }

  const driveVideoId = extractGoogleDriveId(item.videoUrl);
  if (driveVideoId) {
    candidates.push(
      `https://drive.google.com/thumbnail?id=${driveVideoId}&sz=w1200`,
      `https://lh3.googleusercontent.com/d/${driveVideoId}=w1200`
    );
  }

  const ytId = extractYouTubeId(item.videoUrl);
  if (ytId) {
    candidates.push(
      `https://img.youtube.com/vi/${ytId}/maxresdefault.jpg`,
      `https://img.youtube.com/vi/${ytId}/hqdefault.jpg`
    );
  }

  return Array.from(new Set(candidates));
}

export type ResolvedGalleryMedia =
  | { kind: 'empty' }
  | { kind: 'iframe'; embedUrl: string; externalUrl: string }
  | {
      kind: 'drive';
      driveId: string;
      proxyUrl: string;
      directUrl: string;
      embedUrl: string;
      externalUrl: string;
    }
  | { kind: 'video'; src: string; externalUrl: string };

const MAX_CACHED_DRIVE_BLOBS = 10;
const driveBlobUrlCache = new Map<string, string>();
const driveBlobInFlight = new Map<string, Promise<string | null>>();
const prefetchedProxyIds = new Set<string>();

export function getCachedDriveVideoUrl(driveId: string): string | null {
  return driveBlobUrlCache.get(driveId) ?? null;
}

export async function loadDriveVideoBlobUrl(
  driveId: string,
  signal?: AbortSignal
): Promise<string | null> {
  const cached = driveBlobUrlCache.get(driveId);
  if (cached) return cached;

  const existingPromise = driveBlobInFlight.get(driveId);
  if (existingPromise && !signal) {
    return existingPromise;
  }

  const directUrl = `https://drive.usercontent.google.com/download?id=${encodeURIComponent(driveId)}&export=download`;

  const fetchPromise = (async (): Promise<string | null> => {
    try {
      const res = await fetch(directUrl, {
        mode: 'cors',
        credentials: 'omit',
        signal,
      });
      if (!res.ok) return null;

      const contentType = (res.headers.get('content-type') || '').toLowerCase();
      if (contentType.includes('text/html') || contentType.includes('application/json')) {
        return null;
      }

      const rawBlob = await res.blob();
      if (!rawBlob || rawBlob.size < 1024) {
        return null;
      }

      const mime =
        contentType.startsWith('video/') && contentType !== 'video/quicktime'
          ? contentType
          : 'video/mp4';
      const typedBlob = rawBlob.type === mime ? rawBlob : new Blob([rawBlob], { type: mime });
      const objectUrl = URL.createObjectURL(typedBlob);

      if (driveBlobUrlCache.size >= MAX_CACHED_DRIVE_BLOBS) {
        const oldestKey = driveBlobUrlCache.keys().next().value;
        if (oldestKey && oldestKey !== driveId) {
          const oldUrl = driveBlobUrlCache.get(oldestKey);
          driveBlobUrlCache.delete(oldestKey);
          if (oldUrl) {
            URL.revokeObjectURL(oldUrl);
          }
        }
      }

      driveBlobUrlCache.set(driveId, objectUrl);
      return objectUrl;
    } catch {
      return null;
    } finally {
      driveBlobInFlight.delete(driveId);
    }
  })();

  if (!signal) {
    driveBlobInFlight.set(driveId, fetchPromise);
  }
  return fetchPromise;
}

export function prefetchDriveVideo(videoUrl: string): void {
  const driveId = extractGoogleDriveId(videoUrl);
  if (!driveId || prefetchedProxyIds.has(driveId)) return;
  prefetchedProxyIds.add(driveId);
  void fetch(`/api/drive-video/${encodeURIComponent(driveId)}`, {
    headers: { Range: 'bytes=0-65535' },
  }).catch(() => {
    prefetchedProxyIds.delete(driveId);
  });
}

export function resolveGalleryMedia(videoUrl: string): ResolvedGalleryMedia {
  const trimmed = videoUrl.trim();
  if (!trimmed) return { kind: 'empty' };

  const ytId = extractYouTubeId(trimmed);
  if (ytId) {
    return {
      kind: 'iframe',
      embedUrl: `https://www.youtube.com/embed/${ytId}?autoplay=1&rel=0&playsinline=1&modestbranding=1`,
      externalUrl: trimmed,
    };
  }

  const driveId = extractGoogleDriveId(trimmed);
  if (driveId) {
    return {
      kind: 'drive',
      driveId,
      proxyUrl: `/api/drive-video/${encodeURIComponent(driveId)}`,
      directUrl: `https://drive.usercontent.google.com/download?id=${encodeURIComponent(driveId)}&export=download`,
      embedUrl: `https://drive.google.com/file/d/${driveId}/preview?autoplay=1`,
      externalUrl: `https://drive.google.com/file/d/${driveId}/view`,
    };
  }

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();

    if (host === 'instagram.com' || host === 'instagr.am') {
      const m = parsed.pathname.match(/^\/(reel|reels|p|tv)\/([a-zA-Z0-9_-]+)/i);
      if (m?.[2]) {
        const type = m[1].toLowerCase() === 'reels' ? 'reel' : m[1].toLowerCase();
        return {
          kind: 'iframe',
          embedUrl: `https://www.instagram.com/${type}/${m[2]}/embed/`,
          externalUrl: trimmed,
        };
      }
    }

    if (host.endsWith('tiktok.com')) {
      const m = parsed.pathname.match(/\/video\/(\d{6,})/);
      if (m?.[1]) {
        return {
          kind: 'iframe',
          embedUrl: `https://www.tiktok.com/embed/v2/${m[1]}?autoplay=1`,
          externalUrl: trimmed,
        };
      }
    }

    if (host === 'vimeo.com' || host === 'player.vimeo.com') {
      const m = parsed.pathname.match(/\/(?:video\/)?(\d{5,})/);
      if (m?.[1]) {
        return {
          kind: 'iframe',
          embedUrl: `https://player.vimeo.com/video/${m[1]}?autoplay=1&playsinline=1`,
          externalUrl: trimmed,
        };
      }
    }
  } catch {
    // Ignore URL parse error for relative paths
  }

  return {
    kind: 'video',
    src: trimmed,
    externalUrl: trimmed,
  };
}

export function categoryToPackageId(category: string): MenuPackageId | null {
  const lower = category.toLowerCase();
  if (lower.includes('reguler')) return 'reguler';
  if (lower.includes('funsize')) return 'funsize';
  if (lower.includes('bigsize')) return 'bigsize';
  if (lower.includes('fampack')) return 'fampack';
  if (lower.includes('diet')) return 'diet';
  if (lower.includes('funhealthy')) return 'funhealthy';
  if (lower.includes('freshealthy')) return 'freshealthy';
  return null;
}

export function formatShortCategoryLabel(category: string): string {
  if (category === 'Semua') return 'Semua';
  return category.replace(/^Paket\s+/i, '');
}

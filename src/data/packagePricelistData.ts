import firebaseConfig from '../../firebase-applet-config.json';
import { MenuPackageId } from './weeklyMenuData';

export type PricelistTierId =
  | 'harian1'
  | 'harian2'
  | 'makan5'
  | 'makan10'
  | 'makan20'
  | 'makan40';

export type PackagingMode = 'reusable' | 'disposable';

export type TierPriceMap = Record<PricelistTierId, number>;

export type MealSessionId = 'Lunch' | 'Dinner' | 'Lunch & Dinner';

export type CarbChoiceId = 'Nasi Putih' | 'Nasi Merah' | 'Kentang Rebus';

export const CARB_OPTIONS: Array<{ id: CarbChoiceId; label: string }> = [
  { id: 'Nasi Putih', label: 'Nasi Putih' },
  { id: 'Nasi Merah', label: 'Nasi Merah' },
  { id: 'Kentang Rebus', label: 'Kentang Rebus' },
];

export function getDefaultCarbForPackage(
  packageId: MenuPackageId
): CarbChoiceId | null {
  if (packageId === 'fampack') return null;
  if (
    packageId === 'diet' ||
    packageId === 'funhealthy' ||
    packageId === 'freshealthy'
  ) {
    return 'Nasi Merah';
  }
  return 'Nasi Putih';
}

export interface PricelistTierInfo {
  id: PricelistTierId;
  label: string;
  sublabel: string;
  mealCount: number;
  supportsReusable: boolean;
  supportsLunchAndDinner: boolean;
}

export interface DeliverySessionOption {
  id: MealSessionId;
  label: string;
  shortRange: string;
  timeRange: string;
  detail: string;
}

export interface PackagingOption {
  id: PackagingMode;
  label: string;
  note: string;
}

export interface PackagePricelistItem {
  id: MenuPackageId;
  name: string;
  tagline: string;
  summary: string;
  image: string;
  imageAlt: string;
  reusable: TierPriceMap;
  disposable: TierPriceMap;
}

export const DELIVERY_SESSIONS: DeliverySessionOption[] = [
  {
    id: 'Lunch',
    label: 'Lunch',
    shortRange: '10.00 – 13.00 WIB',
    timeRange: '10.00 – 13.00 WIB',
    detail: 'Pengantaran makan siang mulai pukul 10.00 hingga 13.00 WIB.',
  },
  {
    id: 'Dinner',
    label: 'Dinner',
    shortRange: '16.00 – 19.00 WIB',
    timeRange: '16.00 – 19.00 WIB',
    detail: 'Pengantaran makan malam mulai pukul 16.00 hingga 19.00 WIB.',
  },
  {
    id: 'Lunch & Dinner',
    label: 'Lunch & Dinner',
    shortRange: '10–13 & 16–19 WIB',
    timeRange: '10.00–13.00 & 16.00–19.00 WIB',
    detail: 'Pengantaran dua sesi setiap hari (makan siang dan makan malam).',
  },
];

export const WHATSAPP_ORDER_CONFIG = {
  phoneNumber: '628972949200',
  displayNumber: '+62 897 2949 200',
  accountName: 'WhatsApp Daily Catering Jogja',
} as const;

export const PRICELIST_TIERS: PricelistTierInfo[] = [
  {
    id: 'harian1',
    label: 'Harian 1',
    sublabel: '1x antar',
    mealCount: 1,
    supportsReusable: false,
    supportsLunchAndDinner: false,
  },
  {
    id: 'harian2',
    label: 'Harian 2',
    sublabel: '2x antar',
    mealCount: 2,
    supportsReusable: false,
    supportsLunchAndDinner: true,
  },
  {
    id: 'makan5',
    label: '5x Makan',
    sublabel: '5 sesi makan',
    mealCount: 5,
    supportsReusable: true,
    supportsLunchAndDinner: false,
  },
  {
    id: 'makan10',
    label: '10x Makan',
    sublabel: '10 sesi makan',
    mealCount: 10,
    supportsReusable: true,
    supportsLunchAndDinner: true,
  },
  {
    id: 'makan20',
    label: '20x Makan',
    sublabel: '20 sesi makan',
    mealCount: 20,
    supportsReusable: true,
    supportsLunchAndDinner: true,
  },
  {
    id: 'makan40',
    label: '40x Makan',
    sublabel: '40 sesi makan',
    mealCount: 40,
    supportsReusable: true,
    supportsLunchAndDinner: true,
  },
];

export const PACKAGING_OPTIONS: PackagingOption[] = [
  {
    id: 'reusable',
    label: 'Box Reusable',
    note: 'Wadah mealbox pakai ulang higienis, lebih hemat & ramah lingkungan.',
  },
  {
    id: 'disposable',
    label: 'Disposable',
    note: 'Kemasan food-grade sekali pakai, praktis tanpa pengembalian wadah.',
  },
];

export const PACKAGE_PRICELISTS_RUN_QUERY_URL = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/${firebaseConfig.firestoreDatabaseId}/documents:runQuery`;

export const DEFAULT_PACKAGE_PRICELISTS: PackagePricelistItem[] = [
  {
    id: 'reguler',
    name: 'Paket Reguler',
    tagline: 'Porsi Harian Seimbang',
    summary: 'Nasi putih, lauk, sayur, buah, sambal, kerupuk.',
    image:
      'https://drive.google.com/thumbnail?id=1dcmXHe5nlfQnZBMNN3isb2QvyVPoeG8P&sz=w1200',
    imageAlt: 'Foto sajian Paket Reguler Daily Catering Jogja',
    reusable: {
      harian1: 0,
      harian2: 0,
      makan5: 85000,
      makan10: 165000,
      makan20: 325000,
      makan40: 645000,
    },
    disposable: {
      harian1: 19000,
      harian2: 37500,
      makan5: 92500,
      makan10: 180000,
      makan20: 355000,
      makan40: 705000,
    },
  },
  {
    id: 'funsize',
    name: 'Paket Funsize',
    tagline: 'Porsi Ringkas & Hemat',
    summary: 'Nasi putih, lauk, sayur.',
    image:
      'https://drive.google.com/thumbnail?id=1VL16u_Sh-1HmktGPKMvwV1kq7cDc26th&sz=w1200',
    imageAlt: 'Foto sajian Paket Funsize Daily Catering Jogja',
    reusable: {
      harian1: 0,
      harian2: 0,
      makan5: 70000,
      makan10: 135000,
      makan20: 265000,
      makan40: 525000,
    },
    disposable: {
      harian1: 16000,
      harian2: 31500,
      makan5: 77500,
      makan10: 150000,
      makan20: 295000,
      makan40: 585000,
    },
  },
  {
    id: 'bigsize',
    name: 'Paket Bigsize',
    tagline: 'Porsi Ekstra Kenyang',
    summary:
      'Nasi putih porsi besar, lauk porsi besar, 2 macam sayur, sambal, buah.',
    image:
      'https://drive.google.com/thumbnail?id=1FgmP7HU8LJ-FxQ4e7orseXmwwgfleH-2&sz=w1200',
    imageAlt: 'Foto sajian Paket Bigsize Daily Catering Jogja',
    reusable: {
      harian1: 0,
      harian2: 0,
      makan5: 115000,
      makan10: 225000,
      makan20: 445000,
      makan40: 885000,
    },
    disposable: {
      harian1: 26000,
      harian2: 51500,
      makan5: 122500,
      makan10: 240000,
      makan20: 475000,
      makan40: 945000,
    },
  },
  {
    id: 'fampack',
    name: 'Paket Fampack',
    tagline: 'Paket Lauk & Sayur Tanpa Nasi',
    summary: 'Lauk, 2 macam sayur, sambal, buah.',
    image:
      'https://drive.google.com/thumbnail?id=1BkXk0xnNnsF0UmFAQMCKT-r6_VKkr7_7&sz=w1200',
    imageAlt: 'Foto sajian Paket Fampack Daily Catering Jogja',
    reusable: {
      harian1: 0,
      harian2: 0,
      makan5: 80000,
      makan10: 155000,
      makan20: 305000,
      makan40: 605000,
    },
    disposable: {
      harian1: 18000,
      harian2: 37500,
      makan5: 87500,
      makan10: 170000,
      makan20: 335000,
      makan40: 665000,
    },
  },
  {
    id: 'diet',
    name: 'Paket Diet',
    tagline: 'Paket Low Kalori',
    summary:
      'Nasi merah, rebusan sayur / sayur low kalori, lauk low kalori, sambal.',
    image:
      'https://drive.google.com/thumbnail?id=1UUg1kuFkUEF4cxy1HZefzy9jwdBdn3Al&sz=w1200',
    imageAlt: 'Foto sajian Paket Diet Daily Catering Jogja',
    reusable: {
      harian1: 0,
      harian2: 0,
      makan5: 75000,
      makan10: 145000,
      makan20: 285000,
      makan40: 565000,
    },
    disposable: {
      harian1: 17000,
      harian2: 33500,
      makan5: 82500,
      makan10: 160000,
      makan20: 315000,
      makan40: 625000,
    },
  },
  {
    id: 'funhealthy',
    name: 'Paket Funhealthy',
    tagline: 'Sehat & Tetap Nikmat',
    summary: 'Nasi merah, lauk low kalori, sayur low kalori, healthy juice.',
    image:
      'https://drive.google.com/thumbnail?id=1x0rDdXnmFEtPPDVOp5OD8v5TnA8wyngo&sz=w1200',
    imageAlt: 'Foto sajian Paket Funhealthy Daily Catering Jogja',
    reusable: {
      harian1: 0,
      harian2: 0,
      makan5: 100000,
      makan10: 195000,
      makan20: 385000,
      makan40: 765000,
    },
    disposable: {
      harian1: 22000,
      harian2: 43500,
      makan5: 107500,
      makan10: 210000,
      makan20: 415000,
      makan40: 825000,
    },
  },
  {
    id: 'freshealthy',
    name: 'Paket Freshealthy',
    tagline: 'Tinggi Serat & Protein Segar Porsi Besar',
    summary:
      'Nasi merah, lauk low kalori porsi besar, sayur low kalori, buah, sambal, healthy juice.',
    image:
      'https://drive.google.com/thumbnail?id=1VPJqklxop6h9I3fCuNyi03DatxGxCoXI&sz=w1200',
    imageAlt: 'Foto sajian Paket Freshealthy Daily Catering Jogja',
    reusable: {
      harian1: 0,
      harian2: 0,
      makan5: 137500,
      makan10: 270000,
      makan20: 535000,
      makan40: 1065000,
    },
    disposable: {
      harian1: 29000,
      harian2: 57500,
      makan5: 145000,
      makan10: 285000,
      makan20: 565000,
      makan40: 1125000,
    },
  },
];

interface FirestoreValue {
  stringValue?: string;
  integerValue?: string;
  doubleValue?: number;
  mapValue?: {
    fields?: Record<string, FirestoreValue>;
  };
}

interface FirestoreRunQueryRow {
  document?: {
    name?: string;
    fields?: Record<string, FirestoreValue>;
  };
}

function parseFirestoreNumber(val: FirestoreValue | undefined): number | null {
  if (!val) return null;
  if (typeof val.integerValue === 'string') {
    const num = Number(val.integerValue);
    return Number.isFinite(num) && num >= 0 ? Math.round(num) : null;
  }
  if (typeof val.doubleValue === 'number' && Number.isFinite(val.doubleValue)) {
    return val.doubleValue >= 0 ? Math.round(val.doubleValue) : null;
  }
  return null;
}

function parseTierMap(
  field: FirestoreValue | undefined,
  fallback: TierPriceMap
): TierPriceMap {
  const fields = field?.mapValue?.fields;
  if (!fields) return fallback;

  return {
    harian1: parseFirestoreNumber(fields.harian1) ?? fallback.harian1,
    harian2: parseFirestoreNumber(fields.harian2) ?? fallback.harian2,
    makan5: parseFirestoreNumber(fields.makan5) ?? fallback.makan5,
    makan10: parseFirestoreNumber(fields.makan10) ?? fallback.makan10,
    makan20: parseFirestoreNumber(fields.makan20) ?? fallback.makan20,
    makan40: parseFirestoreNumber(fields.makan40) ?? fallback.makan40,
  };
}

function cleanText(text: string): string {
  return text.replace(/,{2,}/g, ',').replace(/\s{2,}/g, ' ').trim();
}

export async function fetchLivePackagePricelists(
  signal?: AbortSignal
): Promise<{ items: PackagePricelistItem[]; syncedLive: boolean }> {
  try {
    const res = await fetch(PACKAGE_PRICELISTS_RUN_QUERY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: 'package_pricelists' }],
          limit: 20,
        },
      }),
      signal,
    });

    if (!res.ok) {
      return { items: DEFAULT_PACKAGE_PRICELISTS, syncedLive: false };
    }

    const rows = (await res.json()) as FirestoreRunQueryRow[];
    if (!Array.isArray(rows) || rows.length === 0) {
      return { items: DEFAULT_PACKAGE_PRICELISTS, syncedLive: false };
    }

    const byId = new Map<string, Record<string, FirestoreValue>>();
    for (const row of rows) {
      const fields = row.document?.fields;
      const docId =
        fields?.id?.stringValue ??
        row.document?.name?.split('/').pop() ??
        '';
      if (docId && fields) {
        byId.set(docId, fields);
      }
    }

    if (byId.size === 0) {
      return { items: DEFAULT_PACKAGE_PRICELISTS, syncedLive: false };
    }

    const merged = DEFAULT_PACKAGE_PRICELISTS.map((base) => {
      const remote = byId.get(base.id);
      if (!remote) return base;

      const remoteTagline = remote.tagline?.stringValue
        ? cleanText(remote.tagline.stringValue)
        : base.tagline;
      const remoteSummary = remote.summary?.stringValue
        ? cleanText(remote.summary.stringValue)
        : base.summary;
      const remoteImage = remote.image?.stringValue?.trim();

      return {
        ...base,
        tagline: remoteTagline || base.tagline,
        summary: remoteSummary || base.summary,
        image:
          remoteImage &&
          (remoteImage.startsWith('https://') ||
            remoteImage.startsWith('/') ||
            remoteImage.startsWith('data:image/'))
            ? remoteImage
            : base.image,
        reusable: parseTierMap(remote.reusable, base.reusable),
        disposable: parseTierMap(remote.disposable, base.disposable),
      };
    });

    return { items: merged, syncedLive: true };
  } catch {
    return { items: DEFAULT_PACKAGE_PRICELISTS, syncedLive: false };
  }
}

export interface AddOnItem {
  id: string;
  name: string;
  price: number;
  sortOrder: number;
}

export const DEFAULT_ADD_ON_ITEMS: AddOnItem[] = [
  { id: 'lauk', name: 'Lauk', price: 5500, sortOrder: 0 },
  { id: 'tempe_tahu', name: 'Tempe atau Tahu', price: 3000, sortOrder: 1 },
  { id: 'sambal', name: 'Sambal', price: 1000, sortOrder: 2 },
  { id: 'karbo', name: 'Karbo', price: 2000, sortOrder: 3 },
  { id: 'sayur', name: 'Sayur', price: 2500, sortOrder: 4 },
  { id: 'buah', name: 'Buah', price: 2000, sortOrder: 5 },
  { id: 'kerupuk', name: 'Kerupuk', price: 1000, sortOrder: 6 },
  { id: 'jus_100ml', name: 'Jus 100Ml', price: 6000, sortOrder: 7 },
  { id: 'jus_250ml', name: 'Jus 250Ml', price: 12000, sortOrder: 8 },
];

export async function fetchLiveAddOnItems(
  signal?: AbortSignal
): Promise<{ items: AddOnItem[]; syncedLive: boolean }> {
  try {
    const res = await fetch(PACKAGE_PRICELISTS_RUN_QUERY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: 'add_on_items' }],
          limit: 30,
        },
      }),
      signal,
    });

    if (!res.ok) {
      return { items: DEFAULT_ADD_ON_ITEMS, syncedLive: false };
    }

    const rows = (await res.json()) as FirestoreRunQueryRow[];
    if (!Array.isArray(rows) || rows.length === 0) {
      return { items: DEFAULT_ADD_ON_ITEMS, syncedLive: false };
    }

    const byId = new Map<string, AddOnItem>();
    for (const row of rows) {
      const fields = row.document?.fields;
      if (!fields) continue;

      const docId =
        fields.id?.stringValue?.trim() ??
        row.document?.name?.split('/').pop() ??
        '';
      const name = fields.name?.stringValue?.trim();
      const price = parseFirestoreNumber(fields.price);
      const sortOrder = parseFirestoreNumber(fields.sortOrder) ?? 99;

      if (docId && name && price !== null) {
        byId.set(docId, {
          id: docId,
          name,
          price,
          sortOrder,
        });
      }
    }

    if (byId.size === 0) {
      return { items: DEFAULT_ADD_ON_ITEMS, syncedLive: false };
    }

    const merged = DEFAULT_ADD_ON_ITEMS.map((base) => byId.get(base.id) ?? base);
    const baseIds = new Set(DEFAULT_ADD_ON_ITEMS.map((item) => item.id));
    const extras = Array.from(byId.values()).filter(
      (item) => !baseIds.has(item.id)
    );

    const sorted = [...merged, ...extras].sort(
      (a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name)
    );

    return { items: sorted, syncedLive: true };
  } catch {
    return { items: DEFAULT_ADD_ON_ITEMS, syncedLive: false };
  }
}

export interface WhatsAppOrderPayload {
  customerName?: string;
  customerPhone?: string;
  deliveryAddress?: string;
  zoneArea?: string;
  houseLandmark?: string;
  dropOffSpot?: string;
  mapsLink?: string;
  packageName: string;
  tierLabel: string;
  mealSession: MealSessionId;
  portions: number;
  packageSubtotal?: number;
  totalPrice: number;
  packagingLabel: string;
  selectedAddOns?: Array<{ name: string; price: number; quantity: number }>;
  carbChoice?: string | null;
  allergies?: string;
  notes?: string;
}

function formatRupiahCompact(value: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(value);
}

export function buildOfficialWhatsAppOrderText(
  payload: WhatsAppOrderPayload
): string {
  const activeAddOns = (payload.selectedAddOns ?? []).filter(
    (item) => item.quantity > 0
  );
  const addOnsText =
    activeAddOns.length > 0
      ? activeAddOns
          .map(
            (item) =>
              `${item.name} x${item.quantity} (${formatRupiahCompact(item.price * item.quantity)})`
          )
          .join(', ')
      : 'Tidak ada';

  const addOnsSubtotal = activeAddOns.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );
  const packageSubtotal =
    typeof payload.packageSubtotal === 'number'
      ? payload.packageSubtotal
      : Math.max(0, payload.totalPrice - addOnsSubtotal);
  const totalInvoice = packageSubtotal + addOnsSubtotal;

  const packageSummary = `${payload.packageName} (${payload.tierLabel} · ${payload.mealSession} · ${payload.portions} porsi)`;
  const totalSummary =
    addOnsSubtotal > 0
      ? `${formatRupiahCompact(totalInvoice)} (Paket ${formatRupiahCompact(packageSubtotal)} + Add On ${formatRupiahCompact(addOnsSubtotal)})`
      : formatRupiahCompact(totalInvoice);

  const addressValue = (
    payload.deliveryAddress?.trim() ||
    payload.zoneArea?.trim() ||
    ''
  ).trim();

  const carbText = payload.carbChoice?.trim();
  const customNotes = payload.notes?.trim();
  const noteParts: string[] = [];
  if (carbText) {
    noteParts.push(`Karbo: ${carbText}`);
  }
  if (customNotes) {
    noteParts.push(customNotes);
  } else {
    noteParts.push(carbText ? 'Catatan: Tidak ada' : 'Tidak ada');
  }
  const combinedNotes = noteParts.join(' · ');

  return [
    'FORMAT PEMESANAN DAILY CATERING JOGJA',
    '',
    `Nama : ${payload.customerName?.trim() || ''}`,
    `No Hp/ WA : ${payload.customerPhone?.trim() || ''}`,
    `Alamat Pengiriman : ${addressValue}`,
    `Ciri ciri kos/rumah : ${payload.houseLandmark?.trim() || ''}`,
    `Tempat peletakkan catering : ${payload.dropOffSpot?.trim() || ''}`,
    `Link maps: ${payload.mapsLink?.trim() || ''}`,
    `Paket : ${packageSummary}`,
    `Total Invoice : ${totalSummary}`,
    `Reusable / Disposable : ${payload.packagingLabel}`,
    `Add On : ${addOnsText}`,
    `Alergi : ${payload.allergies?.trim() || 'Tidak ada'}`,
    `Notes : ${combinedNotes}`,
  ].join('\n');
}

export function buildWhatsAppOrderUrl(text: string): string {
  return `https://wa.me/${WHATSAPP_ORDER_CONFIG.phoneNumber}?text=${encodeURIComponent(text)}`;
}


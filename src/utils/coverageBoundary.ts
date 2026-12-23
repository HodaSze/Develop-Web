import firebaseConfig from '../../firebase-applet-config.json';

export interface LatLngPoint {
  lat: number;
  lng: number;
}

export const DEFAULT_COVERAGE_AREA_ID = 'yogya_main';
export const DEFAULT_COVERAGE_AREA_NAME = 'Yogyakarta & Sekitar Kampus';

/**
 * Pusat area layanan Yogyakarta dan bias radius pencarian (±26 km)
 * dari database referensi Daily Catering Jogja.
 */
export const YOGYA_CENTER: LatLngPoint = {
  lat: -7.768,
  lng: 110.395,
};

export const YOGYA_LOCATION_BIAS = {
  center: YOGYA_CENTER,
  radius: 26000,
};

/**
 * Endpoint Firestore publik (read-only) untuk fallback sinkronisasi poligon batas area.
 */
export const COVERAGE_FIRESTORE_URL = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/${firebaseConfig.firestoreDatabaseId}/documents/coverage_areas/${DEFAULT_COVERAGE_AREA_ID}`;

/**
 * 86 titik poligon batas area pengantaran utama Daily Catering Jogja
 * (sinkron dengan dokumen coverage_areas/yogya_main).
 */
export const DEFAULT_COVERAGE_POLYGON: LatLngPoint[] = [
  { lat: -7.737126, lng: 110.351891 },
  { lat: -7.740218, lng: 110.358007 },
  { lat: -7.740999, lng: 110.362825 },
  { lat: -7.734083, lng: 110.363222 },
  { lat: -7.728283, lng: 110.364556 },
  { lat: -7.718941, lng: 110.368656 },
  { lat: -7.710634, lng: 110.372015 },
  { lat: -7.710435, lng: 110.377021 },
  { lat: -7.714078, lng: 110.385081 },
  { lat: -7.707521, lng: 110.387631 },
  { lat: -7.70856, lng: 110.391309 },
  { lat: -7.702145, lng: 110.395201 },
  { lat: -7.700802, lng: 110.395807 },
  { lat: -7.696607, lng: 110.396961 },
  { lat: -7.696835, lng: 110.398415 },
  { lat: -7.697442, lng: 110.399414 },
  { lat: -7.697836, lng: 110.400327 },
  { lat: -7.698667, lng: 110.403118 },
  { lat: -7.692958, lng: 110.404471 },
  { lat: -7.679573, lng: 110.411101 },
  { lat: -7.68053, lng: 110.418913 },
  { lat: -7.682476, lng: 110.421725 },
  { lat: -7.683002, lng: 110.425512 },
  { lat: -7.685115, lng: 110.426934 },
  { lat: -7.687427, lng: 110.430713 },
  { lat: -7.690772, lng: 110.429728 },
  { lat: -7.693821, lng: 110.428205 },
  { lat: -7.694906, lng: 110.432701 },
  { lat: -7.696342, lng: 110.433446 },
  { lat: -7.704385, lng: 110.433454 },
  { lat: -7.70544, lng: 110.433522 },
  { lat: -7.705308, lng: 110.431754 },
  { lat: -7.709176, lng: 110.432157 },
  { lat: -7.711769, lng: 110.431908 },
  { lat: -7.711918, lng: 110.433018 },
  { lat: -7.713172, lng: 110.43329 },
  { lat: -7.71849, lng: 110.433428 },
  { lat: -7.719332, lng: 110.435752 },
  { lat: -7.721948, lng: 110.435604 },
  { lat: -7.722023, lng: 110.435852 },
  { lat: -7.722778, lng: 110.435928 },
  { lat: -7.731773, lng: 110.435294 },
  { lat: -7.743393, lng: 110.434741 },
  { lat: -7.745823, lng: 110.449721 },
  { lat: -7.746945, lng: 110.455293 },
  { lat: -7.756293, lng: 110.454019 },
  { lat: -7.770509, lng: 110.451437 },
  { lat: -7.772223, lng: 110.448596 },
  { lat: -7.782867, lng: 110.446099 },
  { lat: -7.784834, lng: 110.44473 },
  { lat: -7.785664, lng: 110.438167 },
  { lat: -7.785951, lng: 110.433769 },
  { lat: -7.786307, lng: 110.428524 },
  { lat: -7.787173, lng: 110.417399 },
  { lat: -7.802406, lng: 110.422469 },
  { lat: -7.820017, lng: 110.419738 },
  { lat: -7.822722, lng: 110.417707 },
  { lat: -7.82248, lng: 110.415426 },
  { lat: -7.837416, lng: 110.412672 },
  { lat: -7.837728, lng: 110.402688 },
  { lat: -7.836609, lng: 110.390529 },
  { lat: -7.834299, lng: 110.388542 },
  { lat: -7.834342, lng: 110.385942 },
  { lat: -7.83583, lng: 110.380853 },
  { lat: -7.836637, lng: 110.374948 },
  { lat: -7.83583, lng: 110.365997 },
  { lat: -7.833217, lng: 110.358858 },
  { lat: -7.831784, lng: 110.358164 },
  { lat: -7.828984, lng: 110.358203 },
  { lat: -7.827881, lng: 110.354832 },
  { lat: -7.827457, lng: 110.349242 },
  { lat: -7.825716, lng: 110.338931 },
  { lat: -7.825837, lng: 110.335347 },
  { lat: -7.822837, lng: 110.330638 },
  { lat: -7.822357, lng: 110.328712 },
  { lat: -7.827107, lng: 110.329533 },
  { lat: -7.828041, lng: 110.323898 },
  { lat: -7.824788, lng: 110.324107 },
  { lat: -7.822981, lng: 110.319638 },
  { lat: -7.819449, lng: 110.319367 },
  { lat: -7.818382, lng: 110.316694 },
  { lat: -7.817014, lng: 110.310232 },
  { lat: -7.803777, lng: 110.313829 },
  { lat: -7.783649, lng: 110.317533 },
  { lat: -7.762149, lng: 110.321033 },
  { lat: -7.747149, lng: 110.335033 },
];

interface FirestoreNumericValue {
  doubleValue?: number;
  integerValue?: string | number;
}

interface FirestorePointEntry {
  mapValue?: {
    fields?: {
      lat?: FirestoreNumericValue;
      lng?: FirestoreNumericValue;
    };
  };
}

function readFirestoreNum(v?: FirestoreNumericValue): number | null {
  if (!v) return null;
  if (typeof v.doubleValue === 'number' && Number.isFinite(v.doubleValue)) {
    return v.doubleValue;
  }
  if (v.integerValue !== undefined) {
    const parsed = Number(v.integerValue);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

export function sanitizeCoveragePolygonPoints(rawPoints: unknown): LatLngPoint[] {
  if (!Array.isArray(rawPoints)) return [];
  const cleaned: LatLngPoint[] = [];
  for (const item of rawPoints) {
    if (!item || typeof item !== 'object') continue;
    const lat = Number((item as { lat?: unknown }).lat);
    const lng = Number((item as { lng?: unknown }).lng);
    if (isValidLatLng(lat, lng)) {
      cleaned.push({
        lat: Math.round(lat * 1_000_000) / 1_000_000,
        lng: Math.round(lng * 1_000_000) / 1_000_000,
      });
    }
    if (cleaned.length >= 500) break;
  }
  return cleaned;
}

/**
 * Mengambil poligon batas area terbaru dari Firestore Daily Catering Jogja
 * dengan fallback otomatis ke 86 titik lokal jika offline/terbatas.
 */
export async function fetchLiveCoveragePolygon(
  signal?: AbortSignal
): Promise<{ polygon: LatLngPoint[]; syncedLive: boolean }> {
  try {
    const res = await fetch(COVERAGE_FIRESTORE_URL, { signal });
    if (!res.ok) {
      return { polygon: DEFAULT_COVERAGE_POLYGON, syncedLive: false };
    }
    const json = await res.json();
    const values: FirestorePointEntry[] | undefined =
      json?.fields?.points?.arrayValue?.values;

    if (!Array.isArray(values) || values.length < 3) {
      return { polygon: DEFAULT_COVERAGE_POLYGON, syncedLive: false };
    }

    const parsed: LatLngPoint[] = [];
    for (const entry of values) {
      const fields = entry?.mapValue?.fields;
      const lat = readFirestoreNum(fields?.lat);
      const lng = readFirestoreNum(fields?.lng);
      if (lat !== null && lng !== null) {
        parsed.push({ lat, lng });
      }
    }

    if (parsed.length < 3) {
      return { polygon: DEFAULT_COVERAGE_POLYGON, syncedLive: false };
    }

    return { polygon: parsed, syncedLive: true };
  } catch {
    return { polygon: DEFAULT_COVERAGE_POLYGON, syncedLive: false };
  }
}

/**
 * Algoritma ray-casting untuk mengecek apakah titik koordinat (lat, lng)
 * berada di dalam poligon batas area pengantaran Google Maps.
 */
export function isPointInCoveragePolygon(
  point: LatLngPoint,
  polygon: LatLngPoint[]
): boolean {
  if (polygon.length < 3) return false;

  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i].lng;
    const yi = polygon[i].lat;
    const xj = polygon[j].lng;
    const yj = polygon[j].lat;

    const intersects =
      yi > point.lat !== yj > point.lat &&
      point.lng < ((xj - xi) * (point.lat - yi)) / (yj - yi) + xi;

    if (intersects) inside = !inside;
  }

  return inside;
}

export type ParsedLocationInput =
  | { kind: 'coords'; point: LatLngPoint; label: string }
  | { kind: 'short_link'; url: string }
  | { kind: 'place_query'; query: string }
  | { kind: 'text'; query: string };

function isValidLatLng(lat: number, lng: number): boolean {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

/**
 * Membangun tautan Google Maps resmi untuk titik koordinat tertentu.
 */
export function buildGoogleMapsPointUrl(point: LatLngPoint): string {
  const lat = Math.round(point.lat * 1_000_000) / 1_000_000;
  const lng = Math.round(point.lng * 1_000_000) / 1_000_000;
  return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
}

/**
 * Mengekstrak koordinat langsung atau nama tempat dari input teks bebas,
 * koordinat mentah, atau URL Google Maps.
 */
export function parseLocationInput(rawInput: string): ParsedLocationInput {
  const input = rawInput.trim();

  // 1. Cek format koordinat langsung: "-7.768, 110.395" atau "(-7.768 110.395)"
  const rawCoordsMatch = input.match(
    /^\(?\s*(-?\d{1,2}\.\d+)\s*[,\s]\s*(-?\d{1,3}\.\d+)\s*\)?$/
  );
  if (rawCoordsMatch) {
    const lat = Number(rawCoordsMatch[1]);
    const lng = Number(rawCoordsMatch[2]);
    if (isValidLatLng(lat, lng)) {
      return {
        kind: 'coords',
        point: { lat, lng },
        label: `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
      };
    }
  }

  // 2. Cek URL Google Maps
  if (/^https?:\/\//i.test(input) || input.includes('maps.app.goo.gl') || input.includes('google.com/maps')) {
    const dataPinMatch = input.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/);
    if (dataPinMatch) {
      const lat = Number(dataPinMatch[1]);
      const lng = Number(dataPinMatch[2]);
      if (isValidLatLng(lat, lng)) {
        return {
          kind: 'coords',
          point: { lat, lng },
          label: extractPlaceNameFromMapsUrl(input) || `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
        };
      }
    }

    const atMatch = input.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
    if (atMatch) {
      const lat = Number(atMatch[1]);
      const lng = Number(atMatch[2]);
      if (isValidLatLng(lat, lng)) {
        return {
          kind: 'coords',
          point: { lat, lng },
          label: extractPlaceNameFromMapsUrl(input) || `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
        };
      }
    }

    const queryCoordMatch = input.match(/[?&](?:q|query|ll|center)=(-?\d+\.\d+)(?:,|%2C)(-?\d+\.\d+)/i);
    if (queryCoordMatch) {
      const lat = Number(queryCoordMatch[1]);
      const lng = Number(queryCoordMatch[2]);
      if (isValidLatLng(lat, lng)) {
        return {
          kind: 'coords',
          point: { lat, lng },
          label: `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
        };
      }
    }

    if (
      input.includes('maps.app.goo.gl') ||
      input.includes('goo.gl/maps') ||
      input.includes('g.co/kgs')
    ) {
      return { kind: 'short_link', url: input };
    }

    const extractedName = extractPlaceNameFromMapsUrl(input);
    if (extractedName) {
      return { kind: 'place_query', query: extractedName };
    }
  }

  return { kind: 'text', query: input };
}

function extractPlaceNameFromMapsUrl(url: string): string | null {
  try {
    const placeMatch = url.match(/\/maps\/place\/([^/@?]+)/i);
    if (placeMatch?.[1]) {
      return decodeURIComponent(placeMatch[1].replace(/\+/g, ' ')).trim();
    }
    const qMatch = url.match(/[?&](?:q|query)=([^&]+)/i);
    if (qMatch?.[1]) {
      const decoded = decodeURIComponent(qMatch[1].replace(/\+/g, ' ')).trim();
      if (!/^-?\d+\.\d+,-?\d+\.\d+$/.test(decoded)) {
        return decoded;
      }
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * Mendeteksi error kuota Google Maps Platform secara ketat agar tidak memicu false positive.
 */
export function isMapsQuotaError(err: unknown): boolean {
  if (!err) return false;
  const text =
    err instanceof Error
      ? `${err.name} ${err.message}`
      : typeof err === 'object'
        ? JSON.stringify(err)
        : String(err);
  return (
    text.includes('RESOURCE_EXHAUSTED') ||
    text.includes('OVER_QUERY_LIMIT') ||
    text.includes('OverQuotaMapError') ||
    text.includes('QuotaExceededError') ||
    /\b429\b/.test(text)
  );
}

export function notifyQuotaExceededIfApplicable(err: unknown): boolean {
  if (isMapsQuotaError(err)) {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
    return true;
  }
  return false;
}

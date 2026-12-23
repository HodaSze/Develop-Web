import { MenuDay, MenuPackageId, MenuSession } from '../data/weeklyMenuData';

export interface PackagePelengkapSpec {
  fixedPrefix: string | null;
  fixedSuffix: string[];
  hasJuice: boolean;
  lockedTokens: string[];
  variablePlaceholder: string;
}

export const PACKAGE_PELENGKAP_SPECS: Record<
  MenuPackageId,
  PackagePelengkapSpec
> = {
  reguler: {
    fixedPrefix: 'Nasi putih',
    fixedSuffix: ['buah', 'sambal', 'kerupuk'],
    hasJuice: false,
    lockedTokens: ['Nasi putih', 'buah', 'sambal', 'kerupuk'],
    variablePlaceholder: 'Contoh: oseng kacang panjang',
  },
  funsize: {
    fixedPrefix: 'Nasi putih',
    fixedSuffix: [],
    hasJuice: false,
    lockedTokens: ['Nasi putih'],
    variablePlaceholder: 'Contoh: oseng kacang panjang',
  },
  bigsize: {
    fixedPrefix: 'Nasi putih porsi besar',
    fixedSuffix: ['buah', 'sambal'],
    hasJuice: false,
    lockedTokens: ['Nasi putih porsi besar', 'buah', 'sambal'],
    variablePlaceholder: 'Contoh: oseng kacang panjang, sayur kuah cesin tahu',
  },
  fampack: {
    fixedPrefix: null,
    fixedSuffix: ['buah', 'sambal'],
    hasJuice: false,
    lockedTokens: ['buah', 'sambal'],
    variablePlaceholder: 'Contoh: oseng kacang panjang, sayur kuah cesin tahu',
  },
  diet: {
    fixedPrefix: 'Nasi merah',
    fixedSuffix: ['sambal'],
    hasJuice: false,
    lockedTokens: ['Nasi merah', 'sambal'],
    variablePlaceholder: 'Contoh: rebusan sayur',
  },
  funhealthy: {
    fixedPrefix: 'Nasi merah',
    fixedSuffix: [],
    hasJuice: true,
    lockedTokens: ['Nasi merah', 'jus'],
    variablePlaceholder: 'Contoh: oseng kacang panjang',
  },
  freshealthy: {
    fixedPrefix: 'Nasi merah',
    fixedSuffix: ['sambal', 'buah'],
    hasJuice: true,
    lockedTokens: ['Nasi merah', 'jus', 'sambal', 'buah'],
    variablePlaceholder: 'Contoh: oseng kacang panjang',
  },
};

export interface ParsedMenuPelengkap {
  vegetableText: string;
  juiceFlavor: string;
}

const FIXED_RICE_TOKEN_RE = /^nasi\s+(?:putih|merah)(?:\s+porsi\s+besar)?$/i;
const FIXED_FRUIT_TOKEN_RE = /^buah$/i;
const FIXED_SAMBAL_TOKEN_RE = /^sambal$/i;
const FIXED_KRUPUK_TOKEN_RE = /^kerupuk$/i;
const FIXED_FREE_SNACK_TOKEN_RE = /^free\s+snack$/i;
const JUICE_TOKEN_RE = /^jus(?:\s+(.+))?$/i;

export function isFridayLunchSlot(day?: MenuDay, session?: MenuSession): boolean {
  return day === 'Jumat' && session === 'Lunch';
}

export function getLockedPelengkapTokens(
  packageId: MenuPackageId,
  day?: MenuDay,
  session?: MenuSession
): string[] {
  const base = PACKAGE_PELENGKAP_SPECS[packageId].lockedTokens;
  return isFridayLunchSlot(day, session) ? [...base, 'FREE SNACK'] : base;
}

export function normalizeJuiceFlavor(raw: string): string {
  return raw
    .trim()
    .replace(/\.+$/, '')
    .replace(/^jus\s+/i, '')
    .replace(/^jus$/i, '')
    .trim();
}

function stripLockedTokensFromParts(
  parts: string[],
  extractJuice: boolean
): { variableParts: string[]; juiceFlavor: string } {
  const variableParts: string[] = [];
  let juiceFlavor = '';

  for (const rawPart of parts) {
    const token = rawPart.trim();
    if (!token) continue;

    if (
      FIXED_RICE_TOKEN_RE.test(token) ||
      FIXED_FRUIT_TOKEN_RE.test(token) ||
      FIXED_SAMBAL_TOKEN_RE.test(token) ||
      FIXED_KRUPUK_TOKEN_RE.test(token) ||
      FIXED_FREE_SNACK_TOKEN_RE.test(token)
    ) {
      continue;
    }

    const juiceMatch = token.match(JUICE_TOKEN_RE);
    if (juiceMatch) {
      if (extractJuice && !juiceFlavor && juiceMatch[1]) {
        juiceFlavor = normalizeJuiceFlavor(juiceMatch[1]);
      }
      continue;
    }

    variableParts.push(token);
  }

  return { variableParts, juiceFlavor };
}

/**
 * Memisahkan bagian sayur/lauk pendamping & varian jus yang bisa diubah admin
 * dari item tetap paket (nasi putih/merah, jus, buah, sambal, kerupuk, FREE SNACK Jumat siang).
 */
export function parseMenuPelengkap(
  packageId: MenuPackageId,
  description: string
): ParsedMenuPelengkap {
  const cleaned = description.trim().replace(/\.+$/, '');
  if (!cleaned) {
    return { vegetableText: '', juiceFlavor: '' };
  }

  const parts = cleaned
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);

  const spec = PACKAGE_PELENGKAP_SPECS[packageId];
  const { variableParts, juiceFlavor } = stripLockedTokensFromParts(
    parts,
    spec.hasJuice
  );

  return {
    vegetableText: variableParts.join(', '),
    juiceFlavor,
  };
}

/**
 * Menyusun ulang deskripsi menu lengkap dengan menjamin seluruh keterangan pelengkap
 * tetap masing-masing paket (termasuk FREE SNACK khusus Jumat siang) selalu tercantum.
 */
export function composeMenuDescription(
  packageId: MenuPackageId,
  rawVegetableText: string,
  rawJuiceFlavor = '',
  day?: MenuDay,
  session?: MenuSession
): string {
  const spec = PACKAGE_PELENGKAP_SPECS[packageId];
  const cleanedVeg = rawVegetableText.trim().replace(/\.+$/, '');
  const splitVeg = cleanedVeg
    ? cleanedVeg
        .split(',')
        .map((p) => p.trim())
        .filter(Boolean)
    : [];

  const { variableParts, juiceFlavor: extractedJuice } =
    stripLockedTokensFromParts(splitVeg, spec.hasJuice);

  const cleanJuiceFlavor = normalizeJuiceFlavor(
    rawJuiceFlavor || extractedJuice
  );

  const tokens: string[] = [];
  if (spec.fixedPrefix) {
    tokens.push(spec.fixedPrefix);
  }

  if (variableParts.length > 0) {
    if (!spec.fixedPrefix) {
      const first = variableParts[0];
      variableParts[0] = first.charAt(0).toUpperCase() + first.slice(1);
    }
    tokens.push(...variableParts);
  }

  if (spec.hasJuice) {
    tokens.push(cleanJuiceFlavor ? `jus ${cleanJuiceFlavor}` : 'jus');
  }

  if (spec.fixedSuffix.length > 0) {
    tokens.push(...spec.fixedSuffix);
  }

  if (isFridayLunchSlot(day, session)) {
    tokens.push('FREE SNACK');
  }

  if (tokens.length === 0) return '';
  return `${tokens.join(', ')}.`;
}

/**
 * Mengambil deskripsi menu tanpa token "FREE SNACK" (agar bisa ditampilkan
 * sebelum baris catatan lalu ditutup dengan FREE SNACK di urutan paling akhir).
 */
export function formatMenuDescriptionWithoutFridaySnack(item: {
  day: MenuDay;
  session: MenuSession;
  description: string;
}): string {
  const trimmed = item.description.trim();
  if (!trimmed) return '';
  const withoutDot = trimmed.replace(/\.+$/, '');
  const parts = withoutDot
    .split(',')
    .map((p) => p.trim())
    .filter((p) => p.length > 0 && !FIXED_FREE_SNACK_TOKEN_RE.test(p));
  if (parts.length === 0) return '';
  return `${parts.join(', ')}.`;
}

/**
 * Memastikan tampilan deskripsi menu hari Jumat sesi Lunch di semua paket
 * selalu menempatkan tambahan tetap "FREE SNACK" di urutan paling akhir.
 */
export function formatMenuDescriptionForDisplay(item: {
  day: MenuDay;
  session: MenuSession;
  description: string;
}): string {
  const trimmed = item.description.trim();
  if (!isFridayLunchSlot(item.day, item.session)) {
    return trimmed;
  }
  const base = formatMenuDescriptionWithoutFridaySnack(item);
  if (!base) {
    return 'FREE SNACK.';
  }
  return `${base.replace(/\.+$/, '')}, FREE SNACK.`;
}

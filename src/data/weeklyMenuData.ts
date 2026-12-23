import firebaseConfig from '../../firebase-applet-config.json';

export type MenuPackageId =
  | 'reguler'
  | 'funsize'
  | 'bigsize'
  | 'fampack'
  | 'diet'
  | 'funhealthy'
  | 'freshealthy';

export type MenuDay = 'Senin' | 'Selasa' | 'Rabu' | 'Kamis' | 'Jumat';
export type MenuSession = 'Lunch' | 'Dinner';
export type SessionFilter = 'Semua' | MenuSession;

export interface WeeklyMenuPackage {
  id: MenuPackageId;
  name: string;
  tagline: string;
  pricePerMeal: number;
}

export interface WeeklyMenuItem {
  id: string;
  packageId: MenuPackageId;
  day: MenuDay;
  session: MenuSession;
  name: string;
  description: string;
  note: string;
}

export const WEEKLY_MENU_DAYS: MenuDay[] = [
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
];

export const WEEKLY_MENU_PACKAGES: WeeklyMenuPackage[] = [
  {
    id: 'reguler',
    name: 'Paket Reguler',
    tagline: 'Porsi Harian Seimbang',
    pricePerMeal: 22000,
  },
  {
    id: 'funsize',
    name: 'Paket Funsize',
    tagline: 'Porsi Ringkas & Hemat',
    pricePerMeal: 18000,
  },
  {
    id: 'bigsize',
    name: 'Paket Bigsize',
    tagline: 'Porsi Ekstra Kenyang',
    pricePerMeal: 28000,
  },
  {
    id: 'fampack',
    name: 'Paket Fampack',
    tagline: 'Paket Lauk & Sayur tanpa Nasi',
    pricePerMeal: 70000,
  },
  {
    id: 'diet',
    name: 'Paket Diet',
    tagline: 'Kalori Terkontrol',
    pricePerMeal: 27000,
  },
  {
    id: 'funhealthy',
    name: 'Paket Funhealthy',
    tagline: 'Sehat & Tetap Nikmat',
    pricePerMeal: 25000,
  },
  {
    id: 'freshealthy',
    name: 'Paket Freshealthy',
    tagline: 'Tinggi Serat & Protein Segar',
    pricePerMeal: 29000,
  },
];

const VALID_PACKAGE_IDS = new Set<string>(
  WEEKLY_MENU_PACKAGES.map((pkg) => pkg.id)
);
const VALID_DAYS = new Set<string>(WEEKLY_MENU_DAYS);
const VALID_SESSIONS = new Set<string>(['Lunch', 'Dinner']);

export const WEEKLY_MENUS_RUN_QUERY_URL = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/${firebaseConfig.firestoreDatabaseId}/documents:runQuery`;

const CARB_NOTE = '*Free pilih carb (nasi putih, nasi merah, & kentang rebus)';
const FAMPACK_NOTE = 'Paket sayur tanpa karbo';

/**
 * Snapshot database Menu Minggu Ini dari daily-catering-jogja.ai.studio
 * (7 paket × 5 hari × 2 sesi = 70 menu) sebagai data instan & fallback offline.
 */
export const DEFAULT_WEEKLY_MENUS: WeeklyMenuItem[] = [
  // Paket Reguler
  {
    id: 'reguler-senin-lunch',
    packageId: 'reguler',
    day: 'Senin',
    session: 'Lunch',
    name: 'Baso Lada Hitam',
    description: 'Nasi putih, oseng kacang panjang, buah, sambal, kerupuk.',
    note: CARB_NOTE,
  },
  {
    id: 'reguler-senin-dinner',
    packageId: 'reguler',
    day: 'Senin',
    session: 'Dinner',
    name: 'Omelette Sayur',
    description: 'Nasi putih, tumis tauge wortel, buah, sambal, kerupuk.',
    note: CARB_NOTE,
  },
  {
    id: 'reguler-selasa-lunch',
    packageId: 'reguler',
    day: 'Selasa',
    session: 'Lunch',
    name: 'Ayam Balado',
    description: 'Nasi putih, tumis bihun sayur, buah, sambal, kerupuk.',
    note: CARB_NOTE,
  },
  {
    id: 'reguler-selasa-dinner',
    packageId: 'reguler',
    day: 'Selasa',
    session: 'Dinner',
    name: 'Tongkol Suwir Bumbu Kuning',
    description: 'Nasi putih, oseng tempe, buah, sambal, kerupuk.',
    note: CARB_NOTE,
  },
  {
    id: 'reguler-rabu-lunch',
    packageId: 'reguler',
    day: 'Rabu',
    session: 'Lunch',
    name: 'Galantin Ayam',
    description: 'Nasi putih, sayur bobor bayam, buah, sambal, kerupuk.',
    note: CARB_NOTE,
  },
  {
    id: 'reguler-rabu-dinner',
    packageId: 'reguler',
    day: 'Rabu',
    session: 'Dinner',
    name: 'Soto Tangkar Ayam',
    description: 'Nasi putih, tempe goreng garit, buah, sambal, kerupuk.',
    note: CARB_NOTE,
  },
  {
    id: 'reguler-kamis-lunch',
    packageId: 'reguler',
    day: 'Kamis',
    session: 'Lunch',
    name: 'Tahu Baso',
    description: 'Nasi putih, sayur kuah tomyum sosis, buah, sambal, kerupuk.',
    note: CARB_NOTE,
  },
  {
    id: 'reguler-kamis-dinner',
    packageId: 'reguler',
    day: 'Kamis',
    session: 'Dinner',
    name: 'Ayam Garang Asem',
    description: 'Nasi putih, oseng sawi putih, buah, sambal, kerupuk.',
    note: CARB_NOTE,
  },
  {
    id: 'reguler-jumat-lunch',
    packageId: 'reguler',
    day: 'Jumat',
    session: 'Lunch',
    name: 'Telur Puyuh Opor',
    description:
      'Nasi putih, sambal goreng tahu, buah, sambal, kerupuk, FREE SNACK.',
    note: CARB_NOTE,
  },
  {
    id: 'reguler-jumat-dinner',
    packageId: 'reguler',
    day: 'Jumat',
    session: 'Dinner',
    name: 'Ayam Goreng Bawang Putih',
    description: 'Nasi putih, mie goreng sayur, buah, sambal, kerupuk.',
    note: CARB_NOTE,
  },

  // Paket Funsize
  {
    id: 'funsize-senin-lunch',
    packageId: 'funsize',
    day: 'Senin',
    session: 'Lunch',
    name: 'Baso Lada Hitam',
    description: 'Nasi putih, oseng kacang panjang.',
    note: CARB_NOTE,
  },
  {
    id: 'funsize-senin-dinner',
    packageId: 'funsize',
    day: 'Senin',
    session: 'Dinner',
    name: 'Omelette Sayur',
    description: 'Nasi putih, tumis tauge wortel.',
    note: CARB_NOTE,
  },
  {
    id: 'funsize-selasa-lunch',
    packageId: 'funsize',
    day: 'Selasa',
    session: 'Lunch',
    name: 'Ayam Balado',
    description: 'Nasi putih, tumis bihun sayur.',
    note: CARB_NOTE,
  },
  {
    id: 'funsize-selasa-dinner',
    packageId: 'funsize',
    day: 'Selasa',
    session: 'Dinner',
    name: 'Tongkol Suwir Bumbu Kuning',
    description: 'Nasi putih, oseng tempe.',
    note: CARB_NOTE,
  },
  {
    id: 'funsize-rabu-lunch',
    packageId: 'funsize',
    day: 'Rabu',
    session: 'Lunch',
    name: 'Galantin Ayam',
    description: 'Nasi putih, sayur bobor bayam.',
    note: CARB_NOTE,
  },
  {
    id: 'funsize-rabu-dinner',
    packageId: 'funsize',
    day: 'Rabu',
    session: 'Dinner',
    name: 'Soto Tangkar Ayam',
    description: 'Nasi putih, tempe goreng garit.',
    note: CARB_NOTE,
  },
  {
    id: 'funsize-kamis-lunch',
    packageId: 'funsize',
    day: 'Kamis',
    session: 'Lunch',
    name: 'Tahu Baso',
    description: 'Nasi putih, sayur kuah tomyum sosis.',
    note: CARB_NOTE,
  },
  {
    id: 'funsize-kamis-dinner',
    packageId: 'funsize',
    day: 'Kamis',
    session: 'Dinner',
    name: 'Ayam Garang Asem',
    description: 'Nasi putih, oseng sawi putih.',
    note: CARB_NOTE,
  },
  {
    id: 'funsize-jumat-lunch',
    packageId: 'funsize',
    day: 'Jumat',
    session: 'Lunch',
    name: 'Telur Puyuh Opor',
    description: 'Nasi putih, sambal goreng tahu, FREE SNACK.',
    note: CARB_NOTE,
  },
  {
    id: 'funsize-jumat-dinner',
    packageId: 'funsize',
    day: 'Jumat',
    session: 'Dinner',
    name: 'Ayam Goreng Bawang Putih',
    description: 'Nasi putih, mie goreng sayur.',
    note: CARB_NOTE,
  },

  // Paket Bigsize
  {
    id: 'bigsize-senin-lunch',
    packageId: 'bigsize',
    day: 'Senin',
    session: 'Lunch',
    name: 'Baso Lada Hitam (Porsi Besar)',
    description:
      'Nasi putih porsi besar, oseng kacang panjang, buah, sambal, sayur kuah cesin tahu.',
    note: CARB_NOTE,
  },
  {
    id: 'bigsize-senin-dinner',
    packageId: 'bigsize',
    day: 'Senin',
    session: 'Dinner',
    name: 'Omelette Sayur (Porsi Besar)',
    description:
      'Nasi putih porsi besar, tumis tauge wortel, buah, sambal, sop kentang wortel.',
    note: CARB_NOTE,
  },
  {
    id: 'bigsize-selasa-lunch',
    packageId: 'bigsize',
    day: 'Selasa',
    session: 'Lunch',
    name: 'Ayam Balado (Porsi Besar)',
    description:
      'Nasi putih porsi besar, tumis bihun sayur, buah, sambal, sayur asem.',
    note: CARB_NOTE,
  },
  {
    id: 'bigsize-selasa-dinner',
    packageId: 'bigsize',
    day: 'Selasa',
    session: 'Dinner',
    name: 'Tongkol Suwir Bumbu Kuning (Porsi Besar)',
    description:
      'Nasi putih porsi besar, oseng tempe, buah, sambal, sayur lodeh.',
    note: CARB_NOTE,
  },
  {
    id: 'bigsize-rabu-lunch',
    packageId: 'bigsize',
    day: 'Rabu',
    session: 'Lunch',
    name: 'Galantin Ayam (Porsi Besar)',
    description:
      'Nasi putih porsi besar, sayur bobor bayam, buah, sambal, capcai sayur.',
    note: CARB_NOTE,
  },
  {
    id: 'bigsize-rabu-dinner',
    packageId: 'bigsize',
    day: 'Rabu',
    session: 'Dinner',
    name: 'Soto Tangkar Ayam',
    description:
      'Nasi putih porsi besar, tempe goreng garit porsi besar, buah, sambal, bihun cabe ijo.',
    note: CARB_NOTE,
  },
  {
    id: 'bigsize-kamis-lunch',
    packageId: 'bigsize',
    day: 'Kamis',
    session: 'Lunch',
    name: 'Tahu Baso (Porsi Besar)',
    description:
      'Nasi putih porsi besar, sayur kuah tomyum sosis, buah, sambal, tumis buncis baso.',
    note: CARB_NOTE,
  },
  {
    id: 'bigsize-kamis-dinner',
    packageId: 'bigsize',
    day: 'Kamis',
    session: 'Dinner',
    name: 'Ayam Garang Asem (Porsi Besar)',
    description:
      'Nasi putih porsi besar, oseng sawi putih, buah, sambal, sayur kuah kare.',
    note: CARB_NOTE,
  },
  {
    id: 'bigsize-jumat-lunch',
    packageId: 'bigsize',
    day: 'Jumat',
    session: 'Lunch',
    name: 'Telur Puyuh Opor (Porsi Besar)',
    description:
      'Nasi putih porsi besar, sambal goreng tahu, buah, sambal, oseng jipan, FREE SNACK.',
    note: CARB_NOTE,
  },
  {
    id: 'bigsize-jumat-dinner',
    packageId: 'bigsize',
    day: 'Jumat',
    session: 'Dinner',
    name: 'Ayam Goreng Bawang Putih (Porsi Besar)',
    description:
      'Nasi putih porsi besar, mie goreng sayur, buah, sambal, sayur kuah pakcoy.',
    note: CARB_NOTE,
  },

  // Paket Fampack
  {
    id: 'fampack-senin-lunch',
    packageId: 'fampack',
    day: 'Senin',
    session: 'Lunch',
    name: 'Baso Lada Hitam',
    description: 'Oseng kacang panjang, buah, sambal, sayur kuah cesin tahu.',
    note: FAMPACK_NOTE,
  },
  {
    id: 'fampack-senin-dinner',
    packageId: 'fampack',
    day: 'Senin',
    session: 'Dinner',
    name: 'Omelette Sayur',
    description: 'Tumis tauge wortel, buah, sambal, sop kentang wortel.',
    note: FAMPACK_NOTE,
  },
  {
    id: 'fampack-selasa-lunch',
    packageId: 'fampack',
    day: 'Selasa',
    session: 'Lunch',
    name: 'Ayam Balado',
    description: 'Tumis bihun sayur, buah, sambal, sayur asem.',
    note: FAMPACK_NOTE,
  },
  {
    id: 'fampack-selasa-dinner',
    packageId: 'fampack',
    day: 'Selasa',
    session: 'Dinner',
    name: 'Tongkol Suwir Bumbu Kuning',
    description: 'Oseng tempe, buah, sambal, sayur lodeh.',
    note: FAMPACK_NOTE,
  },
  {
    id: 'fampack-rabu-lunch',
    packageId: 'fampack',
    day: 'Rabu',
    session: 'Lunch',
    name: 'Galantin Ayam',
    description: 'Sayur bobor bayam, buah, sambal, capcai sayur.',
    note: FAMPACK_NOTE,
  },
  {
    id: 'fampack-rabu-dinner',
    packageId: 'fampack',
    day: 'Rabu',
    session: 'Dinner',
    name: 'Soto Tangkar Ayam',
    description: 'Tempe goreng garit, buah, sambal, bihun cabe ijo.',
    note: FAMPACK_NOTE,
  },
  {
    id: 'fampack-kamis-lunch',
    packageId: 'fampack',
    day: 'Kamis',
    session: 'Lunch',
    name: 'Tahu Baso',
    description: 'Sayur kuah tomyum sosis, buah, sambal, tumis buncis baso.',
    note: FAMPACK_NOTE,
  },
  {
    id: 'fampack-kamis-dinner',
    packageId: 'fampack',
    day: 'Kamis',
    session: 'Dinner',
    name: 'Ayam Garang Asem',
    description: 'Oseng sawi putih, buah, sambal, sayur kuah kare.',
    note: FAMPACK_NOTE,
  },
  {
    id: 'fampack-jumat-lunch',
    packageId: 'fampack',
    day: 'Jumat',
    session: 'Lunch',
    name: 'Telur Puyuh Opor',
    description:
      'Sambal goreng tahu, buah, sambal, oseng jipan, FREE SNACK.',
    note: FAMPACK_NOTE,
  },
  {
    id: 'fampack-jumat-dinner',
    packageId: 'fampack',
    day: 'Jumat',
    session: 'Dinner',
    name: 'Ayam Goreng Bawang Putih',
    description: 'Mie goreng sayur, buah, sambal, sayur kuah pakcoy.',
    note: FAMPACK_NOTE,
  },

  // Paket Diet
  {
    id: 'diet-senin-lunch',
    packageId: 'diet',
    day: 'Senin',
    session: 'Lunch',
    name: 'Baso Lada Hitam',
    description: 'Nasi merah, rebusan sayur, sambal.',
    note: CARB_NOTE,
  },
  {
    id: 'diet-senin-dinner',
    packageId: 'diet',
    day: 'Senin',
    session: 'Dinner',
    name: 'Omelette Sayur',
    description: 'Nasi merah, rebusan sayur, sambal.',
    note: CARB_NOTE,
  },
  {
    id: 'diet-selasa-lunch',
    packageId: 'diet',
    day: 'Selasa',
    session: 'Lunch',
    name: 'Ayam Balado',
    description: 'Nasi merah, rebusan sayur, sambal.',
    note: CARB_NOTE,
  },
  {
    id: 'diet-selasa-dinner',
    packageId: 'diet',
    day: 'Selasa',
    session: 'Dinner',
    name: 'Tongkol Suwir Bumbu Kuning',
    description: 'Nasi merah, rebusan sayur, sambal.',
    note: CARB_NOTE,
  },
  {
    id: 'diet-rabu-lunch',
    packageId: 'diet',
    day: 'Rabu',
    session: 'Lunch',
    name: 'Galantin Ayam',
    description: 'Nasi merah, rebusan sayur, sambal.',
    note: CARB_NOTE,
  },
  {
    id: 'diet-rabu-dinner',
    packageId: 'diet',
    day: 'Rabu',
    session: 'Dinner',
    name: 'Soto Tangkar Ayam',
    description: 'Nasi merah, tempe goreng garit, sambal.',
    note: CARB_NOTE,
  },
  {
    id: 'diet-kamis-lunch',
    packageId: 'diet',
    day: 'Kamis',
    session: 'Lunch',
    name: 'Tahu Baso',
    description: 'Nasi merah, sayur kuah tomyum sosis, sambal.',
    note: CARB_NOTE,
  },
  {
    id: 'diet-kamis-dinner',
    packageId: 'diet',
    day: 'Kamis',
    session: 'Dinner',
    name: 'Ayam Garang Asem',
    description: 'Nasi merah, rebusan sayur, sambal.',
    note: CARB_NOTE,
  },
  {
    id: 'diet-jumat-lunch',
    packageId: 'diet',
    day: 'Jumat',
    session: 'Lunch',
    name: 'Telur Puyuh Opor',
    description: 'Nasi merah, rebusan sayur, sambal, FREE SNACK.',
    note: CARB_NOTE,
  },
  {
    id: 'diet-jumat-dinner',
    packageId: 'diet',
    day: 'Jumat',
    session: 'Dinner',
    name: 'Ayam Kuah Bawang Putih',
    description: 'Nasi merah, rebusan sayur, sambal.',
    note: CARB_NOTE,
  },

  // Paket Funhealthy
  {
    id: 'funhealthy-senin-lunch',
    packageId: 'funhealthy',
    day: 'Senin',
    session: 'Lunch',
    name: 'Baso Lada Hitam',
    description: 'Nasi merah, oseng kacang panjang, jus jambu.',
    note: CARB_NOTE,
  },
  {
    id: 'funhealthy-senin-dinner',
    packageId: 'funhealthy',
    day: 'Senin',
    session: 'Dinner',
    name: 'Omelette Sayur',
    description: 'Nasi merah, tumis tauge wortel, jus buahnaga.',
    note: CARB_NOTE,
  },
  {
    id: 'funhealthy-selasa-lunch',
    packageId: 'funhealthy',
    day: 'Selasa',
    session: 'Lunch',
    name: 'Ayam Balado',
    description: 'Nasi merah, sayur asem, jus mangga.',
    note: CARB_NOTE,
  },
  {
    id: 'funhealthy-selasa-dinner',
    packageId: 'funhealthy',
    day: 'Selasa',
    session: 'Dinner',
    name: 'Tongkol Suwir Bumbu Kuning',
    description: 'Nasi merah, sayur lodeh, jus melon.',
    note: CARB_NOTE,
  },
  {
    id: 'funhealthy-rabu-lunch',
    packageId: 'funhealthy',
    day: 'Rabu',
    session: 'Lunch',
    name: 'Galantin Ayam',
    description: 'Nasi merah, sayur bobor bayam, jus sirsak.',
    note: CARB_NOTE,
  },
  {
    id: 'funhealthy-rabu-dinner',
    packageId: 'funhealthy',
    day: 'Rabu',
    session: 'Dinner',
    name: 'Soto Tangkar Ayam',
    description: 'Nasi merah, tempe goreng garit, jus nangka.',
    note: CARB_NOTE,
  },
  {
    id: 'funhealthy-kamis-lunch',
    packageId: 'funhealthy',
    day: 'Kamis',
    session: 'Lunch',
    name: 'Tahu Baso',
    description: 'Nasi merah, sayur kuah tomyum sosis, jus strawberry.',
    note: CARB_NOTE,
  },
  {
    id: 'funhealthy-kamis-dinner',
    packageId: 'funhealthy',
    day: 'Kamis',
    session: 'Dinner',
    name: 'Ayam Garang Asem',
    description: 'Nasi merah, oseng sawi putih, jus alpukat.',
    note: CARB_NOTE,
  },
  {
    id: 'funhealthy-jumat-lunch',
    packageId: 'funhealthy',
    day: 'Jumat',
    session: 'Lunch',
    name: 'Telur Puyuh Opor',
    description: 'Nasi merah, oseng jipan, jus blueberry, FREE SNACK.',
    note: CARB_NOTE,
  },
  {
    id: 'funhealthy-jumat-dinner',
    packageId: 'funhealthy',
    day: 'Jumat',
    session: 'Dinner',
    name: 'Ayam Goreng Bawang Putih',
    description: 'Nasi merah, sayur kuah pakcoy, jus semangka.',
    note: CARB_NOTE,
  },

  // Paket Freshealthy
  {
    id: 'freshealthy-senin-lunch',
    packageId: 'freshealthy',
    day: 'Senin',
    session: 'Lunch',
    name: 'Baso Lada Hitam (Porsi Besar)',
    description: 'Nasi merah, oseng kacang panjang, jus jambu, sambal, buah.',
    note: CARB_NOTE,
  },
  {
    id: 'freshealthy-senin-dinner',
    packageId: 'freshealthy',
    day: 'Senin',
    session: 'Dinner',
    name: 'Omelette Sayur (Porsi Besar)',
    description: 'Nasi merah, tumis tauge wortel, jus buahnaga, sambal, buah.',
    note: CARB_NOTE,
  },
  {
    id: 'freshealthy-selasa-lunch',
    packageId: 'freshealthy',
    day: 'Selasa',
    session: 'Lunch',
    name: 'Ayam Balado (Porsi Besar)',
    description: 'Nasi merah, sayur asem, jus mangga, sambal, buah.',
    note: CARB_NOTE,
  },
  {
    id: 'freshealthy-selasa-dinner',
    packageId: 'freshealthy',
    day: 'Selasa',
    session: 'Dinner',
    name: 'Tongkol Suwir Bumbu Kuning (Porsi Besar)',
    description: 'Nasi merah, sayur lodeh, jus melon, sambal, buah.',
    note: CARB_NOTE,
  },
  {
    id: 'freshealthy-rabu-lunch',
    packageId: 'freshealthy',
    day: 'Rabu',
    session: 'Lunch',
    name: 'Galantin Ayam (Porsi Besar)',
    description: 'Nasi merah, sayur bobor bayam, jus sirsak, sambal, buah.',
    note: CARB_NOTE,
  },
  {
    id: 'freshealthy-rabu-dinner',
    packageId: 'freshealthy',
    day: 'Rabu',
    session: 'Dinner',
    name: 'Soto Tangkar Ayam',
    description:
      'Nasi merah, tempe goreng garit porsi besar, jus nangka, sambal, buah.',
    note: CARB_NOTE,
  },
  {
    id: 'freshealthy-kamis-lunch',
    packageId: 'freshealthy',
    day: 'Kamis',
    session: 'Lunch',
    name: 'Tahu Baso (Porsi Besar)',
    description:
      'Nasi merah, sayur kuah tomyum sosis, jus strawberry, sambal, buah.',
    note: CARB_NOTE,
  },
  {
    id: 'freshealthy-kamis-dinner',
    packageId: 'freshealthy',
    day: 'Kamis',
    session: 'Dinner',
    name: 'Ayam Garang Asem (Porsi Besar)',
    description: 'Nasi merah, oseng sawi putih, jus alpukat, sambal, buah.',
    note: CARB_NOTE,
  },
  {
    id: 'freshealthy-jumat-lunch',
    packageId: 'freshealthy',
    day: 'Jumat',
    session: 'Lunch',
    name: 'Telur Puyuh Opor (Porsi Besar)',
    description:
      'Nasi merah, oseng jipan, jus blueberry, sambal, buah, FREE SNACK.',
    note: CARB_NOTE,
  },
  {
    id: 'freshealthy-jumat-dinner',
    packageId: 'freshealthy',
    day: 'Jumat',
    session: 'Dinner',
    name: 'Ayam Goreng Bawang Putih (Porsi Besar)',
    description: 'Nasi merah, sayur kuah pakcoy, jus semangka, sambal, buah.',
    note: CARB_NOTE,
  },
];

interface FirestoreRunQueryEntry {
  document?: {
    fields?: {
      id?: { stringValue?: string };
      packageId?: { stringValue?: string };
      day?: { stringValue?: string };
      session?: { stringValue?: string };
      name?: { stringValue?: string };
      description?: { stringValue?: string };
      note?: { stringValue?: string };
    };
  };
}

/**
 * Mengambil jadwal menu mingguan terbaru dari database Firestore
 * daily-catering-jogja.ai.studio, dengan fallback otomatis ke snapshot lokal.
 */
export async function fetchLiveWeeklyMenus(
  signal?: AbortSignal
): Promise<{ items: WeeklyMenuItem[]; syncedLive: boolean }> {
  try {
    const res = await fetch(WEEKLY_MENUS_RUN_QUERY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: 'weekly_menus' }],
          limit: 100,
        },
      }),
      signal,
    });

    if (!res.ok) {
      return { items: DEFAULT_WEEKLY_MENUS, syncedLive: false };
    }

    const rows: FirestoreRunQueryEntry[] = await res.json();
    if (!Array.isArray(rows)) {
      return { items: DEFAULT_WEEKLY_MENUS, syncedLive: false };
    }

    const liveMap: Record<string, WeeklyMenuItem> = {};
    for (const item of DEFAULT_WEEKLY_MENUS) {
      liveMap[item.id] = item;
    }

    let validCount = 0;
    for (const row of rows) {
      const f = row?.document?.fields;
      if (!f) continue;

      const id = f.id?.stringValue?.trim();
      const packageId = f.packageId?.stringValue?.trim();
      const day = f.day?.stringValue?.trim();
      const session = f.session?.stringValue?.trim();
      const name = f.name?.stringValue?.trim();
      const description = f.description?.stringValue?.trim();
      const note = f.note?.stringValue?.trim() ?? '';

      if (
        id &&
        packageId &&
        VALID_PACKAGE_IDS.has(packageId) &&
        day &&
        VALID_DAYS.has(day) &&
        session &&
        VALID_SESSIONS.has(session) &&
        name &&
        description
      ) {
        liveMap[id] = {
          id,
          packageId: packageId as MenuPackageId,
          day: day as MenuDay,
          session: session as MenuSession,
          name,
          description: description.replace(/\s{2,}/g, ' '),
          note,
        };
        validCount += 1;
      }
    }

    if (validCount === 0) {
      return { items: DEFAULT_WEEKLY_MENUS, syncedLive: false };
    }

    return { items: Object.values(liveMap), syncedLive: true };
  } catch {
    return { items: DEFAULT_WEEKLY_MENUS, syncedLive: false };
  }
}

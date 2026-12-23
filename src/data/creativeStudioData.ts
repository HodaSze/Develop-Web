export type StudioDivision =
  | 'Branding & Marketing'
  | 'Content Writer'
  | 'Visual Designer'
  | 'Admin';

export type CreativeOwnerDivision =
  | 'Branding & Marketing'
  | 'Content Writer'
  | 'Visual Designer';

export type CreativeChannel =
  | 'Instagram Feed'
  | 'Instagram Reels'
  | 'Instagram Story'
  | 'TikTok'
  | 'WhatsApp Broadcast'
  | 'Website & Ads';

export type CreativeContentStatus =
  | 'idea'
  | 'brief'
  | 'copy'
  | 'design'
  | 'review'
  | 'ready'
  | 'posted';

export type CreativeAssetCategory =
  | 'Logo & Brand Mark'
  | 'Template Feed & Story'
  | 'Foto Produk'
  | 'Video & Reels'
  | 'Font & Grafis'
  | 'Dokumen & Brief';

export type CreativeAssetStatus = 'draft' | 'approved' | 'archived';

export interface StudioMemberRecord {
  uid: string;
  email: string;
  displayName: string;
  division: StudioDivision;
}

export interface CreativeContentItem {
  id: string;
  title: string;
  pillar: string;
  channel: CreativeChannel;
  format: string;
  status: CreativeContentStatus;
  publishDate: string; // YYYY-MM-DD or ''
  divisionOwner: CreativeOwnerDivision;
  assigneeName: string;
  menuRefId: string;
  menuRefLabel: string;
  brief: string;
  hook: string;
  caption: string;
  cta: string;
  hashtags: string;
  designBrief: string;
  referenceAssetUrl: string;
  assetUrl: string;
  notes: string;
  createdByUid: string;
  createdByName: string;
  updatedByUid: string;
  updatedByName: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface BrandGuidelineRecord {
  id: string;
  brandSummary: string;
  tagline: string;
  toneOfVoice: string;
  audience: string;
  keyMessages: string;
  dosText: string;
  dontsText: string;
  primaryColorHex: string;
  accentColorHex: string;
  surfaceColorHex: string;
  inkColorHex: string;
  displayFont: string;
  bodyFont: string;
  updatedByUid: string;
  updatedByName: string;
  updatedAtMs: number;
}

export interface CreativeAssetRecord {
  id: string;
  title: string;
  category: CreativeAssetCategory;
  format: string;
  url: string;
  notes: string;
  status: CreativeAssetStatus;
  createdByUid: string;
  createdByName: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export const STUDIO_DIVISIONS: CreativeOwnerDivision[] = [
  'Branding & Marketing',
  'Content Writer',
  'Visual Designer',
];

export const STUDIO_MEMBER_DIVISIONS: StudioDivision[] = [
  'Branding & Marketing',
  'Content Writer',
  'Visual Designer',
  'Admin',
];

export const CREATIVE_CHANNELS: CreativeChannel[] = [
  'Instagram Feed',
  'Instagram Reels',
  'Instagram Story',
  'TikTok',
  'WhatsApp Broadcast',
  'Website & Ads',
];

export const CREATIVE_PILLARS: string[] = [
  'Menu Mingguan',
  'Edukasi Gizi & Sehat',
  'Testimoni & Social Proof',
  'Behind The Kitchen',
  'Promo & Campaign',
  'Brand Story',
];

export const CREATIVE_ASSET_CATEGORIES: CreativeAssetCategory[] = [
  'Logo & Brand Mark',
  'Template Feed & Story',
  'Foto Produk',
  'Video & Reels',
  'Font & Grafis',
  'Dokumen & Brief',
];

export const CREATIVE_STATUS_FLOW: {
  id: CreativeContentStatus;
  label: string;
  shortLabel: string;
  description: string;
}[] = [
  {
    id: 'idea',
    label: 'Ide',
    shortLabel: 'Ide',
    description: 'Bank ide awal & topik campaign',
  },
  {
    id: 'brief',
    label: 'Brief',
    shortLabel: 'Brief',
    description: 'Arah konten & objektif siap dikerjakan',
  },
  {
    id: 'copy',
    label: 'Copywriting',
    shortLabel: 'Copy',
    description: 'Penyusunan hook, caption & skrip',
  },
  {
    id: 'design',
    label: 'Desain',
    shortLabel: 'Desain',
    description: 'Produksi visual, layout & editing video',
  },
  {
    id: 'review',
    label: 'Review',
    shortLabel: 'Review',
    description: 'Menunggu pengecekan & revisi akhir',
  },
  {
    id: 'ready',
    label: 'Siap Tayang',
    shortLabel: 'Siap',
    description: 'Disetujui & siap dijadwalkan',
  },
  {
    id: 'posted',
    label: 'Sudah Tayang',
    shortLabel: 'Tayang',
    description: 'Sudah dipublikasikan di kanal',
  },
];

export const STATUS_META_MAP: Record<
  CreativeContentStatus,
  { label: string; shortLabel: string; index: number }
> = CREATIVE_STATUS_FLOW.reduce(
  (acc, item, idx) => {
    acc[item.id] = {
      label: item.label,
      shortLabel: item.shortLabel,
      index: idx,
    };
    return acc;
  },
  {} as Record<
    CreativeContentStatus,
    { label: string; shortLabel: string; index: number }
  >
);

export const ASSET_STATUS_LABELS: Record<CreativeAssetStatus, string> = {
  draft: 'Draf',
  approved: 'Resmi / Approved',
  archived: 'Arsip',
};

export const DEFAULT_BRAND_GUIDELINE: BrandGuidelineRecord = {
  id: 'main',
  brandSummary:
    'Daily Catering Jogja adalah layanan katering harian praktis, higienis, dan bergizi untuk mahasiswa, pekerja, dan keluarga di area Yogyakarta dengan menu berganti setiap hari Senin sampai Jumat.',
  tagline: 'Makan enak setiap hari tanpa ribet.',
  toneOfVoice:
    'Hangat, ramah seperti teman kost/kantor yang peduli, ringkas, jujur soal menu & harga, tidak menggurui. Sapaan akrab admin: "Minday" dan pelanggan: "Dailycious".',
  audience:
    'Mahasiswa/perantau di Jogja (UGM, UNY, UPN, UII, Atma Jaya), pekerja kantoran & WFH usia 20–35 tahun, serta keluarga muda yang butuh makan siang & malam praktis tanpa masak.',
  keyMessages:
    '• Menu berganti tiap Senin–Jumat untuk sesi Lunch & Dinner.\n• 7 pilihan paket sesuai kebutuhan (Reguler, Funsize, Bigsize, Fampack, Diet, Funhealthy, Freshealthy).\n• Free pilih karbohidrat (nasi putih, nasi merah, kentang rebus) & FREE SNACK setiap Jumat siang.\n• Gratis ongkir di dalam area jangkauan utama Yogyakarta.',
  dosText:
    '• Tampilkan foto makanan asli dengan pencahayaan natural & segar.\n• Selalu cantumkan jam/hari sesi (Lunch/Dinner) dan paket yang dibahas.\n• Gunakan CTA jelas menuju cek area, menu mingguan, atau form order.\n• Pertahankan spasi lapang dan kontras teks tinggi di semua desain.',
  dontsText:
    '• Hindari warna neon mencolok atau gradasi yang keluar dari nuansa botanical hijau.\n• Jangan menjanjikan menu/promo di luar jadwal yang dikonfirmasi operasional.\n• Hindari caption terlalu kaku seperti brosur formal atau penuh huruf kapital.\n• Jangan lupa mencantumkan FREE SNACK di urutan paling akhir untuk konten Jumat siang.',
  primaryColorHex: '#1B6E3A',
  accentColorHex: '#D8FF9E',
  surfaceColorHex: '#F5F8F5',
  inkColorHex: '#06140A',
  displayFont: 'Playfair Display (Italic Accent) & Plus Jakarta Sans (Bold)',
  bodyFont: 'Plus Jakarta Sans (Regular / Medium)',
  updatedByUid: 'system',
  updatedByName: 'Default Brand Kit',
  updatedAtMs: 0,
};

export function createStarterContentTemplates(
  authorUid: string,
  authorName: string
): Omit<CreativeContentItem, 'createdAtMs' | 'updatedAtMs'>[] {
  const today = new Date();
  const addDays = (offset: number) => {
    const d = new Date(today);
    d.setDate(d.getDate() + offset);
    return d.toISOString().slice(0, 10);
  };

  return [
    {
      id: 'starter-menu-jumat-snack',
      title: 'Highlight Menu Jumat Siang + FREE SNACK',
      pillar: 'Menu Mingguan',
      channel: 'Instagram Reels',
      format: '9:16 Video (20–30 dtk)',
      status: 'brief',
      publishDate: addDays(2),
      divisionOwner: 'Content Writer',
      assigneeName: '',
      menuRefId: 'reguler-jumat-lunch',
      menuRefLabel: 'Paket Reguler · Jumat Lunch',
      brief:
        'Angkat fakta bahwa setiap Jumat siang semua paket mendapatkan FREE SNACK. Tekankan rasa hangat dan praktis untuk mahasiswa & pekerja sebelum akhir pekan.',
      hook: 'Jumat makin happy karena makan siang kamu ada bonus FREE SNACK!',
      caption:
        'Khusus Jumat siang di Daily Catering Jogja, semua paket otomatis dapat FREE SNACK tanpa biaya tambahan.\n\nCek jadwal menu minggu ini dan amankan slot makanmu sebelum kuota penuh ya, Dailycious!',
      cta: 'Klik link di bio untuk cek area & form order',
      hashtags: '#DailyCateringJogja #CateringJogja #KateringHarianJogja #InfoJogja',
      designBrief:
        'Opening close-up box catering + snack Jumat siang. Teks besar bersih warna putih dengan aksen #D8FF9E di pojok bawah.',
      referenceAssetUrl: '',
      assetUrl: '',
      notes: 'Pastikan FREE SNACK selalu ditaruh di baris paling akhir.',
      createdByUid: authorUid,
      createdByName: authorName,
      updatedByUid: authorUid,
      updatedByName: authorName,
    },
    {
      id: 'starter-carousel-pilih-paket',
      title: 'Carousel: Panduan Pilih 7 Paket Sesuai Kebutuhan',
      pillar: 'Edukasi Gizi & Sehat',
      channel: 'Instagram Feed',
      format: '4:5 Carousel (8 Slide)',
      status: 'design',
      publishDate: addDays(4),
      divisionOwner: 'Visual Designer',
      assigneeName: '',
      menuRefId: '',
      menuRefLabel: '',
      brief:
        'Bantu calon pelanggan baru membedakan Reguler, Funsize, Bigsize, Fampack, Diet, Funhealthy, dan Freshealthy dalam sekali geser.',
      hook: 'Bingung pilih paket yang pas? Ini contekan cepatnya dalam 30 detik!',
      caption:
        'Setiap kebutuhan porsi punya paket andalannya sendiri.\nMulai dari Funsize buat yang ringkas, Bigsize buat porsi ekstra, Fampack tanpa nasi untuk sekeluarga, hingga lini sehat Diet, Funhealthy, dan Freshealthy.\n\nKamu tim paket yang mana, Dailycious?',
      cta: 'Save postingan ini & chat Minday kalau butuh rekomendasi!',
      hashtags: '#DailyCateringJogja #MealPrepJogja #CateringSehatJogja #KulinerJogja',
      designBrief:
        'Gunakan background #F5F8F5, tipografi #06140A, dan highlight nama paket dengan #1B6E3A. Satu slide per paket dengan foto lauk bersih.',
      referenceAssetUrl: '',
      assetUrl: '',
      notes: 'Cek ulang rincian pelengkap tetap (nasi merah, jus, buah, sambal, kerupuk).',
      createdByUid: authorUid,
      createdByName: authorName,
      updatedByUid: authorUid,
      updatedByName: authorName,
    },
    {
      id: 'starter-wa-broadcast-open-po',
      title: 'WA Broadcast: Open Slot Menu Minggu Depan',
      pillar: 'Promo & Campaign',
      channel: 'WhatsApp Broadcast',
      format: 'Teks Singkat + Poster 1:1',
      status: 'idea',
      publishDate: addDays(6),
      divisionOwner: 'Branding & Marketing',
      assigneeName: '',
      menuRefId: '',
      menuRefLabel: '',
      brief:
        'Broadcast pengingat untuk pelanggan lama dan leads WA supaya memperpanjang langganan sebelum hari Minggu sore.',
      hook: 'Halo Dailycious! Jadwal menu minggu depan sudah siap dipesan nih.',
      caption:
        'Biar minggu depan nggak bingung mikirin mau makan apa siang & malam, yuk amankan slot Daily Catering Jogja dari sekarang. Tersedia 7 paket lengkap dengan pengantaran langsung ke alamatmu.',
      cta: 'Balas pesan ini atau isi form pemesanan di website ya!',
      hashtags: '',
      designBrief:
        'Poster ringkas 1:1 menampilkan grid menu highlight Senin–Jumat.',
      referenceAssetUrl: '',
      assetUrl: '',
      notes: 'Kirim pukul 09.30 WIB hari Sabtu/Minggu.',
      createdByUid: authorUid,
      createdByName: authorName,
      updatedByUid: authorUid,
      updatedByName: authorName,
    },
  ];
}

export function isValidSafeHttpUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export const MAX_ASSET_IMAGE_DATA_URL_LEN = 120_000;

export function isSafeImageDataUrl(raw: string): boolean {
  const trimmed = raw.trim();
  return (
    trimmed.length > 0 &&
    trimmed.length <= MAX_ASSET_IMAGE_DATA_URL_LEN &&
    /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(trimmed)
  );
}

export function isValidAssetOrImageRef(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  if (isSafeImageDataUrl(trimmed)) return true;
  return trimmed.length <= 500 && isValidSafeHttpUrl(trimmed);
}

export function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

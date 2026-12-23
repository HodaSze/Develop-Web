export type PackageCategory = 'semua' | 'harian' | 'keluarga' | 'sehat' | 'kantor';

export interface CateringPackage {
  id: string;
  name: string;
  category: Exclude<PackageCategory, 'semua'>;
  categoryLabel: string;
  servingInfo: string;
  pricePerDay: number;
  packagePriceLabel: string;
  packageDurationNote: string;
  description: string;
  highlights: string[];
  image: string;
  imageAlt: string;
}

export interface CoveredAreaItem {
  name: string;
  kind: 'area' | 'campus';
  aliases: string[];
}

export const COVERED_AREAS: CoveredAreaItem[] = [
  { name: 'Area Jakal', kind: 'area', aliases: ['jalan kaliurang', 'jakal', 'kentungan', 'kolombo'] },
  { name: 'Condongcatur', kind: 'area', aliases: ['concat', 'condong catur', 'sleman'] },
  { name: 'Minomartani', kind: 'area', aliases: ['mino', 'ngaglik'] },
  { name: 'Wedomartani', kind: 'area', aliases: ['wedomartani', 'maguwoharjo', 'ngemplak'] },
  { name: 'Sariharjo', kind: 'area', aliases: ['sariharjo', 'ngaglik', 'palagan'] },
  { name: 'Sardonoharjo', kind: 'area', aliases: ['sardonoharjo', 'ngaglik', 'jakal km 9'] },
  { name: 'Sinduharjo', kind: 'area', aliases: ['sinduharjo', 'ngaglik', 'palgading'] },
  { name: 'Jl Palagan', kind: 'area', aliases: ['palagan', 'tentara pelajar', 'sleman'] },
  { name: 'Seturan', kind: 'area', aliases: ['seturan', 'ct', 'depok', 'yadara'] },
  { name: 'Babarsari', kind: 'area', aliases: ['babarsari', 'tambakbayan', 'depok'] },
  { name: 'Jl Monjali', kind: 'area', aliases: ['monjali', 'sinduadi', 'mlati'] },
  { name: 'Area Tugu', kind: 'area', aliases: ['tugu jogja', 'kotabaru', 'mangkubumi', 'malioboro'] },
  { name: 'Jl Tajem', kind: 'area', aliases: ['tajem', 'maguwoharjo', 'stadion maguwo'] },
  { name: 'Jl Besi Jangkang', kind: 'area', aliases: ['besi jangkang', 'sukoharjo', 'ngemplak'] },
  { name: 'UII', kind: 'campus', aliases: ['universitas islam indonesia', 'jakal km 14', 'uii terpadu'] },
  { name: 'UNY', kind: 'campus', aliases: ['universitas negeri yogyakarta', 'karangmalang', 'gejayan'] },
  { name: 'UGM', kind: 'campus', aliases: ['universitas gadjah mada', 'pogung', 'bulaksumur', 'sekip'] },
  { name: 'UPN', kind: 'campus', aliases: ['upn veteran', 'ringroad utara', 'condongcatur'] },
  { name: 'AMIKOM', kind: 'campus', aliases: ['universitas amikom', 'ringroad utara'] },
  { name: 'UAJY', kind: 'campus', aliases: ['atma jaya', 'universitas atma jaya yogyakarta', 'babarsari'] },
  { name: 'SADHAR', kind: 'campus', aliases: ['sanata dharma', 'mrican', 'paingan', 'gejayan'] },
  { name: 'UIN SUKA', kind: 'campus', aliases: ['uin sunan kalijaga', 'laksda adisucipto', 'timoho'] },
  { name: 'UMY', kind: 'campus', aliases: ['universitas muhammadiyah yogyakarta', 'kasihan', 'tamantirto', 'bantul'] },
  { name: 'ALMAATA', kind: 'campus', aliases: ['universitas alma ata', 'bantul', 'kasihan'] },
  { name: 'UIN AISYAH', kind: 'campus', aliases: ['unisa', 'universitas aisyiyah', 'gamping', 'nogotirto'] },
  { name: 'POLTEKES', kind: 'campus', aliases: ['poltekkes kemenkes', 'banyuraden', 'gamping'] },
  { name: 'UTY', kind: 'campus', aliases: ['universitas teknologi yogyakarta', 'jombor', 'mlati'] },
  { name: 'Area UAD', kind: 'campus', aliases: ['universitas ahmad dahlan', 'banguntapan', 'tamanan', 'ringroad selatan'] },
  { name: 'Dalam Ringroad', kind: 'area', aliases: ['kota yogyakarta', 'dalam ringroad', 'prawirotaman', 'baciro'] },
];

export const CATERING_PACKAGES: CateringPackage[] = [
  {
    id: 'harian-personal',
    name: 'Paket Harian Personal',
    category: 'harian',
    categoryLabel: 'Harian',
    servingInfo: '1 Porsi · Makan Siang atau Malam',
    pricePerDay: 28000,
    packagePriceLabel: 'Rp 28.000',
    packageDurationNote: 'per porsi (langganan 10 hari Rp 265.000)',
    description:
      'Menu rumahan lengkap dengan nasi putih atau merah, lauk utama protein hewani, lauk pendamping nabati, sayur tumis/kuah, dan sambal terpisah.',
    highlights: [
      'Bisa request tanpa pedas atau tanpa nasi',
      'Kemasan eco-kraft food grade tahan panas',
      'Jadwal kirim fleksibel 5 atau 6 hari seminggu',
    ],
    image: '/src/assets/images/paket_harian_personal_1796747141805.jpg',
    imageAlt: 'Paket Harian Personal Daily Catering Jogja dengan ayam panggang kunyit dan tumis buncis',
  },
  {
    id: 'keluarga-rumahan',
    name: 'Paket Keluarga Rumahan',
    category: 'keluarga',
    categoryLabel: 'Keluarga',
    servingInfo: '3–4 Porsi · Lauk & Sayur Tanpa Nasi',
    pricePerDay: 85000,
    packagePriceLabel: 'Rp 85.000',
    packageDurationNote: 'per hari untuk 3–4 anggota keluarga',
    description:
      'Solusi praktis meja makan keluarga di Jogja. Lauk utama, sayur berkuah segar, dan gorengan rumahan dalam wadah keluarga yang higienis.',
    highlights: [
      'Porsi melimpah pas untuk orang tua & anak',
      'Menu tidak pedas ramah anak dan lansia',
      'Pengantaran pagi pukul 09.30–11.00 WIB',
    ],
    image: '/src/assets/images/paket_keluarga_rumahan_1796747142382.jpg',
    imageAlt: 'Paket Keluarga Rumahan masakan Jawa segar dalam mangkuk saji keluarga',
  },
  {
    id: 'sehat-nutrisi',
    name: 'Paket Sehat & Kalori Terukur',
    category: 'sehat',
    categoryLabel: 'Sehat & Diet',
    servingInfo: '1 Porsi · 450–550 kkal Terukur',
    pricePerDay: 38000,
    packagePriceLabel: 'Rp 38.000',
    packageDurationNote: 'per porsi (paket mingguan 6 hari Rp 218.000)',
    description:
      'Diracik rendah minyak dengan karbohidrat kompleks (nasi merah/ubi), protein rendah lemak, serta sayuran kukus dan salad segar.',
    highlights: [
      'Tanpa gula rafinasi dan minim minyak goreng',
      'Pilihan karbo nasi merah, shirataki, atau ubi panggang',
      'Cocok untuk program defisit kalori dan gaya hidup aktif',
    ],
    image: '/src/assets/images/paket_sehat_nutrisi_1796747143391.jpg',
    imageAlt: 'Paket Sehat & Kalori Terukur berisi nasi merah, ikan dori panggang, dan brokoli',
  },
  {
    id: 'kantor-event',
    name: 'Paket Kantor & Rapat Instansi',
    category: 'kantor',
    categoryLabel: 'Kantor & Event',
    servingInfo: 'Minimal 10 Porsi · Bisa Kontrak Bulanan',
    pricePerDay: 32000,
    packagePriceLabel: 'Rp 32.000',
    packageDurationNote: 'per box (diskon khusus langganan tim kantor)',
    description:
      'Makan siang teratur untuk tim kantor, kampus, maupun acara seminar di area Yogyakarta dengan menu variatif dan pengiriman tepat jam istirahat.',
    highlights: [
      'Tersedia faktur/nota resmi untuk keperluan kantor',
      'Gratis buah potong segar untuk pemesanan di atas 20 box',
      'Tim pengantaran terpisah agar tiba serentak sebelum jam 11.45',
    ],
    image: '/src/assets/images/paket_kantor_acara_1796747142713.jpg',
    imageAlt: 'Paket Kantor & Rapat Instansi tersusun rapi siap santap untuk makan siang tim',
  },
];

export const JOGJA_DELIVERY_AREAS = COVERED_AREAS.map((area) => area.name);

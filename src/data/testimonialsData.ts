export interface TestimonialItem {
  id: string;
  name: string;
  initials: string;
  area: string;
  packageName: string;
  badgeText: string;
  rating: string;
  chatTime: string;
  replyTime: string;
  waMessage: string;
  mindayReply: string;
  quote: string;
  sortOrder: number;
}

export const DEFAULT_TESTIMONIALS: TestimonialItem[] = [
  {
    id: 'testi-nadia',
    name: 'Nadia Putri',
    initials: 'NP',
    area: 'Pogung · UGM',
    packageName: 'Paket Diet',
    badgeText: 'REPEAT 2×',
    rating: '5.0 ★',
    chatTime: '12.14',
    replyTime: '12.15',
    waMessage:
      'Minday, menu Diet minggu ini enak bgt gak hambar sama sekali! BB aku udah turun 3 kg nih, mau lanjut paket 20x lagi yaa 🙏',
    mindayReply:
      'Yeay ikut senang kak Nadia! Siap, Minday proses perpanjangan paket Diet 20x-nya ya 💚',
    quote:
      'Awalnya ragu catering diet bakal hambar, ternyata menu Diet bumbunya tetap nendang dan bikin kenyang. Praktis tinggal tunggu di kosan Pogung!',
    sortOrder: 0,
  },
  {
    id: 'testi-bagas',
    name: 'Bagas Pratama',
    initials: 'BP',
    area: 'Jakal',
    packageName: 'Paket Reguler',
    badgeText: '40X MAKAN',
    rating: '5.0 ★',
    chatTime: '13.02',
    replyTime: '13.04',
    waMessage:
      'Porsinya pas banget Minday, menu Lunch & Dinner ganti terus tiap hari jadi gak bosan pas kerja di Jakal 👍',
    mindayReply:
      'Terima kasih kak Bagas! Selamat menikmati makan siangnya, kabari Minday kalau mau atur jadwal kirim ya.',
    quote:
      'Variasi menu Lunch & Dinner selalu beda tiap pekan jadi gak bosan. Kemasan Box Reusable rapi dan Minday fast respon kalau atur jadwal.',
    sortOrder: 1,
  },
  {
    id: 'testi-rara',
    name: 'dr. Rara Kusuma',
    initials: 'RK',
    area: 'Seturan',
    packageName: 'Paket Freshealthy',
    badgeText: 'TERBUKTI',
    rating: '5.0 ★',
    chatTime: '17.20',
    replyTime: '17.21',
    waMessage:
      'Sayur dan buah Paket Freshealthy selalu fresh datangnya. Ngebantu banget pas lagi padat jadwal jaga di RS!',
    mindayReply:
      'Sehat selalu dokter Rara! Tim kurir kami selalu siap antar hangat dan tepat waktu ke Seturan 🙌',
    quote:
      'Jadwal jaga padat sangat terbantu sama Freshealthy. Untuk Dailycious yang butuh asupan sehat tanpa ribet masak, ini paling recommended!',
    sortOrder: 2,
  },
  {
    id: 'testi-sinta',
    name: 'Ibu Sinta Wijaya',
    initials: 'SW',
    area: 'Condongcatur',
    packageName: 'Paket Fampack',
    badgeText: 'KELUARGA',
    rating: '5.0 ★',
    chatTime: '11.48',
    replyTime: '11.50',
    waMessage:
      'Lauk Fampack hari ini mantap Minday, cukup buat 4 orang di rumah dan anak-anak lahap banget makannya 😍',
    mindayReply:
      'Alhamdulillah cocok di lidah keluarga ya Bu Sinta! Besok menu rumahannya tetap spesial buat keluarga 💚',
    quote:
      'Kalau gak sempat belanja & masak, Fampack jadi penyelamat. Cukup buat 3–4 orang, rasanya beneran masakan rumahan favorit keluarga.',
    sortOrder: 3,
  },
  {
    id: 'testi-kevin',
    name: 'Kevin Mahendra',
    initials: 'KM',
    area: 'Monjali',
    packageName: 'Paket Bigsize',
    badgeText: 'FAVORIT',
    rating: '5.0 ★',
    chatTime: '18.10',
    replyTime: '18.12',
    waMessage:
      'Paket Bigsize beneran kenyang maksimal Minday. Request no pedas & ganti kentang rebus selalu akurat!',
    mindayReply:
      'Siap kak Kevin! Catatan pantangan & pilihan karbo Dailycious selalu jadi prioritas dapur kami 👌',
    quote:
      'Porsi Bigsize memuaskan banget, bebas pilih Nasi Putih atau Kentang Rebus. Titip catatan ke Minday buat no pedas selalu aman tercatat!',
    sortOrder: 4,
  },
];

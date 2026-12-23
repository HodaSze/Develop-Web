import {
  Check,
  Copy,
  ExternalLink,
  PenLine,
  Plus,
  Search,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  CREATIVE_CHANNELS,
  CreativeContentItem,
  STATUS_META_MAP,
} from '../../data/creativeStudioData';

interface StudioBriefsPanelProps {
  contents: CreativeContentItem[];
  onCreateBrief: () => void;
  onEditContent: (item: CreativeContentItem) => void;
}

type BriefFilterTab = 'all' | 'with_brief' | 'missing_brief' | 'ready';

const MONTH_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

function formatDate(iso: string): string {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return 'Belum dijadwalkan';
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${MONTH_SHORT[(m || 1) - 1] ?? ''} ${y}`;
}

function buildPlainBriefText(item: CreativeContentItem): string {
  const lines: string[] = [
    `Judul: ${item.title}`,
    `Kanal: ${item.channel} (${item.format})`,
    `Jadwal Tayang: ${formatDate(item.publishDate)}`,
    `PIC: ${item.assigneeName || '-'}`,
  ];
  if (item.brief.trim()) lines.push('', 'Brief Utama:', item.brief.trim());
  if (item.hook.trim()) lines.push('', 'Hook:', item.hook.trim());
  if (item.designBrief.trim()) {
    lines.push('', 'Brief Visual:', item.designBrief.trim());
  }
  if (item.referenceAssetUrl?.trim()) {
    lines.push('', `Referensi Aset: ${item.referenceAssetUrl.trim()}`);
  }
  return lines.join('\n');
}

export default function StudioBriefsPanel({
  contents,
  onCreateBrief,
  onEditContent,
}: StudioBriefsPanelProps) {
  const [query, setQuery] = useState('');
  const [channelFilter, setChannelFilter] = useState<string>('Semua');
  const [tab, setTab] = useState<BriefFilterTab>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const stats = useMemo(() => {
    const withBrief = contents.filter(
      (c) => c.brief.trim().length > 0 || c.designBrief.trim().length > 0
    ).length;
    const withRef = contents.filter(
      (c) => Boolean(c.referenceAssetUrl?.trim())
    ).length;
    const missing = contents.filter(
      (c) => c.brief.trim().length === 0 && c.designBrief.trim().length === 0
    ).length;
    return { withBrief, withRef, missing };
  }, [contents]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return contents.filter((item) => {
      const hasBrief =
        item.brief.trim().length > 0 || item.designBrief.trim().length > 0;
      if (tab === 'with_brief' && !hasBrief) return false;
      if (tab === 'missing_brief' && hasBrief) return false;
      if (tab === 'ready' && item.status !== 'ready' && item.status !== 'design') {
        return false;
      }
      if (channelFilter !== 'Semua' && item.channel !== channelFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.brief.toLowerCase().includes(q) ||
        item.designBrief.toLowerCase().includes(q) ||
        item.hook.toLowerCase().includes(q) ||
        item.assigneeName.toLowerCase().includes(q)
      );
    });
  }, [contents, query, channelFilter, tab]);

  const handleCopyBrief = async (item: CreativeContentItem) => {
    try {
      await navigator.clipboard.writeText(buildPlainBriefText(item));
      setCopiedId(item.id);
      window.setTimeout(
        () => setCopiedId((prev) => (prev === item.id ? null : prev)),
        1600
      );
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <section aria-label="Brief Konten" className="space-y-9">
      {/* Editorial Section Heading */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="font-studio text-2xl sm:text-4xl font-bold tracking-[-0.03em] leading-[1.05] text-[#08190E]">
            Brief Konten
          </h2>
          <p className="text-sm mt-2 max-w-xl text-[#253B2E]/62">
            {stats.withBrief} brief terisi · {stats.withRef} dilengkapi referensi
            visual · {stats.missing} perlu dilengkapi
          </p>
        </div>

        <button
          type="button"
          onClick={onCreateBrief}
          className="inline-flex items-center gap-1.5 self-start md:self-auto px-4 py-2.5 rounded-full text-xs font-semibold bg-[#0A2212] hover:bg-[#1B6E3A] text-white transition-colors cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Brief Baru</span>
        </button>
      </div>

      {/* Hairline Search, Filter Tabs & Channel Select */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
        <div className="relative flex-1 max-w-lg">
          <Search className="w-4 h-4 absolute left-0 top-1/2 -translate-y-1/2 pointer-events-none text-[#253B2E]/42" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari judul brief, arah visual, hook, atau PIC..."
            aria-label="Cari brief konten"
            className="w-full bg-transparent border-b border-[#0A2210]/18 pl-7 pr-4 py-2.5 text-sm text-[#08190E] placeholder:text-[#253B2E]/42 focus:outline-none focus:border-[#1B6E3A] transition-colors"
          />
        </div>

        <div className="flex flex-wrap items-center gap-6">
          <div className="flex items-center gap-5 overflow-x-auto [scrollbar-width:none]">
            {(
              [
                { id: 'all', label: 'Semua' },
                { id: 'with_brief', label: 'Terisi' },
                { id: 'missing_brief', label: 'Perlu Brief' },
                { id: 'ready', label: 'Siap Produksi' },
              ] as const
            ).map((opt) => {
              const active = tab === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setTab(opt.id)}
                  className={`pb-1 text-xs font-semibold tracking-[0.02em] border-b whitespace-nowrap cursor-pointer transition-colors ${
                    active
                      ? 'text-[#0A2212] border-[#0A2212]'
                      : 'text-[#253B2E]/55 border-transparent hover:text-[#08190E]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <select
            value={channelFilter}
            onChange={(e) => setChannelFilter(e.target.value)}
            aria-label="Filter kanal brief"
            className="bg-transparent border-b border-[#0A2210]/16 py-2 pr-6 text-xs font-medium text-[#08190E] focus:outline-none focus:border-[#1B6E3A] cursor-pointer"
          >
            <option value="Semua">Semua Kanal</option>
            {CREATIVE_CHANNELS.map((ch) => (
              <option key={ch} value={ch}>
                {ch}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Minimalist White Frosted Glass Brief Cards */}
      {filtered.length === 0 ? (
        <div className="py-16 rounded-[22px] bg-white/75 backdrop-blur-2xl border border-[#0A2210]/[0.08] text-center space-y-4 shadow-[0_14px_34px_-20px_rgba(9,28,16,0.1)]">
          <p className="text-sm text-[#253B2E]/62">
            {contents.length === 0
              ? 'Belum ada brief konten tersimpan.'
              : 'Tidak ada brief yang sesuai dengan filter.'}
          </p>
          {contents.length === 0 && (
            <button
              type="button"
              onClick={onCreateBrief}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-[#0A2212] text-white hover:bg-[#1B6E3A] transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tulis Brief Pertama</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filtered.map((item) => {
            const statusMeta = STATUS_META_MAP[item.status];
            const hasBrief =
              item.brief.trim().length > 0 || item.designBrief.trim().length > 0;
            const stageOrder = [
              'idea',
              'brief',
              'copy',
              'design',
              'review',
              'ready',
              'posted',
            ];
            const stageIdx = Math.max(0, stageOrder.indexOf(item.status));
            const stagePercent = Math.round(
              (stageIdx / Math.max(1, stageOrder.length - 1)) * 100
            );
            return (
              <article
                key={item.id}
                className="relative rounded-[22px] p-6 backdrop-blur-2xl backdrop-saturate-150 bg-white/75 hover:bg-white/95 border border-[#0A2210]/[0.08] text-[#08190E] shadow-[0_14px_36px_-22px_rgba(9,28,16,0.14),inset_0_1px_0_rgba(255,255,255,0.95)] hover:shadow-[0_18px_42px_-20px_rgba(9,28,16,0.2)] transition-all duration-300 flex flex-col justify-between gap-4"
              >
                {/* Top Meta Row */}
                <div className="flex items-center justify-between gap-3 text-[11px] text-[#253B2E]/55">
                  <span className="truncate font-medium">
                    {item.channel}
                  </span>
                  <span className="tabular-nums shrink-0 text-[#253B2E]/45">
                    {formatDate(item.publishDate)}
                  </span>
                </div>

                {/* Title */}
                <div className="space-y-1">
                  <button
                    type="button"
                    onClick={() => onEditContent(item)}
                    className="text-left font-studio text-lg font-semibold tracking-[-0.02em] text-[#08190E] hover:text-[#1B6E3A] transition-colors cursor-pointer leading-snug"
                  >
                    {item.title}
                  </button>
                  <p className="text-[11px] text-[#253B2E]/52">
                    {item.format}
                    {item.assigneeName ? ` · ${item.assigneeName}` : ''}
                    {statusMeta ? ` · ${statusMeta.label}` : ''}
                  </p>
                </div>

                {/* Minimalist Stage Progress Track */}
                <div className="relative h-px w-full bg-[#0A2210]/10 flex items-center">
                  <span
                    aria-hidden="true"
                    className="h-px bg-[#1B6E3A]/55 absolute left-0"
                    style={{ width: `${stagePercent}%` }}
                  />
                  <span
                    aria-hidden="true"
                    className="w-2 h-2 rounded-full bg-[#1B6E3A] shadow-[0_0_8px_rgba(27,110,58,0.3)] absolute -translate-x-1/2"
                    style={{ left: `${stagePercent}%` }}
                  />
                </div>

                {/* Brief Summary */}
                <div className="space-y-2.5">
                  {!hasBrief ? (
                    <p className="text-xs italic text-[#253B2E]/48">
                      Brief belum ditulis — klik Edit untuk menambahkan arahan.
                    </p>
                  ) : (
                    <>
                      {item.brief.trim() && (
                        <p className="text-xs sm:text-[13px] leading-relaxed text-[#183321]/80 line-clamp-3 whitespace-pre-wrap">
                          {item.brief}
                        </p>
                      )}
                      {item.designBrief.trim() && (
                        <p className="text-[11.5px] leading-relaxed text-[#253B2E]/60 line-clamp-2 border-l border-[#1B6E3A]/25 pl-3">
                          Visual: {item.designBrief}
                        </p>
                      )}
                    </>
                  )}
                  {item.hook.trim() && (
                    <p className="text-[11.5px] text-[#1B6E3A] line-clamp-1 font-medium">
                      Hook: {item.hook}
                    </p>
                  )}
                </div>

                {/* Bottom Actions */}
                <div className="pt-3 border-t border-[#0A2210]/[0.06] flex items-center justify-between gap-3">
                  <div className="flex items-center gap-4">
                    <button
                      type="button"
                      onClick={() => onEditContent(item)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#08190E] hover:text-[#1B6E3A] transition-colors cursor-pointer"
                    >
                      <PenLine className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleCopyBrief(item)}
                      className="inline-flex items-center gap-1.5 text-xs text-[#253B2E]/58 hover:text-[#08190E] transition-colors cursor-pointer"
                    >
                      {copiedId === item.id ? (
                        <Check className="w-3.5 h-3.5 text-[#1B6E3A]" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>{copiedId === item.id ? 'Tersalin' : 'Salin'}</span>
                    </button>
                  </div>

                  {item.referenceAssetUrl?.trim() && (
                    <a
                      href={item.referenceAssetUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[#1B6E3A] hover:underline"
                    >
                      <ExternalLink className="w-3 h-3" />
                      <span>Referensi</span>
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

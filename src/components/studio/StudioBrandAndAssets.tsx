import {
  Check,
  Copy,
  ExternalLink,
  FolderOpen,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  ASSET_STATUS_LABELS,
  BrandGuidelineRecord,
  CREATIVE_ASSET_CATEGORIES,
  CreativeAssetCategory,
  CreativeAssetRecord,
  CreativeAssetStatus,
  STUDIO_MEMBER_DIVISIONS,
  StudioDivision,
  StudioMemberRecord,
  isValidSafeHttpUrl,
} from '../../data/creativeStudioData';

/* -------------------------------------------------------------------------- */
/*                               BRAND KIT PANEL                              */
/* -------------------------------------------------------------------------- */

interface StudioBrandKitPanelProps {
  isDark: boolean;
  guideline: BrandGuidelineRecord;
  saving: boolean;
  onSave: (
    next: Omit<BrandGuidelineRecord, 'updatedByUid' | 'updatedByName' | 'updatedAtMs'>
  ) => Promise<void>;
}

export function StudioBrandKitPanel({
  isDark,
  guideline,
  saving,
  onSave,
}: StudioBrandKitPanelProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(guideline);
  const [copiedHex, setCopiedHex] = useState<string | null>(null);

  useEffect(() => {
    setDraft(guideline);
  }, [guideline]);

  const cardCls = isDark
    ? 'bg-[#112217] border border-[#D8FF9E]/12 text-[#EDF5EE]'
    : 'bg-white border border-[#0A2210]/[0.08] text-[#06140A]';
  const softCardCls = isDark
    ? 'bg-[#14291C]/80 border border-[#D8FF9E]/10 text-[#EDF5EE]'
    : 'bg-[#F3F7F4] border border-[#0A2210]/[0.06] text-[#06140A]';
  const mutedCls = isDark ? 'text-[#EDF5EE]/60' : 'text-[#2D4034]/65';
  const labelCls = isDark ? 'text-[#EDF5EE]/85' : 'text-[#182C20]';
  const inputCls = isDark
    ? 'w-full rounded-xl bg-[#0D1B12] border border-[#D8FF9E]/18 px-3.5 py-2.5 text-sm text-[#EDF5EE] focus:outline-none focus:border-[#D8FF9E]/55'
    : 'w-full rounded-xl bg-white border border-[#0A2210]/14 px-3.5 py-2.5 text-sm text-[#06140A] focus:outline-none focus:border-[#1B6E3A]/60';
  const dividerCls = isDark ? 'border-[#D8FF9E]/10' : 'border-[#0A2210]/[0.07]';

  const copyHex = async (hex: string) => {
    try {
      await navigator.clipboard.writeText(hex);
      setCopiedHex(hex);
      window.setTimeout(() => setCopiedHex(null), 1600);
    } catch {
      // ignore
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await onSave({
      id: 'main',
      brandSummary: draft.brandSummary,
      tagline: draft.tagline,
      toneOfVoice: draft.toneOfVoice,
      audience: draft.audience,
      keyMessages: draft.keyMessages,
      dosText: draft.dosText,
      dontsText: draft.dontsText,
      primaryColorHex: draft.primaryColorHex,
      accentColorHex: draft.accentColorHex,
      surfaceColorHex: draft.surfaceColorHex,
      inkColorHex: draft.inkColorHex,
      displayFont: draft.displayFont,
      bodyFont: draft.bodyFont,
    });
    setEditing(false);
  };

  const swatches = [
    { key: 'primaryColorHex', label: 'Hijau Utama', value: draft.primaryColorHex },
    { key: 'accentColorHex', label: 'Aksen Lime', value: draft.accentColorHex },
    { key: 'surfaceColorHex', label: 'Surface Lembut', value: draft.surfaceColorHex },
    { key: 'inkColorHex', label: 'Teks Utama', value: draft.inkColorHex },
  ] as const;

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl sm:text-[26px] font-bold tracking-[-0.03em]">
            Brand <span className="font-editorial italic font-normal">Kit</span>
          </h2>
          <p className={`text-xs sm:text-sm mt-1 ${mutedCls}`}>
            Panduan identitas, tone of voice, warna, dan tipografi bersama tim.
            {guideline.updatedByName
              ? ` · Diubah oleh ${guideline.updatedByName}`
              : ''}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {editing ? (
            <>
              <button
                type="button"
                onClick={() => {
                  setDraft(guideline);
                  setEditing(false);
                }}
                className={`px-4 py-2 rounded-full border text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors ${
                  isDark
                    ? 'border-[#D8FF9E]/18 text-[#EDF5EE]/85 hover:bg-white/8'
                    : 'border-[#0A2210]/14 text-[#182C20] hover:bg-[#F3F7F4]'
                }`}
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className={`inline-flex items-center gap-1.5 px-5 py-2 rounded-full text-xs font-semibold cursor-pointer disabled:opacity-60 whitespace-nowrap transition-colors ${
                  isDark
                    ? 'bg-[#D8FF9E] text-[#06140A] hover:bg-[#CBFC85]'
                    : 'bg-[#0F2A1A] text-white hover:bg-[#1B6E3A]'
                }`}
              >
                {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Simpan Brand Kit</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setEditing(true)}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                isDark
                  ? 'border-[#D8FF9E]/25 text-[#D8FF9E] hover:bg-[#D8FF9E]/10'
                  : 'border-[#0A2210]/12 bg-[#F3F7F4] text-[#0F2A1A] hover:bg-[#E4EFE6]'
              }`}
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>Edit Brand Kit</span>
            </button>
          )}
        </div>
      </div>

      {/* Fluted Sage Tagline Banner */}
      <div
        className="relative overflow-hidden rounded-[22px] p-6 sm:p-7 border border-[#0A2210]/[0.07]"
        style={{
          background: isDark
            ? 'linear-gradient(125deg, #163222 0%, #102419 55%, #0D1C13 100%)'
            : 'linear-gradient(125deg, #DCEEE1 0%, #E7F3EA 52%, #F5FBF6 100%)',
        }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-35"
          style={{
            backgroundImage: isDark
              ? 'repeating-linear-gradient(90deg, rgba(216,255,158,0.06) 0px, rgba(216,255,158,0.06) 1px, transparent 1px, transparent 14px)'
              : 'repeating-linear-gradient(90deg, rgba(255,255,255,0.65) 0px, rgba(255,255,255,0.65) 2px, transparent 2px, transparent 12px)',
          }}
        />
        <div className="relative z-10">
          <p className={`text-xs font-medium ${mutedCls}`}>Tagline Utama</p>
          {editing ? (
            <input
              type="text"
              maxLength={200}
              value={draft.tagline}
              onChange={(e) => setDraft({ ...draft, tagline: e.target.value })}
              className={`${inputCls} mt-2 max-w-2xl`}
            />
          ) : (
            <p className="font-editorial italic text-2xl sm:text-4xl tracking-[-0.02em] mt-1.5 leading-snug">
              “{guideline.tagline}”
            </p>
          )}
        </div>
      </div>

      {/* Overview Grid */}
      <div className={`rounded-[22px] p-5 sm:p-6 ${cardCls}`}>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div>
            <h3 className={`text-xs font-semibold mb-1.5 ${labelCls}`}>
              Ringkasan Brand
            </h3>
            {editing ? (
              <textarea
                rows={4}
                maxLength={1500}
                value={draft.brandSummary}
                onChange={(e) =>
                  setDraft({ ...draft, brandSummary: e.target.value })
                }
                className={inputCls}
              />
            ) : (
              <p className={`text-sm leading-relaxed whitespace-pre-line ${mutedCls}`}>
                {guideline.brandSummary}
              </p>
            )}
          </div>

          <div>
            <h3 className={`text-xs font-semibold mb-1.5 ${labelCls}`}>
              Target Audiens
            </h3>
            {editing ? (
              <textarea
                rows={4}
                maxLength={1000}
                value={draft.audience}
                onChange={(e) =>
                  setDraft({ ...draft, audience: e.target.value })
                }
                className={inputCls}
              />
            ) : (
              <p className={`text-sm leading-relaxed whitespace-pre-line ${mutedCls}`}>
                {guideline.audience}
              </p>
            )}
          </div>

          <div className={`pt-4 border-t lg:border-t ${dividerCls}`}>
            <h3 className={`text-xs font-semibold mb-1.5 ${labelCls}`}>
              Tone of Voice
            </h3>
            {editing ? (
              <textarea
                rows={4}
                maxLength={1500}
                value={draft.toneOfVoice}
                onChange={(e) =>
                  setDraft({ ...draft, toneOfVoice: e.target.value })
                }
                className={inputCls}
              />
            ) : (
              <p className={`text-sm leading-relaxed whitespace-pre-line ${mutedCls}`}>
                {guideline.toneOfVoice}
              </p>
            )}
          </div>

          <div className={`pt-4 border-t lg:border-t ${dividerCls}`}>
            <h3 className={`text-xs font-semibold mb-1.5 ${labelCls}`}>
              Pesan Utama / USP
            </h3>
            {editing ? (
              <textarea
                rows={4}
                maxLength={2000}
                value={draft.keyMessages}
                onChange={(e) =>
                  setDraft({ ...draft, keyMessages: e.target.value })
                }
                className={inputCls}
              />
            ) : (
              <p className={`text-sm leading-relaxed whitespace-pre-line ${mutedCls}`}>
                {guideline.keyMessages}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Color Palette & Typography */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className={`lg:col-span-7 rounded-[22px] p-5 sm:p-6 ${cardCls}`}>
          <h3 className="text-sm font-bold mb-4">Palet Warna Resmi</h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            {swatches.map((sw) => (
              <div key={sw.key} className="space-y-2">
                <button
                  type="button"
                  onClick={() => void copyHex(sw.value)}
                  className="w-full h-24 rounded-2xl border border-black/10 transition-transform active:scale-[0.98] cursor-pointer shadow-2xs"
                  style={{ backgroundColor: sw.value }}
                  title={`Salin ${sw.value}`}
                />
                <div className="space-y-0.5 px-0.5">
                  <p className="text-xs font-semibold truncate">{sw.label}</p>
                  {editing ? (
                    <input
                      type="text"
                      maxLength={20}
                      value={sw.value}
                      onChange={(e) =>
                        setDraft({ ...draft, [sw.key]: e.target.value })
                      }
                      className={`${inputCls} font-mono text-xs py-1 px-2`}
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => void copyHex(sw.value)}
                      className={`inline-flex items-center gap-1 font-mono text-xs tabular-nums cursor-pointer ${mutedCls}`}
                    >
                      <span>{sw.value}</span>
                      {copiedHex === sw.value ? (
                        <Check className="w-3 h-3 text-[#1B6E3A]" />
                      ) : (
                        <Copy className="w-3 h-3 opacity-60" />
                      )}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className={`lg:col-span-5 rounded-[22px] p-5 sm:p-6 space-y-4 ${softCardCls}`}>
          <h3 className="text-sm font-bold">Tipografi Resmi</h3>
          <div>
            <p className={`text-xs font-medium ${mutedCls}`}>Display / Judul</p>
            {editing ? (
              <input
                type="text"
                maxLength={120}
                value={draft.displayFont}
                onChange={(e) =>
                  setDraft({ ...draft, displayFont: e.target.value })
                }
                className={`${inputCls} mt-1`}
              />
            ) : (
              <p className="font-editorial italic text-xl mt-1 leading-snug">
                {guideline.displayFont}
              </p>
            )}
          </div>
          <div className={`pt-3 border-t ${dividerCls}`}>
            <p className={`text-xs font-medium ${mutedCls}`}>Body / Isi Teks</p>
            {editing ? (
              <input
                type="text"
                maxLength={120}
                value={draft.bodyFont}
                onChange={(e) =>
                  setDraft({ ...draft, bodyFont: e.target.value })
                }
                className={`${inputCls} mt-1`}
              />
            ) : (
              <p className="text-sm font-semibold mt-1">
                {guideline.bodyFont}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Do's & Don'ts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className={`rounded-[22px] p-5 sm:p-6 ${cardCls}`}>
          <h3 className={`text-sm font-bold mb-2 ${isDark ? 'text-[#8BEA9E]' : 'text-[#1B6E3A]'}`}>
            Do — Yang Harus Dilakukan
          </h3>
          {editing ? (
            <textarea
              rows={5}
              maxLength={2000}
              value={draft.dosText}
              onChange={(e) => setDraft({ ...draft, dosText: e.target.value })}
              className={inputCls}
            />
          ) : (
            <p className={`text-sm leading-relaxed whitespace-pre-line ${mutedCls}`}>
              {guideline.dosText}
            </p>
          )}
        </div>

        <div className={`rounded-[22px] p-5 sm:p-6 ${cardCls}`}>
          <h3 className={`text-sm font-bold mb-2 ${isDark ? 'text-red-400' : 'text-red-700'}`}>
            Don’t — Yang Perlu Dihindari
          </h3>
          {editing ? (
            <textarea
              rows={5}
              maxLength={2000}
              value={draft.dontsText}
              onChange={(e) =>
                setDraft({ ...draft, dontsText: e.target.value })
              }
              className={inputCls}
            />
          ) : (
            <p className={`text-sm leading-relaxed whitespace-pre-line ${mutedCls}`}>
              {guideline.dontsText}
            </p>
          )}
        </div>
      </div>
    </form>
  );
}

/* -------------------------------------------------------------------------- */
/*                                ASSETS PANEL                                */
/* -------------------------------------------------------------------------- */

interface StudioAssetsPanelProps {
  isDark: boolean;
  assets: CreativeAssetRecord[];
  currentUserUid: string;
  isAdmin: boolean;
  saving: boolean;
  onSave: (
    asset: Omit<CreativeAssetRecord, 'createdAtMs' | 'updatedAtMs'>
  ) => Promise<void>;
  onDelete: (assetId: string) => Promise<void>;
}

const EMPTY_ASSET: Omit<CreativeAssetRecord, 'createdAtMs' | 'updatedAtMs'> = {
  id: '',
  title: '',
  category: 'Logo & Brand Mark',
  format: '',
  url: '',
  notes: '',
  status: 'approved',
  createdByUid: '',
  createdByName: '',
};

export function StudioAssetsPanel({
  isDark,
  assets,
  currentUserUid,
  isAdmin,
  saving,
  onSave,
  onDelete,
}: StudioAssetsPanelProps) {
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState<string>('Semua');
  const [formOpen, setFormOpen] = useState(false);
  const [draft, setDraft] = useState(EMPTY_ASSET);
  const [formError, setFormError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return assets.filter((item) => {
      if (catFilter !== 'Semua' && item.category !== catFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.notes.toLowerCase().includes(q) ||
        item.format.toLowerCase().includes(q)
      );
    });
  }, [assets, search, catFilter]);

  const cardCls = isDark
    ? 'bg-[#112217] border border-[#D8FF9E]/12 text-[#EDF5EE]'
    : 'bg-white border border-[#0A2210]/[0.08] text-[#06140A]';
  const mutedCls = isDark ? 'text-[#EDF5EE]/60' : 'text-[#2D4034]/65';
  const inputCls = isDark
    ? 'w-full rounded-xl bg-[#0D1B12] border border-[#D8FF9E]/18 px-3.5 py-2.5 text-sm text-[#EDF5EE] placeholder:text-[#EDF5EE]/35 focus:outline-none focus:border-[#D8FF9E]/55'
    : 'w-full rounded-xl bg-[#F6F9F6] border border-[#0A2210]/10 px-3.5 py-2.5 text-sm text-[#06140A] placeholder:text-[#2D4034]/40 focus:outline-none focus:bg-white focus:border-[#1B6E3A]/55';
  const dividerCls = isDark ? 'border-[#D8FF9E]/10' : 'border-[#0A2210]/[0.07]';

  const openNew = () => {
    setDraft(EMPTY_ASSET);
    setFormError(null);
    setFormOpen(true);
  };

  const openEdit = (item: CreativeAssetRecord) => {
    setDraft({
      id: item.id,
      title: item.title,
      category: item.category,
      format: item.format,
      url: item.url,
      notes: item.notes,
      status: item.status,
      createdByUid: item.createdByUid,
      createdByName: item.createdByName,
    });
    setFormError(null);
    setFormOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!draft.title.trim()) {
      setFormError('Nama aset wajib diisi.');
      return;
    }
    if (!isValidSafeHttpUrl(draft.url)) {
      setFormError('Link aset wajib diawali https:// atau http://.');
      return;
    }
    await onSave(draft);
    setFormOpen(false);
    setDraft(EMPTY_ASSET);
  };

  const copyLink = async (id: string, url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl sm:text-[26px] font-bold tracking-[-0.03em]">
            Pustaka{' '}
            <span className="font-editorial italic font-normal">Aset</span>
          </h2>
          <p className={`text-xs sm:text-sm mt-1 ${mutedCls}`}>
            Tautan resmi Google Drive, Figma, Canva, foto produk, logo, dan
            template siap pakai.
          </p>
        </div>

        <button
          type="button"
          onClick={openNew}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
            isDark
              ? 'bg-[#D8FF9E] text-[#06140A] hover:bg-[#CBFC85]'
              : 'bg-[#0F2A1A] text-white hover:bg-[#1B6E3A]'
          }`}
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Tambah Aset</span>
        </button>
      </div>

      {formOpen && (
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className={`rounded-[22px] p-5 sm:p-6 space-y-4 ${cardCls}`}
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold">
              {draft.id ? 'Edit Aset Visual' : 'Tambah Link Aset Baru'}
            </h3>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className={`p-1.5 rounded-full cursor-pointer ${mutedCls}`}
              aria-label="Tutup form aset"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {formError && (
            <p className="text-xs text-red-600 font-medium">{formError}</p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold mb-1.5">
                Nama Aset *
              </label>
              <input
                type="text"
                required
                maxLength={140}
                value={draft.title}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                placeholder="Misal: Folder Foto Menu Mei"
                className={inputCls}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5">
                Kategori
              </label>
              <select
                value={draft.category}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    category: e.target.value as CreativeAssetCategory,
                  })
                }
                className={inputCls}
              >
                {CREATIVE_ASSET_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5">
                Status
              </label>
              <select
                value={draft.status}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    status: e.target.value as CreativeAssetStatus,
                  })
                }
                className={inputCls}
              >
                <option value="approved">Resmi / Approved</option>
                <option value="draft">Draf</option>
                <option value="archived">Arsip</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold mb-1.5">
                Link Eksternal (Drive / Figma / Canva) *
              </label>
              <input
                type="url"
                required
                maxLength={500}
                value={draft.url}
                onChange={(e) => setDraft({ ...draft, url: e.target.value })}
                placeholder="https://drive.google.com/..."
                className={inputCls}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5">
                Format / Catatan Singkat
              </label>
              <input
                type="text"
                maxLength={60}
                value={draft.format}
                onChange={(e) => setDraft({ ...draft, format: e.target.value })}
                placeholder="PNG/SVG, 4:5"
                className={inputCls}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">Catatan</label>
            <textarea
              rows={2}
              maxLength={1000}
              value={draft.notes}
              onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
              placeholder="Catatan penggunaan aset atau nama folder..."
              className={inputCls}
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className={`px-4 py-2 rounded-full border text-xs font-semibold cursor-pointer ${
                isDark ? 'border-[#D8FF9E]/18' : 'border-[#0A2210]/14'
              }`}
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className={`inline-flex items-center gap-1.5 px-5 py-2 rounded-full text-xs font-semibold cursor-pointer disabled:opacity-60 ${
                isDark
                  ? 'bg-[#D8FF9E] text-[#06140A]'
                  : 'bg-[#0F2A1A] text-white'
              }`}
            >
              {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Simpan Aset</span>
            </button>
          </div>
        </form>
      )}

      {/* Search & Category Filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search
            className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none ${mutedCls}`}
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari aset..."
            className={`${inputCls} rounded-full pl-10`}
          />
        </div>

        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          className={`${inputCls} rounded-full sm:w-56`}
        >
          <option value="Semua">Semua Kategori</option>
          {CREATIVE_ASSET_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className={`rounded-[22px] p-12 text-center space-y-3 ${cardCls}`}>
          <div
            className={`w-12 h-12 rounded-2xl mx-auto flex items-center justify-center ${
              isDark ? 'bg-[#173021] text-[#D8FF9E]' : 'bg-[#EAF3EC] text-[#1B6E3A]'
            }`}
          >
            <FolderOpen className="w-5 h-5" />
          </div>
          <p className="text-sm font-bold">Belum ada aset visual tersimpan</p>
          <p className={`text-xs max-w-md mx-auto ${mutedCls}`}>
            Simpan link folder Google Drive foto menu, template Canva/Figma,
            atau logo resmi di sini agar mudah diakses seluruh tim.
          </p>
          <button
            type="button"
            onClick={openNew}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold cursor-pointer ${
              isDark
                ? 'bg-[#D8FF9E] text-[#06140A]'
                : 'bg-[#0F2A1A] text-white'
            }`}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Tambah Aset Pertama</span>
          </button>
        </div>
      ) : (
        <div className={`rounded-[22px] overflow-hidden ${cardCls}`}>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className={`border-b text-xs font-semibold ${dividerCls} ${mutedCls}`}>
                  <th className="py-3.5 px-5">Nama Aset</th>
                  <th className="py-3.5 px-4">Kategori</th>
                  <th className="py-3.5 px-4">Format</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className={`divide-y ${dividerCls}`}>
                {filtered.map((item) => {
                  const canDel = isAdmin || item.createdByUid === currentUserUid;
                  return (
                    <tr
                      key={item.id}
                      className={`text-sm transition-colors ${
                        isDark ? 'hover:bg-white/[0.03]' : 'hover:bg-[#F3F8F3]'
                      }`}
                    >
                      <td className="py-3.5 px-5 min-w-[230px]">
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 text-xs font-bold ${
                              isDark
                                ? 'bg-[#173021] text-[#D8FF9E]'
                                : 'bg-[#EAF3EC] text-[#1B6E3A]'
                            }`}
                          >
                            {item.title.slice(0, 2).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold truncate">{item.title}</p>
                            {item.notes && (
                              <p className={`text-xs mt-0.5 line-clamp-1 ${mutedCls}`}>
                                {item.notes}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className={`py-3.5 px-4 text-xs whitespace-nowrap ${mutedCls}`}>
                        {item.category}
                      </td>
                      <td className={`py-3.5 px-4 text-xs whitespace-nowrap ${mutedCls}`}>
                        {item.format || '—'}
                      </td>
                      <td className="py-3.5 px-4 text-xs whitespace-nowrap">
                        <span
                          className={
                            item.status === 'approved'
                              ? isDark
                                ? 'text-[#8BEA9E] font-semibold'
                                : 'text-[#1B6E3A] font-semibold'
                              : mutedCls
                          }
                        >
                          {ASSET_STATUS_LABELS[item.status]}
                        </span>
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <a
                            href={item.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                              isDark
                                ? 'border-[#D8FF9E]/25 text-[#D8FF9E] hover:bg-[#D8FF9E]/10'
                                : 'border-[#0A2210]/12 bg-[#F3F7F4] text-[#0F2A1A] hover:bg-[#E2EFE5]'
                            }`}
                          >
                            <ExternalLink className="w-3 h-3" />
                            <span>Buka</span>
                          </a>
                          <button
                            type="button"
                            onClick={() => void copyLink(item.id, item.url)}
                            aria-label="Salin link aset"
                            className={`p-1.5 rounded-full cursor-pointer ${mutedCls}`}
                          >
                            {copiedId === item.id ? (
                              <Check className="w-3.5 h-3.5 text-[#1B6E3A]" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => openEdit(item)}
                            aria-label="Edit aset"
                            className={`p-1.5 rounded-full cursor-pointer ${mutedCls}`}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          {canDel &&
                            (confirmDeleteId === item.id ? (
                              <button
                                type="button"
                                onClick={() => {
                                  void onDelete(item.id);
                                  setConfirmDeleteId(null);
                                }}
                                className="px-2.5 py-1 rounded-full bg-red-600 text-white text-xs font-semibold cursor-pointer"
                              >
                                Hapus
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(item.id)}
                                aria-label="Hapus aset"
                                className="p-1.5 rounded-full text-red-600/80 hover:text-red-600 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            ))}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                                 TEAM PANEL                                 */
/* -------------------------------------------------------------------------- */

interface StudioTeamPanelProps {
  isDark: boolean;
  members: StudioMemberRecord[];
  saving: boolean;
  onSaveMember: (member: StudioMemberRecord) => Promise<void>;
  onRemoveMember: (uid: string) => Promise<void>;
}

export function StudioTeamPanel({
  isDark,
  members,
  saving,
  onSaveMember,
  onRemoveMember,
}: StudioTeamPanelProps) {
  const [uid, setUid] = useState('');
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [division, setDivision] = useState<StudioDivision>('Content Writer');
  const [confirmRemoveUid, setConfirmRemoveUid] = useState<string | null>(null);

  const cardCls = isDark
    ? 'bg-[#112217] border border-[#D8FF9E]/12 text-[#EDF5EE]'
    : 'bg-white border border-[#0A2210]/[0.08] text-[#06140A]';
  const mutedCls = isDark ? 'text-[#EDF5EE]/60' : 'text-[#2D4034]/65';
  const inputCls = isDark
    ? 'w-full rounded-xl bg-[#0D1B12] border border-[#D8FF9E]/18 px-3.5 py-2.5 text-sm text-[#EDF5EE] placeholder:text-[#EDF5EE]/35 focus:outline-none focus:border-[#D8FF9E]/55'
    : 'w-full rounded-xl bg-[#F6F9F6] border border-[#0A2210]/10 px-3.5 py-2.5 text-sm text-[#06140A] placeholder:text-[#2D4034]/40 focus:outline-none focus:bg-white focus:border-[#1B6E3A]/55';
  const dividerCls = isDark ? 'border-[#D8FF9E]/10' : 'border-[#0A2210]/[0.07]';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await onSaveMember({ uid, email, displayName, division });
    setUid('');
    setEmail('');
    setDisplayName('');
    setDivision('Content Writer');
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl sm:text-[26px] font-bold tracking-[-0.03em]">
          Akses{' '}
          <span className="font-editorial italic font-normal">Tim</span>
        </h2>
        <p className={`text-xs sm:text-sm mt-1 ${mutedCls}`}>
          Daftarkan anggota divisi Branding &amp; Marketing, Content Writer, dan
          Visual Designer untuk masuk dengan Google.
        </p>
      </div>

      <form
        onSubmit={(e) => void handleSubmit(e)}
        className={`rounded-[22px] p-5 sm:p-6 space-y-4 ${cardCls}`}
      >
        <h3 className="text-sm font-bold">Tambah / Perbarui Anggota Tim</h3>
        <p className={`text-xs leading-relaxed ${mutedCls}`}>
          Minta anggota tim membuka halaman <span className="font-mono">#studio</span>,
          login dengan Google, lalu klik “Salin UID &amp; Email” dan kirimkan ke
          Admin untuk didaftarkan di bawah ini.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div>
            <label className="block text-xs font-semibold mb-1.5">
              UID Firebase *
            </label>
            <input
              type="text"
              required
              maxLength={128}
              value={uid}
              onChange={(e) => setUid(e.target.value)}
              placeholder="Tempel UID anggota"
              className={`${inputCls} font-mono text-xs`}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">
              Email Google *
            </label>
            <input
              type="email"
              required
              maxLength={200}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="tim@gmail.com"
              className={inputCls}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">
              Nama Tampilan *
            </label>
            <input
              type="text"
              required
              maxLength={120}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Nama anggota"
              className={inputCls}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">Divisi</label>
            <select
              value={division}
              onChange={(e) => setDivision(e.target.value as StudioDivision)}
              className={inputCls}
            >
              {STUDIO_MEMBER_DIVISIONS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className={`inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full text-xs font-semibold cursor-pointer disabled:opacity-60 ${
              isDark
                ? 'bg-[#D8FF9E] text-[#06140A] hover:bg-[#CBFC85]'
                : 'bg-[#0F2A1A] text-white hover:bg-[#1B6E3A]'
            }`}
          >
            {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>Simpan Anggota</span>
          </button>
        </div>
      </form>

      <div className={`rounded-[22px] overflow-hidden ${cardCls}`}>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className={`border-b text-xs font-semibold ${dividerCls} ${mutedCls}`}>
                <th className="py-3.5 px-5">Nama</th>
                <th className="py-3.5 px-4">Email</th>
                <th className="py-3.5 px-4">Divisi</th>
                <th className="py-3.5 px-5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className={`divide-y ${dividerCls}`}>
              {members.length === 0 ? (
                <tr>
                  <td colSpan={4} className={`py-8 px-4 text-center text-xs ${mutedCls}`}>
                    Belum ada anggota non-admin yang terdaftar. Admin utama selalu
                    memiliki akses otomatis.
                  </td>
                </tr>
              ) : (
                members.map((m) => (
                  <tr
                    key={m.uid}
                    className={`text-sm transition-colors ${
                      isDark ? 'hover:bg-white/[0.03]' : 'hover:bg-[#F3F8F3]'
                    }`}
                  >
                    <td className="py-3.5 px-5 font-semibold">{m.displayName}</td>
                    <td className={`py-3.5 px-4 text-xs ${mutedCls}`}>{m.email}</td>
                    <td className="py-3.5 px-4 text-xs">{m.division}</td>
                    <td className="py-3.5 px-5 text-right whitespace-nowrap">
                      {confirmRemoveUid === m.uid ? (
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              void onRemoveMember(m.uid);
                              setConfirmRemoveUid(null);
                            }}
                            className="px-3 py-1 rounded-full bg-red-600 text-white text-xs font-semibold cursor-pointer"
                          >
                            Ya, Cabut
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmRemoveUid(null)}
                            className={`text-xs cursor-pointer ${mutedCls}`}
                          >
                            Batal
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmRemoveUid(m.uid)}
                          className="text-xs font-medium text-red-600 hover:underline cursor-pointer"
                        >
                          Cabut Akses
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

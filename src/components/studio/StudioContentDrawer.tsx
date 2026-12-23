import {
  Check,
  Copy,
  Download,
  ExternalLink,
  ImagePlus,
  Link2,
  Loader2,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { DragEvent, FormEvent, useEffect, useRef, useState } from 'react';
import {
  CREATIVE_CHANNELS,
  CREATIVE_PILLARS,
  CREATIVE_STATUS_FLOW,
  CreativeChannel,
  CreativeContentItem,
  CreativeOwnerDivision,
  MAX_ASSET_IMAGE_DATA_URL_LEN,
  STUDIO_DIVISIONS,
  isSafeImageDataUrl,
  isValidAssetOrImageRef,
  isValidSafeHttpUrl,
} from '../../data/creativeStudioData';

export type ContentDraft = Omit<
  CreativeContentItem,
  'createdAtMs' | 'updatedAtMs'
>;

interface StudioContentDrawerProps {
  open: boolean;
  isDark: boolean;
  draft: ContentDraft | null;
  isNew: boolean;
  canDelete: boolean;
  saving: boolean;
  deleting: boolean;
  onClose: () => void;
  onSave: (next: ContentDraft) => Promise<void>;
  onDelete: (contentId: string) => Promise<void>;
}

type DrawerSection = 'brief' | 'copy' | 'design';

const MAX_STORED_IMAGE_CHARS = MAX_ASSET_IMAGE_DATA_URL_LEN - 8000;

function isDirectImageHttpUrl(raw: string): boolean {
  if (!isValidSafeHttpUrl(raw)) return false;
  try {
    const { pathname } = new URL(raw.trim());
    return /\.(png|jpe?g|webp|gif)$/i.test(pathname);
  } catch {
    return false;
  }
}

function extractDroppedHttpUrl(dt: DataTransfer): string | null {
  const uriList = dt.getData('text/uri-list');
  if (uriList) {
    const first = uriList
      .split('\n')
      .map((line) => line.trim())
      .find((line) => line && !line.startsWith('#'));
    if (first && isValidSafeHttpUrl(first)) {
      return first.slice(0, 500);
    }
  }
  const plain = dt.getData('text/plain')?.trim();
  if (plain) {
    const token = plain.split(/\s+/)[0] ?? '';
    if (isValidSafeHttpUrl(token)) {
      return token.slice(0, 500);
    }
  }
  return null;
}

async function compressImageToDataUrl(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error(
      'File bukan gambar. Untuk video/PSD/PDF, seret atau tempel tautan Drive, Canva, atau Figma.'
    );
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Gagal membaca file gambar.'));
      el.src = objectUrl;
    });

    const maxSteps = [1200, 960, 760, 600, 480];
    const qualitySteps = [0.82, 0.72, 0.62, 0.5];
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Browser tidak mendukung kompresi gambar.');
    }

    for (const maxSide of maxSteps) {
      const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      for (const mime of ['image/webp', 'image/jpeg'] as const) {
        for (const q of qualitySteps) {
          const dataUrl = canvas.toDataURL(mime, q);
          if (
            dataUrl.startsWith(`data:${mime};base64,`) &&
            dataUrl.length <= MAX_STORED_IMAGE_CHARS
          ) {
            return dataUrl;
          }
        }
      }
    }

    throw new Error(
      'Ukuran gambar terlalu besar setelah dikompresi. Coba gunakan tautan Google Drive/Canva atau gambar lebih kecil.'
    );
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

interface AssetDropFieldProps {
  id: string;
  label: string;
  helper: string;
  placeholder: string;
  value: string;
  isDark: boolean;
  copiedKey: string | null;
  onChange: (next: string) => void;
  onCopy: (key: string, text: string) => Promise<void>;
}

function AssetDropField({
  id,
  label,
  helper,
  placeholder,
  value,
  isDark,
  copiedKey,
  onChange,
  onCopy,
}: AssetDropFieldProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const trimmed = value.trim();
  const isImageData = isSafeImageDataUrl(trimmed);
  const isSafeUrl = !isImageData && isValidSafeHttpUrl(trimmed);
  const showPreview = isImageData || isDirectImageHttpUrl(trimmed);

  const handleImageFile = async (file: File) => {
    setLocalError(null);
    setProcessing(true);
    try {
      const compressed = await compressImageToDataUrl(file);
      onChange(compressed);
    } catch (err) {
      setLocalError(
        err instanceof Error ? err.message : 'Gagal memproses file.'
      );
    } finally {
      setProcessing(false);
    }
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!dragging) setDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
      setDragging(false);
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragging(false);
    setLocalError(null);

    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      void handleImageFile(files[0]);
      return;
    }

    const droppedUrl = extractDroppedHttpUrl(e.dataTransfer);
    if (droppedUrl) {
      onChange(droppedUrl);
      return;
    }

    setLocalError(
      'Item tidak dikenali. Seret file gambar (JPG/PNG/WebP) atau tautan https:// yang valid.'
    );
  };

  const labelText = isDark ? 'text-[#EDF5EE]/85' : 'text-[#182C20]';
  const mutedText = isDark ? 'text-[#EDF5EE]/60' : 'text-[#2D4034]/65';
  const inputCls = isDark
    ? 'w-full rounded-xl bg-[#0D1B12] border border-[#D8FF9E]/16 pl-9 pr-3 py-2 text-xs sm:text-sm text-[#EDF5EE] placeholder:text-[#EDF5EE]/35 focus:outline-none focus:border-[#D8FF9E]/55'
    : 'w-full rounded-xl bg-white border border-[#0A2210]/12 pl-9 pr-3 py-2 text-xs sm:text-sm text-[#06140A] placeholder:text-[#2D4034]/40 focus:outline-none focus:border-[#1B6E3A]/55';

  const zoneCls = dragging
    ? isDark
      ? 'border-[#D8FF9E] bg-[#193823]/90'
      : 'border-[#1B6E3A] bg-[#EAF5DF]'
    : isDark
      ? 'border-[#D8FF9E]/18 bg-[#122418]/75 hover:border-[#D8FF9E]/35'
      : 'border-[#0A2210]/14 bg-[#F6F9F6] hover:border-[#1B6E3A]/35';

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className={`block text-xs font-semibold ${labelText}`}>
          {label}
        </label>
        {trimmed && (
          <button
            type="button"
            onClick={() => {
              onChange('');
              setLocalError(null);
            }}
            className={`text-[11px] font-medium hover:underline cursor-pointer ${mutedText}`}
          >
            Hapus
          </button>
        )}
      </div>

      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`rounded-2xl border border-dashed p-3.5 transition-colors space-y-3 ${zoneCls}`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void handleImageFile(file);
            e.target.value = '';
          }}
        />

        {showPreview ? (
          <div className="flex items-start gap-3">
            <img
              src={trimmed}
              alt={label}
              className={`w-20 h-20 rounded-xl object-cover shrink-0 border ${
                isDark ? 'border-[#D8FF9E]/16' : 'border-[#0A2210]/10'
              }`}
            />
            <div className="min-w-0 flex-1 space-y-1.5">
              <p className={`text-xs font-semibold truncate ${labelText}`}>
                {isImageData ? 'Gambar tersimpan (terkompresi)' : 'Pratinjau tautan gambar'}
              </p>
              <p className={`text-[11px] leading-relaxed ${mutedText}`}>
                Seret gambar baru atau tempel tautan untuk mengganti.
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                {isImageData && (
                  <a
                    href={trimmed}
                    download={`${id}.webp`}
                    className={`inline-flex items-center gap-1 text-[11px] font-semibold hover:underline ${
                      isDark ? 'text-[#D8FF9E]' : 'text-[#1B6E3A]'
                    }`}
                  >
                    <Download className="w-3 h-3" />
                    <span>Unduh</span>
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className={`inline-flex items-center gap-1 text-[11px] font-medium cursor-pointer hover:underline ${mutedText}`}
                >
                  <ImagePlus className="w-3 h-3" />
                  <span>Ganti Gambar</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={processing}
            className="w-full flex items-center justify-between gap-3 text-left cursor-pointer disabled:opacity-60"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                  dragging
                    ? isDark
                      ? 'bg-[#D8FF9E] text-[#08170D]'
                      : 'bg-[#0F2A1A] text-white'
                    : isDark
                      ? 'bg-white/8 text-[#D8FF9E]'
                      : 'bg-white text-[#1B6E3A] border border-[#0A2210]/[0.07]'
                }`}
              >
                {processing ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Upload className="w-4 h-4" />
                )}
              </span>
              <div className="min-w-0">
                <p className={`text-xs font-semibold truncate ${labelText}`}>
                  {dragging
                    ? 'Lepaskan gambar atau tautan di sini'
                    : processing
                      ? 'Mengompresi gambar...'
                      : 'Seret & lepas tautan atau gambar ke sini'}
                </p>
                <p className={`text-[11px] truncate ${mutedText}`}>{helper}</p>
              </div>
            </div>
            <span
              className={`hidden sm:inline-flex px-3 py-1.5 rounded-full text-[11px] font-semibold shrink-0 border ${
                isDark
                  ? 'border-[#D8FF9E]/20 text-[#D8FF9E] bg-[#0D1B12]'
                  : 'border-[#0A2210]/10 text-[#0F2A1A] bg-white'
              }`}
            >
              Pilih File
            </span>
          </button>
        )}

        {/* Direct URL input (hidden only when showing a compressed image data URL to keep UI clean) */}
        <div className="relative">
          <Link2
            className={`w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none ${mutedText}`}
          />
          <input
            id={id}
            type="url"
            maxLength={500}
            value={isImageData ? '' : value}
            onChange={(e) => {
              setLocalError(null);
              onChange(e.target.value);
            }}
            placeholder={
              isImageData
                ? 'Atau tempel tautan https:// untuk mengganti gambar...'
                : placeholder
            }
            className={inputCls}
          />
        </div>

        {isSafeUrl && (
          <div className="flex items-center gap-3.5 text-xs px-0.5">
            <a
              href={trimmed}
              target="_blank"
              rel="noopener noreferrer"
              className={`inline-flex items-center gap-1 font-semibold hover:underline ${
                isDark ? 'text-[#D8FF9E]' : 'text-[#1B6E3A]'
              }`}
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Buka Link</span>
            </a>
            <button
              type="button"
              onClick={() => void onCopy(id, trimmed)}
              className={`inline-flex items-center gap-1 font-medium cursor-pointer ${mutedText}`}
            >
              {copiedKey === id ? (
                <Check className="w-3 h-3" />
              ) : (
                <Copy className="w-3 h-3" />
              )}
              <span>{copiedKey === id ? 'Tersalin' : 'Salin Link'}</span>
            </button>
          </div>
        )}
      </div>

      {localError && (
        <p role="alert" className="text-[11px] font-medium text-red-600 px-1">
          {localError}
        </p>
      )}
    </div>
  );
}

export default function StudioContentDrawer({
  open,
  isDark,
  draft,
  isNew,
  canDelete,
  saving,
  deleting,
  onClose,
  onSave,
  onDelete,
}: StudioContentDrawerProps) {
  const [form, setForm] = useState<ContentDraft | null>(draft);
  const [section, setSection] = useState<DrawerSection>('brief');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (open && draft) {
      setForm({
        ...draft,
        referenceAssetUrl: draft.referenceAssetUrl ?? '',
        assetUrl: draft.assetUrl ?? '',
      });
      setSection('brief');
      setConfirmDelete(false);
      setFormError(null);
    }
  }, [open, draft]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open || !form) return null;

  const panelBg = isDark
    ? 'bg-[#0D1B12] border-[#D8FF9E]/14 text-[#EDF5EE]'
    : 'bg-white border-[#0A2210]/10 text-[#06140A]';
  const mutedText = isDark ? 'text-[#EDF5EE]/60' : 'text-[#2D4034]/65';
  const labelText = isDark ? 'text-[#EDF5EE]/85' : 'text-[#182C20]';
  const inputCls = isDark
    ? 'w-full rounded-xl bg-[#13261A] border border-[#D8FF9E]/16 px-3.5 py-2.5 text-sm text-[#EDF5EE] placeholder:text-[#EDF5EE]/35 focus:outline-none focus:border-[#D8FF9E]/55'
    : 'w-full rounded-xl bg-[#F6F9F6] border border-[#0A2210]/10 px-3.5 py-2.5 text-sm text-[#06140A] placeholder:text-[#2D4034]/40 focus:outline-none focus:bg-white focus:border-[#1B6E3A]/55';
  const dividerCls = isDark ? 'border-[#D8FF9E]/10' : 'border-[#0A2210]/[0.07]';
  const subtleBg = isDark ? 'bg-[#122418]/80' : 'bg-[#EEF4EF]/75';

  const handleCopy = async (key: string, text: string) => {
    if (!text.trim()) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // ignore
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!form.title.trim()) {
      setFormError('Judul konten wajib diisi.');
      setSection('brief');
      return;
    }
    const cleanRef = (form.referenceAssetUrl ?? '').trim();
    if (cleanRef && !isValidAssetOrImageRef(cleanRef)) {
      setFormError(
        'Link aset referensi harus diawali https:// atau berupa gambar terkompresi.'
      );
      setSection('design');
      return;
    }
    const cleanFinal = (form.assetUrl ?? '').trim();
    if (cleanFinal && !isValidAssetOrImageRef(cleanFinal)) {
      setFormError(
        'Link aset final harus diawali https:// atau berupa gambar terkompresi.'
      );
      setSection('design');
      return;
    }
    await onSave({
      ...form,
      title: form.title.trim(),
      referenceAssetUrl: cleanRef,
      assetUrl: cleanFinal,
    });
  };

  const fullCaptionBlock = [form.hook, form.caption, form.cta, form.hashtags]
    .map((p) => p.trim())
    .filter(Boolean)
    .join('\n\n');

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end sm:p-3 bg-[#0C1E14]/35 backdrop-blur-[3px]"
      role="dialog"
      aria-modal="true"
      aria-label={isNew ? 'Buat Konten Baru' : `Edit Konten ${form.title}`}
      onClick={onClose}
    >
      <form
        onSubmit={(e) => void handleSubmit(e)}
        onClick={(e) => e.stopPropagation()}
        className={`relative h-full w-full max-w-2xl sm:rounded-[26px] border flex flex-col shadow-[0_24px_80px_-20px_rgba(6,20,10,0.3)] overflow-hidden ${panelBg}`}
      >
        {/* Header */}
        <div
          className={`flex items-center justify-between gap-4 px-5 sm:px-6 py-4 border-b shrink-0 ${dividerCls}`}
        >
          <div className="min-w-0">
            <p className={`text-xs ${mutedText}`}>
              {isNew ? 'Kartu Konten Baru' : 'Kolaborasi Konten'}
              {form.menuRefLabel ? ` · ${form.menuRefLabel}` : ''}
            </p>
            <h2 className="text-base sm:text-lg font-bold tracking-[-0.02em] truncate mt-0.5">
              {form.title.trim() || 'Tanpa Judul'}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup editor konten"
            className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
              isDark
                ? 'bg-white/8 hover:bg-white/14 text-[#EDF5EE]/80'
                : 'bg-[#F3F7F4] hover:bg-[#E4EFE6] text-[#182C20]'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Status Flow Bar */}
        <div
          className={`px-5 sm:px-6 py-3 border-b overflow-x-auto [scrollbar-width:none] shrink-0 ${dividerCls} ${subtleBg}`}
        >
          <div className="flex items-center gap-1 min-w-max">
            {CREATIVE_STATUS_FLOW.map((step) => {
              const active = form.status === step.id;
              return (
                <button
                  key={step.id}
                  type="button"
                  onClick={() =>
                    setForm((prev) =>
                      prev ? { ...prev, status: step.id } : prev
                    )
                  }
                  className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? isDark
                        ? 'bg-[#D8FF9E] text-[#06140A] font-semibold shadow-2xs'
                        : 'bg-[#0F2A1A] text-[#D8FF9E] font-semibold shadow-2xs'
                      : isDark
                        ? 'text-[#EDF5EE]/65 hover:text-[#EDF5EE] hover:bg-white/8'
                        : 'text-[#2D4034]/70 hover:text-[#06140A] hover:bg-white'
                  }`}
                >
                  {step.shortLabel}
                </button>
              );
            })}
          </div>
        </div>

        {/* Section Tabs */}
        <div
          className={`flex items-center gap-6 px-5 sm:px-6 border-b shrink-0 ${dividerCls}`}
        >
          {(
            [
              { id: 'brief', label: 'Brief & Jadwal' },
              { id: 'copy', label: 'Copywriting' },
              { id: 'design', label: 'Desain & Aset' },
            ] as const
          ).map((tab) => {
            const active = section === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSection(tab.id)}
                className={`relative py-3 text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? isDark
                      ? 'text-[#D8FF9E] font-semibold'
                      : 'text-[#1B6E3A] font-semibold'
                    : mutedText
                }`}
              >
                {tab.label}
                {active && (
                  <span
                    className={`absolute inset-x-0 bottom-0 h-[2px] rounded-full ${
                      isDark ? 'bg-[#D8FF9E]' : 'bg-[#1B6E3A]'
                    }`}
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-4">
          {formError && (
            <div
              role="alert"
              className="rounded-xl border border-red-300 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-800"
            >
              {formError}
            </div>
          )}

          {section === 'brief' && (
            <div className="space-y-4">
              <div>
                <label className={`block text-xs font-semibold mb-1.5 ${labelText}`}>
                  Judul Konten *
                </label>
                <input
                  type="text"
                  required
                  maxLength={140}
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="Misal: Highlight Menu Jumat Siang + FREE SNACK"
                  className={inputCls}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className={`block text-xs font-semibold mb-1.5 ${labelText}`}>
                    Kanal Publikasi
                  </label>
                  <select
                    value={form.channel}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        channel: e.target.value as CreativeChannel,
                      })
                    }
                    className={inputCls}
                  >
                    {CREATIVE_CHANNELS.map((ch) => (
                      <option key={ch} value={ch}>
                        {ch}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={`block text-xs font-semibold mb-1.5 ${labelText}`}>
                    Pilar Konten
                  </label>
                  <input
                    list="dcj-pillar-options"
                    type="text"
                    maxLength={80}
                    value={form.pillar}
                    onChange={(e) =>
                      setForm({ ...form, pillar: e.target.value })
                    }
                    placeholder="Menu Mingguan / Promo"
                    className={inputCls}
                  />
                  <datalist id="dcj-pillar-options">
                    {CREATIVE_PILLARS.map((p) => (
                      <option key={p} value={p} />
                    ))}
                  </datalist>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                  <label className={`block text-xs font-semibold mb-1.5 ${labelText}`}>
                    Tanggal Tayang
                  </label>
                  <input
                    type="date"
                    value={form.publishDate}
                    onChange={(e) =>
                      setForm({ ...form, publishDate: e.target.value })
                    }
                    className={`${inputCls} tabular-nums`}
                  />
                </div>

                <div>
                  <label className={`block text-xs font-semibold mb-1.5 ${labelText}`}>
                    Divisi Aktif
                  </label>
                  <select
                    value={form.divisionOwner}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        divisionOwner: e.target.value as CreativeOwnerDivision,
                      })
                    }
                    className={inputCls}
                  >
                    {STUDIO_DIVISIONS.map((div) => (
                      <option key={div} value={div}>
                        {div}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={`block text-xs font-semibold mb-1.5 ${labelText}`}>
                    Nama PIC
                  </label>
                  <input
                    type="text"
                    maxLength={80}
                    value={form.assigneeName}
                    onChange={(e) =>
                      setForm({ ...form, assigneeName: e.target.value })
                    }
                    placeholder="Opsional"
                    className={inputCls}
                  />
                </div>
              </div>

              <div>
                <label className={`block text-xs font-semibold mb-1.5 ${labelText}`}>
                  Format / Rasio Output
                </label>
                <input
                  type="text"
                  maxLength={60}
                  value={form.format}
                  onChange={(e) => setForm({ ...form, format: e.target.value })}
                  placeholder="Misal: 4:5 Carousel (7 slide) / 9:16 Reels"
                  className={inputCls}
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className={`text-xs font-semibold ${labelText}`}>
                    Brief &amp; Objektif (Branding / Marketing)
                  </label>
                  <span className={`text-[11px] tabular-nums ${mutedText}`}>
                    {form.brief.length}/2000
                  </span>
                </div>
                <textarea
                  rows={5}
                  maxLength={2000}
                  value={form.brief}
                  onChange={(e) => setForm({ ...form, brief: e.target.value })}
                  placeholder="Pesan utama, angle promo, target audiens, dan hal wajib yang harus muncul di konten..."
                  className={`${inputCls} resize-y leading-relaxed`}
                />
              </div>

              <div>
                <label className={`block text-xs font-semibold mb-1.5 ${labelText}`}>
                  Catatan Kolaborasi / Revisi
                </label>
                <textarea
                  rows={3}
                  maxLength={1500}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Feedback antar divisi, deadline internal, atau pengingat operasional..."
                  className={`${inputCls} resize-y leading-relaxed`}
                />
              </div>
            </div>
          )}

          {section === 'copy' && (
            <div className="space-y-4">
              <div className={`flex items-center justify-between gap-2 pb-3 border-b border-dashed ${dividerCls}`}>
                <p className={`text-xs ${mutedText}`}>
                  Ruang draf Content Writer — hook, caption, CTA, dan hashtag.
                </p>
                <button
                  type="button"
                  disabled={!fullCaptionBlock}
                  onClick={() => void handleCopy('all-copy', fullCaptionBlock)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer disabled:opacity-40 whitespace-nowrap shrink-0 ${
                    isDark
                      ? 'border-[#D8FF9E]/25 text-[#D8FF9E] hover:bg-[#D8FF9E]/10'
                      : 'border-[#0A2210]/12 bg-[#F3F7F4] text-[#0F2A1A] hover:bg-[#E2EFE5]'
                  }`}
                >
                  {copiedKey === 'all-copy' ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {copiedKey === 'all-copy' ? 'Tersalin' : 'Salin Semua Copy'}
                  </span>
                </button>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className={`text-xs font-semibold ${labelText}`}>
                    Hook / Kalimat Pembuka
                  </label>
                  <span className={`text-[11px] tabular-nums ${mutedText}`}>
                    {form.hook.length}/400
                  </span>
                </div>
                <textarea
                  rows={2}
                  maxLength={400}
                  value={form.hook}
                  onChange={(e) => setForm({ ...form, hook: e.target.value })}
                  placeholder="Kalimat pertama yang menghentikan scroll..."
                  className={`${inputCls} resize-y`}
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className={`text-xs font-semibold ${labelText}`}>
                    Caption / Skrip Utama
                  </label>
                  <span className={`text-[11px] tabular-nums ${mutedText}`}>
                    {form.caption.length}/3000
                  </span>
                </div>
                <textarea
                  rows={8}
                  maxLength={3000}
                  value={form.caption}
                  onChange={(e) =>
                    setForm({ ...form, caption: e.target.value })
                  }
                  placeholder="Tulis caption Instagram, naskah Reels/TikTok, atau broadcast WA di sini..."
                  className={`${inputCls} resize-y leading-relaxed`}
                />
              </div>

              <div>
                <label className={`block text-xs font-semibold mb-1.5 ${labelText}`}>
                  Call to Action (CTA)
                </label>
                <input
                  type="text"
                  maxLength={300}
                  value={form.cta}
                  onChange={(e) => setForm({ ...form, cta: e.target.value })}
                  placeholder="Misal: Cek link di bio untuk isi form order & cek area!"
                  className={inputCls}
                />
              </div>

              <div>
                <label className={`block text-xs font-semibold mb-1.5 ${labelText}`}>
                  Hashtag
                </label>
                <textarea
                  rows={2}
                  maxLength={600}
                  value={form.hashtags}
                  onChange={(e) =>
                    setForm({ ...form, hashtags: e.target.value })
                  }
                  placeholder="#DailyCateringJogja #CateringJogja"
                  className={`${inputCls} resize-none`}
                />
              </div>
            </div>
          )}

          {section === 'design' && (
            <div className="space-y-5">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className={`text-xs font-semibold ${labelText}`}>
                    Brief Visual (Untuk Visual Designer)
                  </label>
                  <span className={`text-[11px] tabular-nums ${mutedText}`}>
                    {form.designBrief.length}/2000
                  </span>
                </div>
                <textarea
                  rows={5}
                  maxLength={2000}
                  value={form.designBrief}
                  onChange={(e) =>
                    setForm({ ...form, designBrief: e.target.value })
                  }
                  placeholder="Arah visual, referensi layout, teks yang wajib masuk ke gambar/video, warna dominan, atau instruksi editing..."
                  className={`${inputCls} resize-y leading-relaxed`}
                />
              </div>

              <AssetDropField
                id="studio-reference-asset-url"
                label="Link Aset Referensi (Moodboard / Contoh / Gambar)"
                helper="JPG, PNG, WebP (dikompresi otomatis) atau tautan Pinterest, IG, Drive"
                placeholder="https://pinterest.com/... atau https://drive.google.com/..."
                value={form.referenceAssetUrl ?? ''}
                isDark={isDark}
                copiedKey={copiedKey}
                onChange={(next) =>
                  setForm((prev) =>
                    prev ? { ...prev, referenceAssetUrl: next } : prev
                  )
                }
                onCopy={handleCopy}
              />

              <AssetDropField
                id="studio-final-asset-url"
                label="Link Aset Final / Working File (Drive / Figma / Canva)"
                helper="JPG, PNG, WebP (dikompresi otomatis) atau tautan Drive, Figma, Canva"
                placeholder="https://drive.google.com/... atau https://www.canva.com/..."
                value={form.assetUrl ?? ''}
                isDark={isDark}
                copiedKey={copiedKey}
                onChange={(next) =>
                  setForm((prev) => (prev ? { ...prev, assetUrl: next } : prev))
                }
                onCopy={handleCopy}
              />

              {form.menuRefLabel && (
                <div className={`rounded-2xl p-3.5 text-xs ${subtleBg} border ${dividerCls}`}>
                  <p className={`font-semibold ${labelText}`}>
                    Referensi Menu Terhubung
                  </p>
                  <p className={`mt-0.5 ${mutedText}`}>{form.menuRefLabel}</p>
                </div>
              )}

              {!isNew && (form.createdByName || form.updatedByName) && (
                <div className={`pt-3 border-t ${dividerCls} text-xs space-y-1 ${mutedText}`}>
                  {form.createdByName && (
                    <p>Dibuat oleh: {form.createdByName}</p>
                  )}
                  {form.updatedByName && (
                    <p>Terakhir diperbarui oleh: {form.updatedByName}</p>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div
          className={`flex flex-wrap items-center justify-between gap-3 px-5 sm:px-6 py-4 border-t shrink-0 ${dividerCls} ${subtleBg}`}
        >
          <div>
            {!isNew && canDelete && (
              confirmDelete ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={deleting}
                    onClick={() => void onDelete(form.id)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-red-600 hover:bg-red-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-60 whitespace-nowrap"
                  >
                    {deleting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>Ya, Hapus</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className={`px-3 py-2 rounded-full text-xs font-medium cursor-pointer whitespace-nowrap ${mutedText}`}
                  >
                    Batal
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-medium text-red-600 hover:bg-red-500/10 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Hapus</span>
                </button>
              )
            )}
          </div>

          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={onClose}
              className={`px-4 py-2 rounded-full border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                isDark
                  ? 'border-[#D8FF9E]/18 text-[#EDF5EE]/85 hover:bg-white/8'
                  : 'border-[#0A2210]/14 bg-white text-[#182C20] hover:bg-[#F3F7F4]'
              }`}
            >
              Tutup
            </button>
            <button
              type="submit"
              disabled={saving}
              className={`inline-flex items-center gap-1.5 px-5 py-2 rounded-full text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap ${
                isDark
                  ? 'bg-[#D8FF9E] hover:bg-[#CBFC85] text-[#06140A]'
                  : 'bg-[#0F2A1A] hover:bg-[#1B6E3A] text-white'
              }`}
            >
              {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{isNew ? 'Simpan Konten' : 'Simpan Perubahan'}</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

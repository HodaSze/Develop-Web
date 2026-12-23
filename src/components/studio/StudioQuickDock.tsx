import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowUp,
  AtSign,
  Check,
  ChevronDown,
  Copy,
  ImagePlus,
  Loader2,
  Plus,
  RotateCcw,
  Sparkles,
  SquarePen,
  X,
} from 'lucide-react';
import {
  ChangeEvent,
  ClipboardEvent,
  DragEvent,
  KeyboardEvent,
  useEffect,
  useRef,
  useState,
} from 'react';

type AiMode = 'fast' | 'balanced' | 'deep';

interface AttachedImage {
  id: string;
  name: string;
  mimeType: string;
  base64: string;
  previewUrl: string;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  images?: { id: string; previewUrl: string; name: string }[];
  promptUsed?: string;
}

const MAX_IMAGES = 4;
const MAX_RAW_FILE_BYTES = 12 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
]);

const MODE_OPTIONS: { id: AiMode; label: string; desc: string }[] = [
  { id: AiModeLabel('fast'), label: 'Cepat', desc: 'Respons instan untuk caption & hook' },
  { id: AiModeLabel('balanced'), label: 'Seimbang', desc: 'Kreatif & terstruktur untuk ide konten' },
  { id: AiModeLabel('deep'), label: 'Mendalam', desc: 'Analisis visual & konsep kampanye' },
];

function AiModeLabel(mode: AiMode): AiMode {
  return mode;
}

const AT_PRESETS: { tag: string; label: string; template: string }[] = [
  {
    tag: 'caption',
    label: 'Caption Instagram',
    template: 'Buatkan 3 opsi caption Instagram yang hangat, natural, dan siap posting untuk ',
  },
  {
    tag: 'ide',
    label: 'Ide Konten',
    template: 'Berikan 5 ide konten minggu ini yang relevan dan menarik untuk Daily Catering Jogja tentang ',
  },
  {
    tag: 'hook',
    label: 'Hook Reels',
    template: 'Buatkan 5 hook Reels/TikTok 3 detik pertama yang memancing perhatian tentang ',
  },
  {
    tag: 'analisis',
    label: 'Analisis Foto',
    template: 'Analisis komposisi, pencahayaan, dan daya tarik foto ini, lalu buatkan ide caption yang pas.',
  },
  {
    tag: 'brief',
    label: 'Brief Visual',
    template: 'Susun brief visual singkat untuk desainer (konsep, warna, teks di gambar, komposisi) untuk ',
  },
  {
    tag: 'hashtag',
    label: 'Hashtag',
    template: 'Rekomendasikan kombinasi hashtag lokal Jogja dan niche catering yang tepat untuk ',
  },
];

function stripStars(text: string): string {
  return text
    .replace(/\r\n/g, '\n')
    .replace(/^\s{0,3}#{1,6}\s+/gm, '')
    .replace(/^\s*\*\s+/gm, '- ')
    .replace(/\*/g, '')
    .replace(/`{1,3}/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function StarburstIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M12 2.5v5.5M12 16v5.5M2.5 12H8M16 12h5.5M5.28 5.28l3.9 3.9M14.82 14.82l3.9 3.9M18.72 5.28l-3.9 3.9M9.18 14.82l-3.9 3.9M8.36 3.22l2.1 5.08M13.54 15.7l2.1 5.08M20.78 8.36l-5.08 2.1M8.3 13.54l-5.08 2.1" />
    </svg>
  );
}

function fileToBase64Attachment(file: File): Promise<AttachedImage> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) {
        reject(new Error('Data gambar kosong.'));
        return;
      }

      // Preserve small GIF/PNG/WEBP directly; resize large images for snappy requests
      if (file.type === 'image/gif' || file.size <= 1.2 * 1024 * 1024) {
        const commaIdx = dataUrl.indexOf(',');
        if (commaIdx === -1) {
          reject(new Error('Format data gambar tidak valid.'));
          return;
        }
        resolve({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          name: file.name || 'gambar',
          mimeType: file.type || 'image/png',
          base64: dataUrl.slice(commaIdx + 1),
          previewUrl: dataUrl,
        });
        return;
      }

      const img = new Image();
      img.onerror = () => reject(new Error('Gagal memproses gambar.'));
      img.onload = () => {
        const maxDim = 1600;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.max(1, Math.round(width * ratio));
          height = Math.max(1, Math.round(height * ratio));
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas tidak tersedia.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const outMime = 'image/jpeg';
        const compressedUrl = canvas.toDataURL(outMime, 0.86);
        const commaIdx = compressedUrl.indexOf(',');
        resolve({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          name: file.name || 'gambar.jpg',
          mimeType: outMime,
          base64: compressedUrl.slice(commaIdx + 1),
          previewUrl: compressedUrl,
        });
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

export default function StudioQuickDock() {
  const [open, setOpen] = useState(false);
  const [prompt, setPrompt] = useState('');
  const [mode, setMode] = useState<AiMode>('fast');
  const [attachments, setAttachments] = useState<AttachedImage[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [atMenuOpen, setAtMenuOpen] = useState(false);
  const [modeMenuOpen, setModeMenuOpen] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const threadEndRef = useRef<HTMLDivElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);

  // Auto-focus textarea when opened
  useEffect(() => {
    if (open) {
      window.setTimeout(() => textareaRef.current?.focus(), 140);
    } else {
      setAtMenuOpen(false);
      setModeMenuOpen(false);
    }
  }, [open]);

  // Auto-resize textarea height cleanly
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`;
  }, [prompt, open]);

  // Auto-scroll conversation thread to latest reply
  useEffect(() => {
    if (messages.length > 0 || loading) {
      threadEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [messages, loading]);

  // Keyboard Escape handling
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (atMenuOpen || modeMenuOpen) {
          setAtMenuOpen(false);
          setModeMenuOpen(false);
        } else {
          setOpen(false);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, atMenuOpen, modeMenuOpen]);

  // Close dropdown menus when clicking outside them inside the panel
  useEffect(() => {
    if (!atMenuOpen && !modeMenuOpen) return;
    const onDocClick = (e: MouseEvent) => {
      const target = e.target as Node | null;
      if (panelRef.current && target && !panelRef.current.contains(target)) {
        setAtMenuOpen(false);
        setModeMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [atMenuOpen, modeMenuOpen]);

  const addFiles = async (fileList: FileList | File[]) => {
    const incoming = Array.from(fileList);
    if (incoming.length === 0) return;

    setError(null);
    const remainingSlots = MAX_IMAGES - attachments.length;
    if (remainingSlots <= 0) {
      setError(`Maksimal ${MAX_IMAGES} gambar per pesan.`);
      return;
    }

    const validFiles = incoming.slice(0, remainingSlots);
    const processed: AttachedImage[] = [];

    for (const file of validFiles) {
      if (!ALLOWED_MIME_TYPES.has(file.type)) {
        setError('Gunakan format gambar PNG, JPG, WEBP, atau GIF.');
        continue;
      }
      if (file.size > MAX_RAW_FILE_BYTES) {
        setError('Ukuran gambar terlalu besar (maks. 12 MB sebelum kompresi).');
        continue;
      }
      try {
        const att = await fileToBase64Attachment(file);
        processed.push(att);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Gagal memuat gambar.');
      }
    }

    if (processed.length > 0) {
      setAttachments((prev) => [...prev, ...processed].slice(0, MAX_IMAGES));
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      void addFiles(e.target.files);
      e.target.value = '';
    }
  };

  const handlePaste = (e: ClipboardEvent<HTMLTextAreaElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    const imageFiles: File[] = [];
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (item.kind === 'file' && item.type.startsWith('image/')) {
        const file = item.getAsFile();
        if (file) imageFiles.push(file);
      }
    }
    if (imageFiles.length > 0) {
      e.preventDefault();
      void addFiles(imageFiles);
    }
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (e.currentTarget === e.target) setIsDragging(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer?.files?.length) {
      void addFiles(e.dataTransfer.files);
    }
  };

  const removeAttachment = (id: string) => {
    setAttachments((prev) => prev.filter((item) => item.id !== id));
  };

  const sendMessage = async (
    rawText: string,
    imgs: AttachedImage[],
    historyOverride?: ChatMessage[]
  ) => {
    const text = rawText.trim();
    if ((!text && imgs.length === 0) || loading) return;

    setError(null);
    setAtMenuOpen(false);
    setModeMenuOpen(false);
    setLoading(true);

    const priorMessages = historyOverride ?? messages;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: text || 'Analisis gambar ini dan berikan ide konten atau caption.',
      images: imgs.map((im) => ({
        id: im.id,
        previewUrl: im.previewUrl,
        name: im.name,
      })),
    };

    const nextHistory = [...priorMessages, userMsg];
    setMessages(nextHistory);
    setPrompt('');
    setAttachments([]);

    try {
      const res = await fetch('/api/studio/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: text,
          mode,
          images: imgs.map((im) => ({
            mimeType: im.mimeType,
            data: im.base64,
          })),
          history: priorMessages.slice(-8).map((m) => ({
            role: m.role,
            text: m.text,
          })),
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(
          typeof data?.error === 'string'
            ? data.error
            : 'Gagal memproses pertanyaan.'
        );
        return;
      }

      const cleanAnswer = stripStars(
        typeof data?.answer === 'string' ? data.answer : ''
      );

      setMessages((prev) => [
        ...prev,
        {
          id: `m-${Date.now()}`,
          role: 'model',
          text: cleanAnswer,
          promptUsed: text,
        },
      ]);
    } catch {
      setError('Koneksi bermasalah. Silakan coba lagi.');
    } finally {
      setLoading(false);
      window.setTimeout(() => textareaRef.current?.focus(), 60);
    }
  };

  const handleSubmit = () => {
    void sendMessage(prompt, attachments);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleInsertPreset = (template: string) => {
    setPrompt((prev) => {
      const trimmed = prev.trim();
      return trimmed ? `${trimmed} ${template}` : template;
    });
    setAtMenuOpen(false);
    window.setTimeout(() => textareaRef.current?.focus(), 40);
  };

  const handleRegenerate = (msgIndex: number) => {
    if (loading) return;
    const prevUser = messages[msgIndex - 1];
    if (!prevUser || prevUser.role !== 'user') return;
    const priorBeforeUser = messages.slice(0, msgIndex - 1);
    void sendMessage(prevUser.text, [], priorBeforeUser);
  };

  const handleResetChat = () => {
    setMessages([]);
    setError(null);
    setPrompt('');
    setAttachments([]);
    textareaRef.current?.focus();
  };

  const copyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(stripStars(text));
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1600);
    } catch {
      // ignore clipboard errors
    }
  };

  const activeModeObj = MODE_OPTIONS.find((m) => m.id === mode) ?? MODE_OPTIONS[0];
  const canSend = !loading && (Boolean(prompt.trim()) || attachments.length > 0);

  return (
    <div className="relative mt-9 sm:mt-11 flex flex-col items-center w-full">
      {/* Single Minimalist AI Trigger Icon */}
      <motion.button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        whileTap={{ scale: 0.88 }}
        aria-label="Buka asisten AI Creative Studio"
        title="Ask AI"
        aria-expanded={open}
        className={`w-9 h-9 rounded-full flex items-center justify-center backdrop-blur-md transition-colors duration-200 cursor-pointer border ${
          open
            ? 'bg-[#141A16] text-white border-[#141A16] shadow-[0_8px_22px_-8px_rgba(9,25,14,0.42)]'
            : 'bg-[#102619]/[0.04] text-[#0D2818]/78 hover:text-[#1B6E3A] hover:bg-[#102619]/[0.08] border-[#0A2210]/[0.11] shadow-[0_6px_16px_-10px_rgba(9,43,21,0.18)]'
        }`}
      >
        <Sparkles className="w-4 h-4" />
      </motion.button>

      {/* Hidden Multi-Image Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        multiple
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Frosted Glass Gemini Search Bar Overlay (Never Shifts Hero Title) */}
      <div className="relative w-full">
        <AnimatePresence mode="wait">
          {open && (
            <motion.div
              ref={panelRef}
              key="studio-gemini-glass"
              initial={{ opacity: 0, y: -12, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.97 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="absolute left-1/2 -translate-x-1/2 top-3.5 z-40 w-[min(92vw,580px)] text-left"
            >
              {/* Frosted Smoked-Glass Composer matching reference UI */}
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={`relative rounded-[24px] px-4 pt-3.5 pb-3 transition-all duration-200 backdrop-blur-2xl backdrop-saturate-150 ${
                  isDragging
                    ? 'bg-[#17211B]/86 border border-[#D8FF9E]/65 shadow-[0_24px_60px_-18px_rgba(8,25,14,0.45),0_0_0_3px_rgba(216,255,158,0.18)]'
                    : 'bg-[#181D1A]/78 border border-white/[0.22] shadow-[0_24px_64px_-20px_rgba(8,20,12,0.48),inset_0_1px_0_rgba(255,255,255,0.22)]'
                }`}
              >
                {/* Soft Top Specular Rim */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-white/35 to-transparent"
                />

                {/* Drag Overlay Hint */}
                {isDragging && (
                  <div className="pointer-events-none absolute inset-0 z-20 rounded-[24px] bg-[#132219]/85 backdrop-blur-sm flex items-center justify-center gap-2 text-xs font-medium text-[#D8FF9E]">
                    <ImagePlus className="w-4 h-4" />
                    <span>Lepaskan gambar di sini untuk dilampirkan</span>
                  </div>
                )}

                {/* Image Attachments Strip */}
                {attachments.length > 0 && (
                  <div className="mb-2.5 flex flex-wrap gap-2">
                    {attachments.map((img) => (
                      <div
                        key={img.id}
                        className="relative group w-14 h-14 rounded-xl overflow-hidden border border-white/20 bg-black/25 shrink-0"
                      >
                        <img
                          src={img.previewUrl}
                          alt={img.name}
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => removeAttachment(img.id)}
                          aria-label={`Hapus lampiran ${img.name}`}
                          className="absolute top-1 right-1 w-4 h-4 rounded-full bg-black/75 text-white flex items-center justify-center opacity-90 hover:opacity-100 cursor-pointer transition-opacity"
                        >
                          <X className="w-2.5 h-2.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* Top Textarea Row */}
                <div className="flex items-start gap-2">
                  <textarea
                    ref={textareaRef}
                    rows={1}
                    maxLength={3000}
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    onKeyDown={handleKeyDown}
                    onPaste={handlePaste}
                    placeholder="Ask anything"
                    aria-label="Ask anything"
                    className="flex-1 min-w-0 bg-transparent text-[14px] sm:text-[15px] leading-relaxed text-white placeholder:text-white/62 resize-none focus:outline-none px-1 py-0.5 max-h-[140px]"
                  />
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    aria-label="Tutup kolom AI"
                    className="w-6 h-6 -mr-1 -mt-0.5 rounded-full flex items-center justify-center text-white/45 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Bottom Toolbar Row: +  @        Starburst v   ↑ */}
                <div className="mt-2.5 flex items-center justify-between gap-2">
                  <div className="relative flex items-center gap-1">
                    {/* + Attach Image */}
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      aria-label="Lampirkan gambar"
                      title="Lampirkan gambar (maks. 4)"
                      className="w-8 h-8 rounded-full flex items-center justify-center text-white/82 hover:text-white hover:bg-white/[0.12] transition-colors cursor-pointer"
                    >
                      <Plus className="w-[18px] h-[18px] stroke-[1.8]" />
                    </button>

                    {/* @ Creative Presets */}
                    <button
                      type="button"
                      onClick={() => {
                        setAtMenuOpen((prev) => !prev);
                        setModeMenuOpen(false);
                      }}
                      aria-label="Pilih template tugas kreatif"
                      title="Template kreatif (@)"
                      aria-expanded={atMenuOpen}
                      className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                        atMenuOpen
                          ? 'bg-white/[0.16] text-white'
                          : 'text-white/82 hover:text-white hover:bg-white/[0.12]'
                      }`}
                    >
                      <AtSign className="w-[16px] h-[16px] stroke-[1.8]" />
                    </button>

                    {/* @ Popover Menu */}
                    <AnimatePresence>
                      {atMenuOpen && (
                        <motion.div
                          initial={{ opacity: 0, y: -6, scale: 0.96 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: -6, scale: 0.96 }}
                          transition={{ duration: 0.16 }}
                          className="absolute left-0 top-10 z-50 w-56 rounded-2xl p-1.5 bg-[#191F1C]/92 backdrop-blur-2xl border border-white/[0.18] shadow-[0_18px_40px_-14px_rgba(0,0,0,0.62)]"
                        >
                          <p className="px-2.5 pt-1 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-white/45">
                            Shortcut Kreatif
                          </p>
                          {AT_PRESETS.map((item) => (
                            <button
                              key={item.tag}
                              type="button"
                              onClick={() => handleInsertPreset(item.template)}
                              className="w-full text-left px-2.5 py-2 rounded-xl text-xs text-white/88 hover:text-white hover:bg-white/[0.1] transition-colors cursor-pointer flex items-center justify-between"
                            >
                              <span>{item.label}</span>
                              <span className="text-[10.5px] text-white/40 font-mono">
                                @{item.tag}
                              </span>
                            </button>
                          ))}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  {/* Right Side: Starburst Mode Dropdown + White Circular Submit Arrow */}
                  <div className="relative flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setModeMenuOpen((prev) => !prev);
                        setAtMenuOpen(false);
                      }}
                      aria-label={`Mode berpikir: ${activeModeObj.label}`}
                      title={`Mode: ${activeModeObj.label}`}
                      aria-expanded={modeMenuOpen}
                      className={`h-8 px-2 rounded-full inline-flex items-center gap-1 transition-colors cursor-pointer ${
                        modeMenuOpen
                          ? 'bg-white/[0.14] text-white'
                          : 'text-white/62 hover:text-white hover:bg-white/[0.1]'
                      }`}
                    >
                      <StarburstIcon className="w-4 h-4" />
                      <ChevronDown className="w-3 h-3" />
                    </button>

                    {/* Starburst Mode Dropdown */}
                    <AnimatePresence>
                      {modeMenuOpen && (
                        <motion.div
                          initial={{ opacity: 0, y: -6, scale: 0.96 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: -6, scale: 0.96 }}
                          transition={{ duration: 0.16 }}
                          className="absolute right-9 top-10 z-50 w-56 rounded-2xl p-1.5 bg-[#191F1C]/92 backdrop-blur-2xl border border-white/[0.18] shadow-[0_18px_40px_-14px_rgba(0,0,0,0.62)]"
                        >
                          <p className="px-2.5 pt-1 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-white/45">
                            Mode Jawaban
                          </p>
                          {MODE_OPTIONS.map((opt) => {
                            const selected = opt.id === mode;
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => {
                                  setMode(opt.id);
                                  setModeMenuOpen(false);
                                }}
                                className={`w-full text-left px-2.5 py-2 rounded-xl transition-colors cursor-pointer flex items-start justify-between gap-2 ${
                                  selected
                                    ? 'bg-white/[0.13] text-white'
                                    : 'text-white/80 hover:bg-white/[0.08] hover:text-white'
                                }`}
                              >
                                <div className="min-w-0">
                                  <span className="block text-xs font-medium">
                                    {opt.label}
                                  </span>
                                  <span className="block text-[10.5px] text-white/50 leading-snug mt-0.5">
                                    {opt.desc}
                                  </span>
                                </div>
                                {selected && (
                                  <Check className="w-3.5 h-3.5 text-[#D8FF9E] shrink-0 mt-0.5" />
                                )}
                              </button>
                            );
                          })}
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {/* Circular White Send Arrow Button */}
                    <button
                      type="button"
                      onClick={handleSubmit}
                      disabled={!canSend}
                      aria-label="Kirim pertanyaan"
                      className="w-8 h-8 rounded-full bg-white text-[#101812] hover:bg-[#EAF5EB] disabled:opacity-45 disabled:hover:bg-white flex items-center justify-center shrink-0 transition-all cursor-pointer shadow-[0_2px_10px_rgba(0,0,0,0.2)]"
                    >
                      {loading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <ArrowUp className="w-4 h-4 stroke-[2.2]" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {/* Error Alert */}
              {error && (
                <div
                  role="alert"
                  className="mt-2.5 rounded-2xl px-4 py-2.5 bg-[#2A1515]/88 backdrop-blur-xl border border-red-400/35 text-xs text-red-100"
                >
                  {error}
                </div>
              )}

              {/* Frosted Glass Multi-Turn Answer Panel (Plain Text, Zero Asterisks) */}
              <AnimatePresence>
                {(messages.length > 0 || loading) && (
                  <motion.div
                    initial={{ opacity: 0, y: -8, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -8, scale: 0.98 }}
                    transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                    className="mt-2.5 rounded-[22px] bg-[#181D1A]/78 backdrop-blur-2xl backdrop-saturate-150 border border-white/[0.18] shadow-[0_24px_60px_-20px_rgba(8,20,12,0.46),inset_0_1px_0_rgba(255,255,255,0.18)] overflow-hidden"
                  >
                    <div className="px-4 py-2.5 border-b border-white/[0.09] flex items-center justify-between gap-2">
                      <span className="text-[11px] font-medium text-white/58">
                        Mode {activeModeObj.label}
                      </span>
                      <button
                        type="button"
                        onClick={handleResetChat}
                        className="inline-flex items-center gap-1 text-[11px] text-white/62 hover:text-white transition-colors cursor-pointer"
                      >
                        <SquarePen className="w-3 h-3" />
                        <span>Obrolan Baru</span>
                      </button>
                    </div>

                    <div className="px-4 py-3.5 max-h-[320px] overflow-y-auto space-y-4">
                      {messages.map((msg, idx) => (
                        <div key={msg.id}>
                          {msg.role === 'user' ? (
                            <div className="flex flex-col items-end gap-1.5">
                              {msg.images && msg.images.length > 0 && (
                                <div className="flex flex-wrap justify-end gap-1.5">
                                  {msg.images.map((im) => (
                                    <img
                                      key={im.id}
                                      src={im.previewUrl}
                                      alt={im.name}
                                      className="w-16 h-16 rounded-xl object-cover border border-white/15"
                                    />
                                  ))}
                                </div>
                              )}
                              <div className="max-w-[88%] rounded-2xl rounded-tr-md bg-white/[0.12] px-3.5 py-2 text-xs sm:text-[13px] leading-relaxed text-white">
                                {msg.text}
                              </div>
                            </div>
                          ) : (
                            <div className="space-y-2 pr-1">
                              <p className="text-xs sm:text-[13px] leading-[1.7] text-white/92 whitespace-pre-wrap">
                                {stripStars(msg.text)}
                              </p>
                              <div className="flex items-center gap-3.5">
                                <button
                                  type="button"
                                  onClick={() => void copyText(msg.id, msg.text)}
                                  className="inline-flex items-center gap-1 text-[11px] text-white/52 hover:text-white transition-colors cursor-pointer"
                                >
                                  {copiedId === msg.id ? (
                                    <Check className="w-3 h-3 text-[#D8FF9E]" />
                                  ) : (
                                    <Copy className="w-3 h-3" />
                                  )}
                                  <span>
                                    {copiedId === msg.id ? 'Tersalin' : 'Salin'}
                                  </span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleRegenerate(idx)}
                                  disabled={loading}
                                  className="inline-flex items-center gap-1 text-[11px] text-white/52 hover:text-white transition-colors cursor-pointer disabled:opacity-40"
                                >
                                  <RotateCcw className="w-3 h-3" />
                                  <span>Ulang</span>
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      ))}

                      {loading && (
                        <div className="flex items-center gap-2 text-xs text-white/62 py-1">
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-[#D8FF9E]" />
                          <span>Sedang menyusun jawaban...</span>
                        </div>
                      )}
                      <div ref={threadEndRef} />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

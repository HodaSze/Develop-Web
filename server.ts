import 'dotenv/config';
import { GoogleGenAI } from '@google/genai';
import express, { type Request, type Response } from 'express';
import { createServer as createHttpServer } from 'node:http';
import path from 'node:path';
import { Readable } from 'node:stream';
import type { ReadableStream as NodeWebReadableStream } from 'node:stream/web';

const geminiClient = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const PORT = Number(process.env.PORT) || 3000;
const DRIVE_ID_REGEX = /^[a-zA-Z0-9_-]{10,120}$/;
const RANGE_HEADER_REGEX = /^bytes=\d*-\d*(?:,\s*\d*-\d*)*$/i;

function resolveVideoContentType(
  upstreamType: string,
  disposition: string | null
): string {
  const lowerType = upstreamType.toLowerCase().split(';')[0].trim();
  if (
    lowerType === 'video/mp4' ||
    lowerType === 'video/webm' ||
    lowerType === 'video/ogg'
  ) {
    return lowerType;
  }
  if (lowerType === 'video/quicktime') {
    return 'video/mp4';
  }
  const lowerDisp = (disposition || '').toLowerCase();
  if (lowerDisp.includes('.webm')) {
    return 'video/webm';
  }
  return 'video/mp4';
}

async function handleDriveVideoProxy(req: Request, res: Response) {
  const rawId = typeof req.params.id === 'string' ? req.params.id.trim() : '';
  if (!DRIVE_ID_REGEX.test(rawId)) {
    res.status(400).json({ error: 'Invalid video ID' });
    return;
  }

  const upstreamUrl = `https://drive.usercontent.google.com/download?id=${encodeURIComponent(
    rawId
  )}&export=download`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30000);
  const onClientClose = () => controller.abort();
  req.on('close', onClientClose);

  try {
    const headers: Record<string, string> = {};
    const rawRange =
      typeof req.headers.range === 'string' ? req.headers.range.trim() : '';
    if (rawRange && RANGE_HEADER_REGEX.test(rawRange)) {
      headers.Range = rawRange;
    }

    const upstreamRes = await fetch(upstreamUrl, {
      method: req.method === 'HEAD' ? 'HEAD' : 'GET',
      headers,
      redirect: 'follow',
      signal: controller.signal,
    });

    const upstreamType = upstreamRes.headers.get('content-type') || '';
    if (
      upstreamType.toLowerCase().includes('text/html') ||
      upstreamType.toLowerCase().includes('application/json')
    ) {
      res.status(502).json({ error: 'Video stream unavailable' });
      return;
    }

    if (!upstreamRes.ok && upstreamRes.status !== 206) {
      res.status(upstreamRes.status).end();
      return;
    }

    const contentType = resolveVideoContentType(
      upstreamType,
      upstreamRes.headers.get('content-disposition')
    );

    res.status(upstreamRes.status);
    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Disposition', 'inline');
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    res.setHeader('X-Content-Type-Options', 'nosniff');

    const contentLength = upstreamRes.headers.get('content-length');
    if (contentLength) {
      res.setHeader('Content-Length', contentLength);
    }
    const contentRange = upstreamRes.headers.get('content-range');
    if (contentRange) {
      res.setHeader('Content-Range', contentRange);
    }

    if (req.method === 'HEAD' || !upstreamRes.body) {
      res.end();
      return;
    }

    const nodeStream = Readable.fromWeb(
      upstreamRes.body as unknown as NodeWebReadableStream<Uint8Array>
    );
    nodeStream.on('error', () => {
      if (!res.headersSent) {
        res.status(502);
      }
      res.end();
    });
    nodeStream.pipe(res);
  } catch (err) {
    if (!controller.signal.aborted && !res.headersSent) {
      console.error('Drive video proxy error:', err);
      res.status(502).json({ error: 'Failed to proxy video' });
    }
  } finally {
    clearTimeout(timeout);
    req.off('close', onClientClose);
  }
}

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
]);
const MAX_STUDIO_IMAGES = 4;
const MAX_IMAGE_BASE64_LEN = 6_000_000; // ~4.5 MB decoded binary

type StudioAiMode = 'fast' | 'balanced' | 'deep';

function resolveThinkingLevel(mode: unknown): 'low' | 'medium' | 'high' {
  if (mode === 'balanced') return 'medium';
  if (mode === 'deep') return 'high';
  return 'low';
}

function stripMarkdownFormatting(text: string): string {
  return text
    .replace(/\r\n/g, '\n')
    // Convert markdown heading prefixes (#, ##, ###) to plain text lines
    .replace(/^\s{0,3}#{1,6}\s+/gm, '')
    // Convert bullet asterisks (* item) to clean dash bullets (- item)
    .replace(/^\s*\*\s+/gm, '- ')
    // Remove all remaining asterisk markers (**bold**, *italic*, stray *)
    .replace(/\*/g, '')
    // Remove inline code backticks
    .replace(/`{1,3}/g, '')
    // Collapse excessive blank lines
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

interface IncomingImage {
  mimeType: string;
  data: string;
}

interface IncomingHistoryTurn {
  role: 'user' | 'model';
  text: string;
}

async function handleStudioAsk(req: Request, res: Response) {
  const rawPrompt =
    typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';

  const rawImages = Array.isArray(req.body?.images) ? req.body.images : [];
  if (rawImages.length > MAX_STUDIO_IMAGES) {
    res.status(400).json({
      error: `Maksimal ${MAX_STUDIO_IMAGES} gambar per pertanyaan.`,
    });
    return;
  }

  const validImages: IncomingImage[] = [];
  for (const img of rawImages) {
    const mimeType =
      typeof img?.mimeType === 'string' ? img.mimeType.trim().toLowerCase() : '';
    const data = typeof img?.data === 'string' ? img.data.trim() : '';
    if (!ALLOWED_IMAGE_MIME_TYPES.has(mimeType)) {
      res.status(400).json({
        error: 'Format gambar harus PNG, JPG, WEBP, atau GIF.',
      });
      return;
    }
    if (!data || data.length > MAX_IMAGE_BASE64_LEN) {
      res.status(400).json({
        error: 'Ukuran gambar terlalu besar (maks. sekitar 4 MB per gambar).',
      });
      return;
    }
    // Validate strict base64 characters
    if (!/^[A-Za-z0-9+/=\s]+$/.test(data)) {
      res.status(400).json({ error: 'Data gambar tidak valid.' });
      return;
    }
    validImages.push({ mimeType, data: data.replace(/\s+/g, '') });
  }

  if (!rawPrompt && validImages.length === 0) {
    res.status(400).json({ error: 'Pertanyaan atau gambar tidak boleh kosong.' });
    return;
  }
  if (rawPrompt.length > 3000) {
    res.status(400).json({
      error: 'Pertanyaan terlalu panjang (maks. 3000 karakter).',
    });
    return;
  }
  if (!process.env.GEMINI_API_KEY) {
    res.status(503).json({
      error: 'Layanan AI belum dikonfigurasi pada server.',
    });
    return;
  }

  const rawHistory = Array.isArray(req.body?.history) ? req.body.history : [];
  const historyTurns: IncomingHistoryTurn[] = rawHistory
    .slice(-10)
    .filter(
      (item: unknown): item is IncomingHistoryTurn =>
        Boolean(item) &&
        typeof item === 'object' &&
        ((item as IncomingHistoryTurn).role === 'user' ||
          (item as IncomingHistoryTurn).role === 'model') &&
        typeof (item as IncomingHistoryTurn).text === 'string' &&
        (item as IncomingHistoryTurn).text.trim().length > 0
    )
    .map((item: IncomingHistoryTurn) => ({
      role: item.role,
      text: item.text.trim().slice(0, 2000),
    }));

  const mode = (req.body?.mode ?? 'fast') as StudioAiMode;
  const thinkingLevel = resolveThinkingLevel(mode);

  const effectivePrompt =
    rawPrompt || 'Jelaskan dan berikan ide konten atau caption kreatif dari gambar ini.';

  const historyContextBlock =
    historyTurns.length > 0
      ? `Riwayat percakapan sebelumnya:\n${historyTurns
          .map((t) => `${t.role === 'user' ? 'Pengguna' : 'Asisten'}: ${t.text}`)
          .join('\n')}\n\nPertanyaan lanjutan:`
      : '';

  const systemInstruction = [
    'Kamu adalah asisten kreatif untuk Creative Studio Daily Catering Jogja (branding, marketing, visual design, copywriting, dan analisis gambar makanan/konten).',
    'Bantu pengguna membuat caption Instagram/TikTok, ide konten harian, hook Reels, headline, konsep visual, analisis foto yang dilampirkan, hashtag, dan strategi kampanye.',
    'ATURAN FORMAT WAJIB: Jangan pernah gunakan tanda bintang (* atau **), tanda pagar heading (# di awal baris untuk judul markdown), atau tanda backtick (`) dalam jawaban. Tulis dalam teks polos yang rapi dan mudah dibaca menggunakan paragraf singkat, daftar bernomor (1. 2. 3.), atau tanda strip (-) bila perlu. Khusus hashtag tetap boleh menggunakan #tanpaspasi di bagian hashtag.',
    'Jawab ringkas, siap pakai, kreatif, natural, dan estetis dalam bahasa yang sama dengan pertanyaan pengguna.',
  ].join('\n');

  const inputBlocks: Array<
    | { type: 'image'; mime_type: string; data: string }
    | { type: 'text'; text: string }
  > = [];

  for (const img of validImages) {
    inputBlocks.push({
      type: 'image',
      mime_type: img.mimeType,
      data: img.data,
    });
  }

  if (historyContextBlock) {
    inputBlocks.push({
      type: 'text',
      text: `${historyContextBlock}\n${effectivePrompt}`,
    });
  } else {
    inputBlocks.push({
      type: 'text',
      text: effectivePrompt,
    });
  }

  try {
    const interaction = await geminiClient.interactions.create({
      model: 'gemini-helium',
      input: validImages.length === 0 && !historyContextBlock ? effectivePrompt : inputBlocks,
      system_instruction: systemInstruction,
      generation_config: { thinking_level: thinkingLevel },
      store: false,
    });

    const rawAnswer = interaction.output_text?.trim() || '';
    const answer = stripMarkdownFormatting(rawAnswer);
    if (!answer) {
      res.status(502).json({
        error: 'Tidak ada jawaban yang dihasilkan. Coba ulangi pertanyaan.',
      });
      return;
    }

    res.json({ answer });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : 'Gagal menghubungi layanan AI.';
    console.error('Studio AI ask error:', message);
    if (message.includes('429') || message.includes('RESOURCE_EXHAUSTED')) {
      res.status(429).json({
        error: 'Batas kuota AI sementara tercapai. Silakan coba beberapa saat lagi.',
      });
      return;
    }
    if (message.includes('403') || message.includes('PERMISSION_DENIED') || message.includes('API_KEY_INVALID')) {
      res.status(403).json({
        error: 'Kunci layanan AI tidak valid atau belum aktif di Settings > Secrets.',
      });
      return;
    }
    res.status(502).json({
      error: 'Gagal memproses pertanyaan saat ini. Silakan coba lagi.',
    });
  }
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '16kb' }));

  app.get('/api/drive-video/:id', handleDriveVideoProxy);
  app.head('/api/drive-video/:id', handleDriveVideoProxy);
  app.post(
    '/api/studio/ask',
    express.json({ limit: '20mb' }),
    handleStudioAsk
  );

  const httpServer = createHttpServer(app);

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir, { index: false }));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: { server: httpServer },
        hmr:
          process.env.DISABLE_HMR === 'true'
            ? false
            : { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

void startServer();

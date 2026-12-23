const MAX_COVER_DATA_URL_LENGTH = 95_000;
const MAX_DIMENSION_STEPS = [
  { maxW: 540, maxH: 960 },
  { maxW: 432, maxH: 768 },
  { maxW: 360, maxH: 640 },
];
const QUALITY_STEPS = [0.84, 0.72, 0.6, 0.48];

function canvasToCompressedDataUrl(canvas: HTMLCanvasElement): string {
  const mimeCandidates = ['image/webp', 'image/jpeg'] as const;

  for (const mime of mimeCandidates) {
    for (const quality of QUALITY_STEPS) {
      const dataUrl = canvas.toDataURL(mime, quality);
      if (
        dataUrl.startsWith(`data:${mime};base64,`) &&
        dataUrl.length <= MAX_COVER_DATA_URL_LENGTH
      ) {
        return dataUrl;
      }
    }
  }

  return '';
}

function drawAndCompressSource(
  source: HTMLImageElement | HTMLVideoElement,
  naturalW: number,
  naturalH: number
): string {
  if (!naturalW || !naturalH) {
    throw new Error('Dimensi gambar atau video tidak terbaca.');
  }

  for (const step of MAX_DIMENSION_STEPS) {
    const scale = Math.min(1, step.maxW / naturalW, step.maxH / naturalH);
    const targetW = Math.max(1, Math.round(naturalW * scale));
    const targetH = Math.max(1, Math.round(naturalH * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Browser tidak mendukung pemrosesan gambar canvas.');
    }
    ctx.drawImage(source, 0, 0, targetW, targetH);

    const encoded = canvasToCompressedDataUrl(canvas);
    if (encoded) {
      return encoded;
    }
  }

  throw new Error(
    'Ukuran gambar cover terlalu detail setelah kompresi. Gunakan gambar dengan resolusi lebih kecil.'
  );
}

function processImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      try {
        const result = drawAndCompressSource(
          img,
          img.naturalWidth,
          img.naturalHeight
        );
        resolve(result);
      } catch (err) {
        reject(err);
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(
        new Error(
          'File gambar tidak dapat dibaca. Gunakan format JPG, PNG, atau WEBP.'
        )
      );
    };

    img.src = objectUrl;
  });
}

function processVideoCoverFrame(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.muted = true;
    video.playsInline = true;

    let settled = false;
    const cleanup = () => {
      URL.revokeObjectURL(objectUrl);
      video.removeAttribute('src');
      video.load();
    };

    const captureFrame = () => {
      if (settled) return;
      settled = true;
      try {
        const result = drawAndCompressSource(
          video,
          video.videoWidth,
          video.videoHeight
        );
        cleanup();
        resolve(result);
      } catch (err) {
        cleanup();
        reject(err);
      }
    };

    video.onloadeddata = () => {
      const targetTime =
        Number.isFinite(video.duration) && video.duration > 0.6 ? 0.5 : 0;
      if (targetTime > 0) {
        video.currentTime = targetTime;
      } else {
        captureFrame();
      }
    };

    video.onseeked = captureFrame;

    video.onerror = () => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(
        new Error(
          'Video tidak dapat diekstrak cover-nya. Silakan drop file gambar JPG/PNG/WEBP.'
        )
      );
    };

    video.src = objectUrl;
  });
}

export async function processDroppedCoverFile(file: File): Promise<string> {
  if (file.size > 25 * 1024 * 1024) {
    throw new Error('Ukuran file terlalu besar (maksimal 25 MB).');
  }

  const lowerType = file.type.toLowerCase();
  const lowerName = file.name.toLowerCase();

  const isImage =
    lowerType.startsWith('image/') ||
    /\.(png|jpe?g|webp|gif|avif|bmp)$/i.test(lowerName);
  const isVideo =
    lowerType.startsWith('video/') ||
    /\.(mp4|webm|mov|m4v)$/i.test(lowerName);

  if (isImage) {
    return processImageFile(file);
  }
  if (isVideo) {
    return processVideoCoverFrame(file);
  }

  throw new Error(
    'Format file tidak didukung. Tarik & lepas file gambar (JPG, PNG, WEBP) atau video (MP4/WEBM).'
  );
}

import type { GeneratedFileKind, MediaAsset } from '../types';

/** Escape characters that are special in PDF literal strings. */
function escapePdfText(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

interface PdfLine {
  text: string;
  size: number;
  x: number;
  y: number;
  font?: 'F1' | 'F2';
  color?: [number, number, number];
}

/** Build a genuine, valid, multi-page PDF 1.4 Blob using standard Helvetica fonts. */
function buildPdfBlob(pages: PdfLine[][]): Blob {
  const objects: string[] = [];
  const pageObjectIds: number[] = [];

  // Reserve 1: Catalog, 2: Pages, 3: Helvetica Regular, 4: Helvetica Bold
  objects.push('<< /Type /Catalog /Pages 2 0 R >>');
  objects.push(''); // placeholder for Pages object
  objects.push('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
  objects.push('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>');

  pages.forEach((lines) => {
    const contentChunks: string[] = [
      // Dark header stripe on each page (subtle slate-900 accent bar)
      '0.059 0.09 0.165 rg 0 792 612 50 re f',
      '0.22 0.74 0.97 rg 0 790 612 2 re f',
    ];

    for (const line of lines) {
      const [r, g, b] = line.color ?? [0.1, 0.13, 0.18];
      const font = line.font ?? 'F1';
      contentChunks.push(
        `BT /${font} ${line.size} Tf ${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} rg 1 0 0 1 ${line.x} ${line.y} Tm (${escapePdfText(line.text)}) Tj ET`
      );
    }

    const stream = contentChunks.join('\n');
    const contentObjId = objects.length + 1;
    objects.push(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);

    const pageObjId = objects.length + 1;
    pageObjectIds.push(pageObjId);
    objects.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentObjId} 0 R >>`
    );
  });

  objects[1] = `<< /Type /Pages /Kids [${pageObjectIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageObjectIds.length} >>`;

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  objects.forEach((body, idx) => {
    offsets.push(pdf.length);
    pdf += `${idx + 1} 0 obj\n${body}\nendobj\n`;
  });

  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  return new Blob([pdf], { type: 'application/pdf' });
}

export function createSampleEbookPdf(): Blob {
  const page1: PdfLine[] = [
    { text: 'HD DOWNLOAD HUB', size: 13, x: 48, y: 812, font: 'F2', color: [0.97, 0.98, 0.99] },
    { text: 'Starter E-Book & Media Notes', size: 10, x: 420, y: 812, font: 'F1', color: [0.58, 0.64, 0.72] },

    { text: 'Quick Guide: HD Media & File Downloads', size: 22, x: 48, y: 730, font: 'F2', color: [0.06, 0.09, 0.16] },
    { text: 'Apne HD videos, photos aur files ko sahi format aur resolution mein save karein.', size: 12, x: 48, y: 702, font: 'F1', color: [0.35, 0.4, 0.48] },

    { text: '01. Choosing the Right Format', size: 15, x: 48, y: 650, font: 'F2', color: [0.06, 0.09, 0.16] },
    { text: '- JPG / JPEG: Best for high-resolution wallpapers and landscape photography.', size: 11, x: 56, y: 624 },
    { text: '- PNG: Ideal for UI screenshots, graphics with sharp edges, or transparency.', size: 11, x: 56, y: 604 },
    { text: '- WebM / MP4: Smooth looping motion backgrounds and shareable HD video clips.', size: 11, x: 56, y: 584 },
    { text: '- PDF: Portable notes, e-books, printable study sheets, and reference guides.', size: 11, x: 56, y: 564 },
    { text: '- SVG: Infinite-resolution vector artwork for posters, icons, and web headers.', size: 11, x: 56, y: 544 },

    { text: '02. Adding Your Own Files in HD Download Hub', size: 15, x: 48, y: 492, font: 'F2', color: [0.06, 0.09, 0.16] },
    { text: 'Use the Add Item button in the top navigation bar to expand your personal hub.', size: 11, x: 48, y: 466 },
    { text: 'You can either upload a local file from your device or paste a direct HTTPS link.', size: 11, x: 48, y: 446 },
    { text: 'Every added item stays saved in your browser so you can search, bookmark,', size: 11, x: 48, y: 426 },
    { text: 'and download it quickly without re-uploading.', size: 11, x: 48, y: 406 },

    { text: 'Tip: Use descriptive titles like "Himalaya Sunrise 4K" so search stays instant.', size: 11, x: 48, y: 364, font: 'F2', color: [0.01, 0.52, 0.78] },
    { text: 'Page 1 of 3', size: 9, x: 48, y: 42, color: [0.45, 0.5, 0.58] },
    { text: 'HD Download Hub Reference Edition', size: 9, x: 420, y: 42, color: [0.45, 0.5, 0.58] },
  ];

  const page2: PdfLine[] = [
    { text: 'HD DOWNLOAD HUB', size: 13, x: 48, y: 812, font: 'F2', color: [0.97, 0.98, 0.99] },
    { text: 'Resolution Reference Sheet', size: 10, x: 432, y: 812, font: 'F1', color: [0.58, 0.64, 0.72] },

    { text: 'Standard HD & 4K Resolution Table', size: 20, x: 48, y: 730, font: 'F2', color: [0.06, 0.09, 0.16] },
    { text: 'Match your downloaded wallpaper or video frame to your display size.', size: 11, x: 48, y: 704, color: [0.35, 0.4, 0.48] },

    { text: 'Preset            Pixels (W x H)     Aspect     Typical Use Case', size: 11, x: 52, y: 656, font: 'F2', color: [0.06, 0.09, 0.16] },
    { text: '720p HD           1280 x 720         16:9       Fast mobile preview / web embeds', size: 10.5, x: 52, y: 628 },
    { text: '1080p Full HD     1920 x 1080        16:9       Laptop screens, presentations, clips', size: 10.5, x: 52, y: 604 },
    { text: '1440p QHD         2560 x 1440        16:9       Desktop monitors, crisp workspaces', size: 10.5, x: 52, y: 580 },
    { text: '4K UHD            3840 x 2160        16:9       Large displays, sharp landscape art', size: 10.5, x: 52, y: 556 },
    { text: 'Mobile Vertical   1080 x 1920        9:16       Phone lockscreens & short stories', size: 10.5, x: 52, y: 532 },
    { text: 'Editorial 4:3     2560 x 1920        4:3        Tablets, portfolio cards, print proofs', size: 10.5, x: 52, y: 508 },

    { text: 'Compression & Quality Notes', size: 15, x: 48, y: 452, font: 'F2', color: [0.06, 0.09, 0.16] },
    { text: '- For photography, keep JPEG quality between 85% and 92% for crisp skies.', size: 11, x: 56, y: 426 },
    { text: '- Avoid resizing a smaller image upward; download the native resolution first.', size: 11, x: 56, y: 406 },
    { text: '- Keep text-heavy graphics in SVG or PNG to prevent compression artifacts.', size: 11, x: 56, y: 386 },

    { text: 'Page 2 of 3', size: 9, x: 48, y: 42, color: [0.45, 0.5, 0.58] },
    { text: 'HD Download Hub Reference Edition', size: 9, x: 420, y: 42, color: [0.45, 0.5, 0.58] },
  ];

  const page3: PdfLine[] = [
    { text: 'HD DOWNLOAD HUB', size: 13, x: 48, y: 812, font: 'F2', color: [0.97, 0.98, 0.99] },
    { text: 'Organization Checklist', size: 10, x: 454, y: 812, font: 'F1', color: [0.58, 0.64, 0.72] },

    { text: 'Creator Backup & Naming Checklist', size: 20, x: 48, y: 730, font: 'F2', color: [0.06, 0.09, 0.16] },
    { text: 'Simple habits to keep your local downloads folder fast and searchable.', size: 11, x: 48, y: 704, color: [0.35, 0.4, 0.48] },

    { text: '[ ]  Use Title_Resolution_Year format (e.g. Mountain_Nature_4K_2026.jpg)', size: 11.5, x: 52, y: 652 },
    { text: '[ ]  Group files into clear folders: Photos, Videos, Documents, Design Kits', size: 11.5, x: 52, y: 626 },
    { text: '[ ]  Bookmark favorites inside HD Download Hub using the Saved tab', size: 11.5, x: 52, y: 600 },
    { text: '[ ]  Back up critical PDF notes and vector source files once a month', size: 11.5, x: 52, y: 574 },
    { text: '[ ]  Verify file extensions before sharing links with teammates', size: 11.5, x: 52, y: 548 },

    { text: 'Keyboard Shortcuts in Preview Mode', size: 15, x: 48, y: 486, font: 'F2', color: [0.06, 0.09, 0.16] },
    { text: '- Arrow Left / Arrow Right: Move between assets without closing preview', size: 11, x: 56, y: 460 },
    { text: '- Escape (ESC): Close the active preview or modal dialog', size: 11, x: 56, y: 440 },

    { text: 'Thank you for using HD Download Hub.', size: 12, x: 48, y: 382, font: 'F2', color: [0.01, 0.52, 0.78] },
    { text: 'Page 3 of 3', size: 9, x: 48, y: 42, color: [0.45, 0.5, 0.58] },
    { text: 'HD Download Hub Reference Edition', size: 9, x: 420, y: 42, color: [0.45, 0.5, 0.58] },
  ];

  return buildPdfBlob([page1, page2, page3]);
}

export function createCssPaletteBlob(): Blob {
  const css = `/* HD Download Hub — Dark Palette & Media Grid Kit */
:root {
  --hub-bg: #090a0d;
  --hub-surface: #111318;
  --hub-surface-hover: #171a21;
  --hub-border: #252932;
  --hub-text: #f8fafc;
  --hub-text-muted: #9ca3af;
  --hub-accent: #38bdf8;
  --hub-accent-strong: #0ea5e9;
  --hub-success: #22c55e;
  --hub-radius-card: 12px;
  --hub-radius-btn: 8px;
}

.hub-body {
  background-color: var(--hub-bg);
  color: var(--hub-text);
  font-family: "DM Sans", system-ui, -apple-system, sans-serif;
  line-height: 1.5;
  margin: 0;
}

.hub-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 24px;
  max-width: 1200px;
  margin: 0 auto;
}

.hub-card {
  background: var(--hub-surface);
  border: 1px solid var(--hub-border);
  border-radius: var(--hub-radius-card);
  overflow: hidden;
  transition: border-color 180ms ease, transform 180ms ease;
}

.hub-card:hover {
  border-color: #3f4654;
}

.hub-btn-primary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 10px 18px;
  border-radius: var(--hub-radius-btn);
  background: var(--hub-text);
  color: var(--hub-bg);
  font-weight: 600;
  text-decoration: none;
  border: none;
  cursor: pointer;
}

.hub-btn-primary:hover {
  background: var(--hub-accent);
  color: #031524;
}
`;
  return new Blob([css], { type: 'text/css;charset=utf-8' });
}

export function createVectorGridSvgBlob(): Blob {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1080" width="1920" height="1080">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#090a0d" />
      <stop offset="100%" stop-color="#111622" />
    </linearGradient>
    <linearGradient id="arc" x1="0" y1="0" x2="1" y2="0.8">
      <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.9" />
      <stop offset="100%" stop-color="#0ea5e9" stop-opacity="0.15" />
    </linearGradient>
    <pattern id="grid" width="96" height="96" patternUnits="userSpaceOnUse">
      <path d="M 96 0 L 0 0 0 96" fill="none" stroke="#1e2430" stroke-width="1.5" />
    </pattern>
  </defs>
  <rect width="1920" height="1080" fill="url(#bg)" />
  <rect width="1920" height="1080" fill="url(#grid)" />
  <circle cx="1320" cy="540" r="360" fill="none" stroke="url(#arc)" stroke-width="2" />
  <circle cx="1320" cy="540" r="240" fill="none" stroke="#334155" stroke-width="1.5" />
  <circle cx="1320" cy="540" r="120" fill="#0ea5e9" fill-opacity="0.12" stroke="#38bdf8" stroke-width="1.5" />
  <line x1="160" y1="840" x2="1760" y2="840" stroke="#334155" stroke-width="1.5" />
  <line x1="1320" y1="96" x2="1320" y2="984" stroke="#334155" stroke-width="1.5" stroke-dasharray="6 10" />
  <rect x="160" y="216" width="380" height="2" fill="#38bdf8" />
  <text x="160" y="340" fill="#f8fafc" font-family="Helvetica, Arial, sans-serif" font-size="88" font-weight="700" letter-spacing="-2">Horizon</text>
  <text x="160" y="432" fill="#94a3b8" font-family="Helvetica, Arial, sans-serif" font-size="88" font-weight="400" letter-spacing="-2">Grid 01</text>
  <text x="160" y="904" fill="#94a3b8" font-family="monospace" font-size="22" letter-spacing="2">1920 × 1080 VECTOR ARTWORK · HD DOWNLOAD HUB</text>
</svg>`;
  return new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
}

/** Synthesize a crisp 3-second animated WebM loop via Canvas + MediaRecorder when supported. */
export async function createMotionLoopWebmBlob(previewUrl?: string): Promise<Blob | null> {
  if (typeof window === 'undefined' || typeof MediaRecorder === 'undefined') return null;

  const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
    ? 'video/webm;codecs=vp9'
    : MediaRecorder.isTypeSupported('video/webm')
      ? 'video/webm'
      : '';
  if (!mimeType) return null;

  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 720;
  const ctx = canvas.getContext('2d');
  if (!ctx || typeof canvas.captureStream !== 'function') return null;

  let img: HTMLImageElement | null = null;
  if (previewUrl) {
    img = await new Promise<HTMLImageElement | null>((resolve) => {
      const el = new Image();
      el.crossOrigin = 'anonymous';
      el.onload = () => resolve(el);
      el.onerror = () => resolve(null);
      el.src = previewUrl;
    });
  }

  const stream = canvas.captureStream(30);
  const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 3_500_000 });
  const chunks: BlobPart[] = [];

  const done = new Promise<Blob>((resolve, reject) => {
    recorder.ondataavailable = (ev) => {
      if (ev.data.size > 0) chunks.push(ev.data);
    };
    recorder.onstop = () => resolve(new Blob(chunks, { type: 'video/webm' }));
    recorder.onerror = () => reject(new Error('Recording failed'));
  });

  recorder.start();
  const durationMs = 2400;
  const start = performance.now();

  await new Promise<void>((resolve) => {
    const drawFrame = (now: number) => {
      const t = Math.min(1, (now - start) / durationMs);
      const pulse = 0.5 - 0.5 * Math.cos(t * Math.PI * 2);

      ctx.fillStyle = '#090a0d';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      if (img) {
        const scale = 1.02 + pulse * 0.06;
        const w = canvas.width * scale;
        const h = canvas.height * scale;
        ctx.drawImage(img, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
      }

      // Soft cinematic light sweep
      const sweepX = -320 + t * (canvas.width + 640);
      const grad = ctx.createLinearGradient(sweepX - 240, 0, sweepX + 240, 0);
      grad.addColorStop(0, 'rgba(56, 189, 248, 0)');
      grad.addColorStop(0.5, 'rgba(56, 189, 248, 0.14)');
      grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      if (t < 1) {
        requestAnimationFrame(drawFrame);
      } else {
        resolve();
      }
    };
    requestAnimationFrame(drawFrame);
  });

  recorder.stop();
  return done;
}

function triggerBlobDownload(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  anchor.rel = 'noopener';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/** Validate user-provided URLs so only safe HTTP(S), root-relative, or safe data URLs are allowed. */
export function isSafeMediaUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/')) return true;
  if (trimmed.startsWith('data:image/') || trimmed.startsWith('data:application/pdf') || trimmed.startsWith('data:video/') || trimmed.startsWith('data:text/plain')) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function extractGoogleDocId(raw: string): string | null {
  try {
    const parsed = new URL(raw.trim());
    if (parsed.hostname !== 'docs.google.com') return null;
    const match = parsed.pathname.match(/\/document\/d\/([a-zA-Z0-9_-]+)/);
    return match ? match[1] : null;
  } catch {
    return null;
  }
}

export function getGoogleDocLinks(docId: string) {
  const safeId = encodeURIComponent(docId);
  const base = `https://docs.google.com/document/d/${safeId}`;
  return {
    pdfUrl: `${base}/export?format=pdf`,
    docxUrl: `${base}/export?format=docx`,
    txtUrl: `${base}/export?format=txt`,
    previewUrl: `${base}/preview`,
    viewUrl: `${base}/edit?usp=drivesdk`,
  };
}

export async function runGeneratedDownload(
  kind: GeneratedFileKind,
  fileName: string,
  previewUrl?: string
): Promise<'downloaded' | 'fallback'> {
  if (kind === 'ebook-pdf') {
    triggerBlobDownload(createSampleEbookPdf(), fileName);
    return 'downloaded';
  }
  if (kind === 'css-kit') {
    triggerBlobDownload(createCssPaletteBlob(), fileName);
    return 'downloaded';
  }
  if (kind === 'vector-svg') {
    triggerBlobDownload(createVectorGridSvgBlob(), fileName);
    return 'downloaded';
  }
  if (kind === 'motion-webm') {
    const webm = await createMotionLoopWebmBlob(previewUrl);
    if (webm && webm.size > 0) {
      triggerBlobDownload(webm, fileName);
      return 'downloaded';
    }
    if (previewUrl) {
      const response = await fetch(previewUrl);
      const blob = await response.blob();
      triggerBlobDownload(blob, fileName.replace(/\.webm$/i, '.jpg'));
      return 'fallback';
    }
  }
  return 'fallback';
}

export async function downloadAsset(asset: MediaAsset): Promise<{ status: 'downloaded' | 'fallback'; message?: string }> {
  if (asset.googleDocId) {
    const links = getGoogleDocLinks(asset.googleDocId);
    const anchor = document.createElement('a');
    anchor.href = links.pdfUrl;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    return {
      status: 'downloaded',
      message: 'Started Google Docs PDF export download.',
    };
  }

  if (asset.generatedKind) {
    const result = await runGeneratedDownload(asset.generatedKind, asset.fileName, asset.previewUrl);
    return {
      status: result,
      message: result === 'fallback' ? 'Downloaded high-resolution still frame.' : undefined,
    };
  }

  const targetUrl = asset.downloadUrl || asset.previewUrl;
  if (!targetUrl || !isSafeMediaUrl(targetUrl)) {
    throw new Error('This file link is invalid or unavailable.');
  }

  try {
    const response = await fetch(targetUrl);
    if (!response.ok) throw new Error('Fetch failed');
    const blob = await response.blob();
    triggerBlobDownload(blob, asset.fileName);
    return { status: 'downloaded' };
  } catch {
    // Graceful direct link fallback for cross-origin URLs without CORS headers
    const anchor = document.createElement('a');
    anchor.href = targetUrl;
    anchor.download = asset.fileName;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    return { status: 'fallback', message: 'Opened direct file download link.' };
  }
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

import * as pdfjsLib from 'pdfjs-dist';
import { BookProject, PageContent } from '../types/flipbook';

// Set up PDF.js worker using cloudflare cdn matching version
const PDFJS_VERSION = pdfjsLib.version || '4.10.38';
if (typeof window !== 'undefined') {
  pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${PDFJS_VERSION}/pdf.worker.min.mjs`;
}

export interface PdfCompressionStats {
  originalBytes: number;
  compressedBytes: number;
  savedPercent: number;
  codec: string;
}

export interface PdfConversionOptions {
  scale?: number; // 1.4 for standard, 1.8 for HD crisp, 2.3 for Retina 2K
  maxPages?: number;
  startPage?: number;
  endPage?: number;
  makeFirstPageCover?: boolean;
  makeLastPageBackCover?: boolean;
  title?: string;
  themeId?: any;
  onProgress?: (progress: {
    current: number;
    total: number;
    percent: number;
    statusText: string;
    compressionStats?: PdfCompressionStats;
  }) => void;
}

export interface PdfMetadata {
  numPages: number;
  title?: string;
  author?: string;
  creator?: string;
  pageSize: { width: number; height: number };
  aspectRatio: number;
  orientation: 'portrait' | 'landscape' | 'square';
  proportionalWidth: number;
  proportionalHeight: number;
}

type PageContentProfile = 'monochrome-text' | 'color-text' | 'photo';

interface PageAnalysis {
  profile: PageContentProfile;
  isGrayscale: boolean;
}

interface QualityMetrics {
  globalPsnr: number;
  minTilePsnr: number;
}

interface CompressedPageResult {
  dataUrl: string;
  originalBytes: number;
  compressedBytes: number;
  codec: 'WebP' | 'JPEG';
}

let cachedWebpSupport: boolean | null = null;

function supportsWebpEncoding(): boolean {
  if (cachedWebpSupport !== null) return cachedWebpSupport;
  if (typeof document === 'undefined') {
    cachedWebpSupport = false;
    return false;
  }
  try {
    const testCanvas = document.createElement('canvas');
    testCanvas.width = 2;
    testCanvas.height = 2;
    const encoded = testCanvas.toDataURL('image/webp', 0.8);
    testCanvas.width = 0;
    testCanvas.height = 0;
    cachedWebpSupport = encoded.startsWith('data:image/webp');
  } catch {
    cachedWebpSupport = false;
  }
  return cachedWebpSupport;
}

function estimateDataUrlBytes(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx === -1) return 0;
  const base64Len = dataUrl.length - commaIdx - 1;
  let padding = 0;
  if (dataUrl.endsWith('==')) padding = 2;
  else if (dataUrl.endsWith('=')) padding = 1;
  return Math.max(0, Math.floor((base64Len * 3) / 4) - padding);
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(kb >= 100 ? 0 : 1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

function releaseCanvas(canvas: HTMLCanvasElement | null): void {
  if (!canvas) return;
  canvas.width = 0;
  canvas.height = 0;
}

function yieldToFrame(): Promise<void> {
  return new Promise((resolve) => {
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(() => resolve());
    } else {
      setTimeout(resolve, 0);
    }
  });
}

function getMaxLongEdgeForScale(scale: number): number {
  if (scale >= 2.25) return 1750;
  if (scale >= 1.85) return 1560;
  return 1380;
}

function createWorkingCanvas(source: HTMLCanvasElement, scale: number): { canvas: HTMLCanvasElement; owned: boolean } {
  const maxLongEdge = getMaxLongEdgeForScale(scale);
  const longest = Math.max(source.width, source.height);
  if (longest <= maxLongEdge) {
    return { canvas: source, owned: false };
  }

  const ratio = maxLongEdge / longest;
  const targetWidth = Math.max(1, Math.round(source.width * ratio));
  const targetHeight = Math.max(1, Math.round(source.height * ratio));

  const resized = document.createElement('canvas');
  resized.width = targetWidth;
  resized.height = targetHeight;
  const ctx = resized.getContext('2d', { alpha: false });
  if (!ctx) {
    releaseCanvas(resized);
    return { canvas: source, owned: false };
  }

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, targetWidth, targetHeight);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, 0, 0, targetWidth, targetHeight);

  return { canvas: resized, owned: true };
}

function analyzePageProfile(canvas: HTMLCanvasElement): PageAnalysis {
  const sampleWidth = Math.min(96, canvas.width);
  const sampleHeight = Math.max(1, Math.round((canvas.height / Math.max(1, canvas.width)) * sampleWidth));

  const sampleCanvas = document.createElement('canvas');
  sampleCanvas.width = sampleWidth;
  sampleCanvas.height = sampleHeight;
  const sCtx = sampleCanvas.getContext('2d', { alpha: false, willReadFrequently: true });
  if (!sCtx) {
    releaseCanvas(sampleCanvas);
    return { profile: 'photo', isGrayscale: false };
  }

  sCtx.fillStyle = '#ffffff';
  sCtx.fillRect(0, 0, sampleWidth, sampleHeight);
  sCtx.drawImage(canvas, 0, 0, sampleWidth, sampleHeight);

  const pixels = sCtx.getImageData(0, 0, sampleWidth, sampleHeight).data;
  releaseCanvas(sampleCanvas);

  const totalPixels = sampleWidth * sampleHeight;
  let chromaPixels = 0;
  let flatPairs = 0;
  let strongEdges = 0;
  let pairCount = 0;

  for (let y = 0; y < sampleHeight; y++) {
    for (let x = 0; x < sampleWidth; x++) {
      const idx = (y * sampleWidth + x) * 4;
      const r = pixels[idx];
      const g = pixels[idx + 1];
      const b = pixels[idx + 2];

      const maxCh = Math.max(r, g, b);
      const minCh = Math.min(r, g, b);
      if (maxCh - minCh > 12) {
        chromaPixels++;
      }

      if (x + 1 < sampleWidth) {
        const rightIdx = idx + 4;
        const lumA = 0.299 * r + 0.587 * g + 0.114 * b;
        const lumB = 0.299 * pixels[rightIdx] + 0.587 * pixels[rightIdx + 1] + 0.114 * pixels[rightIdx + 2];
        const diff = Math.abs(lumA - lumB);
        if (diff < 6) flatPairs++;
        if (diff > 34) strongEdges++;
        pairCount++;
      }
    }
  }

  const isGrayscale = totalPixels > 0 && chromaPixels / totalPixels < 0.015;
  const flatRatio = pairCount > 0 ? flatPairs / pairCount : 0;
  const edgeDensity = pairCount > 0 ? strongEdges / pairCount : 0;

  if (isGrayscale && (flatRatio >= 0.48 || edgeDensity >= 0.08)) {
    return { profile: 'monochrome-text', isGrayscale: true };
  }
  if (flatRatio >= 0.48 || edgeDensity >= 0.09) {
    return { profile: 'color-text', isGrayscale };
  }
  return { profile: 'photo', isGrayscale };
}

function buildGrayscaleCanvas(source: HTMLCanvasElement): HTMLCanvasElement | null {
  const grayCanvas = document.createElement('canvas');
  grayCanvas.width = source.width;
  grayCanvas.height = source.height;
  const ctx = grayCanvas.getContext('2d', { alpha: false, willReadFrequently: true });
  if (!ctx) {
    releaseCanvas(grayCanvas);
    return null;
  }

  ctx.drawImage(source, 0, 0);
  const imgData = ctx.getImageData(0, 0, grayCanvas.width, grayCanvas.height);
  const data = imgData.data;

  // Neutral (L, L, L) cleanup strips subtle anti-alias color fringe for much smaller WebP/JPEG size
  for (let i = 0; i < data.length; i += 4) {
    const lum = Math.round(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]);
    data[i] = lum;
    data[i + 1] = lum;
    data[i + 2] = lum;
  }

  ctx.putImageData(imgData, 0, 0);
  return grayCanvas;
}

function decodeImage(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to decode compressed image'));
    img.src = dataUrl;
  });
}

function createComparisonPixels(
  source: HTMLCanvasElement | HTMLImageElement,
  compWidth: number,
  compHeight: number
): Uint8ClampedArray | null {
  const c = document.createElement('canvas');
  c.width = compWidth;
  c.height = compHeight;
  const ctx = c.getContext('2d', { alpha: false, willReadFrequently: true });
  if (!ctx) {
    releaseCanvas(c);
    return null;
  }
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, compWidth, compHeight);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, 0, 0, compWidth, compHeight);
  const data = ctx.getImageData(0, 0, compWidth, compHeight).data;
  releaseCanvas(c);
  return data;
}

async function measurePerceptualPsnr(
  refPixels: Uint8ClampedArray,
  compWidth: number,
  compHeight: number,
  candidateDataUrl: string
): Promise<QualityMetrics | null> {
  try {
    const img = await decodeImage(candidateDataUrl);
    const candPixels = createComparisonPixels(img, compWidth, compHeight);
    if (!candPixels) return null;

    const totalPixels = compWidth * compHeight;
    let totalWeightedSqErr = 0;

    // 4x4 grid tracking catches localized blur in dense text regions
    const grid = 4;
    const tileErr = new Float64Array(grid * grid);
    const tileCount = new Uint32Array(grid * grid);

    for (let y = 0; y < compHeight; y++) {
      const gy = Math.min(grid - 1, Math.floor((y * grid) / compHeight));
      for (let x = 0; x < compWidth; x++) {
        const gx = Math.min(grid - 1, Math.floor((x * grid) / compWidth));
        const tileIdx = gy * grid + gx;
        const idx = (y * compWidth + x) * 4;

        const r1 = refPixels[idx];
        const g1 = refPixels[idx + 1];
        const b1 = refPixels[idx + 2];

        const r2 = candPixels[idx];
        const g2 = candPixels[idx + 1];
        const b2 = candPixels[idx + 2];

        const y1 = 0.299 * r1 + 0.587 * g1 + 0.114 * b1;
        const y2 = 0.299 * r2 + 0.587 * g2 + 0.114 * b2;
        const dY = y1 - y2;

        const dR = r1 - r2;
        const dG = g1 - g2;
        const dB = b1 - b2;
        const chromaSq = (dR * dR + dG * dG + dB * dB) / 3;

        // Heavily weight luminance error to protect crisp edges & text legibility
        const err = 0.8 * (dY * dY) + 0.2 * chromaSq;

        totalWeightedSqErr += err;
        tileErr[tileIdx] += err;
        tileCount[tileIdx]++;
      }
    }

    const mseToPsnr = (mse: number): number => {
      if (mse <= 0.0001) return 99;
      return 10 * Math.log10((255 * 255) / mse);
    };

    const globalPsnr = mseToPsnr(totalWeightedSqErr / Math.max(1, totalPixels));
    let minTilePsnr = 99;
    for (let i = 0; i < grid * grid; i++) {
      if (tileCount[i] === 0) continue;
      const tPsnr = mseToPsnr(tileErr[i] / tileCount[i]);
      if (tPsnr < minTilePsnr) minTilePsnr = tPsnr;
    }

    return { globalPsnr, minTilePsnr };
  } catch {
    return null;
  }
}

async function compressPageCanvasVisuallyLossless(
  rawCanvas: HTMLCanvasElement,
  scale: number
): Promise<CompressedPageResult> {
  // Baseline byte count matches previous unoptimized jpeg@0.92 export
  const baselineDataUrl = rawCanvas.toDataURL('image/jpeg', 0.92);
  const originalBytes = estimateDataUrlBytes(baselineDataUrl);

  const { canvas: sizedCanvas, owned: ownsSized } = createWorkingCanvas(rawCanvas, scale);
  const analysis = analyzePageProfile(sizedCanvas);

  let workingCanvas = sizedCanvas;
  let grayCanvas: HTMLCanvasElement | null = null;
  if (analysis.isGrayscale) {
    grayCanvas = buildGrayscaleCanvas(sizedCanvas);
    if (grayCanvas) {
      workingCanvas = grayCanvas;
    }
  }

  const compWidth = Math.min(360, workingCanvas.width);
  const compHeight = Math.max(1, Math.round((workingCanvas.height / Math.max(1, workingCanvas.width)) * compWidth));
  const refPixels = createComparisonPixels(workingCanvas, compWidth, compHeight);

  const isTextLike = analysis.profile === 'monochrome-text' || analysis.profile === 'color-text';
  const minGlobalPsnr = isTextLike ? 39.0 : 37.5;
  const minTilePsnr = isTextLike ? 35.0 : 33.5;

  const passesQualityGuard = (metrics: QualityMetrics | null): boolean => {
    if (!metrics) return false;
    return metrics.globalPsnr >= minGlobalPsnr && metrics.minTilePsnr >= minTilePsnr;
  };

  const webpSupported = supportsWebpEncoding();
  let bestUrl = baselineDataUrl;
  let bestBytes = originalBytes;
  let bestCodec: 'WebP' | 'JPEG' = 'JPEG';

  const qualitySteps = webpSupported
    ? analysis.profile === 'monochrome-text'
      ? [0.76, 0.68, 0.60, 0.52, 0.44]
      : analysis.profile === 'color-text'
        ? [0.80, 0.72, 0.64, 0.56, 0.48]
        : [0.82, 0.76, 0.70, 0.64, 0.58]
    : analysis.profile === 'monochrome-text'
      ? [0.80, 0.72, 0.64, 0.56]
      : analysis.profile === 'color-text'
        ? [0.82, 0.75, 0.68, 0.62]
        : [0.84, 0.78, 0.72, 0.66];

  const primaryMime = webpSupported ? 'image/webp' : 'image/jpeg';
  const primaryCodec: 'WebP' | 'JPEG' = webpSupported ? 'WebP' : 'JPEG';

  let foundPassing = false;

  if (refPixels) {
    for (const q of qualitySteps) {
      await yieldToFrame();
      const candidateUrl = workingCanvas.toDataURL(primaryMime, q);
      if (webpSupported && !candidateUrl.startsWith('data:image/webp')) {
        break;
      }
      const candidateBytes = estimateDataUrlBytes(candidateUrl);
      if (candidateBytes >= originalBytes && foundPassing) {
        continue;
      }

      const metrics = await measurePerceptualPsnr(refPixels, compWidth, compHeight, candidateUrl);
      if (passesQualityGuard(metrics)) {
        if (!foundPassing || candidateBytes < bestBytes) {
          bestUrl = candidateUrl;
          bestBytes = candidateBytes;
          bestCodec = primaryCodec;
          foundPassing = true;
        }
      } else {
        // Stop lowering quality immediately once visual sharpness dips below threshold
        break;
      }
    }

    // If even the starting step was slightly strict, try one safer high-quality step
    if (!foundPassing) {
      const safeQuality = webpSupported ? 0.86 : 0.88;
      const safeUrl = workingCanvas.toDataURL(primaryMime, safeQuality);
      if (!webpSupported || safeUrl.startsWith('data:image/webp')) {
        const safeBytes = estimateDataUrlBytes(safeUrl);
        if (safeBytes < bestBytes) {
          bestUrl = safeUrl;
          bestBytes = safeBytes;
          bestCodec = primaryCodec;
          foundPassing = true;
        }
      }
    }

    // Cross-codec check: occasionally JPEG@0.80 beats WebP on noisy scans while staying equally sharp
    if (webpSupported) {
      const jpegFallbackUrl = workingCanvas.toDataURL('image/jpeg', 0.80);
      const jpegBytes = estimateDataUrlBytes(jpegFallbackUrl);
      if (jpegBytes < bestBytes * 0.94) {
        const metrics = await measurePerceptualPsnr(refPixels, compWidth, compHeight, jpegFallbackUrl);
        if (passesQualityGuard(metrics)) {
          bestUrl = jpegFallbackUrl;
          bestBytes = jpegBytes;
          bestCodec = 'JPEG';
        }
      }
    }
  } else {
    // Fallback if comparison canvas creation fails
    const fallbackUrl = workingCanvas.toDataURL(primaryMime, webpSupported ? 0.78 : 0.82);
    const fallbackBytes = estimateDataUrlBytes(fallbackUrl);
    if (fallbackBytes < bestBytes) {
      bestUrl = fallbackUrl;
      bestBytes = fallbackBytes;
      bestCodec = primaryCodec;
    }
  }

  // Never allow compressed output to exceed original baseline size
  if (bestBytes > originalBytes) {
    bestUrl = baselineDataUrl;
    bestBytes = originalBytes;
    bestCodec = 'JPEG';
  }

  releaseCanvas(grayCanvas);
  if (ownsSized) {
    releaseCanvas(sizedCanvas);
  }

  return {
    dataUrl: bestUrl,
    originalBytes,
    compressedBytes: bestBytes,
    codec: bestCodec,
  };
}

function buildCompressionStats(
  originalBytes: number,
  compressedBytes: number,
  usedWebp: boolean,
  usedJpeg: boolean
): PdfCompressionStats {
  const savedPercent =
    originalBytes > 0 ? Math.max(0, Math.round(((originalBytes - compressedBytes) / originalBytes) * 100)) : 0;
  const codec = usedWebp && usedJpeg ? 'WebP/JPEG' : usedWebp ? 'WebP' : 'JPEG';
  return {
    originalBytes,
    compressedBytes,
    savedPercent,
    codec,
  };
}

/**
 * Quick analysis to read page count and metadata from a PDF file
 */
export async function inspectPdfFile(file: File): Promise<PdfMetadata> {
  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({
    data: new Uint8Array(arrayBuffer),
    cMapUrl: 'https://cdn.jsdelivr.net/npm/pdfjs-dist@' + PDFJS_VERSION + '/cmaps/',
    cMapPacked: true,
  });

  const pdfDoc = await loadingTask.promise;
  let title = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]/g, ' ');
  let author = 'Author';

  try {
    const meta = await pdfDoc.getMetadata();
    const info = meta?.info as any;
    if (info?.Title && typeof info.Title === 'string' && info.Title.trim().length > 0) {
      title = info.Title.trim();
    }
    if (info?.Author && typeof info.Author === 'string' && info.Author.trim().length > 0) {
      author = info.Author.trim();
    }
  } catch {
    // ignore metadata error
  }

  // Get first page dimension
  const firstPage = await pdfDoc.getPage(1);
  const viewport = firstPage.getViewport({ scale: 1.0 });

  const rawWidth = Math.round(viewport.width);
  const rawHeight = Math.round(viewport.height);
  const aspectRatio = rawWidth / rawHeight;

  let orientation: 'portrait' | 'landscape' | 'square' = 'portrait';
  let propWidth = 480;
  let propHeight = 679;

  if (aspectRatio > 1.05) {
    orientation = 'landscape';
    propWidth = 680;
    propHeight = Math.round(propWidth / aspectRatio);
  } else if (aspectRatio < 0.95) {
    orientation = 'portrait';
    propHeight = 679;
    propWidth = Math.round(propHeight * aspectRatio);
  } else {
    orientation = 'square';
    propWidth = 560;
    propHeight = 560;
  }

  return {
    numPages: pdfDoc.numPages,
    title,
    author,
    pageSize: {
      width: rawWidth,
      height: rawHeight,
    },
    aspectRatio,
    orientation,
    proportionalWidth: propWidth,
    proportionalHeight: propHeight,
  };
}

/**
 * Converts a PDF file into a fully structured 3D BookProject with visually-lossless adaptive compression
 */
export async function convertPdfToFlipbook(
  file: File,
  options: PdfConversionOptions = {}
): Promise<{ project: BookProject; thumbnails: string[]; compressionStats: PdfCompressionStats }> {
  const {
    scale = 1.75,
    startPage = 1,
    endPage,
    makeFirstPageCover = true,
    makeLastPageBackCover = true,
    title: customTitle,
    themeId = 'emerald-gold',
    onProgress,
  } = options;

  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({
    data: new Uint8Array(arrayBuffer),
    cMapUrl: 'https://cdn.jsdelivr.net/npm/pdfjs-dist@' + PDFJS_VERSION + '/cmaps/',
    cMapPacked: true,
  });

  const pdfDoc = await loadingTask.promise;
  const totalDocPages = pdfDoc.numPages;

  const actualStart = Math.max(1, startPage);
  const actualEnd = Math.min(totalDocPages, endPage || totalDocPages);
  const pagesToConvert = actualEnd - actualStart + 1;

  let bookTitle = customTitle || file.name.replace(/\.[^/.]+$/, '').replace(/[_-]/g, ' ');
  let bookAuthor = 'Author';

  try {
    const meta = await pdfDoc.getMetadata();
    const info = meta?.info as any;
    if (!customTitle && info?.Title && typeof info.Title === 'string' && info.Title.trim().length > 0) {
      bookTitle = info.Title.trim();
    }
    if (info?.Author && typeof info.Author === 'string' && info.Author.trim().length > 0) {
      bookAuthor = info.Author.trim();
    }
  } catch {
    // ignore
  }

  const generatedPages: PageContent[] = [];
  const thumbnails: string[] = [];

  // Get dimensions & aspect ratio from first page
  const samplePage = await pdfDoc.getPage(actualStart);
  const sampleViewport = samplePage.getViewport({ scale: 1.0 });
  const rawPageWidth = sampleViewport.width;
  const rawPageHeight = sampleViewport.height;
  const docAspectRatio = rawPageWidth / rawPageHeight;

  let docOrientation: 'portrait' | 'landscape' | 'square' = 'portrait';
  let basePageWidth = 480;
  let basePageHeight = 679;

  if (docAspectRatio > 1.05) {
    docOrientation = 'landscape';
    basePageWidth = 680;
    basePageHeight = Math.round(basePageWidth / docAspectRatio);
  } else if (docAspectRatio < 0.95) {
    docOrientation = 'portrait';
    basePageHeight = 679;
    basePageWidth = Math.round(basePageHeight * docAspectRatio);
  } else {
    docOrientation = 'square';
    basePageWidth = 560;
    basePageHeight = 560;
  }

  let totalOriginalBytes = 0;
  let totalCompressedBytes = 0;
  let usedWebp = false;
  let usedJpeg = false;

  for (let pageNum = actualStart; pageNum <= actualEnd; pageNum++) {
    const currentProgressIdx = pageNum - actualStart + 1;
    const progressPercent = Math.round((currentProgressIdx / pagesToConvert) * 100);
    const runningStats =
      totalOriginalBytes > 0
        ? buildCompressionStats(totalOriginalBytes, totalCompressedBytes, usedWebp, usedJpeg)
        : undefined;

    onProgress?.({
      current: currentProgressIdx,
      total: pagesToConvert,
      percent: progressPercent,
      statusText: `Rendering & optimizing page ${pageNum} of ${totalDocPages} (${progressPercent}%)...`,
      compressionStats: runningStats,
    });
    await yieldToFrame();

    const page = await pdfDoc.getPage(pageNum);
    const viewport = page.getViewport({ scale });

    // Render page to off-screen canvas
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(viewport.width));
    canvas.height = Math.max(1, Math.round(viewport.height));
    const ctx = canvas.getContext('2d', { alpha: false });

    if (!ctx) {
      releaseCanvas(canvas);
      throw new Error('Failed to create canvas rendering context');
    }

    // Fill white background first
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const renderContext: any = {
      canvasContext: ctx,
      viewport,
    };

    await page.render(renderContext).promise;

    // Smart visually-lossless adaptive compression (WebP/JPEG + PSNR guard)
    const compressed = await compressPageCanvasVisuallyLossless(canvas, scale);
    releaseCanvas(canvas);

    totalOriginalBytes += compressed.originalBytes;
    totalCompressedBytes += compressed.compressedBytes;
    if (compressed.codec === 'WebP') usedWebp = true;
    else usedJpeg = true;

    const imageDataUrl = compressed.dataUrl;
    thumbnails.push(imageDataUrl);

    onProgress?.({
      current: currentProgressIdx,
      total: pagesToConvert,
      percent: progressPercent,
      statusText: `Optimized page ${pageNum} of ${totalDocPages} (${progressPercent}%)...`,
      compressionStats: buildCompressionStats(totalOriginalBytes, totalCompressedBytes, usedWebp, usedJpeg),
    });

    const isFirst = pageNum === actualStart;
    const isLast = pageNum === actualEnd;

    if (isFirst && makeFirstPageCover) {
      generatedPages.push({
        id: `p-cov-front-${Date.now()}-${pageNum}`,
        template: 'cover-front',
        title: bookTitle,
        subtitle: 'Digital Publication',
        headerTag: 'PDF CONVERTED EDITION',
        footerNote: `${totalDocPages} PAGES`,
        imageUrl: imageDataUrl,
        isPdfPage: true,
        aspectRatio: docAspectRatio,
        orientation: docOrientation,
        blocks: [],
      });
    } else if (isLast && makeLastPageBackCover && pagesToConvert > 2) {
      generatedPages.push({
        id: `p-cov-back-${Date.now()}-${pageNum}`,
        template: 'cover-back',
        title: bookTitle,
        subtitle: 'Thank you for reading.',
        footerNote: '3D INTERACTIVE FLIPBOOK',
        isbn: `PDF-${Date.now().toString().slice(-6)}`,
        imageUrl: imageDataUrl,
        isPdfPage: true,
        aspectRatio: docAspectRatio,
        orientation: docOrientation,
        blocks: [],
      });
    } else {
      generatedPages.push({
        id: `p-pdf-${Date.now()}-${pageNum}`,
        template: 'pdf-page',
        title: `Page ${pageNum}`,
        imageUrl: imageDataUrl,
        imageCaption: `Page ${pageNum}`,
        isPdfPage: true,
        aspectRatio: docAspectRatio,
        orientation: docOrientation,
        blocks: [],
      });
    }
  }

  const compressionStats = buildCompressionStats(totalOriginalBytes, totalCompressedBytes, usedWebp, usedJpeg);

  const newProject: BookProject = {
    id: `book-${Date.now()}`,
    title: bookTitle.toUpperCase(),
    subtitle: `${pagesToConvert}-Page Digital Edition`,
    author: bookAuthor,
    edition: 'Digital 3D Edition',
    year: new Date().getFullYear().toString(),
    publisher: 'FlipApp 3D Engine',
    themeId,
    soundEnabled: true,
    pageTurnSpeed: 'normal',
    pages: generatedPages,
    aspectRatio: docAspectRatio,
    orientation: docOrientation,
    pageWidth: basePageWidth,
    pageHeight: basePageHeight,
  };

  return {
    project: newProject,
    thumbnails,
    compressionStats,
  };
}

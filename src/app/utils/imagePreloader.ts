/**
 * Preload critical images to improve perceived performance
 */

interface PreloadOptions {
  as?: 'image';
  type?: string;
  fetchPriority?: 'high' | 'low' | 'auto';
}

/**
 * Preload a single image by creating a link element with rel="preload"
 */
export function preloadImage(src: string, options: PreloadOptions = {}): void {
  if (typeof document === 'undefined') return;

  // Check if already preloaded
  const existing = document.querySelector(`link[rel="preload"][href="${src}"]`);
  if (existing) return;

  const link = document.createElement('link');
  link.rel = 'preload';
  link.as = options.as || 'image';
  link.href = src;

  if (options.fetchPriority) {
    link.setAttribute('fetchpriority', options.fetchPriority);
  }

  if (options.type) {
    link.type = options.type;
  }

  document.head.appendChild(link);
}

/**
 * Preload multiple images
 */
export function preloadImages(sources: string[], options: PreloadOptions = {}): void {
  sources.forEach((src) => preloadImage(src, options));
}

/**
 * Prefetch images for future navigation (lower priority)
 */
export function prefetchImage(src: string): void {
  if (typeof document === 'undefined') return;

  const link = document.createElement('link');
  link.rel = 'prefetch';
  link.as = 'image';
  link.href = src;

  document.head.appendChild(link);
}

/**
 * Convert image URL to use optimal format and compression
 * Works with Unsplash and other CDN URLs
 */
export function optimizeImageUrl(
  url: string,
  options: {
    width?: number;
    height?: number;
    quality?: number;
    format?: 'webp' | 'jpg' | 'png';
  } = {}
): string {
  const { width, height, quality = 80, format } = options;

  // Handle Unsplash URLs
  if (url.includes('unsplash.com')) {
    const urlObj = new URL(url);
    if (width) urlObj.searchParams.set('w', String(width));
    if (height) urlObj.searchParams.set('h', String(height));
    if (quality) urlObj.searchParams.set('q', String(quality));
    if (format) urlObj.searchParams.set('fm', format);
    urlObj.searchParams.set('auto', 'format'); // Auto format selection
    return urlObj.toString();
  }

  return url;
}

/**
 * Generate responsive srcset for an image
 */
export function generateSrcSet(
  baseUrl: string,
  widths: number[] = [640, 768, 1024, 1280, 1920]
): string {
  return widths
    .map((width) => {
      const optimizedUrl = optimizeImageUrl(baseUrl, { width, quality: 80 });
      return `${optimizedUrl} ${width}w`;
    })
    .join(', ');
}

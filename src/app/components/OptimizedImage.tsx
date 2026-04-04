import React, { useState, useEffect } from 'react';
import { optimizeImageUrl, generateSrcSet } from '../utils/imagePreloader';

interface OptimizedImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  src: string;
  alt: string;
  priority?: boolean; // Preload critical images
  blurDataURL?: string; // Optional blur placeholder
  quality?: number; // Image quality (1-100)
  responsive?: boolean; // Generate responsive srcset
}

const ERROR_IMG_SRC =
  'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iODgiIGhlaWdodD0iODgiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyIgc3Ryb2tlPSIjMDAwIiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBvcGFjaXR5PSIuMyIgZmlsbD0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIzLjciPjxyZWN0IHg9IjE2IiB5PSIxNiIgd2lkdGg9IjU2IiBoZWlnaHQ9IjU2IiByeD0iNiIvPjxwYXRoIGQ9Im0xNiA1OCAxNi0xOCAzMiAzMiIvPjxjaXJjbGUgY3g9IjUzIiBjeT0iMzUiIHI9IjciLz48L3N2Zz4KCg==';

// Generate a tiny blur placeholder (10x10 transparent gray square)
const DEFAULT_BLUR_DATA_URL =
  'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTAiIGhlaWdodD0iMTAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGRlZnM+PGxpbmVhckdyYWRpZW50IGlkPSJnIiB4MT0iMCUiIHkxPSIwJSIgeDI9IjEwMCUiIHkyPSIxMDAlIj48c3RvcCBvZmZzZXQ9IjAlIiBzdHlsZT0ic3RvcC1jb2xvcjojMWUzYThhO3N0b3Atb3BhY2l0eTowLjYiLz48c3RvcCBvZmZzZXQ9IjEwMCUiIHN0eWxlPSJzdG9wLWNvbG9yOiMxZTNhOGE7c3RvcC1vcGFjaXR5OjAuMyIvPjwvbGluZWFyR3JhZGllbnQ+PC9kZWZzPjxyZWN0IHdpZHRoPSIxMCIgaGVpZ2h0PSIxMCIgZmlsbD0idXJsKCNnKSIvPjwvc3ZnPg==';

/**
 * OptimizedImage component with:
 * - Blur-up loading effect
 * - Priority loading for above-the-fold images
 * - Lazy loading for below-the-fold images
 * - Responsive srcset for different screen sizes
 * - Automatic format optimization
 * - Error handling with fallback
 * - Loading state with spinner
 */
export function OptimizedImage({
  src,
  alt,
  priority = false,
  blurDataURL,
  quality = 85,
  responsive = true,
  className = '',
  style,
  ...rest
}: OptimizedImageProps) {
  const [isLoaded, setIsLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [currentSrc, setCurrentSrc] = useState(blurDataURL || DEFAULT_BLUR_DATA_URL);

  // Optimize the main image URL
  const optimizedSrc = optimizeImageUrl(src, { quality });

  // Generate responsive srcset
  const srcSet = responsive && src.includes('unsplash.com')
    ? generateSrcSet(src)
    : undefined;

  useEffect(() => {
    // Preload the image
    const img = new Image();

    // Add priority hint if needed
    if (priority && 'fetchPriority' in img) {
      (img as any).fetchPriority = 'high';
    }

    img.onload = () => {
      setCurrentSrc(optimizedSrc);
      setIsLoaded(true);
    };

    img.onerror = () => {
      setHasError(true);
      setIsLoaded(true);
    };

    img.src = optimizedSrc;
    if (srcSet) {
      img.srcset = srcSet;
    }

    return () => {
      img.onload = null;
      img.onerror = null;
    };
  }, [optimizedSrc, srcSet, priority]);

  if (hasError) {
    return (
      <div
        className={`inline-block bg-gray-100 text-center align-middle ${className}`}
        style={style}
      >
        <div className="flex items-center justify-center w-full h-full">
          <img src={ERROR_IMG_SRC} alt="Error loading image" {...rest} />
        </div>
      </div>
    );
  }

  return (
    <div className="relative inline-block w-full h-full">
      <img
        src={currentSrc}
        srcSet={isLoaded && srcSet ? srcSet : undefined}
        sizes={responsive ? "(max-width: 640px) 640px, (max-width: 1024px) 1024px, 1920px" : undefined}
        alt={alt}
        className={`${className} ${isLoaded ? 'opacity-100' : 'opacity-50'} transition-opacity duration-500`}
        style={{
          ...style,
          filter: isLoaded ? 'none' : 'blur(10px)',
        }}
        loading={priority ? 'eager' : 'lazy'}
        decoding={priority ? 'sync' : 'async'}
        {...rest}
      />
      {!isLoaded && (
        <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-[var(--color-primary)]/20 to-[var(--color-primary)]/10">
          <div className="w-12 h-12 border-4 border-[var(--color-accent)] border-t-transparent rounded-full animate-spin"></div>
        </div>
      )}
    </div>
  );
}

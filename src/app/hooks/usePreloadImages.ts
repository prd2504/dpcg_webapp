import { useEffect } from 'react';
import { preloadImage } from '../utils/imagePreloader';

/**
 * Preload critical images on component mount
 */
export function usePreloadImages(images: Array<{ src: string; priority?: 'high' | 'low' }>) {
  useEffect(() => {
    images.forEach(({ src, priority }) => {
      preloadImage(src, {
        fetchPriority: priority || 'high',
      });
    });
  }, [images]);
}

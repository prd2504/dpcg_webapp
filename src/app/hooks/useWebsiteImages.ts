import { useState, useEffect } from 'react';
import { ref, listAll, getDownloadURL } from 'firebase/storage';
import { storage } from '../../../utils/firebase/config';

interface UploadedImage {
  fileName: string;
  url: string;
  slot: string;
  uploadedAt: number;
}

// In-memory cache for image URLs (persists across component mounts)
const imageCache: Record<string, UploadedImage> = {};
let cacheTimestamp = 0;
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

/**
 * Hook to fetch all website images from Firebase Storage with caching
 * Images are stored in the 'website-images' folder with format: {slot}_{timestamp}.{ext}
 */
export function useWebsiteImages() {
  const [images, setImages] = useState<Record<string, UploadedImage>>(imageCache);
  const [loading, setLoading] = useState(Object.keys(imageCache).length === 0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    const fetchImages = async () => {
      // Check if cache is still valid
      const now = Date.now();
      if (Object.keys(imageCache).length > 0 && now - cacheTimestamp < CACHE_DURATION) {
        console.log('✅ Using cached website images');
        if (isMounted) {
          setImages(imageCache);
          setLoading(false);
        }
        return;
      }

      try {
        setLoading(true);
        setError(null);

        const storageRef = ref(storage, 'website-images');
        const result = await listAll(storageRef);

        const imageMap: Record<string, UploadedImage> = {};

        // Fetch download URLs for all images
        await Promise.all(
          result.items.map(async (itemRef) => {
            try {
              const url = await getDownloadURL(itemRef);
              const fileName = itemRef.name;

              // Extract slot from filename: {slot}_{timestamp}.{ext}
              const match = fileName.match(/^(.+?)_\d+\./);
              const slot = match ? match[1] : fileName.split('.')[0];

              // Extract timestamp (for sorting/latest image detection)
              const timestampMatch = fileName.match(/_(\d+)\./);
              const uploadedAt = timestampMatch ? parseInt(timestampMatch[1], 10) : 0;

              // Keep only the latest image for each slot
              if (!imageMap[slot] || uploadedAt > imageMap[slot].uploadedAt) {
                imageMap[slot] = {
                  fileName,
                  url,
                  slot,
                  uploadedAt,
                };
              }
            } catch (err) {
              console.warn(`Failed to fetch URL for ${itemRef.name}:`, err);
            }
          })
        );

        // Update cache
        Object.assign(imageCache, imageMap);
        cacheTimestamp = now;

        if (isMounted) {
          setImages(imageMap);
          setLoading(false);
          console.log('✅ Website images loaded and cached:', Object.keys(imageMap));
        }
      } catch (err: any) {
        console.error('❌ Error fetching website images:', err);
        if (isMounted) {
          setError(err.message || 'Failed to load images');
          setLoading(false);
        }
      }
    };

    fetchImages();

    return () => {
      isMounted = false;
    };
  }, []);

  /**
   * Get image URL by slot key, with optional fallback
   */
  const getImageUrl = (slot: string, fallback?: string): string => {
    return images[slot]?.url || fallback || '';
  };

  return {
    images,
    loading,
    error,
    getImageUrl,
  };
}
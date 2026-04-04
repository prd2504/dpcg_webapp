# Image Optimization System

This document explains the comprehensive image optimization system implemented for the DPCG website.

## Overview

The website now has a multi-layered image optimization strategy that significantly improves loading performance, especially for the hero image and other large images throughout the site.

## Key Features

### 1. **OptimizedImage Component** (`src/app/components/OptimizedImage.tsx`)

A high-performance image component that provides:

- **Blur-up loading effect**: Shows a blurred placeholder while the full image loads
- **Priority loading**: Critical above-the-fold images load with high priority
- **Lazy loading**: Below-the-fold images load only when needed
- **Responsive images**: Automatically generates `srcset` for different screen sizes
- **Automatic format optimization**: Uses WebP and optimal compression
- **Loading spinner**: Visual feedback while images load
- **Error handling**: Graceful fallback for failed image loads

Usage:
```tsx
<OptimizedImage
  src="image-url"
  alt="Description"
  priority={true}  // For hero/critical images
  responsive={true} // Generate responsive sizes
  quality={85}     // Image quality (1-100)
/>
```

### 2. **Image Preloading** (`src/app/utils/imagePreloader.ts`)

Utilities for preloading critical images:

- `preloadImage()`: Preload a single critical image
- `preloadImages()`: Preload multiple images
- `optimizeImageUrl()`: Optimize CDN URLs (Unsplash, etc.)
- `generateSrcSet()`: Create responsive image sets

### 3. **Preload Hook** (`src/app/hooks/usePreloadImages.ts`)

React hook to preload images on component mount:

```tsx
usePreloadImages([
  { src: heroImageUrl, priority: 'high' },
]);
```

### 4. **Firebase Storage Caching** (`src/app/hooks/useWebsiteImages.ts`)

Enhanced with in-memory caching:

- **5-minute cache**: Avoids re-fetching images on every mount
- **Instant subsequent loads**: Cached images load instantly
- **Automatic cache invalidation**: Refreshes after expiry

## Performance Improvements

### Before Optimization
- Large images downloaded at full size
- No progressive loading
- No caching between page navigations
- All images loaded at once
- No responsive sizing

### After Optimization
- ✅ **Blur-up effect**: Visual content immediately
- ✅ **Priority loading**: Hero image loads first with high priority
- ✅ **Lazy loading**: Off-screen images load on demand
- ✅ **Responsive sizes**: Right size for each device (640w, 768w, 1024w, 1280w, 1920w)
- ✅ **Format optimization**: WebP + optimal compression (q=80-85)
- ✅ **Caching**: Firebase Storage URLs cached for 5 minutes
- ✅ **Preloading**: Critical images preloaded via link[rel=preload]

## Best Practices

### For Hero/Above-the-Fold Images
```tsx
<OptimizedImage
  src={heroImage}
  alt="Hero"
  priority={true}
  responsive={true}
  quality={85}
/>
```

### For Below-the-Fold Images
```tsx
<OptimizedImage
  src={image}
  alt="Description"
  priority={false}  // or omit
  responsive={true}
/>
```

### For Small Icons/Logos
```tsx
<OptimizedImage
  src={logo}
  alt="Logo"
  priority={true}
  responsive={false}  // No need for responsive versions
/>
```

## Image URLs

### Unsplash Optimization
Images from Unsplash are automatically optimized with:
- `auto=format`: Automatic format selection (WebP, etc.)
- `q=80-85`: Optimal quality/size balance
- `w=640,768,1024,1280,1920`: Responsive sizes

### Firebase Storage Images
- Cached for 5 minutes to avoid redundant fetches
- Supports slot-based image management
- Automatic latest version detection

## Future Enhancements

Consider these additional optimizations:

1. **IndexedDB caching**: Persist image cache across sessions
2. **Service Worker**: Offline image support
3. **Image CDN**: Use Cloudflare Images or similar
4. **Native lazy loading**: Use browser's native lazy loading
5. **AVIF format**: Next-gen image format support
6. **Critical CSS**: Inline critical CSS for immediate render

## Monitoring

Monitor these metrics in production:

- **Largest Contentful Paint (LCP)**: Should be < 2.5s
- **First Input Delay (FID)**: Should be < 100ms
- **Cumulative Layout Shift (CLS)**: Should be < 0.1
- **Image load time**: Hero image should load < 1s

## Troubleshooting

### Images not loading
- Check browser console for errors
- Verify Firebase Storage permissions
- Check image URL validity

### Slow loading
- Verify `priority={true}` on hero images
- Check network throttling in DevTools
- Ensure CDN is being used

### Layout shift
- Always specify image dimensions
- Use blur placeholder
- Reserve space with aspect-ratio CSS

import React, { useState, useEffect, useRef } from 'react';
import { Card } from '../Card';
import { Button } from '../Button';
import { storage } from '../../../../utils/firebase/config';
import { ref, uploadBytes, getDownloadURL, listAll, deleteObject } from 'firebase/storage';
import {
  Image as ImageIcon,
  Upload,
  Trash2,
  Eye,
  RefreshCw,
  Save,
  X,
  Link as LinkIcon,
  AlertCircle,
  CheckCircle,
  Maximize2,
  Camera,
  FolderOpen,
} from 'lucide-react';

interface ImageSlot {
  key: string;
  label: string;
  category: string;
  dimensions: string; // recommended dimensions
  aspectRatio?: string;
}

interface UploadedImage {
  key: string;
  url: string;
  fileName: string;
  uploadedAt: string;
}

// All image slots in the website with recommended dimensions
const IMAGE_SLOTS: ImageSlot[] = [
  // Homepage
  { key: 'home_hero', label: 'Homepage - Hero Background', category: 'Homepage', dimensions: '1920x800', aspectRatio: '2.4:1' },
  { key: 'home_about', label: 'Homepage - About Section', category: 'Homepage', dimensions: '800x600', aspectRatio: '4:3' },
  
  // Facility Cards (Homepage)
  { key: 'home_facilities_badminton', label: 'Badminton Court Card', category: 'Facility Cards', dimensions: '600x400', aspectRatio: '3:2' },
  { key: 'home_facilities_gym', label: 'Gymnasium Card', category: 'Facility Cards', dimensions: '600x400', aspectRatio: '3:2' },
  { key: 'home_facilities_banquet', label: 'Banquet Hall Card', category: 'Facility Cards', dimensions: '600x400', aspectRatio: '3:2' },
  { key: 'home_facilities_ground', label: 'Sports Ground Card', category: 'Facility Cards', dimensions: '600x400', aspectRatio: '3:2' },
  { key: 'home_facilities_swimming', label: 'Swimming Pool Card', category: 'Facility Cards', dimensions: '600x400', aspectRatio: '3:2' },
  
  // Facility Detail Pages
  { key: 'facility_badminton_main', label: 'Badminton Court - Detail Page', category: 'Facility Pages', dimensions: '1200x600', aspectRatio: '2:1' },
  { key: 'facility_gym_main', label: 'Gymnasium - Detail Page', category: 'Facility Pages', dimensions: '1200x600', aspectRatio: '2:1' },
  { key: 'facility_banquet_main', label: 'Banquet Hall - Detail Page', category: 'Facility Pages', dimensions: '1200x600', aspectRatio: '2:1' },
  { key: 'facility_ground_main', label: 'Sports Ground - Detail Page', category: 'Facility Pages', dimensions: '1200x600', aspectRatio: '2:1' },
  { key: 'facility_swimming_main', label: 'Swimming Pool - Detail Page', category: 'Facility Pages', dimensions: '1200x600', aspectRatio: '2:1' },
  
  // Facility Galleries (extra photos)
  { key: 'facility_badminton_2', label: 'Badminton - Gallery 2', category: 'Facility Galleries', dimensions: '800x600', aspectRatio: '4:3' },
  { key: 'facility_badminton_3', label: 'Badminton - Gallery 3', category: 'Facility Galleries', dimensions: '800x600', aspectRatio: '4:3' },
  { key: 'facility_gym_2', label: 'Gym - Gallery 2', category: 'Facility Galleries', dimensions: '800x600', aspectRatio: '4:3' },
  { key: 'facility_gym_3', label: 'Gym - Gallery 3', category: 'Facility Galleries', dimensions: '800x600', aspectRatio: '4:3' },
  { key: 'facility_banquet_2', label: 'Banquet - Gallery 2', category: 'Facility Galleries', dimensions: '800x600', aspectRatio: '4:3' },
  { key: 'facility_banquet_3', label: 'Banquet - Gallery 3', category: 'Facility Galleries', dimensions: '800x600', aspectRatio: '4:3' },
  
  // Branding
  { key: 'logo_main', label: 'DPCG Logo (Main)', category: 'Branding', dimensions: '400x400', aspectRatio: '1:1' },
  { key: 'logo_footer', label: 'DPCG Logo (Footer)', category: 'Branding', dimensions: '200x200', aspectRatio: '1:1' },
  { key: 'favicon', label: 'Favicon', category: 'Branding', dimensions: '64x64', aspectRatio: '1:1' },
  
  // Events & Announcements
  { key: 'event_1', label: 'Event Banner 1', category: 'Events', dimensions: '1200x400', aspectRatio: '3:1' },
  { key: 'event_2', label: 'Event Banner 2', category: 'Events', dimensions: '1200x400', aspectRatio: '3:1' },
  { key: 'event_3', label: 'Event Banner 3', category: 'Events', dimensions: '1200x400', aspectRatio: '3:1' },
  
  // Achievements/History
  { key: 'history_1', label: 'Club History Photo 1', category: 'About / History', dimensions: '800x600', aspectRatio: '4:3' },
  { key: 'history_2', label: 'Club History Photo 2', category: 'About / History', dimensions: '800x600', aspectRatio: '4:3' },
  { key: 'committee_group', label: 'Managing Committee Photo', category: 'About / History', dimensions: '1200x600', aspectRatio: '2:1' },
];

export function ImageManagement() {
  const [uploadedImages, setUploadedImages] = useState<Record<string, UploadedImage>>({});
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [previewImage, setPreviewImage] = useState<{ url: string; label: string } | null>(null);
  const [successMessage, setSuccessMessage] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [activeSlot, setActiveSlot] = useState<string | null>(null);

  const categories = ['all', ...Array.from(new Set(IMAGE_SLOTS.map(s => s.category)))];

  useEffect(() => {
    fetchAllImages();
  }, []);

  const fetchAllImages = async () => {
    setLoading(true);
    try {
      const imageMap: Record<string, UploadedImage> = {};
      
      // List all files in the 'website-images' folder
      const storageRef = ref(storage, 'website-images');
      try {
        const result = await listAll(storageRef);
        
        for (const item of result.items) {
          try {
            const url = await getDownloadURL(item);
            // Extract the key from filename (e.g., "home_hero_1234.jpg" -> "home_hero")
            const fileName = item.name;
            const key = fileName.replace(/\.[^/.]+$/, '').replace(/_\d+$/, '');
            
            imageMap[key] = {
              key,
              url,
              fileName,
              uploadedAt: new Date().toISOString(),
            };
          } catch (urlErr) {
            console.warn(`Could not get URL for ${item.name}:`, urlErr);
          }
        }
      } catch (listErr: any) {
        // Folder might not exist yet - that's fine
        if (!listErr.message?.includes('does not exist')) {
          console.warn('Could not list images:', listErr);
        }
      }
      
      setUploadedImages(imageMap);
    } catch (error) {
      console.error('Error fetching images:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleFileSelect = (slotKey: string) => {
    setActiveSlot(slotKey);
    fileInputRef.current?.click();
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeSlot) return;

    // Validate file type
    const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml', 'image/gif'];
    if (!validTypes.includes(file.type)) {
      alert('Please upload a valid image file (JPEG, PNG, WebP, SVG, or GIF)');
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      alert('File size must be less than 5MB. Please compress the image first.');
      return;
    }

    setUploading(activeSlot);
    setUploadProgress('Uploading...');

    try {
      // Get file extension
      const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
      const timestamp = Date.now();
      const storagePath = `website-images/${activeSlot}_${timestamp}.${ext}`;
      
      // Delete old image if exists
      if (uploadedImages[activeSlot]) {
        try {
          const oldRef = ref(storage, `website-images/${uploadedImages[activeSlot].fileName}`);
          await deleteObject(oldRef);
        } catch {
          // Old file might not exist, ignore
        }
      }

      // Upload to Firebase Storage
      const storageRefFile = ref(storage, storagePath);
      setUploadProgress('Uploading to Firebase Storage...');
      
      await uploadBytes(storageRefFile, file);
      
      setUploadProgress('Getting download URL...');
      const downloadURL = await getDownloadURL(storageRefFile);

      // Update local state
      setUploadedImages(prev => ({
        ...prev,
        [activeSlot]: {
          key: activeSlot,
          url: downloadURL,
          fileName: `${activeSlot}_${timestamp}.${ext}`,
          uploadedAt: new Date().toISOString(),
        },
      }));

      setSuccessMessage(`Image uploaded successfully for "${IMAGE_SLOTS.find(s => s.key === activeSlot)?.label}"!`);
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (error: any) {
      console.error('Upload error:', error);
      alert(`Upload failed: ${error.message}\n\nMake sure Firebase Storage rules allow uploads.`);
    } finally {
      setUploading(null);
      setUploadProgress('');
      setActiveSlot(null);
      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleDelete = async (slotKey: string) => {
    const image = uploadedImages[slotKey];
    if (!image) return;
    
    if (!confirm(`Delete the image for "${IMAGE_SLOTS.find(s => s.key === slotKey)?.label}"?`)) return;

    try {
      const storageRefFile = ref(storage, `website-images/${image.fileName}`);
      await deleteObject(storageRefFile);

      setUploadedImages(prev => {
        const updated = { ...prev };
        delete updated[slotKey];
        return updated;
      });

      setSuccessMessage('Image deleted successfully!');
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (error: any) {
      console.error('Delete error:', error);
      alert(`Delete failed: ${error.message}`);
    }
  };

  const filteredSlots = selectedCategory === 'all'
    ? IMAGE_SLOTS
    : IMAGE_SLOTS.filter(s => s.category === selectedCategory);

  const uploadedCount = Object.keys(uploadedImages).length;
  const totalSlots = IMAGE_SLOTS.length;

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <RefreshCw className="w-8 h-8 text-[var(--color-primary)] animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/svg+xml,image/gif"
        onChange={handleFileUpload}
        className="hidden"
      />

      {/* Header */}
      <Card className="p-6 bg-gradient-to-r from-blue-50 to-indigo-50 border-l-4 border-[var(--color-primary)]">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 bg-[var(--color-primary)] rounded-lg flex items-center justify-center text-white flex-shrink-0">
            <Camera className="w-6 h-6" />
          </div>
          <div className="flex-1">
            <h2 className="text-xl font-bold text-[var(--color-text-primary)] mb-2">
              Centralized Image Manager
            </h2>
            <p className="text-[var(--color-text-secondary)] mb-3">
              Upload images directly to Firebase Storage. Each slot shows recommended dimensions.
              Images are automatically served from Firebase CDN for fast loading.
            </p>
            <div className="flex items-center gap-4 text-sm">
              <span className="font-medium text-[var(--color-primary)]">
                {uploadedCount} / {totalSlots} images uploaded
              </span>
              <div className="flex-1 max-w-xs bg-gray-200 rounded-full h-2">
                <div
                  className="bg-[var(--color-primary)] h-2 rounded-full transition-all"
                  style={{ width: `${(uploadedCount / totalSlots) * 100}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* Success Message */}
      {successMessage && (
        <div className="p-3 bg-green-50 border border-green-200 rounded-lg flex items-center gap-2 text-green-800">
          <CheckCircle className="w-5 h-5" />
          <span className="text-sm font-medium">{successMessage}</span>
        </div>
      )}

      {/* Category Filter */}
      <Card className="p-4">
        <div className="flex items-center gap-2 flex-wrap">
          <FolderOpen className="w-5 h-5 text-gray-500" />
          {categories.map(cat => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-full text-sm font-medium transition-all ${
                selectedCategory === cat
                  ? 'bg-[var(--color-primary)] text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {cat === 'all' ? 'All' : cat}
              {cat !== 'all' && (
                <span className="ml-1.5 text-xs opacity-75">
                  ({IMAGE_SLOTS.filter(s => s.category === cat).length})
                </span>
              )}
            </button>
          ))}
        </div>
      </Card>

      {/* Storage Rules Info */}
      <Card className="p-4 bg-yellow-50 border border-yellow-200">
        <div className="flex items-start gap-2">
          <AlertCircle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
          <div className="text-sm text-yellow-800">
            <strong>Firebase Storage Rules Required:</strong> Make sure your Firebase Storage rules allow authenticated admin uploads.
            Go to Firebase Console &rarr; Storage &rarr; Rules and set:
            <code className="block bg-yellow-100 p-2 rounded mt-2 text-xs font-mono">
              {`rules_version = '2';\nservice firebase.storage {\n  match /b/{bucket}/o {\n    match /website-images/{allPaths=**} {\n      allow read;\n      allow write: if request.auth != null;\n    }\n  }\n}`}
            </code>
          </div>
        </div>
      </Card>

      {/* Image Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredSlots.map(slot => {
          const image = uploadedImages[slot.key];
          const isUploading = uploading === slot.key;

          return (
            <Card key={slot.key} className={`p-4 transition-all hover:shadow-lg ${isUploading ? 'ring-2 ring-blue-400' : ''}`}>
              {/* Image Preview Area */}
              <div className="relative w-full aspect-video bg-gray-100 rounded-lg overflow-hidden mb-3 group">
                {image ? (
                  <>
                    <img
                      src={image.url}
                      alt={slot.label}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        (e.target as HTMLImageElement).style.display = 'none';
                      }}
                    />
                    {/* Overlay actions */}
                    <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                      <button
                        onClick={() => setPreviewImage({ url: image.url, label: slot.label })}
                        className="p-2 bg-white rounded-full hover:bg-gray-100"
                        title="Full Preview"
                      >
                        <Maximize2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(slot.key)}
                        className="p-2 bg-white rounded-full hover:bg-red-50 text-red-600"
                        title="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-gray-400">
                    <ImageIcon className="w-10 h-10 mb-2" />
                    <span className="text-xs">No image</span>
                  </div>
                )}

                {/* Upload loading overlay */}
                {isUploading && (
                  <div className="absolute inset-0 bg-white/80 flex flex-col items-center justify-center">
                    <RefreshCw className="w-8 h-8 text-[var(--color-primary)] animate-spin mb-2" />
                    <span className="text-xs text-[var(--color-primary)] font-medium">{uploadProgress}</span>
                  </div>
                )}
              </div>

              {/* Info */}
              <div className="mb-3">
                <h4 className="font-medium text-sm text-[var(--color-text-primary)] mb-1">{slot.label}</h4>
                <div className="flex items-center gap-2 text-xs text-gray-500">
                  <span className="px-1.5 py-0.5 bg-gray-100 rounded">{slot.dimensions}px</span>
                  <span className="px-1.5 py-0.5 bg-gray-100 rounded">{slot.aspectRatio}</span>
                  {image && (
                    <span className="px-1.5 py-0.5 bg-green-100 text-green-700 rounded font-medium">Uploaded</span>
                  )}
                </div>
              </div>

              {/* Upload Button */}
              <Button
                onClick={() => handleFileSelect(slot.key)}
                disabled={isUploading}
                variant={image ? 'outline' : 'default'}
                size="sm"
                className="w-full"
              >
                <Upload className="w-4 h-4 mr-2" />
                {isUploading ? 'Uploading...' : image ? 'Replace Image' : 'Upload Image'}
              </Button>
            </Card>
          );
        })}
      </div>

      {/* Full-screen Image Preview Modal */}
      {previewImage && (
        <div
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
          onClick={() => setPreviewImage(null)}
        >
          <div className="relative max-w-5xl w-full max-h-[90vh]">
            <button
              onClick={() => setPreviewImage(null)}
              className="absolute -top-12 right-0 p-2 text-white hover:text-gray-300"
            >
              <X className="w-6 h-6" />
            </button>
            <p className="text-white text-sm mb-2 text-center">{previewImage.label}</p>
            <img
              src={previewImage.url}
              alt={previewImage.label}
              className="w-full h-auto max-h-[80vh] object-contain rounded-lg"
            />
          </div>
        </div>
      )}
    </div>
  );
}

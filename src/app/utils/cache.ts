/**
 * Local-First Data Cache using IndexedDB
 * This provides instant loading and offline support
 */

interface CacheEntry<T> {
  data: T;
  timestamp: number;
  expiresIn: number; // milliseconds
}

class LocalCache {
  private dbName = 'dpcg-cache';
  private dbVersion = 1;
  private db: IDBDatabase | null = null;

  async init(): Promise<void> {
    if (this.db) return;

    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.dbName, this.dbVersion);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        this.db = request.result;
        console.log('✅ IndexedDB cache initialized');
        resolve();
      };

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        
        // Create object stores for different data types
        if (!db.objectStoreNames.contains('members')) {
          db.createObjectStore('members', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('payments')) {
          db.createObjectStore('payments', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('bookings')) {
          db.createObjectStore('bookings', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('generic')) {
          db.createObjectStore('generic');
        }
      };
    });
  }

  async get<T>(store: string, key: string): Promise<T | null> {
    await this.init();
    if (!this.db) return null;

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(store, 'readonly');
      const objectStore = transaction.objectStore(store);
      const request = objectStore.get(key);

      request.onsuccess = () => {
        const entry = request.result as CacheEntry<T> | undefined;
        
        if (!entry) {
          resolve(null);
          return;
        }

        // Check if expired
        const now = Date.now();
        if (now - entry.timestamp > entry.expiresIn) {
          console.log('🗑️ Cache expired for:', key);
          this.delete(store, key); // Clean up expired entry
          resolve(null);
          return;
        }

        console.log('✅ Cache hit for:', key);
        resolve(entry.data);
      };

      request.onerror = () => {
        console.error('❌ Cache read error:', request.error);
        resolve(null); // Fail gracefully
      };
    });
  }

  async set<T>(store: string, key: string, data: T, expiresIn: number = 5 * 60 * 1000): Promise<void> {
    await this.init();
    if (!this.db) return;

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(store, 'readwrite');
      const objectStore = transaction.objectStore(store);
      
      const entry: CacheEntry<T> = {
        data,
        timestamp: Date.now(),
        expiresIn,
      };

      const request = objectStore.put({ ...entry, id: key });

      request.onsuccess = () => {
        console.log('💾 Cached:', key);
        resolve();
      };

      request.onerror = () => {
        console.error('❌ Cache write error:', request.error);
        resolve(); // Fail gracefully
      };
    });
  }

  async delete(store: string, key: string): Promise<void> {
    await this.init();
    if (!this.db) return;

    return new Promise((resolve) => {
      const transaction = this.db!.transaction(store, 'readwrite');
      const objectStore = transaction.objectStore(store);
      const request = objectStore.delete(key);

      request.onsuccess = () => resolve();
      request.onerror = () => resolve(); // Fail gracefully
    });
  }

  async getAll<T>(store: string): Promise<T[]> {
    await this.init();
    if (!this.db) return [];

    return new Promise((resolve) => {
      const transaction = this.db!.transaction(store, 'readonly');
      const objectStore = transaction.objectStore(store);
      const request = objectStore.getAll();

      request.onsuccess = () => {
        const entries = request.result as (CacheEntry<T> & { id: string })[];
        const now = Date.now();
        
        // Filter out expired entries and extract data
        const validData = entries
          .filter(entry => now - entry.timestamp <= entry.expiresIn)
          .map(entry => entry.data);

        resolve(validData);
      };

      request.onerror = () => {
        console.error('❌ Cache getAll error:', request.error);
        resolve([]);
      };
    });
  }

  async clear(store?: string): Promise<void> {
    await this.init();
    if (!this.db) return;

    return new Promise((resolve) => {
      if (store) {
        const transaction = this.db!.transaction(store, 'readwrite');
        const objectStore = transaction.objectStore(store);
        const request = objectStore.clear();
        
        request.onsuccess = () => {
          console.log('🗑️ Cleared cache store:', store);
          resolve();
        };
        request.onerror = () => resolve();
      } else {
        // Clear all stores
        const stores = ['members', 'payments', 'bookings', 'generic'];
        Promise.all(stores.map(s => this.clear(s))).then(() => resolve());
      }
    });
  }
}

export const cache = new LocalCache();

/**
 * Wrapper for Supabase queries with automatic caching
 */
export async function cachedQuery<T>(
  cacheKey: string,
  queryFn: () => Promise<T>,
  options: {
    store?: string;
    expiresIn?: number;
    forceRefresh?: boolean;
  } = {}
): Promise<T> {
  const {
    store = 'generic',
    expiresIn = 5 * 60 * 1000, // 5 minutes default
    forceRefresh = false,
  } = options;

  // Try to get from cache first
  if (!forceRefresh) {
    const cached = await cache.get<T>(store, cacheKey);
    if (cached !== null) {
      // Return cached data immediately, but refresh in background
      queryFn().then(freshData => {
        cache.set(store, cacheKey, freshData, expiresIn);
      }).catch(err => {
        console.warn('⚠️ Background refresh failed:', err);
      });
      
      return cached;
    }
  }

  // Cache miss or force refresh - fetch from Supabase
  try {
    const data = await queryFn();
    await cache.set(store, cacheKey, data, expiresIn);
    return data;
  } catch (error) {
    // If fetch fails, try to return stale cache as fallback
    const staleCache = await cache.get<T>(store, cacheKey);
    if (staleCache !== null) {
      console.warn('⚠️ Returning stale cache due to error:', error);
      return staleCache;
    }
    throw error;
  }
}

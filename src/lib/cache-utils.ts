/**
 * Cache utility for storing and retrieving analysis results
 * Uses in-memory cache with TTL for fast access
 */

interface CacheEntry {
  data: any;
  timestamp: number;
  ttl: number; // in milliseconds
}

// In-memory cache (for single server instance)
const analysisCache = new Map<string, CacheEntry>();

// Constants
const CACHE_TTL = 7 * 24 * 60 * 60 * 1000; // 7 days in milliseconds
const FETCH_TIMEOUT = 30 * 1000; // 30 seconds

/**
 * Generate cache key from URL or text
 */
export function generateCacheKey(input: string): string {
  // Simple hash function for cache key
  return Buffer.from(input).toString('base64').substring(0, 100);
}

/**
 * Get cached analysis result if available and not expired
 */
export function getCachedAnalysis(cacheKey: string): any | null {
  const entry = analysisCache.get(cacheKey);
  
  if (!entry) {
    return null;
  }

  // Check if cache has expired
  const now = Date.now();
  if (now - entry.timestamp > entry.ttl) {
    // Cache expired, remove it
    analysisCache.delete(cacheKey);
    return null;
  }

  console.log(`✅ Cache hit for key: ${cacheKey.substring(0, 20)}...`);
  return entry.data;
}

/**
 * Store analysis result in cache
 */
export function setCachedAnalysis(cacheKey: string, data: any, ttl: number = CACHE_TTL): void {
  analysisCache.set(cacheKey, {
    data,
    timestamp: Date.now(),
    ttl,
  });
  console.log(`💾 Cached analysis (TTL: ${Math.round(ttl / 1000 / 60)} minutes)`);
}

/**
 * Fetch with timeout protection (30 seconds max)
 */
export async function fetchWithTimeout(
  url: string,
  options: RequestInit & { timeout?: number } = {}
): Promise<Response> {
  const timeout = options.timeout || FETCH_TIMEOUT;
  
  // Remove timeout from fetch options (not a standard fetch param)
  const { timeout: _, ...fetchOptions } = options;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => {
    controller.abort();
  }, timeout);

  try {
    console.log(`⏱️ Fetching URL with ${timeout / 1000}s timeout...`);
    const response = await fetch(url, {
      ...fetchOptions,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);
    return response;
  } catch (error: any) {
    clearTimeout(timeoutId);
    
    if (error.name === 'AbortError') {
      throw new Error(
        `URL fetch timeout: The website took longer than ${timeout / 1000} seconds to respond. The server might be too slow or unreachable.`
      );
    }
    
    throw error;
  }
}

/**
 * Clear expired cache entries (run periodically)
 */
export function cleanupExpiredCache(): number {
  const now = Date.now();
  let removed = 0;

  for (const [key, entry] of analysisCache.entries()) {
    if (now - entry.timestamp > entry.ttl) {
      analysisCache.delete(key);
      removed++;
    }
  }

  if (removed > 0) {
    console.log(`🧹 Cleaned up ${removed} expired cache entries`);
  }

  return removed;
}

/**
 * Get cache statistics
 */
export function getCacheStats() {
  return {
    totalEntries: analysisCache.size,
    maxSize: 1000, // Limit to 1000 entries
    ttlHours: Math.round(CACHE_TTL / 1000 / 60 / 60),
  };
}

/**
 * Clear all cache (for testing)
 */
export function clearAllCache(): void {
  analysisCache.clear();
  console.log('🗑️ Cache cleared');
}

/**
 * Limit cache size - remove oldest entries if exceeded
 */
function limitCacheSize(maxSize: number = 1000): void {
  if (analysisCache.size > maxSize) {
    const entriesToRemove = analysisCache.size - maxSize;
    let removed = 0;

    // Remove oldest entries first (simple FIFO)
    for (const [key] of analysisCache.entries()) {
      if (removed >= entriesToRemove) break;
      analysisCache.delete(key);
      removed++;
    }

    console.log(`📦 Cache limited: removed ${removed} oldest entries`);
  }
}

/**
 * Persists which **resolved** menu image URLs (category + product BG) loaded successfully
 * so we skip the pending state after restarts and avoid mounting a probe `<img>` on every
 * tile render. Keys are full asset URLs from `imageUrlConverter`. Complements HTTP cache.
 */
const STORAGE_KEY = 'FridayPos.categoryImageLoadCache.v1';
const MAX_ENTRIES = 500;

const loadStatusByUrl = new Map<string, 'ok' | 'fail'>();

function hydrateFromStorage(): void {
  if (typeof localStorage === 'undefined') return;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const obj = JSON.parse(raw) as Record<string, string>;
    for (const [k, v] of Object.entries(obj)) {
      if (v === 'ok' || v === 'fail') loadStatusByUrl.set(k, v);
    }
  } catch {
    /* ignore */
  }
}

hydrateFromStorage();

function persistToStorage(): void {
  if (typeof localStorage === 'undefined') return;
  try {
    const obj = Object.fromEntries(loadStatusByUrl);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(obj));
  } catch (e) {
    console.warn('categoryImageLoadCache: persist failed', e);
  }
}

function trimIfNeeded(): void {
  while (loadStatusByUrl.size > MAX_ENTRIES) {
    const first = loadStatusByUrl.keys().next().value;
    if (first === undefined) break;
    loadStatusByUrl.delete(first);
  }
}

export function getCachedCategoryImageStatus(
  resolvedUrl: string | undefined,
): 'ok' | 'fail' | undefined {
  if (!resolvedUrl) return undefined;
  return loadStatusByUrl.get(resolvedUrl);
}

export function setCachedCategoryImageStatus(
  resolvedUrl: string,
  status: 'ok' | 'fail',
): void {
  loadStatusByUrl.set(resolvedUrl, status);
  trimIfNeeded();
  persistToStorage();
}

/** Warm browser cache for category images once URLs are known (menu already loaded). */
const prefetched = new Set<string>();

export function prefetchCategoryImageUrls(resolvedUrls: string[]): void {
  for (const url of resolvedUrls) {
    if (!url || prefetched.has(url)) continue;
    if (getCachedCategoryImageStatus(url) === 'fail') continue;
    prefetched.add(url);
    const img = new Image();
    img.src = url;
  }
}

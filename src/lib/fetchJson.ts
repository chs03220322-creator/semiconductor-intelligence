/** Shared resilient JSON transport for the market dashboard. */
type CacheEntry = { expiresAt: number; value: unknown };
const cache = new Map<string, CacheEntry>();
const pending = new Map<string, Promise<unknown>>();
const TTL_MS = 4 * 60_000;
const sleep = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));

export async function fetchJson<T = unknown>(url: string, options: { retries?: number; ttlMs?: number; timeoutMs?: number } = {}): Promise<T> {
  const { retries = 2, ttlMs = TTL_MS, timeoutMs = 12_000 } = options;
  const key = url.replace(/([?&])refresh=\d+(&?)/, (_match, prefix: string, suffix: string) => suffix ? prefix : '');
  const cached = cache.get(key);
  if (cached && cached.expiresAt > Date.now()) return cached.value as T;
  if (pending.has(key)) return pending.get(key) as Promise<T>;
  const task = (async (): Promise<T> => {
    for (let attempt = 0; ; attempt++) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const response = await fetch(url, { cache: 'no-store', signal: controller.signal });
        if (!response.ok) {
          let message = 'HTTP ' + response.status;
          try { const body = await response.json(); message = body?.error || message; } catch { /* non-JSON error response */ }
          const error = new Error(message) as Error & { status?: number };
          error.status = response.status;
          throw error;
        }
        const value = await response.json() as T;
        cache.set(key, { expiresAt: Date.now() + ttlMs, value });
        return value;
      } catch (error) {
        const status = (error as { status?: number })?.status;
        if (attempt >= retries || (status !== undefined && status < 500 && status !== 429)) {
          if (cached) return cached.value as T; // retain last known good values on transient failures
          throw error;
        }
        await sleep(Math.min(250 * 2 ** attempt, 2000));
      } finally {
        clearTimeout(timeout);
      }
    }
  })();
  pending.set(key, task);
  try { return await task; } finally { pending.delete(key); }
}

import NodeCache from 'node-cache';
import { env } from './env.js';

const cache = new NodeCache({ stdTTL: 120, checkperiod: 60 });

export function getCache(key) {
  return cache.get(key);
}

export function setCache(key, value, ttlSeconds = 120) {
  return cache.set(key, value, ttlSeconds);
}

export function invalidateCacheByPrefix(prefix) {
  const keys = cache.keys();
  const matched = keys.filter((k) => k.startsWith(prefix));
  if (matched.length > 0) {
    cache.del(matched);
  }
}

export function clearAllCache() {
  cache.flushAll();
}

export async function triggerNextRevalidate(tags = ['cms']) {
  if (env.nodeEnv === 'test' || !env.nextRevalidateUrl) return;
  try {
    await fetch(env.nextRevalidateUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-revalidate-secret': env.revalidateSecret,
      },
      body: JSON.stringify({ tags }),
      signal: AbortSignal.timeout(2000),
    });
  } catch {
    // Non-blocking: Next.js may not be running during standalone API operations
  }
}

import { cache } from 'react';

const RAW_API_BASE = process.env.NEXT_PUBLIC_API_URL || '';
const SERVER_API_BASE = (RAW_API_BASE || `http://127.0.0.1:${process.env.API_PORT || '5000'}/api/v1`).replace(
  '://localhost:',
  '://127.0.0.1:'
);

export function getApiBase() {
  if (RAW_API_BASE) return RAW_API_BASE;
  if (typeof window !== 'undefined' && !['localhost', '127.0.0.1'].includes(window.location.hostname)) {
    return '/api/v1';
  }
  return 'http://localhost:5000/api/v1';
}

export function getApiOrigin() {
  return getApiBase().replace(/\/api\/v1\/?$/, '');
}

export function isPdfUrl(url = '', name = '') {
  return /\.pdf(\?.*)?$/i.test(url) || /\.pdf$/i.test(name) || String(url).includes('/raw/upload/');
}

export function getAttachmentUrl(rawUrl, name = 'document.pdf', download = false) {
  const resolved = resolveMediaUrl(rawUrl);
  if (String(resolved).includes('res.cloudinary.com') && isPdfUrl(resolved, name)) {
    const qs = new URLSearchParams({ url: resolved, name });
    if (download) qs.set('download', '1');
    return `${getApiBase()}/public/pdf-proxy?${qs.toString()}`;
  }
  if (download && String(resolved).includes('/uploads/')) {
    return `${resolved}${resolved.includes('?') ? '&' : '?'}download=1`;
  }
  return resolved;
}

export async function downloadMediaFile(rawUrl, filename = 'document.pdf') {
  const url = getAttachmentUrl(rawUrl, filename, true);
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error('Download failed');
    const blob = await res.blob();
    const objUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = objUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(objUrl);
  } catch {
    if (typeof window !== 'undefined') {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  }
}

export function resolveMediaUrl(url) {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) return url;
  if (url.startsWith('/images/')) return url;
  return `${getApiOrigin()}${url.startsWith('/') ? '' : '/'}${url}`;
}

export function resolveVideoEmbed(rawUrl = '') {
  const url = String(rawUrl || '').trim();
  if (!url) return { kind: 'none', src: '' };
  if (/\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(url)) {
    return { kind: 'video', src: resolveMediaUrl(url) };
  }
  const ytMatch = url.match(
    /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/i
  );
  if (ytMatch?.[1]) {
    return { kind: 'iframe', src: `https://www.youtube.com/embed/${ytMatch[1]}` };
  }
  const vimeoMatch = url.match(/(?:player\.)?vimeo\.com\/(?:video\/)?(\d+)/i);
  if (vimeoMatch?.[1]) {
    return { kind: 'iframe', src: `https://player.vimeo.com/video/${vimeoMatch[1]}` };
  }
  if (/facebook\.com\/.*\/videos\//i.test(url) && !/plugins\/video\.php/i.test(url)) {
    return {
      kind: 'iframe',
      src: `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(url)}&show_text=false`,
    };
  }
  return { kind: 'iframe', src: url };
}

export function t(bilingualObj, lang = 'en', fallback = '') {
  if (!bilingualObj) return fallback;
  if (typeof bilingualObj === 'string') return bilingualObj;
  return bilingualObj[lang] || bilingualObj.en || bilingualObj.km || fallback;
}

export function stripDangerousHtml(rawHtml = '') {
  if (!rawHtml) return '';
  return String(rawHtml)
    .replace(/<\s*(script|style|iframe|object|embed|form|svg|math|base)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, '')
    .replace(/<\s*(script|style|iframe|object|embed|meta|link|base|svg)[^>]*\/?\s*>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/(href|src|xlink:href)\s*=\s*(?:"\s*(?:javascript|vbscript|data\s*:\s*text\/html|&#[x0-9a-f]+;)[^"]*"|'\s*(?:javascript|vbscript|data\s*:\s*text\/html|&#[x0-9a-f]+;)[^']*'|(?:javascript|vbscript|data\s*:\s*text\/html):[^\s>]*)/gi, '$1="#"');
}

async function rawFetchPublicApi(path, tagsKey, revalidate) {
  const base = typeof window === 'undefined' ? SERVER_API_BASE : getApiBase();
  const tags = tagsKey ? tagsKey.split(',') : ['cms'];
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const res = await fetch(`${base}/public${path}`, {
        next: { tags, revalidate },
        signal: AbortSignal.timeout(3500),
      });
      if (!res.ok) return null;
      return await res.json();
    } catch {
      if (attempt === 0) {
        await new Promise((r) => setTimeout(r, 400));
      }
    }
  }
  return null;
}

const dedupedServerFetchPublicApi =
  typeof cache === 'function' ? cache(rawFetchPublicApi) : rawFetchPublicApi;

export async function fetchPublicApi(path, { tags = ['cms'], revalidate = 30 } = {}) {
  const tagsKey = Array.isArray(tags) ? tags.join(',') : 'cms';
  return dedupedServerFetchPublicApi(path, tagsKey, revalidate);
}

let refreshPromise = null;
const inFlightGets = new Map();
const clientGetCache = new Map();

const LONG_CACHE_PREFIXES = [
  '/admin/website/categories',
  '/admin/website/menus',
  '/admin/website/settings',
  '/admin/website/overview',
  '/admin/rbac/roles',
  '/admin/rbac/permissions',
  '/admin/school/branches',
  '/admin/school/careers/overview',
  '/admin/school/academics/options',
  '/admin/school/certificate-templates',
  '/admin/themes/active',
];

function getClientCacheTtl(path) {
  if (LONG_CACHE_PREFIXES.some((prefix) => path.startsWith(prefix))) {
    return 30000;
  }
  if (path.startsWith('/admin/website/inquiries?status=new') || path.startsWith('/admin/website/media')) {
    return 15000;
  }
  return 1500;
}

function setClientCacheEntry(path, data) {
  if (clientGetCache.size >= 100) {
    const oldestKey = clientGetCache.keys().next().value;
    if (oldestKey !== undefined) clientGetCache.delete(oldestKey);
  }
  clientGetCache.set(path, {
    data,
    expiresAt: Date.now() + getClientCacheTtl(path),
  });
}

export function clearAdminFetchCache() {
  clientGetCache.clear();
}

async function tryRefreshToken() {
  if (typeof window === 'undefined') return null;
  const refreshToken = localStorage.getItem('cms_refresh_token');
  if (!refreshToken) return null;

  if (!refreshPromise) {
    refreshPromise = fetch(`${getApiBase()}/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    })
      .then(async (r) => {
        if (!r.ok) return null;
        const json = await r.json();
        if (json?.data?.accessToken) {
          localStorage.setItem('cms_access_token', json.data.accessToken);
          if (json.data.refreshToken) {
            localStorage.setItem('cms_refresh_token', json.data.refreshToken);
          }
          return json.data.accessToken;
        }
        return null;
      })
      .catch(() => null)
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

async function executeAdminFetch(path, options = {}, _retried = false) {
  const token = typeof window !== 'undefined' ? localStorage.getItem('cms_access_token') : null;
  const isFormData = options.body instanceof FormData;
  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const res = await fetch(`${getApiBase()}${path}`, {
    credentials: 'include',
    ...options,
    headers,
  });

  if (res.status === 401 && !_retried && !path.startsWith('/auth/login') && !path.startsWith('/auth/refresh')) {
    const nextToken = await tryRefreshToken();
    if (nextToken) {
      return executeAdminFetch(path, options, true);
    }
    if (typeof window !== 'undefined') {
      localStorage.removeItem('cms_access_token');
      localStorage.removeItem('cms_refresh_token');
      window.dispatchEvent(new Event('auth:expired'));
    }
  }

  const data = await res.json().catch(() => ({ success: false, message: 'Invalid JSON response' }));
  if (!res.ok) {
    const err = new Error(data.message || `Request failed (${res.status})`);
    err.status = res.status;
    err.errors = data.errors;
    throw err;
  }
  return data;
}

export async function adminFetch(path, options = {}) {
  const { skipCache = false, ...fetchOptions } = options;
  const method = String(fetchOptions.method || 'GET').toUpperCase();

  if (method !== 'GET') {
    clientGetCache.clear();
    return executeAdminFetch(path, fetchOptions);
  }

  if (typeof window === 'undefined') {
    return executeAdminFetch(path, fetchOptions);
  }

  if (!skipCache) {
    const cached = clientGetCache.get(path);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.data;
    }

    if (inFlightGets.has(path)) {
      return inFlightGets.get(path);
    }
  }

  const promise = executeAdminFetch(path, fetchOptions)
    .then((data) => {
      setClientCacheEntry(path, data);
      return data;
    })
    .finally(() => {
      inFlightGets.delete(path);
    });

  inFlightGets.set(path, promise);
  return promise;
}

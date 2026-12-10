const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';
const SERVER_API_BASE = API_BASE.replace('://localhost:', '://127.0.0.1:');

export function getApiOrigin() {
  return API_BASE.replace(/\/api\/v1\/?$/, '');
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

export async function fetchPublicApi(path, { tags = ['cms'], revalidate = 30 } = {}) {
  const base = typeof window === 'undefined' ? SERVER_API_BASE : API_BASE;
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

let refreshPromise = null;

async function tryRefreshToken() {
  if (typeof window === 'undefined') return null;
  const refreshToken = localStorage.getItem('cms_refresh_token');
  if (!refreshToken) return null;

  if (!refreshPromise) {
    refreshPromise = fetch(`${API_BASE}/auth/refresh`, {
      method: 'POST',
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

export async function adminFetch(path, options = {}, _retried = false) {
  const token = typeof window !== 'undefined' ? localStorage.getItem('cms_access_token') : null;
  const isFormData = options.body instanceof FormData;
  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (res.status === 401 && !_retried && !path.startsWith('/auth/login') && !path.startsWith('/auth/refresh')) {
    const nextToken = await tryRefreshToken();
    if (nextToken) {
      return adminFetch(path, options, true);
    }
    if (typeof window !== 'undefined') {
      localStorage.removeItem('cms_access_token');
      localStorage.removeItem('cms_refresh_token');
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

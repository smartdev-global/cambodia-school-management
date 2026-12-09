const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';

export function getApiOrigin() {
  return API_BASE.replace(/\/api\/v1\/?$/, '');
}

export function resolveMediaUrl(url) {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) return url;
  if (url.startsWith('/images/')) return url;
  return `${getApiOrigin()}${url.startsWith('/') ? '' : '/'}${url}`;
}

export function t(bilingualObj, lang = 'en', fallback = '') {
  if (!bilingualObj) return fallback;
  if (typeof bilingualObj === 'string') return bilingualObj;
  return bilingualObj[lang] || bilingualObj.en || bilingualObj.km || fallback;
}

export async function fetchPublicApi(path, { tags = ['cms'], revalidate = 30 } = {}) {
  try {
    const res = await fetch(`${API_BASE}/public${path}`, {
      next: { tags, revalidate },
      signal: AbortSignal.timeout(2500),
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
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

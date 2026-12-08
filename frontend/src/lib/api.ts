const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

const GET_CACHE_TTL_MS = 25_000;
const getCache = new Map<string, { expiresAt: number; data: unknown }>();
const inflightGets = new Map<string, Promise<unknown>>();

export function getStoredToken(): string | null {
  return localStorage.getItem('rf_token');
}

export function setStoredToken(token: string | null) {
  getCache.clear();
  inflightGets.clear();
  if (token) {
    localStorage.setItem('rf_token', token);
  } else {
    localStorage.removeItem('rf_token');
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  if (!res.ok) {
    let msg = `Request failed (${res.status})`;
    try {
      const err = await res.json();
      msg = err.detail || err.message || msg;
    } catch {
      // ignore parse failure
    }
    throw new Error(msg);
  }
  return res.json() as Promise<T>;
}

const READONLY_POST_PATHS = new Set(['/api/ai/automl', '/api/ai/clusters', '/api/ai/predict', '/api/ai/ask']);

export const api = {
  clearCache: () => {
    getCache.clear();
    inflightGets.clear();
  },
  get: async <T>(path: string): Promise<T> => {
    const cacheKey = `${getStoredToken() || ''}:${path}`;
    const hit = getCache.get(cacheKey);
    if (hit && hit.expiresAt > Date.now()) {
      return hit.data as T;
    }
    const existing = inflightGets.get(cacheKey);
    if (existing) {
      return existing as Promise<T>;
    }
    const p = request<T>(path)
      .then((data) => {
        getCache.set(cacheKey, { expiresAt: Date.now() + GET_CACHE_TTL_MS, data });
        return data;
      })
      .finally(() => {
        inflightGets.delete(cacheKey);
      });
    inflightGets.set(cacheKey, p);
    return p;
  },
  post: async <T>(path: string, body?: unknown): Promise<T> => {
    const res = await request<T>(path, {
      method: 'POST',
      body: body instanceof FormData ? body : body !== undefined ? JSON.stringify(body) : undefined,
    });
    if (!READONLY_POST_PATHS.has(path)) {
      getCache.clear();
    }
    return res;
  },
  patch: async <T>(path: string, body: unknown): Promise<T> => {
    const res = await request<T>(path, { method: 'PATCH', body: JSON.stringify(body) });
    getCache.clear();
    return res;
  },
  del: async <T>(path: string): Promise<T> => {
    const res = await request<T>(path, { method: 'DELETE' });
    getCache.clear();
    return res;
  },
  downloadReport: async (reportId: string, format: string, filename: string) => {
    const token = getStoredToken();
    const res = await fetch(`${API_BASE}/api/reports/${reportId}/export?format=${format}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) throw new Error('Export download failed');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },
};

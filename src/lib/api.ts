export class ApiError extends Error {
  status: number;
  fields?: Record<string, string>;

  constructor(message: string, status: number, fields?: Record<string, string>) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

const AUTH_TOKEN_STORAGE_KEY = 'ra_masithoh_admin_token';

function readStoredAuthToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const remembered = window.localStorage.getItem(AUTH_TOKEN_STORAGE_KEY);
    if (remembered && remembered.trim()) return remembered.trim();
    const sessionOnly = window.sessionStorage.getItem(AUTH_TOKEN_STORAGE_KEY);
    if (sessionOnly && sessionOnly.trim()) return sessionOnly.trim();
  } catch {
    // Ignore storage access restrictions
  }
  return null;
}

let inMemoryAuthToken: string | null = readStoredAuthToken();
let unauthorizedHandler: (() => void) | null = null;

export function setAuthToken(token: string | null, persist = false): void {
  const clean = token && token.trim() ? token.trim() : null;
  inMemoryAuthToken = clean;
  if (typeof window === 'undefined') return;
  try {
    if (!clean) {
      window.localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
      window.sessionStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
    } else if (persist) {
      window.localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, clean);
      window.sessionStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
    } else {
      window.sessionStorage.setItem(AUTH_TOKEN_STORAGE_KEY, clean);
      window.localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage access restrictions
  }
}

export function getAuthToken(): string | null {
  return inMemoryAuthToken;
}

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

function buildAuthHeaders(extra?: Record<string, string>): Record<string, string> {
  const headers: Record<string, string> = { ...(extra || {}) };
  if (inMemoryAuthToken) {
    headers.Authorization = `Bearer ${inMemoryAuthToken}`;
  }
  return headers;
}

async function parseErrorResponse(res: Response, url: string): Promise<never> {
  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : null;

  if (res.status === 401 && url.startsWith('/api/admin')) {
    setAuthToken(null);
    unauthorizedHandler?.();
  }

  const message =
    (data && typeof data.error === 'string' && data.error) ||
    `Permintaan gagal (kode ${res.status})`;
  const fields =
    data && typeof data.fields === 'object' && data.fields !== null
      ? (data.fields as Record<string, string>)
      : undefined;
  throw new ApiError(message, res.status, fields);
}

async function handleResponse<T>(res: Response, url: string): Promise<T> {
  if (!res.ok) {
    return parseErrorResponse(res, url);
  }
  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : null;
  return data as T;
}

export async function apiGet<T>(url: string): Promise<T> {
  const res = await fetch(url, {
    method: 'GET',
    credentials: 'same-origin',
    headers: buildAuthHeaders(),
  });
  return handleResponse<T>(res, url);
}

export async function apiMutate<T>(
  method: 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  url: string,
  body?: unknown,
): Promise<T> {
  const res = await fetch(url, {
    method,
    credentials: 'same-origin',
    headers: buildAuthHeaders({
      'Content-Type': 'application/json',
      'X-Requested-With': 'XMLHttpRequest',
    }),
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  return handleResponse<T>(res, url);
}

export async function apiUpload<T>(url: string, formData: FormData): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    credentials: 'same-origin',
    headers: buildAuthHeaders({
      'X-Requested-With': 'XMLHttpRequest',
    }),
    body: formData,
  });
  return handleResponse<T>(res, url);
}

export async function apiDownload(url: string, fallbackFilename: string): Promise<void> {
  const res = await fetch(url, {
    method: 'GET',
    credentials: 'same-origin',
    headers: buildAuthHeaders(),
  });
  if (!res.ok) {
    await parseErrorResponse(res, url);
  }

  const disposition = res.headers.get('content-disposition') || '';
  const match = disposition.match(/filename="([^"]+)"/i);
  const filename = match?.[1] || fallbackFilename;

  const blob = await res.blob();
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(objectUrl);
}

// Thin fetch wrapper around the Laravel API. Works on the server (SSR) and in the browser.

export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api/v1";
const TOKEN_KEY = "eventic_token";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public errors: Record<string, string[]> = {},
  ) {
    super(message);
  }
}

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(TOKEN_KEY) ?? window.sessionStorage.getItem(TOKEN_KEY);
}

/** remember = false keeps the token only for this browser tab session ("Remember me" unticked). */
export function setToken(token: string | null, remember = true) {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(TOKEN_KEY);
  window.sessionStorage.removeItem(TOKEN_KEY);
  if (token) (remember ? window.localStorage : window.sessionStorage).setItem(TOKEN_KEY, token);
}

type Options = Omit<RequestInit, "body"> & {
  body?: unknown;
  locale?: string;
  /** Next.js cache revalidation in seconds, for server-side reads. */
  revalidate?: number;
};

export async function api<T>(path: string, { body, locale, revalidate, headers, ...init }: Options = {}): Promise<T> {
  const token = getToken();

  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      Accept: "application/json",
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...(locale ? { "X-Locale": locale } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
    ...(revalidate !== undefined ? { next: { revalidate } } : {}),
  });

  const data = res.status === 204 ? null : await res.json().catch(() => null);

  if (!res.ok) {
    throw new ApiError(res.status, data?.message ?? res.statusText, data?.errors ?? {});
  }

  return data as T;
}

/** Uploads one file as multipart "file" (no JSON body). Same errors as api(). */
export async function upload<T>(path: string, file: File, { locale }: { locale?: string } = {}): Promise<T> {
  const token = getToken();
  const form = new FormData();
  form.append("file", file);
  const res = await fetch(`${API_URL}${path}`, {
    method: "POST",
    headers: {
      Accept: "application/json",
      ...(locale ? { "X-Locale": locale } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: form,
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const first = data?.errors ? (Object.values(data.errors)[0] as string[] | undefined)?.[0] : undefined;
    throw new ApiError(res.status, first ?? data?.message ?? res.statusText, data?.errors ?? {});
  }
  return data as T;
}

/** Posts a multipart form (fields and files). Same errors as upload(). */
export async function sendForm<T>(path: string, form: FormData, { locale }: { locale?: string } = {}): Promise<T> {
  const token = getToken();
  const res = await fetch(`${API_URL}${path}`, {
    method: "POST",
    headers: {
      Accept: "application/json",
      ...(locale ? { "X-Locale": locale } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: form,
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const first = data?.errors ? (Object.values(data.errors)[0] as string[] | undefined)?.[0] : undefined;
    throw new ApiError(res.status, first ?? data?.message ?? res.statusText, data?.errors ?? {});
  }
  return data as T;
}

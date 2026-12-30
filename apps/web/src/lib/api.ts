const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

export async function apiFetch<T>(
  path: string,
  init?: RequestInit,
): Promise<{ data: T; error?: never } | { data?: never; error: string }> {
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      ...init,
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...(init?.headers || {}),
      },
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { error: json?.message || json?.error?.message || `Request failed (${res.status})` };
    }
    return { data: json.data as T };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Network error' };
  }
}

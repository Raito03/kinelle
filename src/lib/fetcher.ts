import { CapacitorHttp } from '@capacitor/core';
import { Capacitor } from '@capacitor/core';

/**
 * CORS-safe fetch wrapper.
 * On native Android, uses Capacitor's built-in CapacitorHttp to bypass CORS.
 * Falls back to standard fetch on web.
 */
export async function corsFetch(
  url: string,
  options?: RequestInit
): Promise<Response> {
  if (Capacitor.isNativePlatform()) {
    const method = (options?.method ?? 'GET').toUpperCase();

    const headers: Record<string, string> = {};
    if (options?.headers) {
      if (options.headers instanceof Headers) {
        options.headers.forEach((v, k) => { headers[k] = v; });
      } else if (typeof options.headers === 'object') {
        Object.assign(headers, options.headers);
      }
    }

    const result = await CapacitorHttp.request({
      method: method as 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH',
      url,
      headers,
    });

    return new Response(JSON.stringify(result.data), {
      status: result.status,
      headers: new Headers(
        Object.fromEntries(Object.entries(result.headers ?? {}))
      ),
    });
  }

  return fetch(url, options);
}

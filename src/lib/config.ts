import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'cutemi_api_url';

const DEFAULT =
  (typeof process !== 'undefined' && process.env?.EXPO_PUBLIC_API_URL) ||
  'http://47.103.79.144:8003';

/** Backend is HTTP-only. Browsers default to HTTPS → ERR_SSL_PROTOCOL_ERROR. */
export function normalizeApiUrl(raw: string): string {
  let url = raw.trim().replace(/\/$/, '');
  if (!url) return DEFAULT.replace(/\/$/, '');

  if (!/^https?:\/\//i.test(url)) {
    url = `http://${url}`;
  }

  // Our deploy serves plain HTTP on :8003 (no TLS on that port).
  if (/^https:\/\/47\.103\.79\.144(?::8003)?/i.test(url)) {
    url = url.replace(/^https:/i, 'http:');
  }

  return url;
}

export async function getApiBaseUrl(): Promise<string> {
  const saved = await AsyncStorage.getItem(KEY);
  return normalizeApiUrl(saved ?? DEFAULT);
}

export async function setApiBaseUrl(url: string): Promise<void> {
  await AsyncStorage.setItem(KEY, normalizeApiUrl(url));
}

export function defaultApiBaseUrl(): string {
  return normalizeApiUrl(DEFAULT);
}

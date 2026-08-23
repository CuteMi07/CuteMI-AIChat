import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'cutemi_api_url';

const DEFAULT =
  (typeof process !== 'undefined' && process.env?.EXPO_PUBLIC_API_URL) ||
  'http://47.103.79.144:8003';

export async function getApiBaseUrl(): Promise<string> {
  const saved = await AsyncStorage.getItem(KEY);
  return (saved?.trim() || DEFAULT).replace(/\/$/, '');
}

export async function setApiBaseUrl(url: string): Promise<void> {
  await AsyncStorage.setItem(KEY, url.trim().replace(/\/$/, ''));
}

export function defaultApiBaseUrl(): string {
  return DEFAULT.replace(/\/$/, '');
}

import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'cutemi_device_id';

function randomId() {
  return `dev_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

export async function getDeviceId(): Promise<string> {
  const existing = await AsyncStorage.getItem(KEY);
  if (existing) return existing;
  const id = randomId();
  await AsyncStorage.setItem(KEY, id);
  return id;
}

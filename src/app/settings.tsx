import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { Alert, Image, Pressable, ScrollView, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { GlassCircleButton } from '@/components/GlassCircleButton';
import { SidebarBackdrop } from '@/components/SidebarBackdrop';
import { deleteCoreMemory, listCoreMemory, type CoreMemoryItem } from '@/lib/api';
import { defaultApiBaseUrl, getApiBaseUrl, normalizeApiUrl, setApiBaseUrl } from '@/lib/config';
import { formatApiError } from '@/lib/errors';
import { AppText } from '@/lib/fonts';
import { useI18n } from '@/lib/i18n';
import { useAppLayout } from '@/lib/layout';

const settingsAvatar = require('../assets/brand/agent-logo.png');

function SettingsAvatar({ size }: { size: number }) {
  const ring = size + 18;
  return (
    <View style={{ width: ring, height: ring, alignItems: 'center', justifyContent: 'center' }}>
      <LinearGradient
        colors={['#A2D8FF', '#FFAED4']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{
          position: 'absolute',
          width: ring,
          height: ring,
          borderRadius: ring / 2,
        }}
      />
      <View
        style={{
          width: size + 8,
          height: size + 8,
          borderRadius: (size + 8) / 2,
          backgroundColor: '#FFFFFF',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        <Image
          source={settingsAvatar}
          style={{ width: size, height: size, borderRadius: size / 2 }}
          resizeMode="cover"
        />
      </View>
    </View>
  );
}

function ApiRow({
  label,
  value,
  open,
  placeholder,
  onToggle,
  onChange,
}: {
  label: string;
  value: string;
  open: boolean;
  placeholder: string;
  onToggle: () => void;
  onChange: (text: string) => void;
}) {
  return (
    <View>
      <Pressable
        onPress={onToggle}
        style={{
          paddingVertical: 18,
          paddingHorizontal: 22,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}>
        <AppText className="text-[16px] font-medium text-ink">{label}</AppText>
        <AppText className="text-[20px] text-mute">{open ? '⌃' : '›'}</AppText>
      </Pressable>
      {open ? (
        <View style={{ paddingHorizontal: 22, paddingBottom: 16 }}>
          <TextInput
            value={value}
            onChangeText={onChange}
            placeholder={placeholder}
            placeholderTextColor="#9A9A9A"
            autoCapitalize="none"
            style={{
              borderRadius: 14,
              backgroundColor: '#F7F7F8',
              paddingHorizontal: 14,
              paddingVertical: 12,
              fontSize: 15,
              color: '#1A1A1A',
            }}
          />
        </View>
      ) : null}
    </View>
  );
}

export default function SettingsScreen() {
  const router = useRouter();
  const { t } = useI18n();
  const { padX, headerBtn } = useAppLayout();
  const [apiUrlOpen, setApiUrlOpen] = useState(true);
  const [memoryOpen, setMemoryOpen] = useState(true);
  const [apiUrl, setApiUrlState] = useState(defaultApiBaseUrl());
  const [memories, setMemories] = useState<CoreMemoryItem[]>([]);

  useEffect(() => {
    getApiBaseUrl().then(setApiUrlState).catch(() => undefined);
    listCoreMemory()
      .then(setMemories)
      .catch(() => setMemories([]));
  }, []);

  const saveUrl = async (url: string) => {
    const normalized = normalizeApiUrl(url);
    setApiUrlState(normalized);
    await setApiBaseUrl(normalized);
  };

  const testConnection = async () => {
    const base = normalizeApiUrl(apiUrl.trim() || defaultApiBaseUrl());
    try {
      const res = await fetch(`${base}/health`, { method: 'GET' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      Alert.alert(t.connectionOk, base);
    } catch (err) {
      Alert.alert(t.connectionError, `${formatApiError(err)}\n\n${t.httpHint}`);
    }
  };

  const removeMemory = async (id: string) => {
    await deleteCoreMemory(id);
    setMemories((prev) => prev.filter((m) => m.id !== id));
  };

  return (
    <View className="flex-1">
      <SidebarBackdrop />
      <SafeAreaView className="flex-1">
        <View
          className="flex-row items-center justify-between"
          style={{ paddingHorizontal: padX, paddingTop: 18, paddingBottom: 8 }}>
          <GlassCircleButton
            size={headerBtn}
            accessibilityLabel={t.back}
            onPress={() => router.replace('/menu')}>
            <View
              style={{
                width: 10,
                height: 10,
                borderLeftWidth: 2,
                borderBottomWidth: 2,
                borderColor: '#1A1A1A',
                transform: [{ rotate: '45deg' }, { translateX: 2 }],
              }}
            />
          </GlassCircleButton>
          <AppText className="text-[17px] font-semibold text-ink">{t.settings}</AppText>
          <View style={{ width: headerBtn }} />
        </View>

        <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
          <View className="items-center" style={{ marginTop: 28, marginBottom: 30 }}>
            <SettingsAvatar size={118} />
          </View>

          <View style={{ paddingHorizontal: padX, gap: 16 }}>
            <View
              style={{
                borderRadius: 28,
                backgroundColor: '#FFFFFF',
                overflow: 'hidden',
                shadowColor: '#C9A8D8',
                shadowOpacity: 0.18,
                shadowRadius: 16,
                shadowOffset: { width: 0, height: 6 },
              }}>
              <ApiRow
                label={t.apiUrl}
                value={apiUrl}
                open={apiUrlOpen}
                placeholder="http://47.103.79.144:8003"
                onToggle={() => setApiUrlOpen((v) => !v)}
                onChange={saveUrl}
              />
              <View style={{ height: 1, backgroundColor: 'rgba(0,0,0,0.06)', marginHorizontal: 18 }} />
              <Pressable
                onPress={testConnection}
                style={{ paddingVertical: 14, paddingHorizontal: 22 }}>
                <AppText className="text-[16px] font-medium text-ink">{t.testConnection}</AppText>
              </Pressable>
              <View style={{ height: 1, backgroundColor: 'rgba(0,0,0,0.06)', marginHorizontal: 18 }} />
              <Pressable
                onPress={() => Alert.alert(t.savedHint, apiUrl)}
                style={{ paddingVertical: 18, paddingHorizontal: 22 }}>
                <AppText className="text-[14px] text-mute">{t.apiKeyHint}</AppText>
                <AppText className="text-[13px] text-mute mt-2">{t.httpHint}</AppText>
              </Pressable>
            </View>

            <View
              style={{
                borderRadius: 28,
                backgroundColor: '#FFFFFF',
                overflow: 'hidden',
                paddingBottom: 8,
                shadowColor: '#C9A8D8',
                shadowOpacity: 0.12,
                shadowRadius: 12,
                shadowOffset: { width: 0, height: 4 },
              }}>
              <Pressable
                onPress={() => setMemoryOpen((v) => !v)}
                style={{
                  paddingVertical: 18,
                  paddingHorizontal: 22,
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                }}>
                <AppText className="text-[16px] font-medium text-ink">{t.coreMemory}</AppText>
                <AppText className="text-[20px] text-mute">{memoryOpen ? '⌃' : '›'}</AppText>
              </Pressable>
              {memoryOpen ? (
                <View style={{ paddingHorizontal: 22, paddingBottom: 12, gap: 10 }}>
                  {memories.length === 0 ? (
                    <AppText className="text-[14px] text-mute">—</AppText>
                  ) : (
                    memories.map((m) => (
                      <View
                        key={m.id}
                        style={{
                          borderRadius: 14,
                          backgroundColor: '#F7F7F8',
                          padding: 12,
                        }}>
                        <AppText className="text-[14px] text-ink">{m.content}</AppText>
                        <Pressable onPress={() => removeMemory(m.id)} style={{ marginTop: 8 }}>
                          <AppText className="text-[13px] text-[#7C5CFF]">{t.deleteMemory}</AppText>
                        </Pressable>
                      </View>
                    ))
                  )}
                </View>
              ) : null}
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

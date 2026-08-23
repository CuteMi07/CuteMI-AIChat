import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { Image, Pressable, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { GlassCircleButton } from '@/components/GlassCircleButton';
import { SidebarBackdrop } from '@/components/SidebarBackdrop';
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
  const [apiUrlOpen, setApiUrlOpen] = useState(false);
  const [apiKeyOpen, setApiKeyOpen] = useState(false);
  const [apiUrl, setApiUrl] = useState('');
  const [apiKey, setApiKey] = useState('');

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

        <View className="items-center" style={{ marginTop: 28, marginBottom: 30 }}>
          <SettingsAvatar size={118} />
        </View>

        <View style={{ paddingHorizontal: padX }}>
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
              placeholder="https://api.example.com"
              onToggle={() => setApiUrlOpen((v) => !v)}
              onChange={setApiUrl}
            />
            <View style={{ height: 1, backgroundColor: 'rgba(0,0,0,0.06)', marginHorizontal: 18 }} />
            <ApiRow
              label={t.apiKey}
              value={apiKey}
              open={apiKeyOpen}
              placeholder="sk-..."
              onToggle={() => setApiKeyOpen((v) => !v)}
              onChange={setApiKey}
            />
          </View>
        </View>
      </SafeAreaView>
    </View>
  );
}

import { useRouter } from 'expo-router';
import { Pressable, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { GlassCircleButton } from '@/components/GlassCircleButton';
import { GradientBackdrop } from '@/components/GradientBackdrop';
import { AppText } from '@/lib/fonts';
import { useI18n } from '@/lib/i18n';
import { useAppLayout } from '@/lib/layout';

function Row({
  title,
  hint,
  onPress,
}: {
  title: string;
  hint?: string;
  onPress?: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      className="mb-3 flex-row items-center justify-between rounded-2xl bg-white/70 px-4 py-4"
      style={{ borderWidth: 1, borderColor: 'rgba(255,186,214,0.45)' }}>
      <View>
        <AppText className="text-[16px] font-semibold text-ink">{title}</AppText>
        {hint ? <AppText className="mt-1 text-[12px] text-mute">{hint}</AppText> : null}
      </View>
      <AppText className="text-[18px] text-mute">›</AppText>
    </Pressable>
  );
}

export default function MenuScreen() {
  const router = useRouter();
  const { t, lang, setLang } = useI18n();
  const { padX, headerBtn } = useAppLayout();

  return (
    <View className="flex-1">
      <GradientBackdrop />
      <SafeAreaView className="flex-1">
        <View className="flex-row items-center justify-between" style={{ paddingHorizontal: padX }}>
          <GlassCircleButton
            size={headerBtn}
            accessibilityLabel={t.close}
            onPress={() => router.back()}>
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
          <AppText className="text-[17px] font-semibold text-ink">{t.menuTitle}</AppText>
          <View style={{ width: headerBtn }} />
        </View>

        <View className="mt-8 flex-1" style={{ paddingHorizontal: padX, maxWidth: 430, width: '100%', alignSelf: 'flex-start' }}>
          <AppText className="mb-4 text-[13px] text-mute">{t.placeholderHint}</AppText>
          <Row title={t.newChat} hint={t.comingSoon} onPress={() => router.replace('/')} />
          <Row title={t.history} hint={t.comingSoon} />
          <Row title={t.settings} hint={t.comingSoon} />
          <Row
            title={t.language}
            hint={lang === 'zh' ? '中文 / English' : 'English / 中文'}
            onPress={() => setLang(lang === 'zh' ? 'en' : 'zh')}
          />
        </View>
      </SafeAreaView>
    </View>
  );
}

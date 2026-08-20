import { useGSAP } from '@gsap/react';
import { useRouter } from 'expo-router';
import gsap from 'gsap';
import { useEffect, useState } from 'react';
import { AccessibilityInfo, KeyboardAvoidingView, Platform, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppHeader } from '@/components/AppHeader';
import { Composer } from '@/components/Composer';
import { GradientBackdrop } from '@/components/GradientBackdrop';
import { RobotMark } from '@/components/RobotMark';
import { fetchMe, type Me } from '@/lib/api';
import { AppText } from '@/lib/fonts';
import { useI18n } from '@/lib/i18n';
import { useAppLayout } from '@/lib/layout';

gsap.registerPlugin(useGSAP);

export default function HomeScreen() {
  const router = useRouter();
  const { t } = useI18n();
  const { robot, titleSize, isCompact, insets, padX } = useAppLayout();
  const [me, setMe] = useState<Me>({ promptsLeft: 56, model: 'ChatGpt 5.7' });
  const [floatY, setFloatY] = useState(0);

  useEffect(() => {
    fetchMe().then(setMe).catch(() => undefined);
  }, []);

  useGSAP(() => {
    const proxy = { y: 0 };
    let tween: gsap.core.Tween | undefined;
    let cancelled = false;

    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (cancelled || reduce) return;
      tween = gsap.to(proxy, {
        y: 8,
        duration: 2.4,
        yoyo: true,
        repeat: -1,
        ease: 'sine.inOut',
        onUpdate: () => setFloatY(proxy.y),
      });
    });

    return () => {
      cancelled = true;
      tween?.kill();
    };
  }, []);

  return (
    <View className="flex-1">
      <GradientBackdrop />
      <SafeAreaView className="flex-1" edges={['top']}>
        <KeyboardAvoidingView
          className="flex-1"
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <AppHeader title={t.appName} left="menu" />

          <View className="flex-1 items-center justify-center" style={{ paddingHorizontal: padX }}>
            <View
              className={isCompact ? 'mb-4' : 'mb-7'}
              style={{ transform: [{ translateY: floatY }] }}>
              <RobotMark size={robot} />
            </View>
            <AppText
              className="text-center font-semibold text-ink"
              style={{ fontSize: titleSize, lineHeight: titleSize * 1.25 }}>
              {t.heroBefore}
              <AppText className="font-semibold text-accent" style={{ fontSize: titleSize }}>
                {t.heroAccent}
              </AppText>
              {t.heroAfter}
            </AppText>
          </View>

          <View style={{ paddingBottom: Math.max(insets.bottom, 12) + 8 }}>
            <Composer
              variant="home"
              promptsLeft={me.promptsLeft}
              onSend={(text) =>
                router.push(`/chat?q=${encodeURIComponent(text)}`)
              }
            />
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

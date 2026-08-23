import { useGSAP } from '@gsap/react';
import { useRouter } from 'expo-router';
import gsap from 'gsap';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Keyboard, KeyboardAvoidingView, Platform, Pressable, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppHeader } from '@/components/AppHeader';
import { Composer } from '@/components/Composer';
import { GradientBackdrop } from '@/components/GradientBackdrop';
import { ChillKawaHero } from '@/components/ChillKawaHero';
import { GradientText } from '@/components/GradientText';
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
  const [inputActive, setInputActive] = useState(false);
  const [keyboardInset, setKeyboardInset] = useState(0);
  const [heroPose, setHeroPose] = useState({ o: 1, y: 0 });
  const [robotPose, setRobotPose] = useState({ y: 0, s: 1 });
  const floatTween = useRef<gsap.core.Tween | undefined>(undefined);
  const composerDismissRef = useRef<(() => void) | null>(null);
  const robotActiveY = 28;

  const dismissComposer = useCallback(() => {
    if (keyboardInset > 0 || inputActive) {
      composerDismissRef.current?.();
    }
  }, [inputActive, keyboardInset]);

  useEffect(() => {
    fetchMe().then(setMe).catch(() => undefined);
  }, []);

  useEffect(() => {
    const onShow = (height: number) => {
      setKeyboardInset(height);
      setInputActive(true);
    };
    const onHide = () => {
      setKeyboardInset(0);
    };

    const subs = [
      Keyboard.addListener('keyboardWillShow', (event) => onShow(event.endCoordinates.height)),
      Keyboard.addListener('keyboardDidShow', (event) => onShow(event.endCoordinates.height)),
      Keyboard.addListener('keyboardWillHide', onHide),
      Keyboard.addListener('keyboardDidHide', onHide),
    ];

    return () => {
      subs.forEach((sub) => sub.remove());
    };
  }, []);

  useGSAP(() => {
    const proxy = { y: 0 };
    let cancelled = false;

    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (cancelled || reduce || inputActive) return;
      floatTween.current = gsap.to(proxy, {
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
      floatTween.current?.kill();
    };
  }, { dependencies: [inputActive] });

  useGSAP(
    () => {
      floatTween.current?.kill();
      if (inputActive) setFloatY(0);

      const hero = { o: heroPose.o, y: heroPose.y };
      const robot = { y: robotPose.y, s: robotPose.s };

      const heroTween = gsap.to(hero, {
        o: inputActive ? 0 : 1,
        y: inputActive ? -28 : 0,
        duration: 0.45,
        ease: 'power3.out',
        onUpdate: () => setHeroPose({ o: hero.o, y: hero.y }),
      });

      const robotTween = gsap.to(robot, {
        y: inputActive ? robotActiveY : 0,
        s: inputActive ? 0.9 : 1,
        duration: 0.5,
        ease: 'power3.out',
        onUpdate: () => setRobotPose({ y: robot.y, s: robot.s }),
      });

      return () => {
        heroTween.kill();
        robotTween.kill();
      };
    },
    { dependencies: [inputActive, robotActiveY] },
  );

  return (
    <View className="flex-1">
      <GradientBackdrop active={inputActive} />
      <SafeAreaView className="flex-1" edges={['top']}>
        <View className="flex-1">
          <KeyboardAvoidingView
            className="flex-1"
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            enabled={false}
            keyboardVerticalOffset={Platform.OS === 'ios' ? 8 : 0}>
            <AppHeader title={t.appName} left="menu" />

            <Pressable
              style={{
                flex: 1,
                width: '100%',
                alignItems: 'center',
                justifyContent: inputActive ? 'flex-start' : 'center',
                paddingTop: inputActive ? 36 : 0,
              }}
              onPress={dismissComposer}
              accessible={false}>
              <View
                style={{
                  transform: [
                    { translateY: robotPose.y + (inputActive ? 0 : floatY) },
                    { scale: robotPose.s },
                  ],
                }}>
                <ChillKawaHero size={robot} />
              </View>

              <View
                pointerEvents="none"
                className={isCompact ? 'mt-4' : 'mt-7'}
                style={{
                  opacity: heroPose.o,
                  transform: [{ translateY: heroPose.y }],
                }}>
                <View
                  style={{
                    flexDirection: 'row',
                    flexWrap: 'wrap',
                    justifyContent: 'center',
                    alignItems: 'center',
                  }}>
                  <AppText
                    className="text-center font-semibold text-ink"
                    style={{ fontSize: titleSize, lineHeight: titleSize * 1.25 }}>
                    {t.heroBefore}
                  </AppText>
                  <GradientText
                    colors={['#B56BFF', '#E879F9']}
                    style={{ fontSize: titleSize, fontWeight: '600', lineHeight: titleSize * 1.25 }}>
                    {t.heroAccent}
                  </GradientText>
                  <AppText
                    className="text-center font-semibold text-ink"
                    style={{ fontSize: titleSize, lineHeight: titleSize * 1.25 }}>
                    {t.heroAfter}
                  </AppText>
                </View>
              </View>
            </Pressable>
          </KeyboardAvoidingView>

          <View
            style={{
              paddingHorizontal: padX,
              marginBottom:
                keyboardInset > 0 ? keyboardInset + 16 : Math.max(insets.bottom, 8) + 2,
            }}>
            <Composer
              variant="home"
              active={inputActive}
              onActiveChange={setInputActive}
              dismissRef={composerDismissRef}
              promptsLeft={me.promptsLeft}
              modelName={me.model}
              onSend={(text) => router.push(`/chat?q=${encodeURIComponent(text)}`)}
            />
          </View>
        </View>
      </SafeAreaView>
    </View>
  );
}

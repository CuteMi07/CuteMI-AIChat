import { LinearGradient } from 'expo-linear-gradient';
import { type ReactNode, useState } from 'react';
import { Alert, Platform, Pressable, TextInput, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { ScalePress } from '@/components/AppHeader';
import { AppText } from '@/lib/fonts';
import { useI18n } from '@/lib/i18n';
import { useAppLayout } from '@/lib/layout';

type Props = {
  variant: 'home' | 'chat';
  promptsLeft?: number;
  onSend: (text: string) => void;
};

function ActionDot({ label, children }: { label: string; children: ReactNode }) {
  const { t } = useI18n();
  return (
    <Pressable
      accessibilityLabel={label}
      onPress={() => Alert.alert(t.comingSoon, t.placeholderHint)}
      style={{
        width: 42,
        height: 42,
        borderRadius: 21,
        backgroundColor: '#E4E4E6',
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      {children}
    </Pressable>
  );
}

function PlusIcon() {
  return (
    <Svg width={18} height={18} viewBox="0 0 18 18">
      <Path
        d="M9 3.6v10.8M3.6 9h10.8"
        stroke="#1A1A1A"
        strokeWidth={1.8}
        strokeLinecap="round"
      />
    </Svg>
  );
}

function SparkleIcon() {
  return (
    <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 3.2 13.7 9.2 19.8 11 13.7 12.8 12 18.8 10.3 12.8 4.2 11 10.3 9.2 12 3.2Z"
        stroke="#1A1A1A"
        strokeWidth={1.6}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function LinkIcon() {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
      <Path
        d="M10 13a5 5 0 0 0 7.54.54l1.92-1.92a5 5 0 0 0-7.07-7.07L11 5.9"
        stroke="#1A1A1A"
        strokeWidth={1.8}
        strokeLinecap="round"
      />
      <Path
        d="M14 11a5 5 0 0 0-7.54-.54L4.54 12.38a5 5 0 0 0 7.07 7.07L13 18.1"
        stroke="#1A1A1A"
        strokeWidth={1.8}
        strokeLinecap="round"
      />
    </Svg>
  );
}

function MicIcon() {
  return (
    <Svg width={16} height={18} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 15a3.5 3.5 0 0 0 3.5-3.5v-6a3.5 3.5 0 1 0-7 0v6A3.5 3.5 0 0 0 12 15Z"
        stroke="#1A1A1A"
        strokeWidth={1.8}
      />
      <Path
        d="M6 11.5a6 6 0 0 0 12 0M12 17.5v3"
        stroke="#1A1A1A"
        strokeWidth={1.8}
        strokeLinecap="round"
      />
    </Svg>
  );
}

function DashedCircleIcon() {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 3.6a8.4 8.4 0 1 1 0 16.8 8.4 8.4 0 0 1 0-16.8Z"
        stroke="#1A1A1A"
        strokeWidth={1.7}
        strokeDasharray="2.6 3.1"
      />
    </Svg>
  );
}

export function Composer({ variant, promptsLeft = 56, onSend }: Props) {
  const { t } = useI18n();
  const { composerWidth } = useAppLayout();
  const [value, setValue] = useState('');

  const submit = () => {
    const next = value.trim();
    if (!next) return;
    onSend(next);
    setValue('');
  };

  return (
    <View
      style={{
        width: composerWidth,
        alignSelf: 'center',
        borderRadius: 36,
        padding: 5,
        backgroundColor: '#FFFFFF',
        shadowColor: '#B7A4D6',
        shadowOpacity: 0.22,
        shadowRadius: 16,
        shadowOffset: { width: 0, height: 6 },
      }}>
      <LinearGradient
        colors={['#C5E6FF', '#E4D4FA', '#F7C6E6']}
        locations={[0, 0.5, 1]}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={{
          borderRadius: 31,
          paddingHorizontal: 7,
          paddingTop: variant === 'home' ? 14 : 7,
          paddingBottom: 7,
        }}>
        {variant === 'home' ? (
          <View className="mb-2.5 flex-row items-center justify-between px-3.5">
            <AppText className="text-[13px] text-[#3A3A3A]">{t.promptsLeft(promptsLeft)}</AppText>
            <AppText className="text-[13px] text-[#3A3A3A]">{t.modelBy}</AppText>
          </View>
        ) : null}

        <View
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: 26,
            paddingHorizontal: 16,
            paddingTop: 16,
            paddingBottom: 14,
          }}>
          <View className="mb-3 flex-row items-center">
            <View className="mr-2">
              <SparkleIcon />
            </View>
            <TextInput
              value={value}
              onChangeText={setValue}
              placeholder={t.placeholder}
              placeholderTextColor="#B5B5B5"
              onSubmitEditing={submit}
              blurOnSubmit
              returnKeyType="send"
              underlineColorAndroid="transparent"
              selectionColor="#C9B4F4"
              style={{
                flex: 1,
                paddingVertical: 4,
                fontSize: 16,
                color: '#1A1A1A',
                borderWidth: 0,
                ...(Platform.OS === 'web'
                  ? ({
                      outlineWidth: 0,
                      outlineStyle: 'none',
                      outlineColor: 'transparent',
                      boxShadow: 'none',
                    } as Record<string, string | number>)
                  : {}),
              }}
            />
          </View>

          <View className="flex-row items-center justify-between">
            <View className="flex-row" style={{ gap: 10 }}>
              <ActionDot label="add">
                <PlusIcon />
              </ActionDot>
              <ActionDot label="mode">
                <DashedCircleIcon />
              </ActionDot>
              <ActionDot label="link">
                <LinkIcon />
              </ActionDot>
              <ActionDot label="mic">
                <MicIcon />
              </ActionDot>
            </View>

            <ScalePress onPress={submit} accessibilityLabel="send">
              <LinearGradient
                colors={['#B7D8FF', '#E9C8F6', '#F6C2DC']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={{ padding: 3.5, borderRadius: 999 }}>
                <View
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: 21,
                    backgroundColor: '#111111',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                  <AppText className="text-[18px] text-white">✓</AppText>
                </View>
              </LinearGradient>
            </ScalePress>
          </View>
        </View>
      </LinearGradient>
    </View>
  );
}

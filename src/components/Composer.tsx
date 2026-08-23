import { useGSAP } from '@gsap/react';
import { LinearGradient } from 'expo-linear-gradient';
import gsap from 'gsap';
import { type ReactNode, useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { Alert, Image, Keyboard, Platform, Pressable, TextInput, View, type TextInput as TextInputType } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import Svg, { Path } from 'react-native-svg';

import { ScalePress } from '@/components/AppHeader';
import { formatApiError } from '@/lib/errors';
import { AppText } from '@/lib/fonts';
import { useI18n } from '@/lib/i18n';
import { useAppLayout } from '@/lib/layout';

gsap.registerPlugin(useGSAP);

const SHELL_GRADIENT = ['#A2D8FF', '#FFAED4'] as const;
const ACTION_PINK = '#FFD9D9';
const SEND_RING = ['#CAE9FE', '#EFC1D7'] as const;

type SendOptions = { attachments?: string[]; webSearch?: boolean; imageUri?: string };

type Props = {
  variant: 'home' | 'chat';
  promptsLeft?: number;
  modelName?: string;
  active?: boolean;
  onActiveChange?: (active: boolean) => void;
  dismissRef?: RefObject<(() => void) | null>;
  onSend: (text: string, options?: SendOptions) => void;
};

function ActionDot({
  label,
  children,
  onPress,
}: {
  label: string;
  children: ReactNode;
  onPress?: () => void;
}) {
  const { t } = useI18n();
  return (
    <Pressable
      accessibilityLabel={label}
      onPress={onPress ?? (() => Alert.alert(t.comingSoon, t.placeholderHint))}
      style={{
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: ACTION_PINK,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <View style={{ width: 18, height: 18, alignItems: 'center', justifyContent: 'center' }}>
        {children}
      </View>
    </Pressable>
  );
}

function PinkDot({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Pressable
      accessibilityLabel={label}
      style={{
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: ACTION_PINK,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <View style={{ width: 18, height: 18, alignItems: 'center', justifyContent: 'center' }}>
        {children}
      </View>
    </Pressable>
  );
}

function PlusIcon({ size = 16 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 18 18" fill="none">
      <Path
        d="M9 4.5v9M4.5 9h9"
        stroke="#1E1E1E"
        strokeWidth={1.75}
        strokeLinecap="round"
      />
    </Svg>
  );
}

function SparkleIcon() {
  return (
    <Svg width={14} height={14} viewBox="24 10 10 10" fill="none">
      <Path
        d="M28.3525 11.582C29.2292 13.3426 30.6557 14.7694 32.416 15.6465C30.6558 16.5235 29.2293 17.9505 28.3525 19.7109C27.4756 17.9504 26.0496 16.5233 24.2891 15.6465C26.0497 14.7696 27.4757 13.3427 28.3525 11.582Z"
        stroke="#1A1A1A"
        strokeWidth={1.2}
      />
      <Path
        d="M32.8105 10.9775C32.8766 11.0524 32.9467 11.1234 33.0215 11.1895C32.9467 11.2555 32.8766 11.3266 32.8105 11.4014C32.7442 11.3262 32.6728 11.2558 32.5977 11.1895C32.6728 11.1231 32.7442 11.0527 32.8105 10.9775Z"
        stroke="#1A1A1A"
        strokeWidth={1.2}
      />
    </Svg>
  );
}

function CameraIcon() {
  return (
    <Svg width={18} height={18} viewBox="81 78 15 15" fill="none">
      <Path
        d="M95.375 89.875C95.375 90.2065 95.2433 90.5245 95.0089 90.7589C94.7745 90.9933 94.4565 91.125 94.125 91.125H82.875C82.5435 91.125 82.2255 90.9933 81.9911 90.7589C81.7567 90.5245 81.625 90.2065 81.625 89.875V83C81.625 82.6685 81.7567 82.3505 81.9911 82.1161C82.2255 81.8817 82.5435 81.75 82.875 81.75H85.375L86.625 79.875H90.375L91.625 81.75H94.125C94.4565 81.75 94.7745 81.8817 95.0089 82.1161C95.2433 82.3505 95.375 82.6685 95.375 83V89.875Z"
        stroke="#1E1E1E"
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M88.5 88.625C89.8807 88.625 91 87.5057 91 86.125C91 84.7443 89.8807 83.625 88.5 83.625C87.1193 83.625 86 84.7443 86 86.125C86 87.5057 87.1193 88.625 88.5 88.625Z"
        stroke="#1E1E1E"
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function LinkIcon() {
  return (
    <Svg width={16} height={16} viewBox="127 78 16 16" fill="none">
      <Path
        d="M133.667 86.6667C133.953 87.0494 134.318 87.3661 134.738 87.5953C135.157 87.8245 135.621 87.9607 136.098 87.9949C136.575 88.029 137.053 87.9602 137.501 87.7932C137.949 87.6261 138.355 87.3647 138.693 87.0267L140.693 85.0267C141.301 84.398 141.637 83.556 141.629 82.682C141.621 81.808 141.271 80.972 140.653 80.3539C140.035 79.7359 139.199 79.3853 138.325 79.3778C137.451 79.3702 136.609 79.7061 135.98 80.3133L134.833 81.4533M136.333 85.3333C136.047 84.9506 135.682 84.6339 135.262 84.4047C134.843 84.1755 134.379 84.0393 133.902 84.0051C133.425 83.971 132.947 84.0398 132.499 84.2068C132.051 84.3739 131.645 84.6353 131.307 84.9733L129.307 86.9733C128.699 87.602 128.364 88.444 128.371 89.318C128.379 90.192 128.729 91.028 129.347 91.6461C129.965 92.2641 130.801 92.6147 131.675 92.6222C132.549 92.6298 133.391 92.2939 134.02 91.6867L135.16 90.5467"
        stroke="#1E1E1E"
        strokeWidth={1.33333}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function MicIcon() {
  return (
    <Svg width={14} height={16} viewBox="176 77 10 16" fill="none">
      <Path
        d="M176.125 84.25V85.5C176.125 86.6603 176.586 87.7731 177.406 88.5936C178.227 89.4141 179.34 89.875 180.5 89.875C181.66 89.875 182.773 89.4141 183.594 88.5936C184.414 87.7731 184.875 86.6603 184.875 85.5V84.25M180.5 89.875V92.375M178 92.375H183M180.5 78.625C180.003 78.625 179.526 78.8225 179.174 79.1742C178.823 79.5258 178.625 80.0027 178.625 80.5V85.5C178.625 85.9973 178.823 86.4742 179.174 86.8258C179.526 87.1775 180.003 87.375 180.5 87.375C180.997 87.375 181.474 87.1775 181.826 86.8258C182.177 86.4742 182.375 85.9973 182.375 85.5V80.5C182.375 80.0027 182.177 79.5258 181.826 79.1742C181.474 78.8225 180.997 78.625 180.5 78.625Z"
        stroke="#1E1E1E"
        strokeWidth={1.25}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function WebIcon({ active }: { active?: boolean }) {
  return (
    <Svg width={16} height={16} viewBox="0 0 16 16" fill="none">
      <Path
        d="M8 14.5A6.5 6.5 0 1 0 8 1.5a6.5 6.5 0 0 0 0 13Z"
        stroke={active ? '#7C5CFF' : '#1E1E1E'}
        strokeWidth={1.4}
      />
      <Path d="M1.5 8h13M8 1.5c2 2.2 2 10.3 0 12.5M8 1.5c-2 2.2-2 10.3 0 12.5" stroke={active ? '#7C5CFF' : '#1E1E1E'} strokeWidth={1.2} />
    </Svg>
  );
}

function CheckIcon() {
  return (
    <Svg width={16} height={12} viewBox="303 76 22 22" fill="none">
      <Path
        d="M311.458 96.8965C310.895 96.8965 310.419 96.6615 310.029 96.1914L303.86 88.6118C303.705 88.4325 303.594 88.2562 303.526 88.083C303.458 87.9036 303.424 87.7212 303.424 87.5356C303.424 87.1213 303.56 86.7811 303.832 86.5151C304.11 86.243 304.463 86.1069 304.89 86.1069C305.372 86.1069 305.777 86.3141 306.105 86.7285L311.412 93.3618L321.83 76.9224C322.003 76.644 322.189 76.4461 322.387 76.3286C322.585 76.2111 322.829 76.1523 323.12 76.1523C323.54 76.1523 323.887 76.2853 324.159 76.5513C324.431 76.8172 324.567 77.1605 324.567 77.5811C324.567 77.7357 324.539 77.8965 324.483 78.0635C324.428 78.2305 324.338 78.4098 324.214 78.6016L312.887 96.1543C312.72 96.4017 312.516 96.5872 312.274 96.7109C312.039 96.8346 311.767 96.8965 311.458 96.8965Z"
        fill="#FFFFFF"
      />
    </Svg>
  );
}

function SendButton({ onPress }: { onPress: () => void }) {
  return (
    <ScalePress onPress={onPress} accessibilityLabel="send">
      <LinearGradient
        colors={[...SEND_RING]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={{ padding: 4, borderRadius: 999 }}>
        <View
          style={{
            width: 36,
            height: 36,
            borderRadius: 18,
            backgroundColor: '#111111',
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <CheckIcon />
        </View>
      </LinearGradient>
    </ScalePress>
  );
}

const inputStyle = {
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
};

export function Composer({
  variant,
  promptsLeft = 56,
  modelName = 'ChatGpt 5.7',
  active = false,
  onActiveChange,
  dismissRef,
  onSend,
}: Props) {
  const { t } = useI18n();
  const { composerWidth } = useAppLayout();
  const [value, setValue] = useState('');
  const inputRef = useRef<TextInputType>(null);
  const [shellH, setShellH] = useState(220);
  const [chromeO, setChromeO] = useState(1);
  const [webSearch, setWebSearch] = useState(false);
  const [pendingAttachments, setPendingAttachments] = useState<string[]>([]);
  const [previewUri, setPreviewUri] = useState<string | null>(null);

  const pickImage = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert(t.comingSoon, 'Photo permission required');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.85,
    });
    if (result.canceled || !result.assets[0]) return;
    const asset = result.assets[0];
    setPreviewUri(asset.uri);
    try {
      const { uploadImage } = await import('@/lib/api');
      const uploaded = await uploadImage(asset.uri, asset.mimeType ?? 'image/jpeg');
      setPendingAttachments([uploaded.id]);
    } catch (err) {
      Alert.alert(t.connectionError, formatApiError(err));
      setPreviewUri(null);
      setPendingAttachments([]);
    }
  };

  const submit = () => {
    const next = value.trim();
    if (!next && pendingAttachments.length === 0) return;
    const text = next || t.describeImage;
    onSend(text, {
      attachments: pendingAttachments.length ? pendingAttachments : undefined,
      webSearch,
      imageUri: previewUri ?? undefined,
    });
    setValue('');
    setPendingAttachments([]);
    setPreviewUri(null);
    inputRef.current?.blur();
    onActiveChange?.(false);
  };

  const openComposer = () => {
    inputRef.current?.focus();
  };

  const handleFocus = () => {
    onActiveChange?.(true);
  };

  const handleBlur = () => {
    if (variant !== 'home' || value.trim()) return;
    onActiveChange?.(false);
  };

  const dismiss = useCallback(() => {
    inputRef.current?.blur();
    Keyboard.dismiss();
  }, []);

  useEffect(() => {
    if (!dismissRef) return;
    dismissRef.current = dismiss;
    return () => {
      dismissRef.current = null;
    };
  }, [dismissRef, dismiss]);

  useEffect(() => {
    if (!active || variant !== 'home') return;
    const hide = Keyboard.addListener('keyboardDidHide', () => {
      if (!value.trim()) onActiveChange?.(false);
    });
    return () => hide.remove();
  }, [active, variant, value, onActiveChange]);

  useGSAP(
    () => {
      const metrics = { h: shellH, o: chromeO };
      const tween = gsap.to(metrics, {
        h: active ? 68 : 220,
        o: active ? 0 : 1,
        duration: 0.42,
        ease: 'power3.out',
        onUpdate: () => {
          setShellH(metrics.h);
          setChromeO(metrics.o);
        },
      });
      return () => {
        tween.kill();
      };
    },
    { dependencies: [active] },
  );

  if (variant === 'home') {
    return (
      <View style={{ width: composerWidth, alignSelf: 'center', height: shellH }}>
        <LinearGradient
          colors={[...SHELL_GRADIENT]}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={{
            borderRadius: 28,
            padding: 4,
            shadowColor: '#000000',
            shadowOpacity: 0.12,
            shadowRadius: 4,
            shadowOffset: { width: 0, height: 4 },
          }}>
          <View
            style={{
              borderRadius: 24,
              paddingHorizontal: 12,
              paddingTop: active ? 8 : 14,
              paddingBottom: 8,
            }}>
            <View
              style={{
                opacity: chromeO,
                maxHeight: active ? 0 : 32,
                overflow: 'hidden',
                marginBottom: active ? 0 : 10,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingHorizontal: 4,
              }}>
              <AppText className="text-[13px] text-[#1A1A1A]">{t.promptsLeft(promptsLeft)}</AppText>
              <AppText className="text-[13px] text-[#1A1A1A]">By {modelName}</AppText>
            </View>

            <View
              style={{
                backgroundColor: '#FFFFFF',
                borderRadius: active ? 29 : 20,
                paddingHorizontal: active ? 8 : 16,
                paddingVertical: active ? 0 : 12,
              }}>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 8,
                  minHeight: active ? 52 : undefined,
                  paddingVertical: active ? 0 : 2,
                }}>
                {active ? (
                  <PinkDot label="camera">
                    <CameraIcon />
                  </PinkDot>
                ) : null}
                <Pressable onPress={openComposer} hitSlop={6} accessibilityLabel={t.placeholder}>
                  <SparkleIcon />
                </Pressable>
                <TextInput
                  ref={inputRef}
                  value={value}
                  onChangeText={setValue}
                  placeholder={t.placeholder}
                  placeholderTextColor="#8A8A8A"
                  onFocus={handleFocus}
                  onBlur={handleBlur}
                  onSubmitEditing={submit}
                  blurOnSubmit={false}
                  returnKeyType="send"
                  underlineColorAndroid="transparent"
                  selectionColor="#C9B4F4"
                  style={inputStyle}
                />
                {active ? (
                  <Pressable
                    accessibilityLabel="add"
                    onPress={() => Alert.alert(t.comingSoon, t.placeholderHint)}
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 20,
                      backgroundColor: ACTION_PINK,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}>
                    <View
                      style={{
                        width: 18,
                        height: 18,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}>
                      <PlusIcon />
                    </View>
                  </Pressable>
                ) : null}
              </View>

              <View
                style={{
                  opacity: chromeO,
                  maxHeight: active ? 0 : 56,
                  overflow: 'hidden',
                  marginTop: active ? 0 : 12,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}>
                <View className="flex-row" style={{ gap: 10 }}>
                  <ActionDot label="add">
                    <PlusIcon />
                  </ActionDot>
                  <ActionDot label="camera">
                    <CameraIcon />
                  </ActionDot>
                  <ActionDot label="link">
                    <LinkIcon />
                  </ActionDot>
                  <ActionDot label="mic">
                    <MicIcon />
                  </ActionDot>
                </View>
                <SendButton onPress={submit} />
              </View>
            </View>
          </View>
        </LinearGradient>
      </View>
    );
  }

  return (
    <LinearGradient
      colors={[...SHELL_GRADIENT]}
      start={{ x: 0, y: 0.5 }}
      end={{ x: 1, y: 0.5 }}
      style={{
        width: composerWidth,
        alignSelf: 'center',
        borderRadius: 28,
        padding: 4,
      }}>
      <View
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: 20,
          paddingHorizontal: 16,
          paddingTop: 14,
          paddingBottom: 12,
        }}>
        <View className="mb-3 flex-row items-center">
          <Pressable
            accessibilityLabel={t.webSearch}
            onPress={() => setWebSearch((v) => !v)}
            style={{
              marginRight: 8,
              width: 32,
              height: 32,
              borderRadius: 16,
              backgroundColor: webSearch ? '#EDE4FF' : 'transparent',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <WebIcon active={webSearch} />
          </Pressable>
          <View className="mr-2">
            <SparkleIcon />
          </View>
          <TextInput
            value={value}
            onChangeText={setValue}
            placeholder={t.placeholder}
            placeholderTextColor="#8A8A8A"
            onSubmitEditing={submit}
            blurOnSubmit
            returnKeyType="send"
            underlineColorAndroid="transparent"
            selectionColor="#C9B4F4"
            style={inputStyle}
          />
        </View>

        {previewUri ? (
          <View style={{ marginBottom: 10 }}>
            <Image source={{ uri: previewUri }} style={{ width: 72, height: 72, borderRadius: 12 }} />
          </View>
        ) : null}

        <View className="flex-row items-center justify-between">
          <View className="flex-row" style={{ gap: 10 }}>
            <ActionDot label="add">
              <PlusIcon />
            </ActionDot>
            <ActionDot label="camera" onPress={pickImage}>
              <CameraIcon />
            </ActionDot>
            <ActionDot label="link">
              <LinkIcon />
            </ActionDot>
            <ActionDot label="mic">
              <MicIcon />
            </ActionDot>
          </View>

          <SendButton onPress={submit} />
        </View>
      </View>
    </LinearGradient>
  );
}

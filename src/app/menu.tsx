import { useRouter, useFocusEffect } from 'expo-router';
import MaskedView from '@react-native-masked-view/masked-view';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import gsap from 'gsap';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';

import {
  BellIcon,
  ChatHistoryIcon,
  CloudIcon,
  CreateIcon,
  NewChatIcon,
  SearchIcon,
  SettingsIcon,
  SkillIcon,
} from '@/components/MenuIcons';
import { SidebarBackdrop } from '@/components/SidebarBackdrop';
import { AppText } from '@/lib/fonts';
import { fetchHistory, searchHistory, type HistoryItem } from '@/lib/history';
import { onSessionsChanged } from '@/lib/session-events';
import { useI18n } from '@/lib/i18n';
import { useAppLayout } from '@/lib/layout';

const agentLogo = require('../assets/brand/agent-logo.png');
const sidebarCatAvatar = require('../assets/menu/sidebar-cat-avatar.jpg');

const SCRIM_BLUR_MASK = ['transparent', 'rgba(0,0,0,0.3)', 'black'] as const;
const SCRIM_BLUR_MASK_LOCATIONS = [0, 0.1, 0.22] as const;
const SCRIM_WHITE = ['rgba(255,255,255,0)', 'rgba(255,255,255,0.08)', 'rgba(255,255,255,0.18)'] as const;
const SCRIM_WHITE_LOCATIONS = [0, 0.16, 1] as const;

type MenuKey = 'myAgent' | 'skill' | 'create' | 'cloud';

function MenuRow({
  label,
  active,
  icon,
  onPress,
}: {
  label: string;
  active?: boolean;
  icon: ReactNode;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={{
        marginBottom: 10,
        borderRadius: 12,
        backgroundColor: active ? '#FFD9D9' : 'transparent',
        paddingHorizontal: 14,
        paddingVertical: 12,
        flexDirection: 'row',
        alignItems: 'center',
      }}>
      <View
        style={{
          width: 34,
          height: 34,
          marginRight: 12,
          alignItems: 'center',
          justifyContent: 'center',
          ...(active
            ? {
                borderRadius: 17,
                backgroundColor: '#FFFFFF',
              }
            : null),
        }}>
        {icon}
      </View>
      <AppText className="text-[16px] font-semibold text-ink">{label}</AppText>
    </Pressable>
  );
}

function SidebarCatAvatar({ size }: { size: number }) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        overflow: 'hidden',
        backgroundColor: '#FFFFFF',
        borderWidth: 2,
        borderColor: 'rgba(255,255,255,0.95)',
      }}>
      <Image
        source={sidebarCatAvatar}
        style={{ width: size, height: size }}
        resizeMode="cover"
      />
    </View>
  );
}

export default function MenuScreen() {
  const router = useRouter();
  const { t } = useI18n();
  const { width } = useWindowDimensions();
  const { insets, padX } = useAppLayout();
  const [query, setQuery] = useState('');
  const [active, setActive] = useState<MenuKey>('myAgent');
  const [slideX, setSlideX] = useState(0);
  const [scrimOpacity, setScrimOpacity] = useState(0);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const closingRef = useRef(false);
  const slideOffset = useRef({ x: 0, o: 0 });

  const panelW = Math.round(width * 0.8);
  const filtered = useMemo(() => searchHistory(history, query), [history, query]);

  const loadHistory = useCallback(() => {
    fetchHistory()
      .then(setHistory)
      .catch(() => setHistory([]));
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadHistory();
    }, [loadHistory]),
  );

  useEffect(() => {
    return onSessionsChanged(loadHistory);
  }, [loadHistory]);

  useEffect(() => {
    slideOffset.current.x = -width;
    slideOffset.current.o = 0;
    setSlideX(-width);
    setScrimOpacity(0);
    closingRef.current = false;

    gsap.to(slideOffset.current, {
      x: 0,
      o: 1,
      duration: 0.42,
      ease: 'power3.out',
      onUpdate: () => {
        setSlideX(slideOffset.current.x);
        setScrimOpacity(slideOffset.current.o);
      },
    });
  }, [panelW, width]);

  const closeMenu = useCallback(
    (navigate?: () => void) => {
      if (closingRef.current) return;
      closingRef.current = true;

      gsap.to(slideOffset.current, {
        x: -width,
        o: 0,
        duration: 0.36,
        ease: 'power3.inOut',
        onUpdate: () => {
          setSlideX(slideOffset.current.x);
          setScrimOpacity(slideOffset.current.o);
        },
        onComplete: () => {
          router.back();
          if (navigate) {
            requestAnimationFrame(navigate);
          }
        },
      });
    },
    [router, width],
  );

  const goHome = () => closeMenu();

  return (
    <View style={{ flex: 1, overflow: 'hidden', backgroundColor: 'transparent' }}>
      <View
        style={{
          flexDirection: 'row',
          width,
          height: '100%',
          transform: [{ translateX: slideX }],
        }}>
        <View style={{ width: panelW, height: '100%', overflow: 'hidden' }}>
          <SidebarBackdrop />
          <View style={{ flex: 1, paddingTop: insets.top }}>
              <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{
                  paddingHorizontal: Math.max(padX, 18),
                  paddingTop: 12,
                  paddingBottom: 24,
                  flexGrow: 1,
                }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 22 }}>
                  <LinearGradient
                    colors={['#A2D8FF', '#FFAED4']}
                    start={{ x: 0, y: 0.5 }}
                    end={{ x: 1, y: 0.5 }}
                    style={{
                      flex: 1,
                      height: 52,
                      borderRadius: 26,
                      padding: 3,
                    }}>
                    <View
                      style={{
                        flex: 1,
                        borderRadius: 23,
                        backgroundColor: 'rgba(255,255,255,0.92)',
                        flexDirection: 'row',
                        alignItems: 'center',
                        paddingHorizontal: 14,
                      }}>
                      <SearchIcon />
                      <TextInput
                        value={query}
                        onChangeText={setQuery}
                        placeholder={t.searchHistory}
                        placeholderTextColor="#9A9A9A"
                        style={{
                          flex: 1,
                          marginLeft: 10,
                          fontSize: 15,
                          color: '#1A1A1A',
                          paddingVertical: 0,
                        }}
                      />
                    </View>
                  </LinearGradient>

                  <Pressable
                    accessibilityRole="button"
                    onPress={() => closeMenu(() => router.replace('/'))}
                    style={{
                      width: 52,
                      height: 52,
                      borderRadius: 26,
                      backgroundColor: '#FFD9D9',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}>
                    <NewChatIcon size={20} />
                  </Pressable>
                </View>

                <MenuRow
                  label="MyAgent"
                  active={active === 'myAgent'}
                  icon={<Image source={agentLogo} style={{ width: 24, height: 24 }} resizeMode="contain" />}
                  onPress={() => {
                    setActive('myAgent');
                    goHome();
                  }}
                />
                <MenuRow
                  label="Skill"
                  active={active === 'skill'}
                  icon={<SkillIcon />}
                  onPress={() => {
                    setActive('skill');
                    goHome();
                  }}
                />
                <MenuRow
                  label="Create"
                  active={active === 'create'}
                  icon={<CreateIcon />}
                  onPress={() => {
                    setActive('create');
                    goHome();
                  }}
                />
                <MenuRow
                  label="Cloud"
                  active={active === 'cloud'}
                  icon={<CloudIcon />}
                  onPress={() => {
                    setActive('cloud');
                    goHome();
                  }}
                />

                <View
                  style={{
                    height: 1,
                    backgroundColor: 'rgba(255,255,255,0.65)',
                    marginVertical: 18,
                  }}
                />

                <AppText className="text-[13px] font-semibold text-mute mb-2 px-3">
                  {t.history}
                </AppText>

                {filtered.length === 0 ? (
                  <AppText className="text-[14px] text-mute px-3 py-2">{t.historyEmpty}</AppText>
                ) : null}

                {filtered.map((item) => (
                  <Pressable
                    key={item.id}
                    onPress={() =>
                      closeMenu(() =>
                        router.replace(`/chat?sessionId=${encodeURIComponent(item.id)}`),
                      )
                    }
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      paddingHorizontal: 14,
                      paddingVertical: 10,
                    }}>
                    <View
                      style={{
                        width: 34,
                        height: 34,
                        marginRight: 12,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}>
                      <ChatHistoryIcon />
                    </View>
                    <AppText className="flex-1 text-[15px] text-ink">{item.title}</AppText>
                  </Pressable>
                ))}
              </ScrollView>

              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingHorizontal: Math.max(padX, 18),
                  paddingBottom: Math.max(insets.bottom, 10),
                  paddingTop: 8,
                }}>
                <SidebarCatAvatar size={54} />
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 22 }}>
                  <Pressable accessibilityRole="button" accessibilityLabel="notifications" hitSlop={8}>
                    <BellIcon />
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="settings"
                    hitSlop={8}
                    onPress={() => closeMenu(() => router.push('/settings'))}>
                    <SettingsIcon />
                  </Pressable>
                </View>
              </View>
            </View>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.close}
          onPress={() => closeMenu()}
          style={{ flex: 1, overflow: 'hidden', opacity: scrimOpacity }}>
          {Platform.OS === 'web' ? (
            <>
              <View
                style={[
                  StyleSheet.absoluteFill,
                  {
                    backgroundColor: 'rgba(255,255,255,0.08)',
                    backdropFilter: 'blur(8px)',
                    WebkitBackdropFilter: 'blur(8px)',
                  } as Record<string, string | number>,
                ]}
              />
              <LinearGradient
                colors={[...SCRIM_WHITE]}
                locations={[...SCRIM_WHITE_LOCATIONS]}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={StyleSheet.absoluteFill}
                pointerEvents="none"
              />
            </>
          ) : (
            <>
              <MaskedView
                style={StyleSheet.absoluteFill}
                maskElement={
                  <LinearGradient
                    colors={[...SCRIM_BLUR_MASK]}
                    locations={[...SCRIM_BLUR_MASK_LOCATIONS]}
                    start={{ x: 0, y: 0.5 }}
                    end={{ x: 1, y: 0.5 }}
                    style={StyleSheet.absoluteFill}
                  />
                }>
                <BlurView intensity={18} tint="light" style={StyleSheet.absoluteFill} />
              </MaskedView>
              <LinearGradient
                colors={[...SCRIM_WHITE]}
                locations={[...SCRIM_WHITE_LOCATIONS]}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={StyleSheet.absoluteFill}
                pointerEvents="none"
              />
            </>
          )}
        </Pressable>
      </View>
    </View>
  );
}

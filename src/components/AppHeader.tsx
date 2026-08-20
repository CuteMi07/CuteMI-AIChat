import { useRouter } from 'expo-router';
import { type ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { GlassCircleButton } from '@/components/GlassCircleButton';
import { UserAvatar } from '@/components/UserAvatar';
import { AppText } from '@/lib/fonts';
import { useAppLayout } from '@/lib/layout';

type Props = {
  title: string;
  left: 'menu' | 'back';
  showAvatar?: boolean;
};

function MenuGlyph() {
  return (
    <View className="items-center" style={{ gap: 3.5 }}>
      <View className="h-[2px] w-[16px] rounded-full bg-ink" />
      <View className="h-[2px] w-[16px] rounded-full bg-ink" />
      <View className="h-[2px] w-[16px] rounded-full bg-ink" />
    </View>
  );
}

function BackGlyph() {
  return (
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
  );
}

export function AppHeader({ title, left, showAvatar = true }: Props) {
  const router = useRouter();
  const { headerBtn, padX } = useAppLayout();

  return (
    <View
      className="flex-row items-center justify-between"
      style={{
        paddingHorizontal: padX,
        paddingTop: 18,
        paddingBottom: 8,
        overflow: 'visible',
      }}>
      <GlassCircleButton
        size={headerBtn}
        accessibilityLabel={left === 'menu' ? 'menu' : 'back'}
        onPress={() => (left === 'menu' ? router.push('/menu') : router.replace('/'))}>
        {left === 'menu' ? <MenuGlyph /> : <BackGlyph />}
      </GlassCircleButton>
      <AppText className="text-[17px] font-semibold text-ink">{title}</AppText>
      {showAvatar ? <UserAvatar size={headerBtn} /> : <View style={{ width: headerBtn }} />}
    </View>
  );
}

export function ScalePress({
  onPress,
  children,
  accessibilityLabel,
}: {
  onPress?: () => void;
  children: ReactNode;
  accessibilityLabel?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => ({ transform: [{ scale: pressed ? 0.94 : 1 }] })}>
      {children}
    </Pressable>
  );
}

import { type ReactNode } from 'react';
import { Platform, Pressable, View } from 'react-native';

type Props = {
  size: number;
  onPress?: () => void;
  children: ReactNode;
  accessibilityLabel: string;
};

export function GlassCircleButton({ size, onPress, children, accessibilityLabel }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        overflow: 'hidden',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(255,255,255,0.52)',
        borderWidth: 1.5,
        borderColor: 'rgba(255,255,255,0.95)',
        shadowColor: '#C9A8D8',
        shadowOpacity: 0.28,
        shadowRadius: 10,
        shadowOffset: { width: 0, height: 2 },
        ...(Platform.OS === 'web'
          ? ({
              backdropFilter: 'blur(14px)',
              WebkitBackdropFilter: 'blur(14px)',
            } as Record<string, string>)
          : {}),
      }}>
      <View className="items-center justify-center">{children}</View>
    </Pressable>
  );
}

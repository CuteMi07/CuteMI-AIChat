import MaskedView from '@react-native-masked-view/masked-view';
import { LinearGradient } from 'expo-linear-gradient';
import { type ReactNode } from 'react';
import { type TextStyle } from 'react-native';

import { AppText } from '@/lib/fonts';

type Props = {
  children: ReactNode;
  colors?: [string, string, ...string[]];
  style?: TextStyle;
};

export function GradientText({
  children,
  colors = ['#B56BFF', '#E879F9'],
  style,
}: Props) {
  return (
    <MaskedView
      style={{ flexShrink: 0 }}
      maskElement={<AppText style={style}>{children}</AppText>}>
      <LinearGradient colors={colors} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }}>
        <AppText style={[style, { opacity: 0 }]}>{children}</AppText>
      </LinearGradient>
    </MaskedView>
  );
}

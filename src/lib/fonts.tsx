import { Platform, Text, type TextProps } from 'react-native';

/** SF Pro on iOS, PingFang SC for CJK glyphs; Roboto on Android. */
export const appleFont = Platform.select({
  ios: undefined,
  android: 'sans-serif',
  default: undefined,
});

export const appleFontFamily = Platform.select({
  web: '-apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", "Hiragino Sans GB", system-ui, sans-serif',
  default: appleFont,
});

export function AppText({ style, ...rest }: TextProps) {
  return <Text {...rest} style={[{ fontFamily: appleFontFamily }, style]} />;
}

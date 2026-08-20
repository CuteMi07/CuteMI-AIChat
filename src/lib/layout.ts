import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** 390 is the design baseline; scale padding/type without breaking small phones. */
export function useAppLayout() {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const scale = Math.min(Math.max(width / 390, 0.86), 1.18);
  const padX = Math.max(20, Math.min(28, width * 0.055));
  const composerWidth = Math.min(width - padX * 2, 440);

  return {
    width,
    height,
    insets,
    scale,
    padX,
    composerWidth,
    headerBtn: Math.round(44 * Math.min(scale, 1.05)),
    robot: Math.round(Math.min(152, Math.max(width * 0.38, 120))),
    titleSize: Math.round(28 * scale),
    isCompact: height < 740,
  };
}

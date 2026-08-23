import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';

type Props = {
  active?: boolean;
};

/** Matches SidebarBackdrop so home/chat/menu share one gradient system. */
export function GradientBackdrop(_props: Props) {
  return (
    <View style={[StyleSheet.absoluteFill, { pointerEvents: 'none' }]}>
      <LinearGradient
        colors={['#FFAED4', '#F2B8E8', '#C8DFFE', '#A2D8FF']}
        locations={[0, 0.28, 0.62, 1]}
        start={{ x: 0.1, y: 0 }}
        end={{ x: 0.9, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <LinearGradient
        colors={['rgba(255,255,255,0.28)', 'transparent', 'rgba(255,255,255,0.12)']}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
    </View>
  );
}

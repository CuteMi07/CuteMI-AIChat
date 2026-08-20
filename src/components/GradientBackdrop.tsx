import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';

export function GradientBackdrop() {
  return (
    <View style={[StyleSheet.absoluteFill, { pointerEvents: 'none' }]}>
      <LinearGradient
        colors={['#F7C4E0', '#E4C7F4', '#D5D8F8', '#D7F0E4', '#F3F0C9']}
        locations={[0, 0.22, 0.48, 0.74, 1]}
        start={{ x: 0.15, y: 0 }}
        end={{ x: 0.9, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <LinearGradient
        colors={['rgba(255,255,255,0.18)', 'transparent', 'rgba(255,220,240,0.28)']}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.2, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
    </View>
  );
}

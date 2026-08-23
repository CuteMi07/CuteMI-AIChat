import { LinearGradient } from 'expo-linear-gradient';
import { Image, View } from 'react-native';

const logo = require('../assets/brand/agent-logo.png');

export function RobotMark({ size = 128 }: { size?: number }) {
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <LinearGradient
        colors={['rgba(244,244,244,0.95)', 'rgba(255,255,255,0.15)']}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          alignItems: 'center',
          justifyContent: 'center',
          shadowColor: '#FFFFFF',
          shadowOpacity: 0.55,
          shadowRadius: size * 0.12,
          shadowOffset: { width: 0, height: 0 },
        }}>
        <Image source={logo} resizeMode="contain" style={{ width: size * 0.92, height: size * 0.92 }} />
      </LinearGradient>
    </View>
  );
}

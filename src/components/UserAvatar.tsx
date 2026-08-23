import { LinearGradient } from 'expo-linear-gradient';
import { Image, View } from 'react-native';

const face = require('../assets/menu/sidebar-cat-avatar.jpg');

export function UserAvatar({ size = 36 }: { size?: number }) {
  const inner = size - 4;

  return (
    <LinearGradient
      colors={['#FF73B5', '#42CAFF']}
      start={{ x: 1, y: 1 }}
      end={{ x: 0, y: 0 }}
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        padding: 2,
      }}>
      <View
        style={{
          width: inner,
          height: inner,
          borderRadius: inner / 2,
          overflow: 'hidden',
          backgroundColor: '#FFFFFF',
        }}>
        <Image source={face} resizeMode="cover" style={{ width: inner, height: inner }} />
      </View>
    </LinearGradient>
  );
}

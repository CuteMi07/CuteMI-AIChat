import { Image, View } from 'react-native';

const face = require('../assets/brand/user-avatar.jpg');

export function UserAvatar({ size = 36 }: { size?: number }) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        overflow: 'hidden',
        backgroundColor: '#E8D5C4',
        borderWidth: 1.5,
        borderColor: '#FFFFFF',
      }}>
      <Image
        source={face}
        resizeMode="cover"
        style={{ width: size, height: size }}
      />
    </View>
  );
}

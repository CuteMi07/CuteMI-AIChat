import { Image, View } from 'react-native';

const logo = require('../assets/brand/agent-logo.png');

export function RobotMark({ size = 128 }: { size?: number }) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        overflow: 'hidden',
        backgroundColor: '#FFFFFF',
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <Image
        source={logo}
        resizeMode="contain"
        style={{ width: size, height: size }}
      />
    </View>
  );
}

import { useGSAP } from '@gsap/react';
import { LinearGradient } from 'expo-linear-gradient';
import gsap from 'gsap';
import { useState } from 'react';
import { View } from 'react-native';

gsap.registerPlugin(useGSAP);

const DOT_COLORS = ['#8EC8FF', '#C9B4F4', '#F4B7D8'];

type Props = {
  variant?: 'bubble' | 'stage';
  width?: number;
  height?: number;
  phase?: 'thinking' | 'searching' | 'generating';
};

export function GeneratingWait({ variant = 'bubble', width = 168, height = 92, phase }: Props) {
  const [dots, setDots] = useState([
    { s: 0.72, y: 0 },
    { s: 0.72, y: 0 },
    { s: 0.72, y: 0 },
  ]);
  const [ring, setRing] = useState(0);
  const [shimmer, setShimmer] = useState(-80);

  useGSAP(() => {
    const proxies = [
      { s: 0.72, y: 0 },
      { s: 0.72, y: 0 },
      { s: 0.72, y: 0 },
    ];
    const sync = () => setDots(proxies.map((p) => ({ s: p.s, y: p.y })));
    const tweens = proxies.map((p, i) =>
      gsap.to(p, {
        s: 1.18,
        y: -5,
        duration: 0.48,
        yoyo: true,
        repeat: -1,
        ease: 'sine.inOut',
        delay: i * 0.14,
        onUpdate: sync,
      }),
    );

    const spin = { r: 0 };
    const ringTween = gsap.to(spin, {
      r: 360,
      duration: 2.8,
      repeat: -1,
      ease: 'none',
      onUpdate: () => setRing(spin.r),
    });

    const sweep = { x: -80 };
    const shimmerTween = gsap.to(sweep, {
      x: width + 40,
      duration: 1.6,
      repeat: -1,
      ease: 'sine.inOut',
      onUpdate: () => setShimmer(sweep.x),
    });

    return () => {
      tweens.forEach((tween) => tween.kill());
      ringTween.kill();
      shimmerTween.kill();
    };
  }, { dependencies: [width] });

  const dotsRow = (
    <View className="flex-row items-center" style={{ gap: 8, height: 22 }}>
      {DOT_COLORS.map((color, i) => (
        <View
          key={color}
          style={{
            width: variant === 'stage' ? 12 : 9,
            height: variant === 'stage' ? 12 : 9,
            borderRadius: 999,
            backgroundColor: color,
            transform: [{ translateY: dots[i]?.y ?? 0 }, { scale: dots[i]?.s ?? 1 }],
          }}
        />
      ))}
    </View>
  );

  if (variant === 'bubble') {
    return (
      <View className="flex-row items-center" style={{ minHeight: 28, paddingVertical: 4 }}>
        <View
          style={{
            width: 28,
            height: 28,
            marginRight: 10,
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <View
            style={{
              position: 'absolute',
              width: 28,
              height: 28,
              borderRadius: 14,
              borderWidth: 1.5,
              borderColor: 'rgba(201,180,244,0.7)',
              borderTopColor: 'rgba(142,200,255,0.95)',
              transform: [{ rotate: `${ring}deg` }],
            }}
          />
        </View>
        {dotsRow}
      </View>
    );
  }

  return (
    <View
      style={{
        width,
        height,
        marginTop: 10,
        overflow: 'hidden',
        borderRadius: 16,
        backgroundColor: '#F3ECF6',
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <LinearGradient
        colors={['#E7F4FF', '#F0E9FB', '#FBE6F2']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }}
      />
      <View
        style={{
          position: 'absolute',
          top: 0,
          bottom: 0,
          left: shimmer,
          width: 72,
          opacity: 0.55,
        }}>
        <LinearGradient
          colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.85)', 'rgba(255,255,255,0)']}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={{ flex: 1 }}
        />
      </View>
      <View
        style={{
          width: 54,
          height: 54,
          borderRadius: 27,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: 'rgba(255,255,255,0.55)',
        }}>
        <View
          style={{
            position: 'absolute',
            width: 54,
            height: 54,
            borderRadius: 27,
            borderWidth: 2,
            borderColor: 'rgba(201,180,244,0.35)',
            borderTopColor: '#8EC8FF',
            transform: [{ rotate: `${ring}deg` }],
          }}
        />
        {dotsRow}
      </View>
    </View>
  );
}

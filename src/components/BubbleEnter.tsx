import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { type ReactNode, useState } from 'react';
import { AccessibilityInfo, View } from 'react-native';

gsap.registerPlugin(useGSAP);

type Props = {
  children: ReactNode;
  from?: 'user' | 'agent';
  active?: boolean;
};

export function BubbleEnter({ children, from = 'user', active = false }: Props) {
  const startY = from === 'user' ? 72 : 22;
  const startS = from === 'user' ? 0.72 : 0.92;
  const startX = from === 'user' ? 36 : 0;
  const [pose, setPose] = useState(
    active ? { o: 0, y: startY, s: startS, x: startX } : { o: 1, y: 0, s: 1, x: 0 },
  );

  useGSAP(() => {
    if (!active) {
      setPose({ o: 1, y: 0, s: 1, x: 0 });
      return;
    }

    const proxy = { o: 0, y: startY, s: startS, x: startX };
    const tween = gsap.to(proxy, {
      o: 1,
      y: 0,
      s: 1,
      x: 0,
      duration: from === 'user' ? 0.7 : 0.48,
      ease: from === 'user' ? 'back.out(1.5)' : 'power3.out',
      onUpdate: () => setPose({ o: proxy.o, y: proxy.y, s: proxy.s, x: proxy.x }),
    });

    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (!reduce) return;
      tween.kill();
      setPose({ o: 1, y: 0, s: 1, x: 0 });
    });

    return () => tween.kill();
  }, { dependencies: [active, from, startY, startS, startX] });

  return (
    <View
      style={{
        opacity: pose.o,
        transform: [{ translateX: pose.x }, { translateY: pose.y }, { scale: pose.s }],
      }}>
      {children}
    </View>
  );
}

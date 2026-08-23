import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { useState } from 'react';
import { AccessibilityInfo } from 'react-native';

import { AppText } from '@/lib/fonts';

gsap.registerPlugin(useGSAP);

type Props = {
  inline?: boolean;
};

export function BlinkCaret({ inline = false }: Props) {
  const [opacity, setOpacity] = useState(1);

  useGSAP(() => {
    const pulse = { a: 1 };
    const blink = gsap.to(pulse, {
      a: 0.15,
      duration: 0.42,
      yoyo: true,
      repeat: -1,
      ease: 'sine.inOut',
      onUpdate: () => setOpacity(pulse.a),
    });

    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (!reduce) return;
      blink.kill();
      setOpacity(1);
    });

    return () => blink.kill();
  }, []);

  return (
    <AppText
      style={{
        fontSize: 15,
        lineHeight: 21,
        color: '#C9B4F4',
        opacity,
        ...(inline ? {} : { marginTop: 2 }),
      }}>
      ▍
    </AppText>
  );
}

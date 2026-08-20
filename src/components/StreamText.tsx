import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { useRef, useState } from 'react';
import { AccessibilityInfo, View } from 'react-native';

import { AppText } from '@/lib/fonts';

gsap.registerPlugin(useGSAP);

type Props = {
  text: string;
  active?: boolean;
  onDone?: () => void;
};

export function StreamText({ text, active = false, onDone }: Props) {
  const [count, setCount] = useState(active ? 0 : text.length);
  const [caret, setCaret] = useState(1);
  const finished = useRef(false);

  useGSAP(() => {
    if (!active) {
      setCount(text.length);
      return;
    }

    finished.current = false;
    const proxy = { n: 0 };
    const type = gsap.to(proxy, {
      n: text.length,
      duration: Math.max(0.32, text.length * 0.028),
      ease: 'none',
      onUpdate: () => setCount(Math.round(proxy.n)),
      onComplete: () => {
        if (finished.current) return;
        finished.current = true;
        onDone?.();
      },
    });
    const pulse = { a: 1 };
    const blink = gsap.to(pulse, {
      a: 0.15,
      duration: 0.42,
      yoyo: true,
      repeat: -1,
      ease: 'sine.inOut',
      onUpdate: () => setCaret(pulse.a),
    });

    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (!reduce) return;
      type.progress(1);
      blink.kill();
      setCount(text.length);
      if (!finished.current) {
        finished.current = true;
        onDone?.();
      }
    });

    return () => {
      type.kill();
      blink.kill();
    };
  }, { dependencies: [text, active] });

  const done = count >= text.length;

  return (
    <View className="flex-row flex-wrap items-end">
      <AppText style={{ fontSize: 15, lineHeight: 21, color: '#1A1A1A' }}>
        {text.slice(0, count)}
        {!done ? (
          <AppText style={{ fontSize: 15, lineHeight: 21, color: '#C9B4F4', opacity: caret }}>▍</AppText>
        ) : null}
      </AppText>
    </View>
  );
}

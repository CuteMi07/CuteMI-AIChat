import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { useRef, useState } from 'react';
import { AccessibilityInfo, View } from 'react-native';
import Markdown from 'react-native-markdown-display';

import { AppText } from '@/lib/fonts';

gsap.registerPlugin(useGSAP);

type Props = {
  text: string;
  active?: boolean;
  onDone?: () => void;
};

const markdownStyles = {
  body: { color: '#1A1A1A', fontSize: 15, lineHeight: 21 },
  heading1: { fontSize: 20, fontWeight: '700' as const, marginTop: 4, marginBottom: 6 },
  heading2: { fontSize: 17, fontWeight: '600' as const, marginTop: 4, marginBottom: 4 },
  paragraph: { marginTop: 0, marginBottom: 8 },
  bullet_list: { marginBottom: 8 },
  ordered_list: { marginBottom: 8 },
  list_item: { marginBottom: 4 },
  blockquote: {
    backgroundColor: '#F7F2FA',
    borderLeftWidth: 3,
    borderLeftColor: '#C9B4F4',
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginBottom: 8,
  },
  code_inline: {
    backgroundColor: '#F3F4F6',
    fontFamily: 'Menlo',
    fontSize: 13,
    paddingHorizontal: 4,
    borderRadius: 4,
  },
  fence: {
    backgroundColor: '#F3F4F6',
    padding: 10,
    borderRadius: 8,
    marginBottom: 8,
  },
  code_block: { fontFamily: 'Menlo', fontSize: 13 },
  strong: { fontWeight: '700' as const },
  em: { fontStyle: 'italic' as const },
  link: { color: '#7C5CFF' },
};

export function MarkdownStream({ text, active = false, onDone }: Props) {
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
      duration: Math.max(0.32, text.length * 0.012),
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

  const slice = text.slice(0, count);
  const done = count >= text.length;

  return (
    <View>
      <Markdown style={markdownStyles}>{slice || ' '}</Markdown>
      {!done ? (
        <AppText style={{ fontSize: 15, lineHeight: 21, color: '#C9B4F4', opacity: caret }}>▍</AppText>
      ) : null}
    </View>
  );
}

import { useEffect, useRef } from 'react';
import { View } from 'react-native';
import Markdown from 'react-native-markdown-display';

import { AppText } from '@/lib/fonts';
import { BlinkCaret } from '@/components/BlinkCaret';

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

type Props = {
  text: string;
  active?: boolean;
  onDone?: () => void;
};

/** Live SSE: show tokens as they arrive. No typewriter restart on each delta. */
export function MarkdownStream({ text, active = false, onDone }: Props) {
  const doneRef = useRef(false);

  useEffect(() => {
    if (active) {
      doneRef.current = false;
      return;
    }
    if (!doneRef.current) {
      doneRef.current = true;
      onDone?.();
    }
  }, [active, onDone]);

  return (
    <View>
      <Markdown style={markdownStyles}>{text || ' '}</Markdown>
      {active ? <BlinkCaret /> : null}
    </View>
  );
}

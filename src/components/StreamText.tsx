import { useEffect, useRef } from 'react';
import { View } from 'react-native';

import { BlinkCaret } from '@/components/BlinkCaret';
import { AppText } from '@/lib/fonts';

type Props = {
  text: string;
  active?: boolean;
  onDone?: () => void;
};

export function StreamText({ text, active = false, onDone }: Props) {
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
    <View className="flex-row flex-wrap items-end">
      <AppText style={{ fontSize: 15, lineHeight: 21, color: '#1A1A1A' }}>{text}</AppText>
      {active ? <BlinkCaret inline /> : null}
    </View>
  );
}

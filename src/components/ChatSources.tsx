import { Linking, Pressable, View } from 'react-native';

import { AppText } from '@/lib/fonts';
import type { SearchSource } from '@/lib/sse';

export function ChatSources({ sources }: { sources: SearchSource[] }) {
  if (!sources?.length) return null;
  return (
    <View style={{ marginTop: 10, gap: 6 }}>
      <AppText style={{ fontSize: 12, color: '#8B8B8B' }}>Sources</AppText>
      {sources.map((s) => (
        <Pressable key={s.url} onPress={() => Linking.openURL(s.url)}>
          <AppText style={{ fontSize: 13, color: '#7C5CFF' }} numberOfLines={1}>
            {s.title || s.url}
          </AppText>
        </Pressable>
      ))}
    </View>
  );
}

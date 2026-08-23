import { useEffect, useState } from 'react';
import { Image, View } from 'react-native';

import { BubbleEnter } from '@/components/BubbleEnter';
import { ChatSources } from '@/components/ChatSources';
import { GeneratingWait } from '@/components/GeneratingWait';
import { MarkdownStream } from '@/components/MarkdownStream';
import { RobotMark } from '@/components/RobotMark';
import { StreamText } from '@/components/StreamText';
import { StreamingImage } from '@/components/StreamingImage';
import { UserAvatar } from '@/components/UserAvatar';
import { AppText } from '@/lib/fonts';
import { useI18n } from '@/lib/i18n';
import { useAppLayout } from '@/lib/layout';
import { formatChatTime } from '@/lib/time';
import type { ChatMessage } from '@/lib/api';

const sleeping = require('../../assets/images/cat-sleeping.png');
const poster = require('../../assets/images/cat-poster.png');

function TimeLabel({
  ts,
  align,
  gutter,
}: {
  ts: number;
  align: 'left' | 'right';
  gutter: number;
}) {
  const { lang } = useI18n();
  return (
    <AppText
      style={{
        marginTop: 6,
        fontSize: 12,
        lineHeight: 16,
        color: '#8B8B8B',
        alignSelf: align === 'right' ? 'flex-end' : 'flex-start',
        marginRight: align === 'right' ? gutter : 0,
        marginLeft: align === 'left' ? gutter : 0,
      }}>
      {formatChatTime(ts, lang)}
    </AppText>
  );
}

function AgentText({ message, onDone }: { message: ChatMessage; onDone: () => void }) {
  if (message.contentType === 'markdown') {
    return (
      <MarkdownStream
        text={message.text}
        active={Boolean(message.stream)}
        onDone={onDone}
      />
    );
  }
  return (
    <StreamText
      text={message.text}
      active={Boolean(message.stream)}
      onDone={onDone}
    />
  );
}

export function ChatBubble({ message }: { message: ChatMessage }) {
  const { composerWidth } = useAppLayout();
  const isUser = message.role === 'user';
  const bubbleMax = Math.min(composerWidth - 48, 280);
  const imageW = bubbleMax - 24;
  const avatar = isUser ? 34 : 40;
  const [textReady, setTextReady] = useState(!message.stream);

  useEffect(() => {
    if (message.pending) {
      setTextReady(false);
      return;
    }
    if (!message.stream) setTextReady(true);
  }, [message.pending, message.stream]);

  if (isUser) {
    return (
      <BubbleEnter from="user" active={Boolean(message.enter)}>
        <View style={{ width: composerWidth, marginBottom: 18 }}>
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'flex-end',
              alignItems: 'flex-start',
              gap: 8,
            }}>
            <View
              style={{
                maxWidth: bubbleMax,
                backgroundColor: '#F4D4EA',
                borderRadius: 22,
                borderTopRightRadius: 6,
                paddingHorizontal: 16,
                paddingVertical: 12,
              }}>
              <AppText style={{ fontSize: 15, lineHeight: 21, color: '#1A1A1A' }}>{message.text}</AppText>
              {message.imageUri ? (
                <Image
                  source={{ uri: message.imageUri }}
                  style={{ width: 120, height: 120, borderRadius: 12, marginTop: 8 }}
                />
              ) : null}
            </View>
            <UserAvatar size={avatar} />
          </View>
          <TimeLabel ts={message.createdAt} align="right" gutter={avatar + 8} />
        </View>
      </BubbleEnter>
    );
  }

  return (
    <BubbleEnter from="agent" active={Boolean(message.enter || message.pending)}>
      <View style={{ width: composerWidth, marginBottom: 18 }}>
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'flex-start',
            alignItems: 'flex-start',
            gap: 8,
          }}>
          <RobotMark size={avatar} />
          <View
            style={{
              maxWidth: bubbleMax,
              backgroundColor: '#FFFFFF',
              borderRadius: 22,
              borderTopLeftRadius: 6,
              paddingHorizontal: 12,
              paddingVertical: 12,
            }}>
            {message.pending ? (
              <GeneratingWait variant="bubble" phase={message.phase} />
            ) : (
              <>
                <AgentText message={message} onDone={() => setTextReady(true)} />
                {textReady && message.image === 'sleeping' ? (
                  <StreamingImage
                    source={sleeping}
                    width={imageW}
                    height={imageW * 0.66}
                    stream={message.stream}
                  />
                ) : null}
                {textReady && message.image === 'poster' ? (
                  <StreamingImage
                    source={poster}
                    width={imageW}
                    height={imageW}
                    stream={message.stream}
                  />
                ) : null}
                {textReady && message.sources?.length ? (
                  <ChatSources sources={message.sources} />
                ) : null}
              </>
            )}
          </View>
        </View>
        <TimeLabel ts={message.createdAt} align="left" gutter={avatar + 8} />
      </View>
    </BubbleEnter>
  );
}

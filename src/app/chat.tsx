import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppHeader } from '@/components/AppHeader';
import { ChatBubble } from '@/components/ChatBubble';
import { Composer } from '@/components/Composer';
import { GradientBackdrop } from '@/components/GradientBackdrop';
import {
  inferImage,
  nextMessageId,
  getSession,
  streamChat,
  toChatMessage,
  type ChatMessage,
  type SendOptions,
} from '@/lib/api';
import type { SearchSource } from '@/lib/sse';
import { formatApiError } from '@/lib/errors';
import { useI18n } from '@/lib/i18n';
import { useAppLayout } from '@/lib/layout';
import { notifySessionsChanged } from '@/lib/session-events';

function readParam(v?: string | string[]) {
  const raw = Array.isArray(v) ? v[0] : v;
  const text = (raw ?? '').trim();
  if (!text) return '';
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
}

function uniqueMessages(list: ChatMessage[]) {
  const seen = new Set<string>();
  return list.filter((m) => {
    if (!m.id || seen.has(m.id)) return false;
    seen.add(m.id);
    return true;
  });
}

function settleReply(prev: ChatMessage[], pendingId: string, next: ChatMessage) {
  if (prev.some((m) => m.id === pendingId)) {
    return uniqueMessages(prev.map((m) => (m.id === pendingId ? next : m)));
  }
  return uniqueMessages([...prev, next]);
}

function parseMeta(raw: unknown): { sources?: SearchSource[] } {
  if (!raw) return {};
  if (typeof raw === 'string') {
    try {
      return JSON.parse(raw) as { sources?: SearchSource[] };
    } catch {
      return {};
    }
  }
  if (typeof raw === 'object') return raw as { sources?: SearchSource[] };
  return {};
}

function wait(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

export default function ChatScreen() {
  const router = useRouter();
  const { t } = useI18n();
  const { q, sessionId: sessionParam } = useLocalSearchParams<{
    q?: string | string[];
    sessionId?: string | string[];
  }>();
  const { insets } = useAppLayout();
  const scroll = useRef<ScrollView>(null);

  const prompt = readParam(q);
  const initialSessionId = readParam(sessionParam);

  const [sessionId, setSessionId] = useState(initialSessionId);
  const [sessionTitle, setSessionTitle] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(Boolean(initialSessionId));
  const bootedRef = useRef<string | null>(null);

  const runStream = useCallback(
    async (text: string, sid?: string, options?: SendOptions) => {
      const userId = nextMessageId('u');
      const pendingId = nextMessageId('pending');
      let sources: SearchSource[] = [];

      setMessages((prev) =>
        uniqueMessages([
          ...prev,
          {
            id: userId,
            role: 'user',
            text,
            createdAt: Date.now(),
            enter: true,
            imageUri: options?.imageUri,
          },
        ]),
      );

      await wait(320);
      setMessages((prev) =>
        uniqueMessages([
          ...prev,
          {
            id: pendingId,
            role: 'agent',
            text: '',
            pending: true,
            enter: true,
            createdAt: Date.now(),
            phase: 'thinking',
          },
        ]),
      );

      try {
        await streamChat(
          text,
          {
            onMeta: (data) => {
              if (data.session_title) setSessionTitle(data.session_title);
              setSessionId(data.session_id);
              notifySessionsChanged();
              if (!sid && !sessionId) {
                router.setParams({ sessionId: data.session_id, q: undefined });
              }
            },
            onStatus: (data) => {
              const phase =
                data.phase === 'searching'
                  ? 'searching'
                  : data.phase === 'thinking'
                    ? 'thinking'
                    : 'generating';
              setMessages((prev) =>
                prev.map((m) => (m.id === pendingId ? { ...m, phase } : m)),
              );
            },
            onSources: (data) => {
              sources = data.sources ?? [];
            },
            onDelta: (data) => {
              setMessages((prev) => {
                const base = prev.find((m) => m.id === pendingId)?.text ?? '';
                return settleReply(prev, pendingId, {
                  id: pendingId,
                  role: 'agent',
                  text: base + data.content,
                  contentType: 'markdown',
                  createdAt: Date.now(),
                  stream: true,
                  pending: false,
                  enter: false,
                  image: inferImage(text),
                  sources,
                });
              });
            },
            onDone: (data) => {
              const finalSources = data.sources ?? sources;
              setSessionId(data.session_id);
              notifySessionsChanged();
              setMessages((prev) => {
                const base = prev.find((m) => m.id === pendingId);
                return settleReply(prev, pendingId, {
                  id: data.message_id,
                  role: 'agent',
                  text: base?.text ?? '',
                  contentType: 'markdown',
                  createdAt: Date.now(),
                  stream: false,
                  pending: false,
                  enter: false,
                  image: inferImage(text),
                  sources: finalSources,
                });
              });
            },
            onError: (message) => {
              const image = inferImage(text);
              const detail = formatApiError(message);
              setMessages((prev) =>
                settleReply(prev, pendingId, {
                  id: pendingId,
                  role: 'agent',
                  text: detail,
                  contentType: 'text',
                  image,
                  createdAt: Date.now(),
                  pending: false,
                  enter: false,
                }),
              );
            },
          },
          { sessionId: sid ?? sessionId, ...options },
        );
      } catch (err) {
        setMessages((prev) =>
          settleReply(prev, pendingId, {
            id: pendingId,
            role: 'agent',
            text: formatApiError(err),
            contentType: 'text',
            createdAt: Date.now(),
            pending: false,
            enter: false,
          }),
        );
      }
    },
    [router, sessionId],
  );

  useEffect(() => {
    if (!initialSessionId) return;
    let cancelled = false;
    setLoading(true);
    getSession(initialSessionId)
      .then((data) => {
        if (cancelled) return;
        setSessionId(data.session.id);
        setSessionTitle(data.session.title);
        setMessages(
          data.messages.map((m) =>
            toChatMessage({
              id: m.id,
              role: m.role,
              content: m.content,
              contentType: m.contentType,
              createdAt: m.createdAt,
              metadata: parseMeta(m.metadata),
            }),
          ),
        );
      })
      .catch(() => {
        if (!cancelled) setMessages([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [initialSessionId]);

  useEffect(() => {
    if (!prompt || initialSessionId) return;
    const key = `q:${prompt}`;
    if (bootedRef.current === key) return;
    bootedRef.current = key;
    setMessages([]);
    runStream(prompt);
  }, [prompt, initialSessionId, runStream]);

  const send = async (text: string, options?: SendOptions) => {
    await runStream(text, sessionId, options);
  };

  return (
    <View className="flex-1">
      <GradientBackdrop />
      <SafeAreaView className="flex-1" edges={['top']}>
        <KeyboardAvoidingView
          className="flex-1"
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <AppHeader
            title={sessionTitle.trim() || t.chatTitle}
            left="back"
            showAvatar={false}
          />
          <ScrollView
            ref={scroll}
            className="flex-1"
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{
              paddingTop: 18,
              paddingBottom: 16,
              alignItems: 'center',
            }}
            onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: true })}>
            {!loading && uniqueMessages(messages).map((m) => (
              <ChatBubble key={m.id} message={m} />
            ))}
          </ScrollView>
          <View style={{ paddingBottom: Math.max(insets.bottom, 12) + 8 }}>
            <Composer variant="chat" onSend={send} />
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

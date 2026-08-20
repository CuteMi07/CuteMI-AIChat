import { useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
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
import { inferImage, nextMessageId, postMessage, type ChatMessage } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { useAppLayout } from '@/lib/layout';

function readPrompt(q?: string | string[]) {
  const raw = Array.isArray(q) ? q[0] : q;
  const text = (raw ?? '').trim();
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

function wait(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

export default function ChatScreen() {
  const { t } = useI18n();
  const { q } = useLocalSearchParams<{ q?: string | string[] }>();
  const { insets } = useAppLayout();
  const scroll = useRef<ScrollView>(null);
  const prompt = useMemo(() => readPrompt(q), [q]);

  const demo = useMemo<ChatMessage[]>(() => {
    const now = Date.now();
    return [
      { id: 'demo-u1', role: 'user', text: t.demoUser1, createdAt: now - 120000 },
      { id: 'demo-a1', role: 'agent', text: t.generated, image: 'sleeping', createdAt: now - 90000 },
      { id: 'demo-u2', role: 'user', text: t.demoUser2, createdAt: now - 60000 },
      { id: 'demo-a2', role: 'agent', text: t.generated, image: 'poster', createdAt: now - 30000 },
    ];
  }, [t]);

  const [messages, setMessages] = useState<ChatMessage[]>(prompt ? [] : demo);

  useEffect(() => {
    if (!prompt) {
      setMessages(demo);
      return;
    }

    const userId = nextMessageId('u');
    const pendingId = nextMessageId('pending');
    setMessages([{ id: userId, role: 'user', text: prompt, createdAt: Date.now(), enter: true }]);

    let cancelled = false;
    const pendingTimer = setTimeout(() => {
      if (cancelled) return;
      setMessages((prev) =>
        uniqueMessages([
          ...prev,
          { id: pendingId, role: 'agent', text: '', pending: true, enter: true, createdAt: Date.now() },
        ]),
      );
    }, 420);

    postMessage(prompt)
      .then((reply) => {
        if (cancelled) return;
        const image = reply.image ?? inferImage(prompt);
        const next: ChatMessage = {
          id: pendingId,
          role: 'agent',
          image,
          text: image ? t.generated : t.genericReply,
          createdAt: Date.now(),
          stream: Boolean(image),
          pending: false,
          enter: false,
        };
        setMessages((prev) => settleReply(prev, pendingId, next));
      })
      .catch(() => {
        if (cancelled) return;
        const image = inferImage(prompt);
        const next: ChatMessage = {
          id: pendingId,
          role: 'agent',
          text: image ? t.generated : t.genericReply,
          image,
          createdAt: Date.now(),
          stream: Boolean(image),
          pending: false,
          enter: false,
        };
        setMessages((prev) => settleReply(prev, pendingId, next));
      });

    return () => {
      cancelled = true;
      clearTimeout(pendingTimer);
    };
  }, [prompt, demo, t]);

  const send = async (text: string) => {
    const userId = nextMessageId('u');
    const pendingId = nextMessageId('pending');
    setMessages((prev) =>
      uniqueMessages([...prev, { id: userId, role: 'user', text, createdAt: Date.now(), enter: true }]),
    );
    await wait(420);
    setMessages((prev) =>
      uniqueMessages([
        ...prev,
        { id: pendingId, role: 'agent', text: '', pending: true, enter: true, createdAt: Date.now() },
      ]),
    );
    const finish = (image: ChatMessage['image']) => {
      const next: ChatMessage = {
        id: pendingId,
        role: 'agent',
        text: image ? t.generated : t.genericReply,
        image,
        createdAt: Date.now(),
        stream: Boolean(image),
        pending: false,
        enter: false,
      };
      setMessages((prev) => settleReply(prev, pendingId, next));
    };
    try {
      const reply = await postMessage(text);
      finish(reply.image ?? inferImage(text));
    } catch {
      finish(inferImage(text));
    }
  };

  return (
    <View className="flex-1">
      <GradientBackdrop />
      <SafeAreaView className="flex-1" edges={['top']}>
        <KeyboardAvoidingView
          className="flex-1"
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <AppHeader title={t.chatTitle} left="back" showAvatar={false} />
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
            {uniqueMessages(messages).map((m, index) => (
              <ChatBubble key={`${m.id}-${index}`} message={m} />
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

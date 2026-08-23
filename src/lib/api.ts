import axios from 'axios';
import { Platform } from 'react-native';

import { getApiBaseUrl } from '@/lib/config';
import { getDeviceId } from '@/lib/device';
import { formatApiError } from '@/lib/errors';
import { postChatStream, type SearchSource, type SSEHandlers } from '@/lib/sse';

export type Me = {
  promptsLeft: number;
  model: string;
  lang?: string;
  llmEnabled?: boolean;
};

export type ChatMessage = {
  id: string;
  role: 'user' | 'agent';
  text: string;
  contentType?: 'text' | 'markdown';
  image?: 'sleeping' | 'poster';
  imageUri?: string;
  sources?: SearchSource[];
  createdAt: number;
  stream?: boolean;
  pending?: boolean;
  enter?: boolean;
  phase?: 'thinking' | 'searching' | 'generating';
};

export type SessionSummary = {
  id: string;
  title: string;
  model: string;
  updatedAt: number;
  preview?: string;
};

export type CoreMemoryItem = {
  id: string;
  category: string;
  content: string;
  confidence: number;
  updatedAt: number;
};

export type SessionDetail = {
  session: SessionSummary;
  messages: Array<{
    id: string;
    role: 'user' | 'agent';
    content: string;
    contentType: string;
    createdAt: number;
    metadata?: unknown;
  }>;
};

export type SendOptions = {
  sessionId?: string;
  attachments?: string[];
  webSearch?: boolean;
  imageUri?: string;
};

let messageSeq = 0;

export function nextMessageId(prefix: string) {
  messageSeq += 1;
  return `${prefix}-${messageSeq}-${Date.now()}`;
}

async function client() {
  const baseURL = await getApiBaseUrl();
  const deviceId = await getDeviceId();
  return axios.create({
    baseURL,
    timeout: 120000,
    headers: { 'X-Device-ID': deviceId },
  });
}

export function inferImage(text: string): ChatMessage['image'] {
  const t = text.toLowerCase();
  if (/poster|海报|design|设计/.test(t)) return 'poster';
  if (/cat|猫|sleep|睡|kitten/.test(t)) return 'sleeping';
  return undefined;
}

export function toChatMessage(
  m: {
    id: string;
    role: string;
    content: string;
    contentType?: string;
    createdAt: number;
    metadata?: { sources?: SearchSource[] };
  },
): ChatMessage {
  const role = m.role === 'user' ? 'user' : 'agent';
  return {
    id: m.id,
    role,
    text: m.content,
    contentType: m.contentType === 'markdown' ? 'markdown' : 'text',
    sources: m.metadata?.sources,
    createdAt: m.createdAt,
  };
}

export async function fetchMe() {
  const { data } = await (await client()).get<Me>('/api/v1/me');
  return data;
}

export async function listSessions() {
  const { data } = await (await client()).get<SessionSummary[]>('/api/v1/sessions');
  return data;
}

export async function getSession(id: string) {
  const { data } = await (await client()).get<SessionDetail>(`/api/v1/sessions/${id}`);
  return data;
}

export async function listCoreMemory() {
  const { data } = await (await client()).get<CoreMemoryItem[]>('/api/v1/memory/core');
  return data;
}

export async function deleteCoreMemory(id: string) {
  await (await client()).delete(`/api/v1/memory/core/${id}`);
}

export async function uploadImage(uri: string, mime = 'image/jpeg'): Promise<{ id: string; url: string }> {
  const baseURL = await getApiBaseUrl();
  const deviceId = await getDeviceId();
  const name = uri.split('/').pop() ?? 'photo.jpg';
  const form = new FormData();
  if (Platform.OS === 'web') {
    const blob = await fetch(uri).then((r) => r.blob());
    form.append('file', blob, name);
  } else {
    form.append('file', { uri, name, type: mime } as unknown as Blob);
  }

  const res = await fetch(`${baseURL}/api/v1/uploads`, {
    method: 'POST',
    headers: { 'X-Device-ID': deviceId },
    body: form,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || `HTTP ${res.status}`);
  }
  return res.json();
}

export async function streamChat(
  message: string,
  handlers: SSEHandlers & { onSession?: (sessionId: string) => void },
  options?: SendOptions,
) {
  const baseURL = await getApiBaseUrl();
  const deviceId = await getDeviceId();

  try {
    await postChatStream(
      baseURL,
      deviceId,
      {
        session_id: options?.sessionId,
        message,
        attachments: options?.attachments,
        options: { web_search: options?.webSearch },
      },
      {
        onMeta: (data) => {
          handlers.onSession?.(data.session_id);
          handlers.onMeta?.(data);
        },
        onStatus: handlers.onStatus,
        onSources: handlers.onSources,
        onDelta: handlers.onDelta,
        onDone: handlers.onDone,
        onError: handlers.onError,
      },
    );
  } catch (err) {
    const msg = formatApiError(err);
    if (handlers.onError) {
      handlers.onError(msg);
    } else {
      throw err;
    }
  }
}

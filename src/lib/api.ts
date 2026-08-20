import axios, { type AxiosAdapter, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios';

export type Me = {
  promptsLeft: number;
  model: string;
};

export type ChatMessage = {
  id: string;
  role: 'user' | 'agent';
  text: string;
  image?: 'sleeping' | 'poster';
  createdAt: number;
  stream?: boolean;
  pending?: boolean;
  enter?: boolean;
};

let messageSeq = 0;

export function nextMessageId(prefix: string) {
  messageSeq += 1;
  return `${prefix}-${messageSeq}-${Date.now()}`;
}

export function inferImage(text: string): ChatMessage['image'] {
  const t = text.toLowerCase();
  if (/poster|海报|design|设计/.test(t)) return 'poster';
  if (/cat|猫|sleep|睡|kitten/.test(t)) return 'sleeping';
  return undefined;
}

function ok<T>(config: InternalAxiosRequestConfig, data: T): AxiosResponse<T> {
  return {
    data,
    status: 200,
    statusText: 'OK',
    headers: {},
    config,
  };
}

function wait(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

const mockAdapter: AxiosAdapter = async (config) => {
  await wait(config.method === 'post' ? 720 : 180);
  const url = config.url ?? '';

  if (url.includes('/me')) {
    return ok(config, { promptsLeft: 56, model: 'ChatGpt 5.7' } satisfies Me);
  }

  if (url.includes('/messages') && config.method === 'post') {
    const body = typeof config.data === 'string' ? JSON.parse(config.data) : config.data;
    const text = String(body?.text ?? '');
    const image = inferImage(text);
    return ok(config, {
      id: nextMessageId('a'),
      role: 'agent',
      text: image ? "I've already generated it for you!" : "I've noted that.",
      image,
      createdAt: Date.now(),
    } satisfies ChatMessage);
  }

  return ok(config, {});
};

export const api = axios.create({
  baseURL: 'https://mock.myagent.app',
  adapter: mockAdapter,
  timeout: 8000,
});

export async function fetchMe() {
  const { data } = await api.get<Me>('/me');
  return data;
}

export async function postMessage(text: string) {
  const { data } = await api.post<ChatMessage>('/messages', { text });
  return {
    ...data,
    image: data.image ?? inferImage(text),
    createdAt: data.createdAt ?? Date.now(),
  };
}

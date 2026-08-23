import { getLocales } from 'expo-localization';
import { createContext, createElement, useContext, useMemo, useState, type ReactNode } from 'react';

export type Lang = 'en' | 'zh';

const en = {
  appName: 'AI Agent',
  chatTitle: 'AI Chat',
  menuTitle: 'Menu',
  heroBefore: 'How can I ',
  heroAccent: 'help you',
  heroAfter: ' today?',
  promptsLeft: (n: number) => `You have ${n} prompts left`,
  modelBy: 'By ChatGpt 5.7',
  placeholder: 'Ask anything...',
  newChat: 'New chat',
  history: 'History',
  historyEmpty: 'No chats yet — send a message to start one.',
  settings: 'Settings',
  language: 'Language',
  comingSoon: 'Coming soon',
  placeholderHint: 'This is a placeholder screen.',
  genericReply: "I've noted that. Try asking me to generate cat photos or a poster.",
  generated: "I've already generated it for you!",
  generating: 'Generating…',
  demoUser1: 'Help me generate pictures of cats sleeping',
  demoUser2: 'Help me design it into a poster',
  posterTitle: 'LOVE IN LESURE - CAT HOMES',
  close: 'Close',
  back: 'Back',
  searchHistory: 'Search history',
  apiUrl: 'Backend URL',
  apiKey: 'API Key',
  apiKeyHint: 'LLM keys live on the server (.env). Client only stores backend URL.',
  httpHint: 'Use http:// (not https). Example: http://47.103.79.144:8003',
  savedHint: 'Backend URL saved',
  connectionError: 'Could not reach the backend. Check Settings → Backend URL.',
  testConnection: 'Test connection',
  connectionOk: 'Connected to backend',
  webSearch: 'Web search',
  describeImage: 'What is in this image?',
  coreMemory: 'Core memory',
  deleteMemory: 'Delete',
};

const zh: typeof en = {
  appName: 'AI 助手',
  chatTitle: 'AI 对话',
  menuTitle: '菜单',
  heroBefore: '今天我能',
  heroAccent: '帮你',
  heroAfter: '做什么？',
  promptsLeft: (n: number) => `剩余 ${n} 次提问`,
  modelBy: '模型 ChatGpt 5.7',
  placeholder: '问我任何事…',
  newChat: '新对话',
  history: '历史记录',
  historyEmpty: '暂无对话，发送消息后会显示在这里',
  settings: '设置',
  language: '语言',
  comingSoon: '即将开放',
  placeholderHint: '这是侧栏占位页。',
  genericReply: '已记下。可以试试让我生成猫咪图片或海报。',
  generated: '已经为你生成好了！',
  generating: '正在生成…',
  demoUser1: '帮我生成猫咪睡觉的图片',
  demoUser2: '帮我做成一张海报',
  posterTitle: 'LOVE IN LESURE - CAT HOMES',
  close: '关闭',
  back: '返回',
  searchHistory: '搜索历史对话',
  apiUrl: '后端地址',
  apiKey: 'API 密钥',
  apiKeyHint: '大模型密钥保存在服务端 .env，客户端只配置后端地址。',
  httpHint: '必须用 http://，不要用 https。例：http://47.103.79.144:8003',
  savedHint: '后端地址已保存',
  connectionError: '无法连接后端，请在设置中检查后端地址。',
  testConnection: '测试连接',
  connectionOk: '已成功连接后端',
  webSearch: '联网搜索',
  describeImage: '请描述这张图片',
  coreMemory: '核心记忆',
  deleteMemory: '删除',
};

const dict = { en, zh };

function deviceLang(): Lang {
  const code = getLocales()[0]?.languageCode ?? 'en';
  return code.startsWith('zh') ? 'zh' : 'en';
}

type I18nValue = {
  lang: Lang;
  t: typeof en;
  setLang: (lang: Lang) => void;
};

const I18nContext = createContext<I18nValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(deviceLang);
  const value = useMemo(() => ({ lang, t: dict[lang], setLang }), [lang]);
  return createElement(I18nContext.Provider, { value }, children);
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used within I18nProvider');
  return ctx;
}

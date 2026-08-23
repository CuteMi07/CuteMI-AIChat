export type HistoryItem = {
  id: string;
  title: string;
  query: string;
  createdAt: number;
};

const seed: HistoryItem[] = [
  {
    id: 'h1',
    title: '生成猫咪睡觉图片',
    query: '帮我生成猫咪睡觉的图片',
    createdAt: Date.now() - 3600_000,
  },
  {
    id: 'h2',
    title: '做成一张海报',
    query: '帮我做成一张海报',
    createdAt: Date.now() - 7200_000,
  },
  {
    id: 'h3',
    title: 'MyAgent 对话',
    query: '今天我能帮你做什么',
    createdAt: Date.now() - 86400_000,
  },
];

export function listHistory() {
  return seed;
}

export function searchHistory(keyword: string) {
  const q = keyword.trim().toLowerCase();
  if (!q) return seed;
  return seed.filter((item) => item.title.toLowerCase().includes(q) || item.query.toLowerCase().includes(q));
}

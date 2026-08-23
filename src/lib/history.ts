import { listSessions, type SessionSummary } from '@/lib/api';

export type HistoryItem = {
  id: string;
  title: string;
  query: string;
  createdAt: number;
};

export async function fetchHistory(): Promise<HistoryItem[]> {
  const sessions = await listSessions();
  return sessions.map(toHistoryItem);
}

export function toHistoryItem(s: SessionSummary): HistoryItem {
  return {
    id: s.id,
    title: s.title || s.preview || 'Chat',
    query: s.preview || s.title || '',
    createdAt: s.updatedAt,
  };
}

export function searchHistory(items: HistoryItem[], keyword: string) {
  const q = keyword.trim().toLowerCase();
  if (!q) return items;
  return items.filter(
    (item) => item.title.toLowerCase().includes(q) || item.query.toLowerCase().includes(q),
  );
}

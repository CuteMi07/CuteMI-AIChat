export function formatChatTime(ts: number, lang: 'en' | 'zh') {
  const d = new Date(ts);
  const h = d.getHours();
  const m = `${d.getMinutes()}`.padStart(2, '0');
  const h12 = h % 12 || 12;
  if (lang === 'zh') {
    return `${h < 12 ? '上午' : '下午'} ${h12}:${m}`;
  }
  return `${h12}.${m} ${h < 12 ? 'AM' : 'PM'}`;
}

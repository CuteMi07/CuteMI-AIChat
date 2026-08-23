export type SSEHandlers = {
  onMeta?: (data: { session_id: string; user_message_id?: string; session_title?: string }) => void;
  onStatus?: (data: { phase: string }) => void;
  onSources?: (data: { sources: SearchSource[] }) => void;
  onDelta?: (data: { content: string }) => void;
  onDone?: (data: {
    message_id: string;
    session_id: string;
    sources?: SearchSource[];
    usage?: { prompt_tokens: number; completion_tokens: number };
  }) => void;
  onError?: (message: string) => void;
};

export type SearchSource = {
  title: string;
  url: string;
  snippet?: string;
};

export type ChatStreamBody = {
  session_id?: string;
  message: string;
  attachments?: string[];
  options?: { web_search?: boolean };
};

function parseSSEBlock(block: string, handlers: SSEHandlers) {
  let event = 'message';
  const dataLines: string[] = [];
  for (const line of block.split('\n')) {
    if (line.startsWith('event:')) event = line.slice(6).trim();
    if (line.startsWith('data:')) dataLines.push(line.slice(5).trim());
  }
  if (!dataLines.length) return;
  const raw = dataLines.join('\n');
  try {
    const data = JSON.parse(raw);
    switch (event) {
      case 'meta':
        handlers.onMeta?.(data);
        break;
      case 'status':
        handlers.onStatus?.(data);
        break;
      case 'sources':
        handlers.onSources?.(data);
        break;
      case 'delta':
        handlers.onDelta?.(data);
        break;
      case 'done':
        handlers.onDone?.(data);
        break;
      case 'error':
        const errText =
          typeof data?.error === 'string'
            ? data.error
            : typeof data === 'string'
              ? data
              : JSON.stringify(data);
        handlers.onError?.(errText || raw);
        break;
      default:
        break;
    }
  } catch {
    handlers.onError?.(raw);
  }
}

export async function postChatStream(
  baseUrl: string,
  deviceId: string,
  body: ChatStreamBody,
  handlers: SSEHandlers,
): Promise<void> {
  let res: Response;
  try {
    res = await fetch(`${baseUrl}/api/v1/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'text/event-stream',
        'X-Device-ID': deviceId,
      },
      body: JSON.stringify(body),
    });
  } catch (err) {
    throw err;
  }

  if (!res.ok) {
    const text = await res.text();
    handlers.onError?.(text || `HTTP ${res.status} ${res.statusText}`.trim());
    return;
  }

  const reader = res.body?.getReader();
  if (!reader) {
    handlers.onError?.('streaming not supported');
    return;
  }

  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const parts = buffer.split('\n\n');
    buffer = parts.pop() ?? '';
    for (const part of parts) {
      if (part.trim()) parseSSEBlock(part, handlers);
    }
  }
  if (buffer.trim()) parseSSEBlock(buffer, handlers);
}

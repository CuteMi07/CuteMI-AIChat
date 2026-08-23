/** Turn network / HTTP / SSE failures into a readable string for UI. */
export function formatApiError(err: unknown): string {
  if (err == null) return 'Unknown error';
  if (typeof err === 'string') return err.trim() || 'Unknown error';

  if (err instanceof Error) {
    const base = err.message?.trim() || err.name || 'Error';
    const extra = (err as Error & { code?: string }).code;
    return extra && !base.includes(extra) ? `${extra}: ${base}` : base;
  }

  const o = err as {
    message?: string;
    code?: string;
    response?: { status?: number; statusText?: string; data?: unknown };
  };

  if (o.response) {
    const status = o.response.status ?? 0;
    const statusText = o.response.statusText ?? '';
    let body = '';
    const data = o.response.data;
    if (typeof data === 'string') body = data;
    else if (data != null) {
      try {
        body = JSON.stringify(data);
      } catch {
        body = String(data);
      }
    }
    const head = `HTTP ${status}${statusText ? ` ${statusText}` : ''}`;
    return body ? `${head}\n${body}` : head;
  }

  if (o.code && o.message) return `${o.code}: ${o.message}`;
  if (o.message) return o.message;

  try {
    return JSON.stringify(err);
  } catch {
    return String(err);
  }
}

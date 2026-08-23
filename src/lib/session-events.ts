type Listener = () => void;

const listeners = new Set<Listener>();

export function onSessionsChanged(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function notifySessionsChanged() {
  listeners.forEach((fn) => fn());
}

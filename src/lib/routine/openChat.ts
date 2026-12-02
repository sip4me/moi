import { router } from 'expo-router';

/**
 * Shortcuts into the chat: the menu opens any screen inside the conversation, so people can jump around
 * without leaving it. "ask:<Type>" asks Moi about that type instead of opening a screen.
 */
type Listener = (key: string) => void;
const listeners = new Set<Listener>();
export function onOpenInChat(f: Listener) { listeners.add(f); return () => { listeners.delete(f); }; }
export function openInChat(key: string, path: string) {
  if (listeners.size) {
    listeners.forEach(f => f(key));
    if (path !== '/routine/chat') router.navigate('/routine/chat');
    return;
  }
  router.push({ pathname: '/routine/chat', params: { open: key } } as any);
}

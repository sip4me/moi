import AsyncStorage from '@react-native-async-storage/async-storage';

/** Past chats, kept on this device. "New chat" files the current one here; the menu lists them and reopens one. */
export const CHATS_KEY = 'moi.chats.v1';
const MAX = 30;

type Msg = { id: string; role: string; text?: string; photo?: string };
export type SavedChat = { id: string; title: string; at: number; msgs: Msg[] };

export async function loadChats(): Promise<SavedChat[]> {
  try { const v = await AsyncStorage.getItem(CHATS_KEY); const l = v ? JSON.parse(v) : []; return Array.isArray(l) ? l : []; } catch { return []; }
}
async function saveChats(list: SavedChat[]) { try { await AsyncStorage.setItem(CHATS_KEY, JSON.stringify(list.slice(0, MAX))); } catch { /* storage full: keep going */ } }

/** A chat is worth keeping once they've said something in it. */
export const hasTalk = (msgs: Msg[]) => msgs.some(m => m.role === 'user');
export function titleOf(msgs: Msg[]) {
  const u = msgs.find(m => m.role === 'user');
  const t = (u?.text ?? '').replace(/\s+/g, ' ').trim();
  if (!t || t === '📷 Inspiration photo') return 'A look from a photo';
  return t.length > 42 ? `${t.slice(0, 40).trim()}…` : t;
}

/** File a chat away (newest first). */
export async function archiveChat(msgs: Msg[]) {
  if (!hasTalk(msgs)) return;
  const list = await loadChats();
  const c: SavedChat = { id: `c${Date.now()}`, title: titleOf(msgs), at: Date.now(), msgs };
  await saveChats([c, ...list]);
}

/** Take a chat out of the list to make it the open one. */
export async function takeChat(id: string): Promise<SavedChat | null> {
  const list = await loadChats();
  const c = list.find(x => x.id === id) ?? null;
  if (c) await saveChats(list.filter(x => x.id !== id));
  return c;
}

/** The menu asks the chat page to open a saved chat. If the page isn't open yet, it picks this up when it mounts. */
export const openChatListeners = new Set<(id: string) => void>();
export const pending: { id: string | null } = { id: null };
export function requestOpenChat(id: string) {
  pending.id = id;
  openChatListeners.forEach(f => f(id));
}

export function when(at: number) {
  const d = Math.floor((Date.now() - at) / 86400000);
  if (d <= 0) return 'Today';
  if (d === 1) return 'Yesterday';
  if (d < 7) return `${d} days ago`;
  return new Date(at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

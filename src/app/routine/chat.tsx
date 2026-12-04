import { Redirect, router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Image, Linking, Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Btn, Bubble, newChatListeners, Shell, SYS, useWide } from '../../components/routine/Kit';
import { logClick, openStore, storeLinks, withUtm } from '../../lib/routine/affiliate';
import { takeProductPhoto } from '../../lib/routine/capture';
import { sendChat, type ChatMsg, type MoiCard } from '../../lib/routine/chat';
import { shrink } from '../../lib/routine/readLook';
import { useAccess } from '../../lib/routine/access';
import { allSteps, categoryFromText, CHAT_KEY, isHydrated, getRoutine, itemKey, placeItems, session, setRoutine, useRoutine, type Area, type Item } from '../../lib/routine/model';
import { enablePush } from '../../lib/push';
import { syncReady } from '../../lib/routine/nudges';
import { applyAnswer, type Question } from '../../lib/routine/questions';
import { shadeOf } from '../../lib/routine/shade';
import { fill, shine } from '../../lib/routine/shine';
import { InChat } from '../../components/routine/Kit';
import { onOpenInChat } from '../../lib/routine/openChat';
import Build from './build';
import ScanTab, { ScanHair } from './scan';
import Shop from './shop';
import Gaps from './gaps';
import Plans from './plans';
import About from './about';
import Setup from './setup';
import Routines from './routines';
import Look from './look';
import Checkout from './checkout';
import Done from './done';
import { F } from '../../theme';
import { haptic } from '../../lib/haptics';
import { ShareMyRoutine } from '../../components/routine/Social';
import { archiveChat, openChatListeners, pending, takeChat } from '../../lib/routine/chats';

const crown = require('../../../assets/crown-pink.png');
let uid = 0;
// Compare a question with Moi's sentence, ignoring case, punctuation and curly quotes.
const norm = (t: string) => t.toLowerCase().replace(/[’']/g, "'").replace(/[^a-z' ]/g, '').replace(/^(and|so|ok|okay) /, '').trim();
const id = () => `m${Date.now()}_${uid++}`;

// The conversation is kept on this device, so leaving, refreshing or coming back days later picks it up again.
const START: ChatMsg = { id: 'hello', role: 'moi', text: 'Hi, I’m Moi. Let’s build a routine you love. What are we working on?', local: 'area' };
let kept: ChatMsg[] = [START];
// Photos picked this visit are local blob links that won't open later, so only the words are kept for those.
const storable = (ms: ChatMsg[]) => ms.slice(-60).map(m => (m.photo && m.photo.startsWith('blob:') ? { ...m, photo: undefined, text: m.text || '📷 Inspiration photo' } : m));
AsyncStorage.getItem(CHAT_KEY).then(v => { if (v) { try { const ms = JSON.parse(v); if (Array.isArray(ms) && ms.length) kept = ms; } catch { /* start fresh */ } } }).catch(() => {});
/** Asking when they get ready: once, after picks have shown real value. */
const READY: Omit<ChatMsg, 'id'> = { role: 'moi', text: 'Want a little nudge when you’re getting ready? I’ll suggest a look from your shelf. Once a day at most, and never late at night.', local: 'ready' };
// The routine types Moi specialises in. Four map onto routine areas; the rest guide the chat and web finds.
const TYPES: { label: string; area?: Area }[] = [
  { label: 'Skincare', area: 'skin' }, { label: 'Makeup', area: 'makeup' }, { label: 'Haircare', area: 'hair' }, { label: 'Fragrance' },
  { label: 'Bath & body', area: 'body' }, { label: 'Tools & devices' }, { label: 'Wellness' },
];

// Goals people can tap to keep the conversation going. Each tap is a message, so the free messages run out naturally.
const GOALS_BY: Record<string, { label: string; say: string }[]> = {
  hair: [
    { label: 'Calm my frizz', say: 'My hair gets frizzy. Help me calm the frizz.' },
    { label: 'Care for thinning areas', say: 'I have some thinning areas. What can I do to care for them?' },
    { label: 'Clear scalp buildup', say: 'I get scalp buildup. How do I clear it?' },
    { label: 'Build my wash day', say: 'Help me build my wash day routine, step by step.' },
  ],
  makeup: [
    { label: 'Everyday makeup', say: 'Help me build an easy everyday makeup routine.' },
    { label: 'Match my shades', say: 'Help me find foundation and concealer shades that match me.' },
    { label: 'A night-out look', say: 'Help me build a makeup look for going out.' },
    { label: 'Make it last all day', say: 'How do I make my makeup last all day?' },
  ],
  skin: [
    { label: 'Morning routine', say: 'Help me build a simple morning skincare routine.' },
    { label: 'Clear breakouts', say: 'Help me with breakouts.' },
    { label: 'Even out dark spots', say: 'Help me even out dark spots.' },
  ],
  body: [
    { label: 'Soft, smooth skin', say: 'Help me get softer, smoother skin on my body.' },
    { label: 'A glow or tan', say: 'Help me get a natural-looking glow or tan.' },
  ],
  fragrance: [
    { label: 'An everyday scent', say: 'Help me find an everyday fragrance.' },
    { label: 'Make it last longer', say: 'How do I make my fragrance last longer?' },
  ],
};
// Goals follow the routine they picked; with nothing picked yet there are no extra suggestions.
const goalsFor = (area?: string) => (area ? GOALS_BY[area] ?? [] : []);
const GOALS = GOALS_BY.hair;

// The app's screens, opened right in the conversation when someone asks for one. Opening a screen never uses a free message.
const SCREENS: Record<string, React.ComponentType<any>> = { routine: Build, scan: ScanTab, scanhair: ScanHair, shop: Shop, gaps: Gaps, plans: Plans, about: About, setup: Setup, routines: Routines, look: Look, checkout: Checkout, done: Done };
function screenFor(text: string): string | null {
  const t = text.toLowerCase().trim().replace(/[?.!]+$/, '');
  const ask = /^(show|open|see|view|go to|take me to|bring up|pull up|let me see|can i see|where('s| is)|my)\b/.test(t) || t.split(/\s+/).length <= 3;
  if (!ask) return null;
  if (/\bscan\b/.test(t) && !/label|ingredient|product/.test(t)) return /hair|scalp/.test(t) ? 'scanhair' : 'scan';
  if (/\bgaps?\b|gap report/.test(t)) return 'gaps';
  if (/\b(shop|shopping|bag|cart|basket)\b/.test(t)) return 'shop';
  if (/\b(plans?|royal|pricing|subscription|upgrade)\b/.test(t)) return 'plans';
  if (/about me|my answers|about you/.test(t)) return 'about';
  if (/\broutines?\b/.test(t)) return 'routine';
  return null;
}

/** What Moi is weighing, in plain words, shown under "Matching routine". Built from their own answers. */
function thinkSteps(said: string, photo: boolean): string[] {
  const r = getRoutine();
  const h = r.hair ?? {};
  const about = [h.texture && (!r.areas?.length || r.areas.includes('hair')) ? `${h.texture} hair` : null, r.areas?.length && !r.areas.includes('hair') ? `${r.areas.map(a => (a === 'skin' ? 'skincare' : a === 'body' ? 'bath & body' : a)).join(' and ')} routine` : null, h.budget ? `budget ${h.budget}` : null].filter(Boolean).join(', ');
  const owned = allSteps(r).filter(x => x.step.item).length;
  const q = said.replace(/\s+/g, ' ').trim();
  return [
    photo ? 'Reading the look in your photo' : `Reading your question${q && q.length < 60 ? `: “${q}”` : ''}`,
    about ? `What I know about you: ${about}` : 'Checking what you’ve told me so far',
    owned ? `Your routine has ${owned} product${owned === 1 ? '' : 's'}, so I look for what’s missing` : 'Your routine is empty so far, so I start with the basics',
    'Choosing picks that work well together',
  ];
}

/** Build a routine in conversation: tap answers save into the routine, product cards add to it. */
export default function Chat() {
  const wide = useWide();
  // Arriving with an inspiration from the home screen starts a fresh conversation about that look.
  const { inspo } = useLocalSearchParams<{ inspo?: string }>();
  const { goal: goalParam } = useLocalSearchParams<{ goal?: string }>();
  const fromGoal = Object.values(GOALS_BY).flat().find(g => g.label === goalParam);
  const fromInspo = inspo === '1' && !session.inspoSent;
  const [msgs, setMsgs] = useState<ChatMsg[]>(fromInspo ? [] : kept);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [wall, setWall] = useState(false); // out of credits: a full-page paywall over the chat
  // The thinking trace: steps appear one by one while Moi works; finished answers keep theirs, folded.
  const [thinking, setThinking] = useState<string[]>([]);
  const [shown, setShown] = useState(1);
  const [open, setOpen] = useState<Record<string, boolean>>({});
  useEffect(() => { if (!busy) return; setShown(1); const t = setInterval(() => setShown(n => Math.min(n + 1, 4)), 900); return () => clearInterval(t); }, [busy]);
  const [multi, setMulti] = useState<string[]>([]);
  const [added, setAdded] = useState<Record<string, boolean>>({});
  const scroll = useRef<any>(null);
  // "New chat": start over with Moi's hello, a green "New chat" marker on top, and the old chat cleared from this device.
  const [fresh, setFresh] = useState(false);
  const [showAll, setShowAll] = useState(false); // the opening keeps to a few choices; "Something else" shows the rest
  useEffect(() => {
    // The chat they're leaving is filed under Chats in the menu, so nothing is lost.
    const start = () => { archiveChat(storable(kept)); kept = [START]; AsyncStorage.removeItem(CHAT_KEY).catch(() => {}); setMsgs([{ ...START, id: `hello-${Date.now()}` }]); setMore({}); setOpen({}); setText(''); setFresh(true); setShowAll(false); };
    // Reopening a saved chat: file the current one, then bring the saved one back where they left it.
    const reopen = async (cid: string) => {
      pending.id = null;
      const c = await takeChat(cid); if (!c) return;
      await archiveChat(storable(kept));
      kept = c.msgs as ChatMsg[]; landed.current = false;
      setMsgs(c.msgs as ChatMsg[]); setMore({}); setOpen({}); setText(''); setFresh(false);
    };
    newChatListeners.add(start); openChatListeners.add(reopen);
    if (pending.id) reopen(pending.id);
    return () => { newChatListeners.delete(start); openChatListeners.delete(reopen); };
  }, []);
  const landed = useRef(false); // opening a saved chat lands on the latest message
  // The chat sits inside the page's scroller, so on the web the page itself is scrolled to the newest message.
  const toEnd = (animated: boolean) => {
    scroll.current?.scrollToEnd?.({ animated });
    let el: any = scroll.current?.getScrollableNode?.()?.parentElement;
    while (el && !(el.scrollHeight > el.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(el).overflowY))) el = el.parentElement;
    if (el) el.scrollTop = el.scrollHeight; // scrollTo() is ignored by this scroller in some browsers
  };
  useEffect(() => { kept = msgs; if (msgs.length > 1) AsyncStorage.setItem(CHAT_KEY, JSON.stringify(storable(msgs))).catch(() => {}); // a lone hello never overwrites a saved chat
    setTimeout(() => toEnd(true), 60); }, [msgs]);
  // Opened straight from a refresh or a link: the saved chat may still be loading, so pick it up when it lands.
  useEffect(() => {
    if (fromInspo || msgs.length > 1) return;
    AsyncStorage.getItem(CHAT_KEY).then(v => { try { const ms = v ? JSON.parse(v) : null; if (Array.isArray(ms) && ms.length > 1) { landed.current = false; setMsgs(ms); } } catch { /* keep the fresh start */ } }).catch(() => {});
  }, []);
  const rs = useRoutine();
  // The get-ready nudge: a time of day, then notifications (iPhone needs Moi on the Home Screen first).
  const setReady = async (hour: number | null) => {
    setRoutine(r => ({ ...r, readyAsked: true, readyHour: hour }));
    if (hour == null) { setMsgs(m => [...m, { id: id(), role: 'moi', text: 'No problem. You can turn it on anytime from your profile.' }]); return; }
    const res = await enablePush().catch(() => 'unsupported' as const);
    syncReady(res === 'on' ? hour : null);
    const when = hour < 12 ? 'morning' : 'evening';
    const t = res === 'on' ? `Done. One nudge in the ${when}, with a look from your shelf.`
      : res === 'needs-home-screen' ? 'On iPhone, nudges need Moi on your Home Screen: tap Share, then Add to Home Screen, and open Moi from there. I’ll remember your time.'
      : res === 'denied' ? 'Notifications are off for Moi in your browser. You can allow them in your browser settings anytime.'
      : 'This browser can’t show nudges. Open Moi on your phone to turn them on.';
    setMsgs(m => [...m, { id: id(), role: 'moi', text: t }]);
  };

  // Sends the conversation so far (plus the new message) to Moi.
  const ask = async (show: string, said: string, after?: ChatMsg[], photo?: { uri: string; data: string }) => {
    // Out of free messages: the paywall again, without another round trip.
    if (free === 0) { setWall(true); setMsgs(m => (m[m.length - 1]?.local === 'paywall' ? m : [...m, { id: id(), role: 'moi', text: 'You’re out of credits. Unlock a Royal plan to continue.', local: 'paywall' }])); return; }
    // When they name a routine in their own words, Moi stays on it (suggestions and picks follow).
    const named: [RegExp, string, Area | undefined][] = [[/\bmake ?up\b|\b(goth(ic)?|glam|siren|lip(stick|s)?|eye ?(liner|shadow|look)|blush|foundation)\b/i, 'Makeup', 'makeup'], [/\bskin ?care\b|\bmy skin\b/i, 'Skincare', 'skin'], [/\bhair\b|\bscalp\b/i, 'Haircare', 'hair'], [/\b(fragrance|perfume|scent)\b/i, 'Fragrance', undefined]];
    const hit = named.find(([re]) => re.test(said));
    if (hit && rs.prefs?.interests?.[0] !== hit[1]) setRoutine(r => ({ ...r, ...(hit[2] ? { areas: [hit[2]] } : {}), prefs: { ...(r.prefs ?? {}), interests: [hit[1]] } }));
    const base = [...(after ?? msgs), { id: id(), role: 'user' as const, text: show, ...(photo ? { photo: photo.uri } : {}) }];
    const steps = thinkSteps(said, !!photo);
    setThinking(steps); setMsgs(base); setBusy(true); setMulti([]);
    const history = base.map((m, n) => ({ role: m.role === 'user' ? 'user' as const : 'assistant' as const, text: n === base.length - 1 ? said : m.local === 'photo' ? '' : m.text })).filter(m => m.text);
    const r = await sendChat(history, getRoutine(), photo?.data).catch(() => ({ ok: false as const, why: 'error' as const }));
    setBusy(false);
    if (!r.ok) {
      if (r.why === 'limit' && r.paywall && photo) {
        // The free scan is used up; messages may still be left.
        setMsgs(m => [...m, { id: id(), role: 'moi', text: 'You’ve used your free scan. Go Royal for unlimited scans, or ask me in words.', local: 'paywall' }]);
        return;
      }
      if (r.why === 'limit' && r.paywall) {
        // Free messages used up: the paywall, right in the chat.
        setFree(0); setWall(true);
        setMsgs(m => [...m, { id: id(), role: 'moi', text: 'You’re out of credits. Unlock a Royal plan to continue.', local: 'paywall' }, ...(getRoutine().readyAsked || m.some(x => x.local === 'ready') ? [] : [{ ...READY, id: id() }])]);
        return;
      }
      const t = r.why === 'limit' ? `You’ve used today’s ${'limit' in r ? r.limit : ''} chats. Moi resets tomorrow.` : r.why === 'off' ? 'Chat isn’t switched on yet.' : 'I couldn’t answer just now. Try again in a moment.';
      setMsgs(m => [...m, { id: id(), role: 'moi', text: t }]);
      return;
    }
    if (r.save.length) setRoutine(x => r.save.reduce((acc, a) => applyAnswer(acc, a.key, a.value), x));
    if (r.royal || !photo) setFree(r.royal ? null : r.left);
    setMsgs(m => {
      const next = [...m, { id: id(), role: 'moi' as const, text: r.text, ask: r.ask, cards: r.cards, steps }];
      // After the first picks, invite an inspiration photo to refine them (once).
      const firstPicks = !m.some(x => x.cards?.length);
      if (r.cards.length && (r.royal || r.left > 0) && firstPicks && !m.some(x => x.local === 'photo') && !photo) next.push({ id: id(), role: 'moi', text: 'Feel free to send me an inspiration picture, and I’ll refine these to match the look.', local: 'photo' });
      // Second round of picks (or picks after their photo): they've seen what Moi does, so ask about the nudge.
      else if (r.cards.length && !firstPicks && !getRoutine().readyAsked && !m.some(x => x.local === 'ready')) next.push({ ...READY, id: id() });
      return next;
    });
  };
  const sendPhoto = async () => {
    if (busy) return;
    const uri = await takeProductPhoto(true);
    if (!uri) return;
    const data = await shrink(uri);
    if (!data) { setMsgs(m => [...m, { id: id(), role: 'moi', text: 'That photo couldn’t be opened. Try a JPG or PNG.' }]); return; }
    ask('', 'Here’s my inspiration photo. Read the look and refine my picks to match it.', undefined, { uri, data });
  };

  // Opened from a goal elsewhere in the app: send it as their first message.
  useEffect(() => { if (fromGoal && !fromInspo) pickGoal(fromGoal); }, []);
  useEffect(() => {
    if (!fromInspo) return;
    session.inspoSent = true;
    const look = getRoutine().lookText?.trim();
    const uri = session.lookPhoto;
    (async () => {
      const data = uri ? await shrink(uri) : null;
      if (data && uri) ask(look ?? '', `Here’s my inspiration${look ? `: ${look}` : ' photo'}. Read the look and help me get it.`, [], { uri, data });
      else if (look) ask(look, `I want this look: ${look}. Help me get it.`, []);
      else setMsgs([START]);
    })();
  }, []);

  // Opening question: pick any of the routine types, then Start. A category tab can open the chat with one picked.
  const { type: preset } = useLocalSearchParams<{ type?: string }>();
  const [types, setTypes] = useState<string[]>(() => (preset && TYPES.some(t => t.label === preset) ? [preset] : []));
  const toggleType = (l: string) => setTypes(t => (t.includes(l) ? t.filter(x => x !== l) : [...t, l]));
  const startTypes = () => {
    if (!types.length) return;
    const picked = TYPES.filter(t => types.includes(t.label));
    const area = picked.find(t => t.area)?.area;
    setRoutine(r => ({ ...r, welcomed: true, ...(area ? { areas: [area] } : {}), prefs: { ...(r.prefs ?? {}), interests: picked.map(t => t.label) } }));
    const list = picked.map(t => t.label.toLowerCase());
    ask(picked.map(t => t.label).join(', '), `I want help with my ${list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}` : list[0]} routine.`);
    setTypes([]);
  };
  const answer = (q: Question, value: string) => {
    if ((q.max ?? 1) > 1 && value !== 'Nothing' && value !== 'Explore with Moi') { setMulti(m => (m.includes(value) ? m.filter(x => x !== value) : [...m, value].slice(-(q.max ?? 1)))); return; }
    setRoutine(r => applyAnswer(r, q.key, value));
    ask(value, `${q.q} ${value}`);
  };
  const answerMany = (q: Question) => {
    if (!multi.length) return;
    setRoutine(r => multi.reduce((acc, v) => applyAnswer(acc, q.key, v), r));
    ask(multi.join(', '), `${q.q} ${multi.join(', ')}`);
  };
  const pickGoal = (g: { label: string; say: string }) => {
    if (busy) return;
    setRoutine(r => ({ ...r, welcomed: true }));
    ask(g.label, g.say);
  };
  // Goals they haven't asked about yet, shown under Moi's latest answer.
  const asked = new Set(msgs.filter(m => m.role === 'user').map(m => m.text));
  // The routine they're on: what they picked (Makeup, Fragrance...) wins over the routine's saved areas.
  const focusArea = (() => { const i = rs.prefs?.interests?.[0]; const t = TYPES.find(x => x.label === i); return t ? (t.area ?? (i === 'Fragrance' ? 'fragrance' : undefined)) : rs.areas?.[0]; })();
  const nextGoals = goalsFor(focusArea).filter(g => !asked.has(g.label)).slice(0, 3);
  // What they told us in the questions: the look Moi matched and their main goal. Two choices at most.
  const look = rs.prefs?.onb_look?.[0] ?? rs.lookText;
  const goalSaid = rs.prefs?.onb_goal?.[0];
  const opener: { label: string; say: string }[] = [
    ...(look ? [{ label: `Build my ${look} routine`, say: `Build me a routine for the ${look} look.` }] : []),
    ...(goalSaid ? [{ label: goalSaid, say: `My goal is: ${goalSaid}. Where should I start?` }] : []),
  ];
  const hello = look ? `Hi, I’m Moi. Ready to build your ${look} routine?` : 'Hi, I’m Moi. Let’s start with your goal.';
  const goalChips = (title: string, list: typeof GOALS) => (
    <View style={{ gap: 8 }}>
      <Text style={{ fontFamily: SYS ?? F.semibold, fontWeight: '600', fontSize: 12, color: '#6C6A80' }}>{title}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{list.map(g => chip(g.label, false, () => pickGoal(g)))}{title === 'Keep going' && screenOf(last ?? ({} as ChatMsg)) !== 'routine' ? chip('Show my routine', false, showRoutine, true) : null}</View>
    </View>
  );
  // Their routine, right in the chat. Local, so it never uses a free message.
  const openScreen = (k: string) => setMsgs(m => [...m, { id: id(), role: 'moi', text: '', local: 'screen', screen: k }]);
  const showRoutine = () => openScreen('routine');
  // Shortcuts from the menu: open a screen here, or ask about a type.
  const shortcut = (k: string) => {
    if (k.startsWith('ask:')) { const t = k.slice(4); ask(t, `I want help with my ${t.toLowerCase()} routine.`); return; }
    if (SCREENS[k]) setMsgs(m => (screenOf(m[m.length - 1] ?? ({} as ChatMsg)) === k ? m : [...m, { id: id(), role: 'moi', text: '', local: 'screen', screen: k }]));
  };
  const shortcutRef = useRef(shortcut); shortcutRef.current = shortcut;
  useEffect(() => onOpenInChat(k => shortcutRef.current(k)), []);
  // While the chat is open, links between Moi's pages (from the menu or from a page shown here) open in the chat too.
  useEffect(() => {
    const ROUTE: Record<string, string> = { '/routine/build': 'routine', '/routine/shop': 'shop', '/routine/gaps': 'gaps', '/routine/about': 'about', '/routine/plans': 'plans', '/routine/scan': 'scan', '/routine/setup': 'setup', '/routine/routines': 'routines', '/routine/look': 'look', '/routine/checkout': 'checkout', '/routine/done': 'done' };
    const r: any = router;
    const orig = { push: r.push, replace: r.replace, navigate: r.navigate };
    const wrap = (fn: any) => (to: any, ...rest: any[]) => {
      const pathname = typeof to === 'string' ? to.split('?')[0] : to?.pathname;
      const k = pathname && ROUTE[pathname];
      if (k && typeof window !== 'undefined' && window.location.pathname === '/routine/chat') {
        const area = typeof to === 'object' ? to?.params?.area : undefined;
        if (area) setRoutine(x => ({ ...x, areas: [area] }));
        shortcutRef.current(k);
        return;
      }
      return fn.call(router, to, ...rest);
    };
    r.push = wrap(orig.push); r.replace = wrap(orig.replace); r.navigate = wrap(orig.navigate);
    return () => { r.push = orig.push; r.replace = orig.replace; r.navigate = orig.navigate; };
  }, []);
  const { open: openParam } = useLocalSearchParams<{ open?: string }>();
  useEffect(() => { if (openParam && !fromInspo) setTimeout(() => shortcutRef.current(openParam), 0); }, [openParam]);
  const send = () => {
    const t = text.trim(); if (!t || busy) return; setText('');
    const k = screenFor(t);
    if (k) { setMsgs(m => [...m, { id: id(), role: 'user', text: t }, { id: id(), role: 'moi', text: '', local: 'screen', screen: k }]); return; }
    ask(t, t);
  };

  // Adding a card puts it into the matching step of their routine (lip combo, hair routine…).
  const add = (c: MoiCard) => {
    const it: Item = c.source === 'moi' ? c.item : { kind: 'custom', brand: c.brand, name: c.name, category: c.category ?? 'other', tags: [] } as Item;
    setRoutine(r => placeItems(r, [it]));
    setMsgs(m => (m[m.length - 1]?.screen === 'routine' ? m : [...m, { id: id(), role: 'moi', text: '', local: 'screen', screen: 'routine' }]));
    setAdded(a => ({ ...a, [c.source === 'moi' ? itemKey(c.item) : c.url]: true }));
  };
  const host = (url: string) => { try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return 'the brand’s site'; } };

  // Free messages left (null for Royal members or before the first answer).
  const [free, setFree] = useState<number | null>(() => (msgs.some(m => m.local === 'paywall') ? 0 : null));
  // Two products at a time; "See more" opens the rest of that message's picks.
  const [more, setMore] = useState<Record<string, boolean>>({});
  const ring = (focused?: boolean) => (focused ? ({ outlineStyle: 'solid', outlineWidth: 2, outlineColor: '#5F4FC4', outlineOffset: 2 } as any) : null);
  const T = { fontFamily: SYS ?? F.medium, fontSize: 14, lineHeight: 20, color: '#1D1D22' };
  const chip = (label: string, on: boolean, onPress: () => void, dark?: boolean) => (
    <Pressable key={label} onPress={onPress} disabled={busy} accessibilityRole="button" accessibilityState={{ selected: on }}
      style={({ hovered, pressed, focused }: any) => ({ paddingHorizontal: 14, height: 34, borderRadius: 17, justifyContent: 'center', opacity: busy ? 0.45 : 1, backgroundColor: on || dark ? (hovered && !busy ? '#2A2A30' : '#111114') : pressed ? '#E9E9EE' : hovered && !busy ? '#F4F4F6' : '#FFFFFF', borderWidth: 1, borderColor: on || dark ? '#111114' : hovered && !busy ? 'rgba(17,17,20,0.32)' : 'rgba(17,17,20,0.16)', transform: [{ scale: pressed ? 0.97 : 1 }], ...ring(focused) })}>
      <Text style={{ fontFamily: SYS ?? F.semibold, fontWeight: '600', fontSize: 13, color: on || dark ? '#fff' : '#111114' }}>{label}</Text>
    </Pressable>
  );
  const small = (label: string, onPress: () => void, a11y?: string, done?: boolean) => (
    <Pressable onPress={onPress} disabled={done} accessibilityRole="button" accessibilityLabel={a11y ?? label} accessibilityState={{ disabled: !!done }}
      style={({ hovered, pressed, focused }: any) => ({ paddingHorizontal: 12, height: 32, borderRadius: 16, justifyContent: 'center', backgroundColor: done ? '#E5F4EA' : pressed ? '#DADDE2' : hovered ? '#E6E8EB' : '#F1F3F5', borderWidth: 1, borderColor: done ? '#CDEBD6' : hovered ? 'rgba(17,17,20,0.22)' : 'rgba(20,20,40,0.10)', transform: [{ scale: pressed ? 0.97 : 1 }], ...ring(focused) })}>
      <Text style={{ fontFamily: SYS ?? F.semibold, fontWeight: '600', fontSize: 12, color: done ? '#1E7B45' : '#111114' }}>{label}</Text>
    </Pressable>
  );

  // ── Recommendation card: swatch, step · shade match, name, why; a store link and an add button. ──
  const COLOUR = ['lips', 'lip_gloss', 'blush', 'bronzer', 'highlighter', 'eyeshadow', 'eyeliner', 'brows', 'foundation', 'concealer', 'powder'];
  const swatch = (hex: string | undefined, category: string, item?: any) => hex
    ? <View accessibilityElementsHidden importantForAccessibility="no" style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: hex, borderWidth: 1, borderColor: 'rgba(17,17,20,0.08)' }} />
    : <Bubble category={category} item={item} size={40} />;
  const linkBtn = (label: string, onPress: () => void) => (
    <Pressable onPress={onPress} accessibilityRole="link" accessibilityLabel={label.replace(' ↗', '')} accessibilityHint="Opens in a new tab"
      style={({ hovered, pressed, focused }: any) => ({ flex: 1, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12, backgroundColor: pressed ? '#EDEDF1' : hovered ? '#F6F6F8' : '#FFFFFF', borderWidth: 1, borderColor: hovered ? 'rgba(17,17,20,0.35)' : 'rgba(17,17,20,0.18)', transform: [{ scale: pressed ? 0.98 : 1 }], ...ring(focused) })}>
      <Text numberOfLines={1} style={{ fontFamily: SYS ?? F.semibold, fontWeight: '600', fontSize: 13, color: '#111114' }}>{label}</Text>
    </Pressable>
  );
  // Adding picks to the routine is part of Royal: free accounts see a lock that opens the plans.
  const access = useAccess();
  const locked = !access.ok;
  // Chat opens once they've picked a plan, Free included. No plan yet: the plans page first.
  const planPicked = !!useRoutine().plan;
  const gated = isHydrated() && !access.loading && !access.ok && !planPicked; // wait for the saved plan to load before deciding
  const addBtn = (done: boolean, onPress: () => void) => (
    <Pressable onPress={locked ? () => router.push('/routine/plans') : onPress} disabled={done} accessibilityRole="button"
      accessibilityLabel={done ? 'Added to my routine' : locked ? 'Unlock Royal to add to my routine' : 'Add to my routine'} accessibilityState={{ disabled: done }}
      style={({ hovered, pressed, focused }: any) => ({ width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: done ? '#E5F4EA' : pressed ? '#EDEDF1' : hovered ? '#F6F6F8' : '#FFFFFF', borderWidth: 1, borderColor: done ? '#B9E2C6' : hovered ? 'rgba(17,17,20,0.35)' : 'rgba(17,17,20,0.18)', transform: [{ scale: pressed ? 0.95 : 1 }], ...ring(focused) })}>
      <Svg width={16} height={16} viewBox="0 0 24 24">
        {done ? <Path d="M5 12.5l4.5 4.5L19 7.5" stroke="#1E7B45" strokeWidth={2.4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          : locked ? <Path d="M7 11V8a5 5 0 0 1 10 0v3M5.5 11h13v9h-13z" stroke="#111114" strokeWidth={2} fill="none" strokeLinejoin="round" />
          : <Path d="M12 5v14M5 12h14" stroke="#111114" strokeWidth={2.2} strokeLinecap="round" />}
      </Svg>
    </Pressable>
  );
  const meta = (step?: string | null, match?: string | null, web?: boolean) => (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
      {step || match ? <Text style={{ fontFamily: SYS ?? F.medium, fontSize: 12, color: '#5B5F6B' }}>{[step, match ? `Shade: ${match}` : null].filter(Boolean).join(' · ')}</Text> : null}
      {web ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10, backgroundColor: '#F0F1F4' }}>
          <Svg width={11} height={11} viewBox="0 0 24 24"><Path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm-9 9h18M12 3c2.5 2.7 2.5 15.3 0 18M12 3c-2.5 2.7-2.5 15.3 0 18" stroke="#5B5F6B" strokeWidth={1.8} fill="none" /></Svg>
          <Text style={{ fontFamily: SYS ?? F.semibold, fontWeight: '600', fontSize: 11, color: '#4A4E59' }}>From the web</Text>
        </View>
      ) : null}
    </View>
  );
  const card = (c: MoiCard, n: number) => {
    const web = c.source === 'web';
    const item = c.source === 'moi' ? c.item : null;
    // The marble's picture follows what the pick is: its step and name win over a category that came in missing or wrong.
    const category = categoryFromText(c.step, item ? item.name : `${(c as any).name ?? ''}`) ?? (item ? item.category : (c as any).category ?? 'other');
    const hex = item ? (COLOUR.includes(item.category) ? shadeOf(item) : undefined) : (c as any).shade_hex ?? undefined;
    const name = item ? item.name : `${(c as any).brand} ${(c as any).name}`;
    const key = item ? itemKey(item) : (c as any).url;
    const done = !!added[key];
    let link: React.ReactElement | null = null;
    if (item) {
      const l = storeLinks(item)[0];
      if (l) link = linkBtn(`Buy at ${l.name} ↗`, () => openStore(item, l, 'chat'));
    } else if (c.source === 'web') {
      link = c.amazon ? linkBtn('Buy at Amazon ↗', () => { logClick({ brand: c.brand, product: c.name, store: 'Amazon', source: 'chat', web: true, tagged: true }); Linking.openURL(c.url); })
        : linkBtn(c.official ? 'See it at the brand’s site ↗' : `See it at ${host(c.url)} ↗`, () => { logClick({ brand: c.brand, product: c.name, store: host(c.url), source: 'chat', web: true }); Linking.openURL(withUtm(c.url)); });
    }
    const canAdd = !!item || !!(c as any).category;
    return (
      <View key={n} style={{ gap: 10, paddingTop: n ? 14 : 2, borderTopWidth: n ? 1 : 0, borderTopColor: 'rgba(17,17,20,0.08)' }}>
        <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
          {swatch(hex, category, item ?? undefined)}
          <View style={{ flex: 1, gap: 2 }}>
            {meta(c.step, c.shadeMatch, web)}
            <Text style={{ fontFamily: SYS ?? F.semibold, fontWeight: '600', fontSize: 14, lineHeight: 18, color: '#111114' }}>{name}</Text>
            <Text style={{ fontFamily: SYS ?? F.medium, fontSize: 13, lineHeight: 17, color: '#4A4858' }}>{c.why}</Text>
          </View>
        </View>
        {link || canAdd ? <View style={{ flexDirection: 'row', gap: 8 }}>{link ?? <View style={{ flex: 1 }} />}{canAdd ? addBtn(done, () => add(c)) : null}</View> : null}
      </View>
    );
  };

  // ── Moi's picks as one routine: numbered steps with a marble each, a total, a budget they can change, swap or drop
  // any step, then save it to their routine and share it. Every change is theirs: budget and swap ask Moi, never decide.
  const [dropped, setDropped] = useState<Record<string, boolean>>({});
  const [savedSet, setSavedSet] = useState<Record<string, boolean>>({});
  const [tuning, setTuning] = useState<string | null>(null); // which message's palette is open for edits
  const BUDGETS: { label: string; say: string }[] = [
    { label: 'Under $25', say: 'Keep this routine under $25 in total.' },
    { label: '$25–60', say: 'Keep this routine between $25 and $60 in total.' },
    { label: '$60+', say: 'I’m happy to spend $60 or more on this routine.' },
  ];
  const routineCard = (m: ChatMsg) => {
    const all = (m.cards ?? []).slice(0, 5).map((c, n) => ({ c, n })).filter(x => !dropped[`${m.id}:${x.n}`]); // 5 steps at most, so it never overwhelms
    const total = all.reduce((t, { c }) => t + (c.source === 'moi' && c.item.price ? c.item.price : 0), 0);
    const priced = all.filter(({ c }) => c.source === 'moi' && c.item.price).length;
    const saved = !!savedSet[m.id];
    const isLast = m === last;
    const saveAll = () => {
      if (locked) { router.push('/routine/plans'); return; }
      haptic('success');
      const items: Item[] = all.map(({ c }) => (c.source === 'moi' ? c.item : { kind: 'custom', brand: c.brand, name: c.name, category: c.category ?? 'other', tags: [] } as Item));
      setRoutine(r => placeItems(r, items));
      setSavedSet(x => ({ ...x, [m.id]: true }));
    };
    return (
      <View style={{ borderRadius: 26, padding: 16, gap: 14, backgroundColor: 'rgba(255,255,255,0.82)', borderWidth: 1, borderColor: 'rgba(17,17,20,0.07)', shadowColor: '#1F2430', shadowOpacity: 0.08, shadowRadius: 22, shadowOffset: { width: 0, height: 10 } }}>
        {/* Header: what it is, how many steps, what it adds up to */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Image source={crown} style={{ width: 30, height: 30, transform: [{ rotate: '-12deg' }] }} resizeMode="contain" accessibilityElementsHidden importantForAccessibility="no" />
          <View style={{ flex: 1 }}>
            <Text {...({ dataSet: { grad: 'title' } } as any)} accessibilityRole="header" style={{ fontFamily: F.semibold, fontWeight: '700', fontSize: 18, letterSpacing: -0.4, color: '#2A2F3E' }}>{look ? `Your ${look} routine` : 'Your routine'}</Text>
            <Text style={{ fontFamily: SYS ?? F.medium, fontSize: 12.5, color: '#5E6272' }}>{`${all.length} step${all.length === 1 ? '' : 's'}${priced ? ` · about $${Math.round(total)}${priced < all.length ? '+' : ''}` : ''}`}</Text>
          </View>
        </View>
        {/* Budget: tap to ask Moi to fit it */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <Text style={{ fontFamily: SYS ?? F.semibold, fontWeight: '600', fontSize: 12, color: '#5E6272', marginRight: 2 }}>Budget</Text>
          {BUDGETS.map(b => (
            <Pressable key={b.label} onPress={() => { if (busy) return; haptic('select'); ask(b.label, b.say); }} disabled={busy} accessibilityRole="button" accessibilityLabel={`Fit this routine to ${b.label}`}
              style={({ hovered, pressed, focused }: any) => ({ height: 28, paddingHorizontal: 11, borderRadius: 14, justifyContent: 'center', opacity: busy ? 0.45 : 1, backgroundColor: pressed ? '#E6E8EB' : hovered ? '#F1F3F5' : 'rgba(255,255,255,0.9)', borderWidth: 1, borderColor: hovered ? 'rgba(17,17,20,0.28)' : 'rgba(17,17,20,0.12)', transform: [{ scale: pressed ? 0.97 : 1 }], ...ring(focused) })}>
              <Text style={{ fontFamily: SYS ?? F.semibold, fontWeight: '600', fontSize: 12, color: '#111114' }}>{b.label}</Text>
            </Pressable>
          ))}
        </View>
        {/* Palette: the routine's colours in one circle. "Edit colours" lets them nudge a shade before saving. */}
        {(() => {
          const sw = all.map(({ c }) => ({ step: c.step || '', hex: c.source === 'moi' ? (COLOUR.includes(c.item.category) ? shadeOf(c.item) : undefined) : c.shade_hex ?? undefined })).filter(x => x.hex) as { step: string; hex: string }[];
          if (!sw.length) return null;
          const R = 30, cx = 32, cy = 32;
          const slice = (i: number, n: number) => {
            if (n === 1) return null;
            const a0 = (i / n) * Math.PI * 2 - Math.PI / 2, a1 = ((i + 1) / n) * Math.PI * 2 - Math.PI / 2;
            const p = (a: number) => `${cx + R * Math.cos(a)} ${cy + R * Math.sin(a)}`;
            return `M${cx} ${cy} L${p(a0)} A${R} ${R} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${p(a1)} Z`;
          };
          const open = tuning === m.id && !saved;
          return (
            <View style={{ gap: 10 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View accessible accessibilityLabel={`Palette: ${sw.length} shade${sw.length === 1 ? '' : 's'}`} style={{ width: 64, height: 64, borderRadius: 32, shadowColor: '#1F2430', shadowOpacity: 0.16, shadowRadius: 10, shadowOffset: { width: 0, height: 4 } }}>
                  <Svg width={64} height={64} viewBox="0 0 64 64">
                    {sw.length === 1 ? <Path d={`M${cx - R} ${cy}a${R} ${R} 0 1 0 ${2 * R} 0a${R} ${R} 0 1 0 ${-2 * R} 0`} fill={sw[0].hex} /> : sw.map((x, i) => <Path key={i} d={slice(i, sw.length)!} fill={x.hex} stroke="#FFFFFF" strokeWidth={1.5} />)}
                    <Path d={`M${cx - R} ${cy}a${R} ${R} 0 1 0 ${2 * R} 0a${R} ${R} 0 1 0 ${-2 * R} 0`} fill="none" stroke="rgba(255,255,255,0.9)" strokeWidth={2} />
                  </Svg>
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={{ fontFamily: SYS ?? F.semibold, fontWeight: '700', fontSize: 14, color: '#111114' }}>Your palette</Text>
                  <Text style={{ fontFamily: SYS ?? F.medium, fontSize: 12, color: '#5E6272' }}>{saved ? 'Saved with your routine' : 'Change any shade before you save'}</Text>
                </View>
                {!saved ? small(open ? 'Done' : 'Edit colours', () => { haptic('select'); setTuning(open ? null : m.id); }, open ? 'Close colour edits' : 'Edit the palette colours') : null}
              </View>
              {open ? sw.map(x => (
                <View key={x.step + x.hex} style={{ gap: 6 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <View style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: x.hex, borderWidth: 1, borderColor: 'rgba(17,17,20,0.1)' }} />
                  <Text style={{ fontFamily: SYS ?? F.semibold, fontWeight: '600', fontSize: 12.5, color: '#111114' }}>{x.step || 'Shade'}</Text>
                  </View>
                  <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap', paddingLeft: 26 }}>
                  {['Warmer', 'Cooler', 'Lighter', 'Deeper'].map(w => (
                    <Pressable key={w} disabled={busy} onPress={() => { haptic('select'); setTuning(null); ask(`${w} ${(x.step || 'shade').toLowerCase()}`, `Make the ${(x.step || 'shade').toLowerCase()} shade a little ${w.toLowerCase()} and keep the rest of the routine.`); }} accessibilityRole="button" accessibilityLabel={`Make the ${x.step || 'shade'} ${w.toLowerCase()}`}
                      style={({ hovered, pressed, focused }: any) => ({ height: 26, paddingHorizontal: 10, borderRadius: 13, justifyContent: 'center', opacity: busy ? 0.45 : 1, backgroundColor: pressed ? '#E6E8EB' : hovered ? '#F1F3F5' : '#FFFFFF', borderWidth: 1, borderColor: hovered ? 'rgba(17,17,20,0.28)' : 'rgba(17,17,20,0.12)', ...ring(focused) })}>
                      <Text style={{ fontFamily: SYS ?? F.semibold, fontWeight: '600', fontSize: 11.5, color: '#111114' }}>{w}</Text>
                    </Pressable>
                  ))}
                  </View>
                </View>
              )) : null}
            </View>
          );
        })()}
        {/* Steps: a numbered line of marbles */}
        <View>
          {all.map(({ c, n }, i) => {
            const item = c.source === 'moi' ? c.item : null;
            const category = categoryFromText(c.step, item ? item.name : `${(c as any).name ?? ''}`) ?? (item ? item.category : (c as any).category ?? 'other');
            const brand = item ? item.brand : (c as any).brand;
            const name = item ? item.name : (c as any).name;
            const stepName = c.step || category.replace(/_/g, ' ').replace(/^./, (x: string) => x.toUpperCase());
            const buy = item ? storeLinks(item)[0] : null;
            const openBuy = item && buy ? () => openStore(item, buy, 'chat') : c.source === 'web' ? () => { logClick({ brand: c.brand, product: c.name, store: c.amazon ? 'Amazon' : host(c.url), source: 'chat', web: true, tagged: !!c.amazon }); Linking.openURL(c.amazon ? c.url : withUtm(c.url)); } : null;
            return (
              <View key={n} style={{ flexDirection: 'row', gap: 12, alignItems: 'center', paddingVertical: 10, borderTopWidth: i ? 1 : 0, borderTopColor: 'rgba(17,17,20,0.06)' }}>
                <View>
                  <Bubble category={category} item={item ?? undefined} size={52} />
                  <View style={{ position: 'absolute', top: -2, left: -2, width: 20, height: 20, borderRadius: 10, backgroundColor: '#2A2F3E', alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#FFFFFF' }}>
                    <Text style={{ fontFamily: SYS ?? F.semibold, fontWeight: '700', fontSize: 10, color: '#FFFFFF' }}>{i + 1}</Text>
                  </View>
                </View>
                <View style={{ flex: 1, gap: 1 }}>
                  <Text style={{ fontFamily: SYS ?? F.semibold, fontWeight: '700', fontSize: 14, color: '#111114' }}>{stepName}</Text>
                  <Text numberOfLines={1} style={{ fontFamily: SYS ?? F.medium, fontSize: 12.5, color: '#3A3C45' }}>{`${brand} ${name}`}</Text>
                  <Text numberOfLines={1} style={{ fontFamily: SYS ?? F.medium, fontSize: 11.5, color: '#6C6F7A' }}>{[item?.price ? `$${Math.round(item.price)}` : null, c.shadeMatch ? `Shade: ${c.shadeMatch}` : null, c.source === 'web' ? 'From the web' : null].filter(Boolean).join(' · ') || c.why}</Text>
                </View>
                {/* Per step: buy, swap, remove */}
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  {openBuy ? iconBtn('bag', `Buy ${name}`, openBuy) : null}
                  {isLast ? iconBtn('swap', `Swap the ${stepName}`, () => { if (busy) return; ask(`Swap ${stepName.toLowerCase()}`, `Show me a different ${stepName.toLowerCase()} for this routine.`); }) : null}
                  {iconBtn('x', `Remove the ${stepName}`, () => { haptic('select'); setDropped(d => ({ ...d, [`${m.id}:${n}`]: true })); })}
                </View>
              </View>
            );
          })}
        </View>
        {/* Save it, then share it */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={{ flex: 1 }}>
            <Btn label={saved ? 'Saved to my routine' : locked ? 'Unlock to save this routine' : 'Save to my routine'} disabled={saved || !all.length} onPress={saved ? undefined : saveAll} />
          </View>
          {saved ? <ShareMyRoutine s={rs} size={44} /> : null}
        </View>
        {saved ? (
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            {small('See my routine', () => { haptic('select'); openScreen('routine'); }, 'Open my routine to edit it')}
            {small('Start a new look', () => { haptic('select'); newChatListeners.forEach(f => f()); }, 'Start a new chat for a different look')}
          </View>
        ) : null}
        <Text style={{ fontFamily: F.regular, fontSize: 11, lineHeight: 15, color: '#6C6F7A' }}>{`${all.some(({ c }) => c.source === 'moi' || (c as any).amazon) ? 'As an Amazon Associate, Moi earns from qualifying purchases. ' : ''}Prices are estimates; the store shows the current price.`}</Text>
      </View>
    );
  };
  // Small round icon buttons for each step.
  const iconBtn = (kind: 'bag' | 'swap' | 'x', label: string, onPress: () => void) => (
    <Pressable onPress={onPress} disabled={busy && kind === 'swap'} accessibilityRole="button" accessibilityLabel={label} hitSlop={4}
      style={({ hovered, pressed, focused }: any) => ({ width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', opacity: busy && kind === 'swap' ? 0.45 : 1, backgroundColor: pressed ? '#DADDE2' : hovered ? '#E6E8EB' : '#F1F3F5', borderWidth: 1, borderColor: hovered ? 'rgba(17,17,20,0.22)' : 'rgba(20,20,40,0.08)', transform: [{ scale: pressed ? 0.94 : 1 }], ...ring(focused) })}>
      <Svg width={15} height={15} viewBox="0 0 24 24">
        {kind === 'bag' ? <Path d="M6 8h12l-1 12H7L6 8Zm3 0a3 3 0 0 1 6 0" stroke="#111114" strokeWidth={2} fill="none" strokeLinejoin="round" />
          : kind === 'swap' ? <Path d="M7 7h11l-3-3M17 17H6l3 3" stroke="#111114" strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          : <Path d="M7 7l10 10M17 7L7 17" stroke="#111114" strokeWidth={2} strokeLinecap="round" />}
      </Svg>
    </Pressable>
  );

  // "Matching routine…" with a blue shimmer while Moi works, then a folded trace above the answer.
  const think = (key: string, steps: string[], live: boolean) => {
    const expanded = live || !!open[key];
    const list = live ? steps.slice(0, shown) : steps;
    return (
      <View key={`t-${key}`} style={{ gap: 8 }} accessibilityLiveRegion={live ? 'polite' : undefined}>
        <Pressable onPress={live ? undefined : () => setOpen(o => ({ ...o, [key]: !o[key] }))} disabled={live} accessibilityRole="button"
          accessibilityLabel={live ? 'Moi is matching your routine' : expanded ? 'Hide how Moi matched your routine' : 'Show how Moi matched your routine'} accessibilityState={{ expanded, disabled: live }}
          style={({ hovered, pressed, focused }: any) => ({ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 4, paddingHorizontal: 6, marginLeft: -6, borderRadius: 8, backgroundColor: pressed ? 'rgba(63,99,201,0.12)' : hovered && !live ? 'rgba(63,99,201,0.07)' : 'transparent', ...ring(focused) })}>
          <Image source={crown} style={{ width: 18, height: 18 }} resizeMode="contain" />
          <Text {...(live ? shine('think') : {})} style={{ fontFamily: SYS ?? F.medium, fontSize: 14, color: '#5E6272' }}>{live ? 'Matching routine…' : 'Matched your routine'}</Text>
          <Svg width={14} height={14} viewBox="0 0 24 24" style={{ transform: [{ rotate: expanded ? '180deg' : '0deg' }] }}><Path d="M6 9.5l6 6 6-6" stroke="#5E6272" strokeWidth={2.2} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>
        </Pressable>
        {expanded ? (
          <View style={{ gap: 6, paddingLeft: 12, marginLeft: 2, borderLeftWidth: 2, borderLeftColor: 'rgba(63,99,201,0.35)' }}>
            {list.map((t, n) => <Text key={n} style={{ fontFamily: SYS ?? F.regular, fontSize: 12.5, lineHeight: 18, color: live && n === list.length - 1 ? '#3A3E4C' : '#6A6E7C' }}>{t}</Text>)}
          </View>
        ) : null}
      </View>
    );
  };

  // The Routine tab's editor in the chat. Only the newest one is shown, so there's never two copies of the routine.
  // Older routine messages from before screens became the real thing.
  const screenOf = (m: ChatMsg) => (m.local === 'routine' ? 'routine' : m.local === 'screen' ? m.screen : undefined);
  // Each screen is live, so only its newest copy shows.
  const newest: Record<string, string> = {};
  msgs.forEach(m => { const k = screenOf(m); if (k) newest[k] = m.id; });
  const last = msgs[msgs.length - 1];
  if (gated) return <Redirect href="/routine/plans" />;
  return (
    <Shell glass active="build"
      footer={<View style={{ width: '100%', alignItems: 'center' }}><View style={{ width: '100%', maxWidth: 720, gap: 6 }}>
        {free ? <Text accessibilityLiveRegion="polite" style={{ fontFamily: SYS ?? F.semibold, fontWeight: '600', fontSize: 12, color: free ? '#3A3C45' : '#B42318', textAlign: 'center' }}>{`${free} free message${free === 1 ? '' : 's'} left`}</Text> : null}
        {/* Composer: a wide pill with attach next to send and a round chrome send key, so it's clear photos can go in too. */}
        <View style={{ width: '100%', flexDirection: 'row', alignItems: 'center', gap: 4, padding: 6, paddingLeft: 20, borderRadius: 999, backgroundColor: '#DEDEDE', shadowColor: '#000', shadowOpacity: 0.10, shadowRadius: 20, shadowOffset: { width: 0, height: 12 } }}>
        <TextInput value={text} onChangeText={setText} onSubmitEditing={send} placeholder={msgs.some(m => m.role === 'user') ? 'Reply to Moi…' : 'Ask Moi or paste a Pinterest link'} placeholderTextColor="#8A8DA0" accessibilityLabel="Message Moi"
          style={{ flex: 1, fontFamily: F.medium, fontSize: 15, color: '#1D1D22', paddingVertical: 10, paddingHorizontal: 4, ...({ outlineStyle: 'none' } as object) }} />
        <Pressable onPress={sendPhoto} disabled={busy} accessibilityRole="button" accessibilityLabel="Attach a photo" accessibilityHint="Add an inspiration look, a shelf or a product label" accessibilityState={{ disabled: busy }} hitSlop={6}
          style={({ hovered, pressed, focused }: any) => ({ width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? 'rgba(0,0,0,0.08)' : hovered && !busy ? 'rgba(0,0,0,0.05)' : 'transparent', opacity: busy ? 0.45 : 1, ...ring(focused) })}>
          <Svg width={26} height={30} viewBox="10 8 118 136"><Path d="M113 38V82A44.5 44.5 0 0 1 24 82V56A29.5 29.5 0 0 1 83 56V88A14 14 0 0 1 55 88V54" stroke="#BDBDBD" strokeWidth={10} fill="none" strokeLinecap="butt" strokeLinejoin="round" /></Svg>
        </Pressable>
        <Pressable onPress={send} disabled={!text.trim() || busy} accessibilityRole="button" accessibilityLabel="Send" accessibilityState={{ disabled: !text.trim() || busy }}
          style={({ hovered, pressed, focused }: any) => ({ width: 58, height: 58, borderRadius: 29, opacity: !text.trim() || busy ? 0.72 : 1, transform: [{ scale: pressed ? 0.95 : hovered && text.trim() && !busy ? 1.03 : 1 }], shadowColor: '#000', shadowOpacity: pressed ? 0.12 : 0.2, shadowRadius: pressed ? 6 : 12, shadowOffset: { width: 0, height: pressed ? 3 : 7 }, ...ring(focused), ...({ transition: 'transform .14s ease, opacity .14s ease' } as object) })}>
          {/* The chrome send button, cut from the reference. */}
          <Image source={require('../../../assets/send-chrome.png')} style={{ width: 58, height: 58 }} accessibilityIgnoresInvertColors />
        </Pressable>
      </View>
      </View></View>}>
      <ScrollView ref={scroll} onContentSizeChange={() => { if (!landed.current) { landed.current = true; toEnd(false); } }} style={{ width: '100%', maxWidth: 720, alignSelf: 'center' }} contentContainerStyle={{ gap: 12, paddingBottom: 8 }}>
        {fresh ? (
          <View accessibilityRole="header" style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 4 }}>
            <View style={{ flex: 1, height: 1, backgroundColor: 'rgba(30,122,70,0.25)' }} />
            <Text style={{ fontFamily: SYS ?? F.semibold, fontWeight: '700', fontSize: 13, letterSpacing: 0.3, color: '#1E7A46' }}>New chat</Text>
            <View style={{ flex: 1, height: 1, backgroundColor: 'rgba(30,122,70,0.25)' }} />
          </View>
        ) : null}
        {msgs.filter(m => { const k = screenOf(m); return !k || newest[k] === m.id; }).map((m, i) => m.role === 'user' ? (
          <View key={m.id} style={{ alignSelf: 'flex-end', maxWidth: '80%', gap: 6, marginTop: i ? 30 : 0, padding: m.photo ? 6 : 0, paddingVertical: m.photo ? 6 : 10, paddingHorizontal: m.photo ? 6 : 14, borderRadius: 16, backgroundColor: '#EDE3D3', borderWidth: 1, borderColor: 'rgba(120,90,50,0.10)' }}>
            {m.photo ? <Image source={{ uri: m.photo }} style={{ width: 170, height: 170, borderRadius: 14 }} accessibilityLabel="Your inspiration photo" /> : null}
            {m.text ? <Text style={[T, { color: '#1D1D22' }]}>{m.text}</Text> : null}
          </View>
        ) : (
          <View key={m.id} style={{ width: '100%' }}>
            <View style={{ gap: 12, paddingVertical: 4 }}>
              {m.steps?.length && m.cards?.length ? think(m.id, m.steps, false) : null}
              {m.text ? <Text style={[T, { fontSize: 15, lineHeight: 22 }]}>{m.local === 'area' && opener.length && !showAll ? hello : m.text}</Text> : null}
              {(m.cards?.length ?? 0) >= 2 ? routineCard(m) : m.cards?.length ? <View style={{ gap: 14 }}>{(more[m.id] ? m.cards : m.cards.slice(0, 2)).map(card)}
                {m.cards.length > 2 ? (
                  <Pressable onPress={() => setMore(x => ({ ...x, [m.id]: !x[m.id] }))} accessibilityRole="button" accessibilityState={{ expanded: !!more[m.id] }}
                    accessibilityLabel={more[m.id] ? 'Show fewer products' : `See ${m.cards.length - 2} more product${m.cards.length - 2 === 1 ? '' : 's'}`}
                    style={({ hovered, pressed, focused }: any) => ({ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, height: 40, borderRadius: 12, backgroundColor: pressed ? '#E9E9EE' : hovered ? '#F1F1F4' : '#F6F6F8', borderWidth: 1, borderColor: 'rgba(17,17,20,0.10)', ...ring(focused) })}>
                    <Text style={{ fontFamily: SYS ?? F.semibold, fontWeight: '600', fontSize: 13, color: '#111114' }}>{more[m.id] ? 'Show less' : `See ${m.cards.length - 2} more`}</Text>
                    <Svg width={14} height={14} viewBox="0 0 24 24" style={{ transform: [{ rotate: more[m.id] ? '180deg' : '0deg' }] }}><Path d="M6 9.5l6 6 6-6" stroke="#111114" strokeWidth={2.4} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>
                  </Pressable>
                ) : null}<Text style={{ fontFamily: F.regular, fontSize: 11, lineHeight: 15, color: '#6C6F7A' }}>{`${m.cards.some(x => x.source === 'moi' || (x as any).amazon) ? 'As an Amazon Associate, Moi earns from qualifying purchases. ' : ''}${m.cards.some(x => x.source === 'web') ? 'Web finds aren’t checked by Moi; the brand’s site has the current details.' : 'The store shows the current price.'}`}</Text></View> : null}
              {/* Tap answers: only on the latest message. */}
              {screenOf(m) && SCREENS[screenOf(m)!] ? <InChat.Provider value>{React.createElement(SCREENS[screenOf(m)!])}</InChat.Provider> : null}
              {m.local === 'photo' ? <View style={{ flexDirection: 'row' }}>{chip('Upload inspiration', false, sendPhoto, true)}</View> : null}
              {m.local === 'paywall' ? <Btn label="Unlock Moi Royal" onPress={() => router.push('/routine/plans')} /> : null}
              {m.local === 'ready' && !rs.readyAsked ? (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {chip('Mornings', false, () => setReady(8), true)}
                  {chip('Evenings', false, () => setReady(18), true)}
                  {chip('Not now', false, () => setReady(null))}
                </View>
              ) : null}
              {m === last && m.local === 'area' ? (
                <View style={{ gap: 8 }}>
                  {/* A short start: their look and goal from the questions, then "Something else" for the rest. */}
                  {opener.length && !showAll ? (
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                      {opener.map(g => chip(g.label, false, () => pickGoal(g), g === opener[0]))}
                      {chip('Something else', false, () => { haptic('select'); setShowAll(true); })}
                    </View>
                  ) : (
                    <>
                      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                        {TYPES.map(t => chip(t.label, types.includes(t.label), () => toggleType(t.label)))}
                        {types.length ? chip('Start', false, startTypes, true) : null}
                      </View>
                      <Text style={{ fontFamily: SYS ?? F.medium, fontSize: 11, color: '#6C6A80' }}>Pick as many as you like, or type below</Text>
                    </>
                  )}
                </View>
              ) : null}
              {m === last && !busy && !m.ask && (m.cards?.length ?? 0) < 2 && (!m.local || !!screenOf(m)) && m.id !== 'hello' && nextGoals.length ? goalChips('Keep going', nextGoals) : null}
              {m === last && m.ask ? (
                <View style={{ gap: 8 }}>
                  {!norm(m.text).includes(norm(m.ask.q)) ? <Text style={{ fontFamily: SYS ?? F.semibold, fontWeight: '600', fontSize: 13, color: '#111114' }}>{m.ask.q}</Text> : null}
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                    {m.ask.options.map(o => chip(o, multi.includes(o), () => answer(m.ask!, o)))}
                    {(m.ask.max ?? 1) > 1 && multi.length ? chip('Done', false, () => answerMany(m.ask!), true) : null}
                    {chip('Skip', false, () => { if (busy) return; setMulti([]); ask('Skip', `Skip this one: ${m.ask!.q}`); })}
                  </View>
                  <Text style={{ fontFamily: SYS ?? F.medium, fontSize: 11, color: '#6C6A80' }}>{(m.ask.max ?? 1) > 1 ? `Pick up to ${m.ask.max}, or type your own answer` : 'Or type your own answer'}</Text>
                </View>
              ) : null}
            </View>
          </View>
        ))}
        {busy ? think('live', thinking, true) : null}

      </ScrollView>
      <Modal visible={wall} animationType="fade" onRequestClose={() => setWall(false)}>
        <View style={{ flex: 1, backgroundColor: '#F3ECE1', alignItems: 'center', justifyContent: 'center', padding: 28 }}>
          <View style={{ width: '100%', maxWidth: 420, alignItems: 'center', gap: 28 }}>
            <Image source={crown} style={{ width: 72, height: 72 }} resizeMode="contain" accessibilityElementsHidden importantForAccessibility="no" />
            <Text accessibilityRole="header" style={{ fontFamily: F.display, fontSize: 34, lineHeight: 40, color: '#1D1D22', textAlign: 'center' }}>You’re out of credits. Unlock a Royal plan to continue.</Text>
            <View style={{ width: '100%', gap: 12 }}>
              <Btn label="Continue" onPress={() => { setWall(false); router.push('/routine/plans'); }} />
            </View>
          </View>
        </View>
      </Modal>
    </Shell>
  );
}

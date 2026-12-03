import { router, usePathname } from 'expo-router';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import Svg, { Path } from 'react-native-svg';
import { ActivityIndicator, Animated, Platform, Easing, Image, Linking, Modal, Pressable, ScrollView, type ScrollViewInstance, StyleSheet, Text, TextInput, useWindowDimensions, View, type ViewStyle } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useScrollCue } from '../ScrollCue';
import { DEMO, resetDemo } from '../../lib/demo';
import { openInChat } from '../../lib/routine/openChat';
import { GlassBackdrop } from './Glass';
import { CelebrateLayer, useToasting } from './Celebrate';
import { SafeAreaView } from 'react-native-safe-area-context';
import { icon3d } from '../../data/icons3d';
import { haptic } from '../../lib/haptics';
import { ingredientsFromPhoto, itemFromPhoto, submitTyped, takeProductPhoto } from '../../lib/routine/capture';
import { openStore, storeLinks } from '../../lib/routine/affiliate';
import { KIND_COLOR, KIND_LABEL, MAX_REFRESH, retailerLinks, type Gap } from '../../lib/routine/gaps';
import { allSteps, AREA_OF, BEAUTY_ROUTINES, CHAT_KEY, type Area, CATEGORY_ICON, CATEGORY_LABEL, classify, DAYS, isHydrated, searchCatalogLocal, searchRemote, setRoutine, useRoutine, TOOL_KINDS, useCatalog, type Item, type RoutineState, type Step } from '../../lib/routine/model';
import { C, F } from '../../theme';
import { fill, PALETTE, shine } from '../../lib/routine/shine';
import { shadeOf } from '../../lib/routine/shade';
import { lookNote } from '../../lib/routine/looks';
import { useStore } from '../../state/store';

export const BLUE = PALETTE.cobalt;
export const GOLD = PALETTE.champagne;
/** Hover (web): every button gets a black rim and a slightly darker fill than it has at rest. */
export const HOVER_RIM = { borderColor: PALETTE.garnetDeep, borderWidth: 1.5 } as const;
type PS = { pressed: boolean; hovered?: boolean };
export const crownImg = require('../../../assets/crown-pink.png');
export const useWide = () => useWindowDimensions().width >= 900;
/** Lower-cases a label for use mid-sentence, keeping acronyms like SPF. */
const lc = (l: string) => l.split(' ').map(w => (w.length > 1 && w === w.toUpperCase() ? w : w.toLowerCase())).join(' ');
export const iconFor = (cat?: string) => icon3d(CATEGORY_ICON[cat ?? ''] ?? 'drop');
export const money = (n?: number | null) => (n == null ? '' : `$${n % 1 ? n.toFixed(2) : n}`);

const CROWN_ART = require('../../../assets/crown-pink.png');
const COIN_PLUS = require('../../../assets/coin-plus.png');
const AVATAR_ART = require('../../../assets/avatar.png');

// ── Layout ───────────────────────────────────────────────────────────────────
const NAV = [
  { key: 'profile', label: 'My profile', icon: 'avatar', href: '/routine/profile' },
  { key: 'build', label: 'Routine', icon: 'conditioner', href: '/routine/build' },
  { key: 'gaps', label: 'Gap report', icon: 'mirror', href: '/routine/gaps' },
  { key: 'shop', label: 'Shop', icon: 'hair_food', href: '/routine/shop' },
  { key: 'scan', label: 'Scan', icon: 'scalp_massage', href: '/routine/scan' },
  { key: 'goals', label: 'About you', icon: 'learn', href: '/routine/about' },
  { key: 'plans', label: 'Royal plans', icon: 'crown', href: '/routine/plans' },
  { key: 'tracker', label: 'Routine tracker', icon: 'goal_target', href: 'tracker' },
] as const;

const MENU_ICON: Record<string, string> = {
  profile: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20a7.5 7.5 0 0 1 15 0',
  build: 'M12 3.5l1.9 4.6 4.6 1.9-4.6 1.9L12 16.5l-1.9-4.6L5.5 10l4.6-1.9zM18.5 15.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z',
  gaps: 'M4 20V10M10 20V4M16 20v-7M21 20H3',
  shop: 'M6 8h12l-1 12H7zM9 8V6.5a3 3 0 0 1 6 0V8',
  scan: 'M4 8V5.5A1.5 1.5 0 0 1 5.5 4H8M16 4h2.5A1.5 1.5 0 0 1 20 5.5V8M20 16v2.5a1.5 1.5 0 0 1-1.5 1.5H16M8 20H5.5A1.5 1.5 0 0 1 4 18.5V16M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  goals: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5.5M12 7.5h.01',
  plans: 'M4 18h16M5 18 3.5 8.5l5 4L12 6l3.5 6.5 5-4L19 18',
  tracker: 'M5 6.5h14v13H5zM5 10.5h14M9 4v4M15 4v4M9 14.5l2 2 4-4',
  skin: 'M12 3.5s6 6.4 6 10.5a6 6 0 0 1-12 0c0-4.1 6-10.5 6-10.5z',
  makeup: 'M9 21h6v-8H9zM9.5 13V8.5L14.5 5v8',
  hair: 'M6 4.5v15M6 7.5h5M6 11h5M6 14.5h5M6 18h5M15 4.5c2.5 3 2.5 12 0 15',
  fragrance: 'M7.5 9.5h9v10.5h-9zM10 9.5V7h4v2.5M11 7V4.5h2V7',
  body: 'M3.5 12h17v2a5 5 0 0 1-5 5h-7a5 5 0 0 1-5-5zM6 12V6a2 2 0 0 1 4 0M7 19l-1 2M17 19l1 2',
  tools: 'M4.5 19.5 14 10M14 4.5V6M18 6l-1 1M19.5 10H18M14 10l1.5-1.5',
  wellness: 'M5 19C5 10 10 5 19 5c0 9-5 14-14 14zM5 19l7-7',
  chat: 'M4 5.5h16v10H10l-4.5 3.5V15.5H4z',
};
function MenuIco({ name, on }: { name: string; on?: boolean }) {
  return <Svg width={22} height={22} viewBox="0 0 24 24" accessibilityElementsHidden importantForAccessibility="no"><Path d={MENU_ICON[name] ?? ''} stroke={on ? C.ink : '#3A3D47'} strokeWidth={on ? 2.1 : 1.8} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>;
}

const FOCUS_RING = { outlineStyle: 'solid', outlineWidth: 2, outlineColor: '#5F4FC4', outlineOffset: 2 } as any;
// Beauty sections in the menu, each marked started or not started.
const SECTIONS: { key: string; label: string; area?: Area; chat?: string }[] = [
  { key: 'skin', label: 'Skincare', area: 'skin' }, { key: 'makeup', label: 'Makeup', area: 'makeup' }, { key: 'hair', label: 'Haircare', area: 'hair' },
  { key: 'fragrance', label: 'Fragrance', chat: 'Fragrance' }, { key: 'body', label: 'Bath & body', area: 'body' },
  { key: 'tools', label: 'Tools & devices', chat: 'Tools & devices' }, { key: 'wellness', label: 'Wellness', chat: 'Wellness' },
];

/** The daily tracker add-on: Moi's original app (its onboarding the first time). */
function useGo() {
  const { onboarded } = useStore();
  return (href: string) => (href === 'tracker' ? router.push((onboarded ? '/(tabs)' : '/onboarding') as any) : router.push(href as any));
}

/** "Ask Moi": opens the chat from any screen. A quiet white pill with a speech-bubble icon; hidden on the chat itself. */
export function AskMoi({ style }: { style?: ViewStyle }) {
  return (
    <Pressable onPress={() => { haptic(); router.push('/routine/chat'); }} accessibilityRole="button" accessibilityLabel="Ask Moi" accessibilityHint="Opens a chat with Moi"
      style={({ hovered, pressed, focused }: any) => [{ flexDirection: 'row', alignItems: 'center', gap: 7, height: 40, paddingHorizontal: 14, borderRadius: 20,
        backgroundColor: pressed ? '#ECECEF' : hovered ? '#F6F6F8' : '#FFFFFF', borderWidth: 1, borderColor: hovered ? 'rgba(17,17,20,0.30)' : 'rgba(17,17,20,0.14)',
        shadowColor: '#1F2430', shadowOpacity: 0.12, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, transform: [{ scale: pressed ? 0.97 : 1 }],
        ...(focused ? ({ outlineStyle: 'solid', outlineWidth: 2, outlineColor: '#5F4FC4', outlineOffset: 2 } as object) : {}) }, style]}>
      <Svg width={17} height={17} viewBox="0 0 24 24"><Path d="M4 5.5h16v10H10l-4.5 3.5V15.5H4z" stroke="#111114" strokeWidth={1.9} fill="none" strokeLinejoin="round" /><Path d="M8.5 10.5h.01M12 10.5h.01M15.5 10.5h.01" stroke="#111114" strokeWidth={2.6} strokeLinecap="round" /></Svg>
      <Text style={{ fontFamily: SYS ?? F.semibold, fontWeight: '600', fontSize: 14, color: '#111114' }}>Ask Moi</Text>
    </Pressable>
  );
}

/** Local calendar day, YYYY-MM-DD. */
const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
/** Counts today toward the streak: +1 the day after the last visit, back to 1 after a missed day. */
export function useStreak() {
  const r = useRoutine();
  useEffect(() => {
    if (!isHydrated()) return;
    const today = dayKey();
    const s = r.streak;
    if (s?.last === today) return;
    const y = new Date(); y.setDate(y.getDate() - 1);
    setRoutine(x => ({ ...x, streak: { days: s && s.last === dayKey(y) ? s.days + 1 : 1, last: today } }));
  }, [r.streak?.last, isHydrated()]);
  return r.streak?.days ?? 0;
}

/** "New chat" in the chat's top bar: the chat page listens and starts over. */
export const newChatListeners = new Set<() => void>();
function NewChatButton() {
  return (
    <Pressable onPress={() => { haptic('select'); newChatListeners.forEach(f => f()); }} accessibilityRole="button" accessibilityLabel="Start a new chat"
      style={({ hovered, pressed, focused }: any) => ({ flexDirection: 'row', alignItems: 'center', gap: 6, height: 40, paddingHorizontal: 13, borderRadius: 20,
        backgroundColor: pressed ? '#D6EEDF' : hovered ? '#E6F5EC' : '#FFFFFF', borderWidth: 1, borderColor: hovered ? 'rgba(30,122,70,0.45)' : 'rgba(30,122,70,0.25)',
        transform: [{ scale: pressed ? 0.97 : 1 }], shadowColor: '#1F2430', shadowOpacity: 0.08, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, ...(focused ? ({ outlineStyle: 'solid', outlineWidth: 2, outlineColor: '#1E7A46', outlineOffset: 2 } as object) : {}) })}>
      <Svg width={16} height={16} viewBox="0 0 24 24"><Path d="M12 5v14M5 12h14" stroke="#1E7A46" strokeWidth={2.4} strokeLinecap="round" /></Svg>
      <Text style={{ fontFamily: SYS ?? F.semibold, fontWeight: '600', fontSize: 14, color: '#1E7A46' }}>New chat</Text>
    </Pressable>
  );
}

/** The streak in the chat's top-right corner: a flame and the days in a row. */
function StreakPill() {
  const days = useStreak();
  if (!days) return null;
  return (
    <View accessible accessibilityRole="text" accessibilityLabel={`${days} day streak`}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 5, height: 40, paddingHorizontal: 13, borderRadius: 20, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: 'rgba(17,17,20,0.12)',
        shadowColor: '#1F2430', shadowOpacity: 0.1, shadowRadius: 10, shadowOffset: { width: 0, height: 4 } }}>
      <Svg width={18} height={18} viewBox="0 0 24 24">
        <Path d="M12 2.5c.6 3.2-1.4 4.8-3 6.6C7.4 10.9 6 12.8 6 15.3A6 6 0 0 0 18 15.3c0-2.6-1.3-4.3-2.4-5.6-.3 1.4-1 2.4-2 2.9.4-3.6-.4-7-1.6-10.1z" fill="#E8603C" />
        <Path d="M12 21.3a3.2 3.2 0 0 1-3.2-3.2c0-1.6 1-2.6 2-3.6.2 1 .8 1.6 1.5 1.9 0-1.2.4-2.3 1.1-3.2.9 1.2 1.8 2.6 1.8 4.9a3.2 3.2 0 0 1-3.2 3.2z" fill="#F7B23B" />
      </Svg>
      <Text style={{ fontFamily: SYS ?? F.semibold, fontWeight: '700', fontSize: 15, color: '#111114' }}>{days}</Text>
    </View>
  );
}

function MenuButton({ onPress, hint }: { onPress: () => void; hint: boolean }) {
  const pulse = useRef(new Animated.Value(0)).current;
  const tip = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!hint) return;
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1, duration: 1300, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      Animated.delay(250),
    ]));
    loop.start();
    Animated.timing(tip, { toValue: 1, duration: 400, delay: 1200, useNativeDriver: true }).start();
    return () => { loop.stop(); pulse.setValue(0); };
  }, [hint]);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      {/* The menu button: a dark glass circle with three lines. */}
      <View style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
        {hint ? <Animated.View pointerEvents="none" style={{ position: 'absolute', width: 44, height: 44, borderRadius: 22, backgroundColor: BLUE, opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.35, 0] }), transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.9] }) }] }} /> : null}
        <Pressable onPress={() => { haptic('select'); onPress(); }} accessibilityRole="button" accessibilityLabel="Open menu"
          style={({ pressed, hovered }: PS) => ({ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: hovered ? 'rgba(58,58,62,0.92)' : 'rgba(44,44,48,0.86)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)', shadowColor: '#000', shadowOpacity: 0.22, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, transform: [{ scale: pressed ? 0.94 : 1 }], ...({ backdropFilter: 'blur(14px)' } as object) })}>
          <View style={{ width: 20, gap: 4 }}>
            {[20, 20, 12].map((w, i) => <View key={i} style={{ width: w, height: 2.5, borderRadius: 2, backgroundColor: '#F2F2F4' }} />)}
          </View>
        </Pressable>
      </View>
      {hint ? (
        <Animated.View pointerEvents="none" style={[st.tip, { opacity: tip, transform: [{ translateX: tip.interpolate({ inputRange: [0, 1], outputRange: [-6, 0] }) }] }]}>
          <View style={st.tipArrow} />
          <Text style={st.tipText}>Tap to explore</Text>
        </Animated.View>
      ) : null}
    </View>
  );
}

function Menu({ open, onClose, active }: { open: boolean; onClose: () => void; active?: string }) {
  const go = useGo();
  const wide = useWide();
  const x = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(x, { toValue: open ? 1 : 0, duration: 240, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(); }, [open]);
  const s = useRoutine();
  // Recents: the last things they asked Moi, newest first.
  const [recents, setRecents] = useState<string[]>([]);
  useEffect(() => {
    if (!open) return;
    AsyncStorage.getItem(CHAT_KEY).then(v => { try { const ms = v ? JSON.parse(v) : []; const seen = new Set<string>(); setRecents((ms as { role: string; text: string }[]).filter(m => m.role === 'user' && m.text).map(m => m.text).reverse().filter(t => (seen.has(t) ? false : (seen.add(t), true))).slice(0, 4)); } catch { setRecents([]); } }).catch(() => {});
  }, [open]);
  const has = (steps?: { item?: unknown }[]) => (steps ?? []).some(z => !!z.item);
  const working: Area[] = [];
  if (has(s.wash) || has(s.every) || s.occasions.some(o => has(s.occ[o]))) working.push('hair');
  for (const r of BEAUTY_ROUTINES) if (has(s.beauty?.[r.key]) && !working.includes(r.area)) working.push(r.area);
  const path = usePathname();
  const openSection = (c: (typeof SECTIONS)[number]) => {
    haptic('select'); onClose();
    if (!c.area) { openInChat(`ask:${c.chat}`, path); return; }
    setRoutine(r => ({ ...r, areas: [c.area!] }));
    openInChat('routine', path);
  };
  // Pages open inside the chat as shortcuts; profile and the tracker keep their own screens.
  const IN_CHAT: Record<string, string> = { build: 'routine', shop: 'shop', scan: 'scan', gaps: 'gaps', goals: 'about', plans: 'plans' };
  const navRow = (n: (typeof NAV)[number]) => {
    const on = n.key === active;
    return (
      <Pressable key={n.key} onPress={() => { haptic('select'); onClose(); if (IN_CHAT[n.key]) openInChat(IN_CHAT[n.key], path); else go(n.href); }} accessibilityRole="button" accessibilityLabel={n.label} accessibilityState={{ selected: on }}
        style={({ pressed, hovered, focused }: any) => [st.nav, on && st.navOn, hovered && { ...HOVER_RIM, backgroundColor: on ? '#EDEEF0' : '#E6E8EB' }, pressed && { opacity: 0.7, transform: [{ scale: 0.98 }] }, focused && FOCUS_RING]}>
        <MenuIco name={n.key} on={on} />
        <Text style={[st.navText, on && { fontFamily: F.semibold, color: C.ink }]}>{n.label}</Text>
      </Pressable>
    );
  };
  if (!open) return null;
  return (
    <Modal transparent visible animationType="fade" onRequestClose={onClose}>
      <Pressable style={st.menuScrim} onPress={onClose}>
        <Animated.View style={[st.menuPanel, { width: wide ? 300 : '82%', transform: [{ translateX: x.interpolate({ inputRange: [0, 1], outputRange: [-40, 0] }) }] }]}>
          <Pressable onPress={() => {}} style={{ flex: 1, gap: 4 }}>
            <View style={[st.brand, { paddingBottom: 20 }]}><Image source={crownImg} style={{ width: 24, height: 24 }} /><Text style={st.brandText}>Moi Routine</Text></View>
            <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 24 }} showsVerticalScrollIndicator={false}>
              <View style={st.menuGroup}>{(['profile', 'goals'] as const).map(k => navRow(NAV.find(n => n.key === k)!))}</View>
              <Text style={st.menuHead}>Your routine</Text>
              <View style={st.menuGroup}>{(['build', 'gaps', 'scan', 'shop'] as const).map(k => navRow(NAV.find(n => n.key === k)!))}</View>
              <Text style={st.menuHead}>Beauty</Text>
              <View style={st.menuGroup}>
              {SECTIONS.map(c => {
                const started = !!c.area && working.includes(c.area);
                return (
                  <Pressable key={c.key} onPress={() => openSection(c)} accessibilityRole="button" accessibilityLabel={`${c.label}, ${started ? 'started' : 'not started'}`}
                    style={({ pressed, hovered, focused }: any) => [st.nav, hovered && { ...HOVER_RIM, backgroundColor: '#E6E8EB' }, pressed && { opacity: 0.7 }, focused && FOCUS_RING]}>
                    <MenuIco name={c.key} />
                    <Text style={[st.navText, { flex: 1 }, started && { color: C.ink }]}>{c.label}</Text>
                    {started ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: '#5F4FC4' }} /><Text style={{ fontFamily: F.medium, fontSize: 11.5, color: '#5F4FC4' }}>Started</Text></View> : null}
                  </Pressable>
                );
              })}
              </View>
              {recents.length ? <Text style={st.menuHead}>Recents</Text> : null}
              {recents.length ? <View style={st.menuGroup}>{recents.map((t, i) => (
                <Pressable key={i} onPress={() => { haptic('select'); onClose(); router.navigate('/routine/chat'); }} accessibilityRole="button" accessibilityLabel={`Recent: ${t}`}
                  style={({ pressed, hovered, focused }: any) => [st.nav, hovered && { ...HOVER_RIM, backgroundColor: '#E6E8EB' }, pressed && { opacity: 0.7 }, focused && FOCUS_RING]}>
                  <MenuIco name="chat" />
                  <Text numberOfLines={1} style={[st.navText, { flex: 1, fontSize: 14.5 }]}>{t}</Text>
                </Pressable>
              ))}</View> : null}
              <View style={{ height: 1, backgroundColor: 'rgba(17,17,20,0.10)', marginHorizontal: 12, marginTop: 22, marginBottom: 10 }} />
              <View style={st.menuGroup}>{(['plans', 'tracker'] as const).map(k => navRow(NAV.find(n => n.key === k)!))}</View>
            </ScrollView>
          </Pressable>
        </Animated.View>
      </Pressable>
    </Modal>
  );
}

/** Set by the chat: pages rendered inside it drop their own top bar, backdrop, scroller and tabs and sit in the conversation. */
export const InChat = React.createContext(false);

export function Shell({ active, children, side, footer, step, hideNav, glass, silver }: { active?: string; children: React.ReactNode; side?: React.ReactNode; footer?: React.ReactNode; step?: string; hideNav?: boolean; glass?: boolean; silver?: boolean }) {
  const wide = useWide();
  const r = useRoutine();
  const toasting = useToasting();
  const [menu, setMenu] = useState(false);
  const path = usePathname();
  const openMenu = () => { setMenu(true); if (!r.menuSeen) setRoutine(x => ({ ...x, menuSeen: true })); };
  const top = (
    <View style={[st.topBar, wide && { paddingHorizontal: 32, paddingTop: 24 }]}>
      {hideNav ? <View style={{ height: 44 }} /> : <MenuButton onPress={openMenu} hint={isHydrated() && !r.menuSeen} />}
      <View style={{ flex: 1 }} />
      {DEMO ? (
        <Pressable onPress={() => { haptic('select'); resetDemo(); }} accessibilityRole="button" accessibilityLabel="Test mode. Tap to reset"
          style={({ hovered, pressed, focused }: any) => ({ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, height: 30, borderRadius: 15, marginRight: 8, backgroundColor: pressed ? '#E9D9A8' : hovered ? '#F1E3B8' : '#F3E5CD', borderWidth: 1, borderColor: 'rgba(122,90,30,0.25)', ...(focused ? ({ outlineStyle: 'solid', outlineWidth: 2, outlineColor: '#5F4FC4', outlineOffset: 2 } as any) : null) })}>
          <Text style={{ fontFamily: F.semibold, fontSize: 11.5, color: '#7A5A1E' }}>Test mode · Reset</Text>
        </Pressable>
      ) : null}
      {r.bag.length ? <BagPill n={r.bag.reduce((t, k) => t + Math.max(1, r.qty?.[k] ?? 1), 0)} /> : null}
      {step && !toasting ? <Text style={[st.meta, r.bag.length ? { marginLeft: 12 } : null]}>{step}</Text> : null}
      {path !== '/routine/chat' && path !== '/routine/plans' ? <AskMoi style={{ marginLeft: 12 }} /> : null}
      {path === '/routine/chat' ? <View style={{ marginLeft: 12, flexDirection: 'row', gap: 8 }}><NewChatButton /><StreakPill /></View> : null}
    </View>
  );
  const scrollRef = useRef<ScrollViewInstance>(null);
  const cue = useScrollCue(scrollRef);
  const { account } = useStore();
  useEffect(() => { if (account && !account.anonymous && !r.saved) setRoutine(x => ({ ...x, saved: true })); }, [account, r.saved]);
  const embedded = React.useContext(InChat);
  if (embedded) return (
    <View style={{ gap: 22 }}>
      {glass || silver ? children : (
        <View {...fill('glass-panel')} style={{ borderRadius: 28, padding: 18, gap: 24, backgroundColor: 'rgba(255,255,255,0.66)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.7)' }}>{children}</View>
      )}
      {side ?? null}
      {footer ? <View style={{ gap: 8 }}>{footer}</View> : null}
    </View>
  );
  return (
    <View style={{ flex: 1 }}>
    {/* Every Routine page stands on the welcome screen's ground; working pages put their content on one frosted glass card. */}
    {silver ? <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, backgroundColor: '#C9C9CA' }} /> : <GlassBackdrop />}
    <SafeAreaView style={{ flex: 1, backgroundColor: 'transparent' }} edges={['top', 'bottom']}>
      {top}
      <View style={{ flex: 1, flexDirection: 'row' }}>
        <View style={{ flex: 1 }}>
          <View style={{ flex: 1 }}>
          <ScrollView ref={scrollRef} style={{ flex: 1 }} {...cue.props}
            contentContainerStyle={wide ? { paddingHorizontal: 72, paddingTop: 36, paddingBottom: 80, gap: 36, width: '100%', maxWidth: 960, alignSelf: 'center' } : { paddingHorizontal: 18, paddingTop: 14, paddingBottom: 48, gap: 28 }}>
            {glass || silver ? children : (
              <View {...fill('glass-panel')} style={{ borderRadius: 32, padding: wide ? 40 : 24, gap: wide ? 36 : 30, backgroundColor: 'rgba(255,255,255,0.66)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.7)' }}>
                {children}
              </View>
            )}
            {!wide && side && silver ? side : !wide && side ? <View {...fill('glass-panel')} style={{ gap: 16, borderRadius: 26, padding: 18, backgroundColor: 'rgba(255,255,255,0.66)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.7)' }}>{side}</View> : null}
          </ScrollView>
          {cue.cue}
          </View>
          {footer ? (wide
            ? <View style={[st.wFooter, { backgroundColor: 'transparent', borderTopColor: 'rgba(255,255,255,0.4)' }]}><View style={{ maxWidth: 808, width: '100%', alignSelf: 'center', flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 12 }}>{footer}</View></View>
            : <View style={[st.mFooter, { backgroundColor: 'transparent' }]}>{footer}</View>) : null}
        </View>
        {wide && side && silver ? <ScrollView style={st.side} contentContainerStyle={{ padding: 16, paddingTop: 24 }}>{side}</ScrollView> : wide && side ? <ScrollView style={st.side} contentContainerStyle={{ padding: 16, paddingTop: 24 }}><View {...fill('glass-panel')} style={{ gap: 12, borderRadius: 26, padding: 20, backgroundColor: 'rgba(255,255,255,0.66)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.7)' }}>{side}</View></ScrollView> : null}
      </View>
      <Menu open={menu} onClose={() => setMenu(false)} active={active} />
      <CelebrateLayer />
    </SafeAreaView>
    </View>
  );
}

export function Heading({ title, sub, right, small }: { title: string; sub?: string; right?: React.ReactNode; small?: boolean }) {
  const wide = useWide();
  const size = small ? (wide ? 28 : 23) : wide ? 36 : 28;
  return (
    <View style={{ gap: small ? 10 : 16, maxWidth: 720 }}>
      <View style={{ gap: small ? 6 : 10 }}>
        <Text {...({ dataSet: { grad: 'title' } } as any)} style={[st.h1, { fontSize: size, lineHeight: Math.round(size * 1.18) }]}>{title}</Text>
        {sub ? <Text style={[st.sub, small && { fontSize: 13, lineHeight: 19 }]}>{sub}</Text> : null}
      </View>
      {right}
    </View>
  );
}

export const Label = ({ children }: { children: string }) => <Text style={st.label}>{children.toUpperCase()}</Text>;

export function Pill({ label, on, onPress, small }: { label: string; on?: boolean; onPress?: () => void; small?: boolean }) {
  return (
    <Pressable {...fill(on ? 'garnet' : 'pearl')} onPress={onPress ? () => { haptic('select'); onPress(); } : undefined} accessibilityRole="button" accessibilityState={{ selected: !!on }}
      style={({ pressed, hovered }: PS) => [st.pill, small && { height: 34, paddingHorizontal: 13, borderRadius: 17 }, on && st.pillOn, hovered && { ...HOVER_RIM, backgroundColor: on ? PALETTE.garnetDeep : '#ECEDEF' }, pressed && { opacity: 0.8 }]}>
      <Text style={[st.pillText, small && { fontSize: 13 }, on && { color: '#fff' }]}>{label}</Text>
    </Pressable>
  );
}

/** The bag, always in reach once something's in it: bounces when the count changes, opens checkout. */
function BagPill({ n }: { n: number }) {
  const pop = useRef(new Animated.Value(1)).current;
  const prev = useRef(n);
  useEffect(() => {
    if (n > prev.current) Animated.sequence([Animated.spring(pop, { toValue: 1.25, friction: 3, tension: 220, useNativeDriver: true }), Animated.spring(pop, { toValue: 1, friction: 4, useNativeDriver: true })]).start();
    prev.current = n;
  }, [n, pop]);
  return (
    <Animated.View style={{ transform: [{ scale: pop }] }}>
      <Pressable {...fill('pearl')} onPress={() => router.push('/routine/checkout')} accessibilityRole="button" accessibilityLabel={`Your picks, ${n} item${n === 1 ? '' : 's'}`}
        style={({ hovered }: PS) => ({ flexDirection: 'row', alignItems: 'center', gap: 6, height: 36, paddingHorizontal: 12, borderRadius: 18, backgroundColor: '#fff', borderWidth: 1.5, borderColor: hovered ? '#C9CEF0' : 'transparent' })}>
        <Ico name="bag" size={16} />
        <Text style={{ fontFamily: F.semibold, fontSize: 13, color: C.ink }}>{n}</Text>
      </Pressable>
    </Animated.View>
  );
}

/** `glow`: everything needed is filled in, so the halo breathes (web). */
export function Btn({ label, onPress, kind = 'primary', style, disabled, glow }: { label: string; onPress?: () => void; kind?: 'primary' | 'secondary' | 'small'; style?: ViewStyle; disabled?: boolean; glow?: boolean }) {
  const fx: { dataSet?: Record<string, string> } = disabled ? {} : fill(kind === 'secondary' ? 'pearl' : 'garnet');
  if (glow && fx.dataSet) fx.dataSet = { ...fx.dataSet, glow: '1' };
  return (
    <Pressable {...fx} disabled={disabled} onPress={onPress ? () => { haptic(); onPress(); } : undefined} accessibilityRole="button"
      style={({ pressed, hovered }: PS) => [kind === 'small' ? st.btnSm : st.btn, kind === 'secondary' && st.btnSec, kind === 'primary' && !disabled && { paddingHorizontal: 54 }, style, hovered && !disabled && { ...HOVER_RIM, backgroundColor: kind === 'secondary' ? '#E6E8EB' : PALETTE.garnetDeep }, disabled && { opacity: 0.4 }, pressed && { transform: [{ scale: 0.98 }], opacity: 0.9 }]}>
      <Text style={[kind === 'small' ? st.btnSmText : st.btnText, kind === 'secondary' && { color: C.ink }]}>{label}</Text>
      {kind === 'primary' && !disabled ? <View pointerEvents="none" style={{ position: 'absolute', right: 22, top: 0, bottom: 0, justifyContent: 'center' }}><Svg width={18} height={18} viewBox="0 0 24 24"><Path {...({ dataSet: { chev: '' } } as object)} d="M9 5l7 7-7 7" stroke="#8E92A8" strokeWidth={2.2} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg></View> : null}
    </Pressable>
  );
}

/** `progress`: each tab's own steps done / total, drawn as a thin bar under its label. */
export function Segmented({ options, value, onChange, progress }: { options: string[]; value: string; onChange: (v: string) => void; progress?: Record<string, { done: number; total: number }> }) {
  return (
    <View style={st.seg}>
      {options.map(o => {
        const pr = progress?.[o];
        const full = !!pr && pr.total > 0 && pr.done >= pr.total;
        return (
          <Pressable key={o} onPress={() => { haptic('select'); onChange(o); }} accessibilityLabel={pr ? `${o}, ${pr.done} of ${pr.total} steps` : o}
            style={({ hovered }: PS) => [st.segItem, o === value && st.segOn, hovered && { ...HOVER_RIM, backgroundColor: o === value ? '#F1F2F4' : '#E2E4E8' }]}>
            <Text style={[st.segText, o === value && { color: C.ink, fontFamily: F.semibold }]}>{full ? `${o} ✓` : o}</Text>
            {pr && pr.total ? <TabBar value={pr.done / pr.total} full={full} /> : null}
          </Pressable>
        );
      })}
    </View>
  );
}

// ── Timeline ─────────────────────────────────────────────────────────────────
// Filled steps get a blue check node; the rail below a filled step draws itself down to the next one,
// and the first empty step pulses as "Up next" so it's clear where to add next.
function Rail({ filled, empty }: { filled: boolean; empty: boolean }) {
  const v = useRef(new Animated.Value(filled ? 1 : 0)).current;
  useEffect(() => { Animated.timing(v, { toValue: filled ? 1 : 0, duration: 520, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start(); }, [filled]);
  return (
    <View style={[st.rail, { backgroundColor: '#E1E4E8' }]}>
      <Animated.View style={{ position: 'absolute', left: 0, right: 0, top: 0, backgroundColor: BLUE, height: v.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }} />
    </View>
  );
}

export function Node({ state, check = true }: { state: 'done' | 'next' | 'empty'; check?: boolean }) {
  const pulse = useRef(new Animated.Value(0)).current;
  const pop = useRef(new Animated.Value(state === 'done' ? 1 : 0)).current;
  useEffect(() => {
    if (state !== 'next') return;
    const loop = Animated.loop(Animated.timing(pulse, { toValue: 1, duration: 1400, easing: Easing.out(Easing.quad), useNativeDriver: true }));
    loop.start();
    return () => { loop.stop(); pulse.setValue(0); };
  }, [state]);
  useEffect(() => { Animated.spring(pop, { toValue: state === 'done' ? 1 : 0, friction: 5, tension: 160, useNativeDriver: true }).start(); }, [state]);
  return (
    <View style={{ width: 20, height: 20, alignItems: 'center', justifyContent: 'center' }}>
      {state === 'next' ? <Animated.View style={{ position: 'absolute', width: 20, height: 20, borderRadius: 10, backgroundColor: BLUE, opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.35, 0] }), transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 2.2] }) }] }} /> : null}
      <View style={[st.node, state === 'empty' && st.nodeEmpty, state === 'next' && st.nodeOn]} />
      <Animated.View {...fill('cobalt-dot')} style={{ position: 'absolute', width: 20, height: 20, borderRadius: 10, backgroundColor: BLUE, alignItems: 'center', justifyContent: 'center', opacity: pop, transform: [{ scale: pop }] }}>
        {check ? <Svg width={11} height={11} viewBox="0 0 24 24"><Path d="m5 12.5 4.5 4.5L19 7.5" stroke="#fff" strokeWidth={3.4} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg> : null}
      </Animated.View>
    </View>
  );
}

function StepRow({ s, state, last, nextFilled, onOpen, locked, nudge = 0 }: { s: Step; state: 'done' | 'next' | 'empty' | 'skipped'; last: boolean; nextFilled: boolean; onOpen: () => void; locked?: boolean; nudge?: number }) {
  // The step to fill floats gently and sits a little bigger; a tap on a later step gives it a nudge.
  const bob = useRef(new Animated.Value(0)).current;
  const shake = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (state !== 'next') { bob.setValue(0); return; }
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(bob, { toValue: 1, duration: 1300, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(bob, { toValue: 0, duration: 1300, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [state, bob]);
  useEffect(() => {
    if (!nudge || state !== 'next') return;
    shake.setValue(0);
    Animated.sequence([0, 1, 2, 3].map(i => Animated.timing(shake, { toValue: i % 2 ? -1 : 1, duration: 70, useNativeDriver: true })).concat([Animated.timing(shake, { toValue: 0, duration: 70, useNativeDriver: true })])).start();
  }, [nudge]);
  const empty = !s.item;
  const appear = useRef(new Animated.Value(1)).current;
  const prev = useRef(s.item?.name);
  useEffect(() => {
    if (s.item?.name && s.item.name !== prev.current) { appear.setValue(0); Animated.spring(appear, { toValue: 1, friction: 7, tension: 120, useNativeDriver: true }).start(); }
    prev.current = s.item?.name;
  }, [s.item?.name]);
  const next = state === 'next';
  return (
    <View style={{ flexDirection: 'row', gap: 14 }}>
      <View style={{ width: 20, alignItems: 'center', paddingTop: 18 }}>
        {state === 'skipped' ? <View style={st.skipNode}><View style={st.skipDash} /></View> : <Node state={state} />}
        {!last ? <Rail filled={!empty || state === 'skipped'} empty={empty && !next && state !== 'skipped'} /> : null}
      </View>
      <Pressable onPress={() => { haptic('select'); onOpen(); }} accessibilityState={{ disabled: !!locked }} style={({ pressed }) => [{ flex: 1, paddingBottom: next ? 16 : 12, paddingTop: next ? 4 : 0 }, pressed && { opacity: 0.85 }, locked && { opacity: 0.55 }]}>
        {({ hovered }: PS) => (
        <Animated.View style={next ? [st.stepFloat, { transform: [{ translateY: bob.interpolate({ inputRange: [0, 1], outputRange: [0, -4] }) }, { translateX: shake.interpolate({ inputRange: [-1, 1], outputRange: [-6, 6] }) }, { scale: 1.035 }] }] : undefined}>
        <Animated.View style={[st.stepCard, empty && !next && st.stepQuiet, next && st.stepNext, hovered && { ...HOVER_RIM, borderStyle: 'solid', backgroundColor: '#EDEEF0' }, { opacity: appear, transform: [{ scale: appear.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1] }) }] }]}>
          {!empty ? <Image source={iconFor(s.item!.category)} style={st.stepIcon} /> : state === 'skipped' ? null : <PlusDot solid={next} />}
          <View style={{ flex: 1, gap: 3 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Text style={[st.stepTitle, empty && !next && { color: C.gray2 }, state === 'skipped' && { color: C.gray, textDecorationLine: 'line-through' }]} numberOfLines={1}>{state === 'skipped' ? s.label : empty ? `Add ${lc(CATEGORY_LABEL[s.hint] ?? s.label)}` : s.label}</Text>
              {state === 'skipped' ? <Text style={st.meta}>Skipped</Text> : null}
              {next ? <View style={st.upNext}><Text style={st.upNextText}>Up next</Text></View> : s.when && !empty ? <Text style={st.meta}>{s.when}</Text> : null}
            </View>
            {empty && !next ? null : <Text style={st.stepSub} numberOfLines={2}>{empty ? 'Search, scan or skip' : `${s.item!.brand ? `${s.item!.brand} · ` : ''}${s.item!.name}`}</Text>}
          </View>
        </Animated.View>
        </Animated.View>
        )}
      </Pressable>
    </View>
  );
}

/** A small outlined action button: used wherever an action used to be plain text. */
/** Line icons for actions people know by symbol (done, delete, back, search, retry...). Stroke follows the text colour. */
const ICON_PATHS: Record<string, string> = {
  check: 'M5 12.5l4.5 4.5L19 7.5',
  trash: 'M4 7h16M9 7V4.8h6V7M6.5 7l1 12.2h9l1-12.2M10 11v5.5M14 11v5.5',
  minus: 'M6 12h12',
  up: 'M12 19V5M6 11l6-6 6 6',
  refresh: 'M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7',
  tag: 'M3.5 12.2V4.5a1 1 0 0 1 1-1h7.7l8.3 8.3-8.7 8.7zM8 8h.01',
  crown: 'M4 17h16M5 17 3.5 8l5 4L12 6l3.5 6 5-4L19 17',
  bell: 'M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20.5h4',
  card: 'M3.5 6.5h17v11h-17zM3.5 10h17',
  back: 'M19 12H5M11 6l-6 6 6 6',
  search: 'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM20 20l-4.8-4.8',
  retry: 'M20 11a8 8 0 1 0-2.3 5.7M20 5v6h-6',
  calendar: 'M5 6.5h14v13H5zM5 10.5h14M9 4v4M15 4v4',
  skip: 'M6 6l7 6-7 6zM17 6v12',
  undo: 'M9 7L4 12l5 5M4 12h9a6 6 0 0 1 6 6',
  bag: 'M6 8h12l-1 12H7zM9 8V6.5a3 3 0 0 1 6 0V8',
  store: 'M4 9l1.5-4.5h13L20 9M4 9h16v1.5a2.7 2.7 0 0 1-5.3 0 2.7 2.7 0 0 1-5.4 0A2.7 2.7 0 0 1 4 10.5zM5.5 13v7h13v-7',
  plus: 'M12 5v14M5 12h14',
};
export function Ico({ name, size = 18, color = C.ink }: { name: keyof typeof ICON_PATHS | string; size?: number; color?: string }) {
  return <Svg width={size} height={size} viewBox="0 0 24 24"><Path d={ICON_PATHS[name] ?? ''} stroke={color} strokeWidth={1.9} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>;
}

/** A small action button. `iconOnly` shows just the icon (the label stays as the accessible name and hover tooltip). */
/** Cart line controls: a red trash to remove, and − count + for how many. */
/** Cart line controls, in the brushed-metal stepper style: a red trash to remove, and − count + in a recessed well. */
export function QtyStepper({ n, onChange, onRemove, label }: { n: number; onChange: (n: number) => void; onRemove: () => void; label: string }) {
  const key = (name: string, on: () => void, a11y: string, disabled?: boolean, red?: boolean) => (
    <Pressable {...fill('metal')} onPress={() => { if (disabled) return; haptic('select'); on(); }} accessibilityRole="button" accessibilityLabel={a11y} accessibilityState={{ disabled }} hitSlop={4}
      style={({ pressed }: PS) => ({ width: 38, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F3F4F6', borderWidth: 1.5, borderColor: '#C3C7CE', opacity: disabled ? 0.4 : pressed ? 0.85 : 1 })}>
      <Ico name={name} size={15} color={red ? '#D92D20' : disabled ? '#A0A5AE' : '#5A606B'} />
    </Pressable>
  );
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      {key('trash', onRemove, `Remove ${label}`, false, true)}
      <View {...fill('metal-well')} style={{ flexDirection: 'row', alignItems: 'center', gap: 2, padding: 3, borderRadius: 14, backgroundColor: '#EEF0F3' }}>
        {key('minus', () => onChange(n - 1), `One fewer ${label}`, n <= 1)}
        <Text style={{ minWidth: 26, textAlign: 'center', fontFamily: F.semibold, fontSize: 15, color: C.ink, fontVariant: ['tabular-nums'] }} accessibilityLabel={`Quantity ${n}`}>{n}</Text>
        {key('plus', () => onChange(n + 1), `One more ${label}`, n >= 9)}
      </View>
    </View>
  );
}

export function ChipBtn({ label, onPress, tone = 'default', icon, iconOnly }: { label: string; onPress: () => void; tone?: 'default' | 'danger' | 'dark'; icon?: React.ReactNode | string; iconOnly?: boolean }) {
  const dark = tone === 'dark';
  const ink = tone === 'danger' ? '#B42318' : dark ? '#3B2A0B' : C.ink;
  const glyph = typeof icon === 'string' ? <Ico name={icon} size={iconOnly ? 19 : 16} color={ink} /> : icon;
  return (
    <Pressable {...fill(dark ? 'garnet' : 'pearl')} onPress={() => { haptic('select'); onPress(); }} accessibilityRole="button" accessibilityLabel={label} {...(iconOnly && Platform.OS === 'web' ? ({ title: label } as any) : {})}
      style={({ pressed, hovered }: PS) => [st.chipBtn, iconOnly && { width: 40, height: 40, paddingHorizontal: 0, justifyContent: 'center' }, dark && { backgroundColor: PALETTE.garnet, borderColor: PALETTE.garnet }, hovered && { ...HOVER_RIM, backgroundColor: dark ? PALETTE.garnetDeep : '#ECEDEF' }, pressed && { transform: [{ scale: 0.97 }] }]}>
      {glyph}
      {iconOnly ? null : <Text style={[st.chipBtnText, tone === 'danger' && { color: '#B42318' }, dark && { color: '#fff' }]}>{label}</Text>}
    </Pressable>
  );
}

/** The round "+" that says: tap here to add a product. */
export function PlusDot({ solid, size = 32 }: { solid?: boolean; size?: number }) {
  // Filled: the gold "+" coin from the Figma seal. Empty: a pearl circle with a garnet plus.
  if (solid) return <Image source={COIN_PLUS} style={{ width: size * 1.15, height: size * 1.15, margin: -size * 0.075 }} resizeMode="contain" />;
  return (
    <View {...fill(solid ? 'lilac' : 'pearl')} style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: solid ? PALETTE.garnet : '#fff', borderWidth: 1.5, borderColor: solid ? PALETTE.garnet : '#C4C8CE' }} accessibilityElementsHidden importantForAccessibility="no">
      <Svg width={size * 0.5} height={size * 0.5} viewBox="0 0 24 24"><Path d="M12 5v14M5 12h14" stroke={solid ? '#fff' : PALETTE.garnet} strokeWidth={2.6} strokeLinecap="round" /></Svg>
    </View>
  );
}

/** Progress fill that glides to its new width; full and gold-tinted once the routine is submitted. */
function TabBar({ value, full }: { value: number; full: boolean }) {
  const v = useRef(new Animated.Value(value)).current;
  useEffect(() => { Animated.timing(v, { toValue: value, duration: 520, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start(); }, [value]);
  return (
    <View style={{ alignSelf: 'stretch', marginHorizontal: 10, marginTop: 4, height: 3, borderRadius: 2, backgroundColor: 'rgba(110,123,217,0.15)', overflow: 'hidden' }}>
      <Animated.View style={{ height: 3, borderRadius: 2, backgroundColor: full ? GOLD : BLUE, width: v.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }} />
    </View>
  );
}

function ProgressBar({ value, submitted }: { value: number; submitted: boolean }) {
  const v = useRef(new Animated.Value(value)).current;
  useEffect(() => { Animated.timing(v, { toValue: value, duration: 520, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start(); }, [value]);
  return (
    <View style={[st.bar, { flex: 1, height: 6 }]}>
      <Animated.View {...fill(submitted ? 'champagne' : 'cateye')} style={[st.barFill, { height: 6, backgroundColor: submitted ? GOLD : BLUE, width: v.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }]} />
    </View>
  );
}

export function Timeline({ steps, onOpen, submitted = false, onSubmit, extra }: { steps: Step[]; onOpen: (s: Step) => void; active?: string; submitted?: boolean; onSubmit?: () => void; extra?: React.ReactNode }) {
  const nextIdx = steps.findIndex(s => !s.item && !s.skipped);
  const [nudge, setNudge] = useState(0);
  const [tip, setTip] = useState('');
  const nextStep = nextIdx >= 0 ? steps[nextIdx] : undefined;
  const tapLocked = () => { haptic('select'); setNudge(n => n + 1); setTip(`Finish ${lc(CATEGORY_LABEL[nextStep?.hint ?? ''] ?? nextStep?.label ?? 'this step')} first, or skip it.`); };
  useEffect(() => { if (!tip) return; const t = setTimeout(() => setTip(''), 2600); return () => clearTimeout(t); }, [tip, nudge]);
  const done = steps.filter(s => s.item || s.skipped).length;
  // Each filled or skipped box moves the bar one step; submitting completes it.
  const complete = submitted || (steps.length > 0 && done >= steps.length);
  const value = complete ? 1 : steps.length ? done / steps.length : 0;
  const was = useRef(complete);
  useEffect(() => { if (complete && !was.current) onSubmit?.(); was.current = complete; }, [complete]);
  return (
    <View style={{ gap: 12 }}>
      {steps.length ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <ProgressBar value={value} submitted={complete} />
          <Text style={[st.meta, complete && { color: '#8C6D35', fontFamily: F.semibold }]}>{complete ? 'Complete' : `${done}/${steps.length}`}</Text>
        </View>
      ) : null}
      <View>
        {steps.map((s, i) => (
          <View key={s.id}>
            <StepRow s={s} last={i === steps.length - 1} nextFilled={!!steps[i + 1]?.item}
              state={s.item?.addedAt ? 'done' : s.skipped ? 'skipped' : !submitted && i === nextIdx ? 'next' : 'empty'}
              locked={!submitted && nextIdx >= 0 && i > nextIdx && !s.item && !s.skipped} nudge={i === nextIdx ? nudge : 0}
              onOpen={() => (!submitted && nextIdx >= 0 && i > nextIdx && !s.item && !s.skipped ? tapLocked() : onOpen(s))} />
            {tip && i === nextIdx ? <Text accessibilityRole="alert" style={{ marginLeft: 34, marginTop: -6, marginBottom: 10, fontFamily: F.semibold, fontSize: 13, color: '#5B67C9' }}>{tip}</Text> : null}
          </View>
        ))}
        {extra}
        {/* No submit step: a routine is complete when every step is filled or skipped. */}
      </View>
    </View>
  );
}

// ── Add / change a step ──────────────────────────────────────────────────────
export function PickerSheet({ step, onClose, onPick, onRemove, onRename, onSkip }: { step: Step | null; onClose: () => void; onPick: (i: Item) => void; onRemove: () => void; onRename: (label: string) => void; onSkip?: () => void }) {
  const wide = useWide();
  const cat = useCatalog();
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const listRef = useRef<ScrollViewInstance>(null);
  const listCue = useScrollCue(listRef, { bottom: 8 });
  // Search: nothing is listed until the whole search has finished, so results never jump around while typing.
  const [search, setSearch] = useState<{ phase: 'idle' | 'searching' | 'done' | 'error'; q: string; items: Item[] }>({ phase: 'idle', q: '', items: [] });
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) { setSearch({ phase: 'idle', q: '', items: [] }); return; }
    let live = true;
    setSearch(s => ({ phase: 'searching', q: term, items: s.items }));
    const t = setTimeout(async () => {
      try {
        const remote = await searchRemote(term, step?.hint);
        // Anything the person already has in their routine catalog (e.g. typed earlier) is merged in, database results first.
        const local = searchCatalogLocal(cat, term, step?.hint).slice(0, 10);
        const seen = new Set(remote.map(i => `${i.kind}${i.id}`));
        const items = [...remote, ...local.filter(i => !seen.has(`${i.kind}${i.id}`))].slice(0, 30);
        if (live) setSearch({ phase: 'done', q: term, items });
      } catch {
        if (live) setSearch({ phase: 'error', q: term, items: [] });
      }
    }, 300);
    return () => { live = false; clearTimeout(t); };
  }, [q, retry, step?.hint]);
  const results = search.phase === 'done' ? search.items : [];
  if (!step) return null;
  const close = () => { setQ(''); setMsg(''); onClose(); };
  const pick = (i: Item) => { onPick(i); setQ(''); setMsg(''); };
  const scan = async (lib: boolean) => {
    const uri = await takeProductPhoto(lib);
    if (!uri) return;
    setBusy(true); setMsg('Reading the barcode…');
    try { const r = await itemFromPhoto(uri, cat); setMsg(r.message); if (r.item) setTimeout(() => pick(r.item!), 700); }
    catch { setMsg('That photo didn’t work. Try again, or type the name.'); }
    finally { setBusy(false); }
  };
  const typed = () => {
    const name = q.trim();
    const guess = TOOL_KINDS.has(step.hint) || AREA_OF[step.hint] ? { category: step.hint, tags: [] } : classify(`${name} ${CATEGORY_LABEL[step.hint] ?? ''}`);
    const category = TOOL_KINDS.has(step.hint) || !/shampoo|condition|oil|gel|cream|spray|mask|serum/i.test(name) ? step.hint : guess.category;
    submitTyped(name, category);
    pick({ kind: TOOL_KINDS.has(category) ? 'tool' : 'custom', brand: '', name, category, tags: guess.tags });
  };
  return (
    <Modal transparent visible animationType={wide ? 'fade' : 'slide'} onRequestClose={close}>
      <Pressable style={[st.scrim, wide && { justifyContent: 'center', alignItems: 'center' }]} onPress={close}>
        <Pressable onPress={() => {}} style={[st.sheet, wide && st.dialog]}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <TextInput value={step.label} onChangeText={onRename} style={st.sheetTitle} accessibilityLabel="Step name" />
            <ChipBtn label="Done" tone="dark" icon="check" iconOnly onPress={close} />
          </View>
          {step.item ? (
            <View style={st.current}>
              <Image source={iconFor(step.item.category)} style={{ width: 44, height: 44 }} />
              <View style={{ flex: 1 }}><Text style={st.meta}>{step.item.brand || CATEGORY_LABEL[step.item.category]}</Text><Text style={st.cardTitle}>{step.item.name}</Text></View>
              <ChipBtn label="Remove product" tone="danger" icon="trash" iconOnly onPress={onRemove} />
            </View>
          ) : null}
          {step.item && step.item.kind === 'custom' ? (
            <Pressable onPress={async () => {
              const uri = await takeProductPhoto(false); if (!uri) return;
              setBusy(true); setMsg('Reading the ingredient list…');
              try {
                const r = await ingredientsFromPhoto(uri, step.item!, p => setMsg(`Reading the ingredient list… ${Math.round(p * 100)}%`));
                onPick(r.item);
                setMsg(r.found >= 3 ? `Read ${r.found} ingredients. Your gap report now checks them.` : 'We couldn\u2019t read the list clearly. Try a flatter, brighter photo.');
              } catch { setMsg('That photo didn\u2019t work. Try again in good light.'); } finally { setBusy(false); }
            }} style={({ hovered }: PS) => [st.ingCta, hovered && { ...HOVER_RIM, borderStyle: 'solid', backgroundColor: '#E3EAFB' }]}>
              <Text style={{ fontSize: 18 }}>🧴</Text>
              <View style={{ flex: 1 }}><Text style={st.cardTitle}>Snap the ingredient list</Text><Text style={st.meta}>Not in our database yet. Snap the label so we can check it.</Text></View>
            </Pressable>
          ) : (
            <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
              {onSkip ? <ChipBtn label={step.skipped ? 'Undo skip' : 'Skip this step'} icon={step.skipped ? 'undo' : 'skip'} onPress={onSkip} /> : null}
              <ChipBtn label="Delete step" tone="danger" icon="trash" onPress={onRemove} />
            </View>
          )}
          <View style={[st.search, { flexDirection: 'row', alignItems: 'center', gap: 10 }]}>
            <Ico name="search" size={18} color={C.gray} />
            <TextInput value={q} onChangeText={setQ} placeholder={`Search ${lc(CATEGORY_LABEL[step.hint] ?? 'products')} or brands`} placeholderTextColor={C.gray} style={st.searchInput} autoFocus={wide} returnKeyType="search" />
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <ChipBtn label="Scan barcode" tone="dark" onPress={() => scan(false)} icon={<Svg width={16} height={16} viewBox="0 0 24 24"><Path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2M8 9v6M11 9v6M14 9v6M17 9v6" stroke="#fff" strokeWidth={1.8} fill="none" strokeLinecap="round" /></Svg>} />
            <ChipBtn label="Upload photo" onPress={() => scan(true)} icon={<Svg width={16} height={16} viewBox="0 0 24 24"><Path d="M12 16V5M7 10l5-5 5 5M5 19h14" stroke={C.ink} strokeWidth={1.8} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>} />
          </View>
          {busy || msg ? <View style={st.msg}>{busy ? <ActivityIndicator size="small" color={C.ink} /> : null}<Text style={[st.sub, { flex: 1, fontSize: 14 }]}>{msg}</Text></View> : null}
          <View>
          <ScrollView ref={listRef} style={{ maxHeight: wide ? 360 : 320 }} keyboardShouldPersistTaps="handled" {...listCue.props}>
            {search.phase === 'searching' ? (
              <View style={[st.msg, { marginBottom: 6 }]}><ActivityIndicator size="small" color={C.ink} /><Text style={[st.sub, { flex: 1, fontSize: 14 }]}>{`Searching every product for \u201c${search.q}\u201d`}</Text></View>
            ) : null}
            {search.phase === 'error' ? (
              <View style={[st.msg, { marginBottom: 6 }]}><Text style={[st.sub, { flex: 1, fontSize: 14 }]}>Search didn’t go through. Check your connection.</Text><ChipBtn label="Try again" icon="retry" iconOnly onPress={() => setRetry(n => n + 1)} /></View>
            ) : null}
            {search.phase === 'done' && !results.length ? (
              <Text style={[st.sub, { fontSize: 14, paddingVertical: 6 }]}>{`No matches for \u201c${search.q}\u201d. Try the brand alone, or add it below.`}</Text>
            ) : null}
            {search.phase === 'done' && results.length ? <Text style={[st.meta, { paddingVertical: 4 }]}>{`${results.length} result${results.length === 1 ? '' : 's'}`}</Text> : null}
            {search.phase === 'done' || search.phase === 'error' ? (
              <Pressable onPress={typed} style={({ hovered }: PS) => [st.result, hovered && { ...HOVER_RIM, backgroundColor: '#ECEDEF' }]}>
                <View style={[st.resultIcon, { backgroundColor: '#EEF0F3', alignItems: 'center', justifyContent: 'center' }]}><Text style={{ fontSize: 20 }}>+</Text></View>
                <View style={{ flex: 1 }}><Text style={st.cardTitle}>Add “{q.trim()}”</Text><Text style={st.meta}>Not listed? We’ll add it.</Text></View>
              </Pressable>
            ) : null}
            {results.map(i => (
              <Pressable key={`${i.kind}${i.id}`} onPress={() => pick(i)} style={({ pressed, hovered }: PS) => [st.result, hovered && { ...HOVER_RIM, backgroundColor: '#ECEDEF' }, pressed && { backgroundColor: C.pressed }]}>
                <Image source={iconFor(i.category)} style={st.resultIcon} />
                <View style={{ flex: 1 }}><Text style={st.meta}>{i.brand || (i.kind === 'tool' ? 'Tool' : '')}</Text><Text style={st.cardTitle} numberOfLines={1}>{i.name}</Text></View>
                <Text style={st.tag}>{CATEGORY_LABEL[i.category] ?? i.category}</Text>
              </Pressable>
            ))}
          </ScrollView>
          {listCue.cue}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

// ── Gaps and products ────────────────────────────────────────────────────────
/** Laptop side panel: everything the person entered, with edit links. The report is judged on exactly this. */
export function InputsPanel({ s, compact }: { s: RoutineState; compact?: boolean }) {
  const hair = [s.hair.texture, s.hair.strands, s.hair.scalp && `${s.hair.scalp} scalp`, s.hair.treated && s.hair.treated !== 'No' && s.hair.treated, s.hair.heat && `Heat ${s.hair.heat.toLowerCase()}`].filter(Boolean).join(' · ');
  const logged = allSteps(s).filter(x => x.step.item?.addedAt).length;
  const skipped = allSteps(s).filter(x => x.step.skipped).length;
  const row = (k: string, v: string, href: string) => (
    <Pressable key={k} onPress={() => router.push(href as any)} accessibilityRole="button" accessibilityLabel={`Edit ${k}`}
      style={({ hovered }: PS) => ({ gap: 1, paddingVertical: compact ? 6 : 10, paddingHorizontal: 12, marginHorizontal: -12, borderRadius: compact ? 0 : 10, borderTopWidth: compact ? 1 : 0, borderTopColor: '#F0F1F4', backgroundColor: hovered ? '#F4F5F8' : 'transparent' })}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}><Text style={[st.meta, { flex: 1, fontSize: 12 }]}>{k}</Text><Text style={{ fontFamily: F.semibold, fontSize: 12, color: '#6E7BD9' }}>Edit</Text></View>
      <Text style={{ fontFamily: F.medium, fontSize: compact ? 13 : 14, lineHeight: compact ? 18 : 20, color: v ? C.ink : C.gray }} numberOfLines={compact ? 2 : undefined}>{v || 'Not set'}</Text>
    </Pressable>
  );
  return (
    <View style={{ gap: 4 }}>
      <Text style={compact ? [st.label, { color: C.gray2, marginBottom: 2 }] : { fontFamily: F.semibold, fontSize: 15, color: C.ink, marginBottom: 6 }}>Judged on</Text>
      {(s.areas ?? ['hair']).includes('hair') ? row('Hair goals', s.goals.join(', '), '/routine/about') : null}
      {(s.areas ?? ['hair']).includes('hair') ? row('Hair', hair, '/routine/about') : null}
      {row('Budget', s.hair.budget ?? '', '/routine/about')}
      {row('Routine', `${logged} product${logged === 1 ? '' : 's'}${skipped ? ` · ${skipped} skipped` : ''}${(s.areas ?? ['hair']).includes('hair') ? ` · wash ${s.washDays.map(d => DAYS[d]).join(', ') || 'days not set'}` : ''}`, '/routine/build')}
      {s.occasions.length ? row('Occasions', s.occasions.join(', '), '/routine/build') : null}
      {(s.areas ?? []).includes('skin') ? row('Skin', [...(s.prefs?.skin_type ?? []), ...(s.prefs?.skin_concerns ?? [])].join(' · '), '/routine/about') : null}
      {(s.areas ?? []).includes('makeup') ? row('Makeup', [s.prefs?.mk_face_look?.[0], s.prefs?.mk_eye_look?.[0], s.prefs?.mk_lip_look?.[0], s.prefs?.mk_tone?.[0], s.prefs?.mk_undertone?.[0], s.prefs?.mk_finish?.[0], s.prefs?.mk_coverage?.[0] && `${s.prefs.mk_coverage[0]} coverage`].filter(Boolean).join(' · '), '/routine/about') : null}
      {(s.areas ?? []).includes('body') ? row('Body', [...(s.prefs?.body_feel ?? []), ...(s.prefs?.body_concerns ?? [])].join(' · '), '/routine/about') : null}
    </View>
  );
}

/** Laptop side panel on the routine builder: fit, top gaps and what it's judged on, compact enough to see whole. */
export const Faint = () => <View style={{ height: 1, backgroundColor: '#ECEEF2', marginVertical: 4 }} accessibilityElementsHidden importantForAccessibility="no" />;

export function GapCard({ gap, onPress, selected, cta, price }: { gap: Gap; onPress?: () => void; selected?: boolean; cta?: string; price?: string }) {
  const c = KIND_COLOR[gap.kind];
  return (
    <Pressable onPress={onPress} style={({ pressed, hovered }: PS) => [st.gap, selected && { borderColor: '#8F99E6' }, hovered && { borderColor: '#B7BEF0', backgroundColor: '#FAFAFE' }, pressed && { opacity: 0.9 }]}>
      <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
        <View style={[st.gapIcon, { backgroundColor: c.bg }]}><Image source={iconFor(gap.fills[0])} style={{ width: 46, height: 46 }} /></View>
        <View style={{ flex: 1, gap: 4 }}>
          <View style={[st.kind, { backgroundColor: c.bg }]}><Text style={[st.kindText, { color: c.fg }]}>{KIND_LABEL[gap.kind]}</Text></View>
          <Text style={st.gapTitle}>{gap.title}</Text>
        </View>
      </View>
      <Text style={st.why}>{gap.why}</Text>
      {cta ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        {price ? <Text style={[st.meta, { flex: 1 }]}>{price}</Text> : <View style={{ flex: 1 }} />}
        {/* Sits at the tail of the card; the arrow leads the eye to the picks. */}
        <View {...fill('chrome-key')} style={[st.btnSm, st.tint, { flexDirection: 'row', gap: 6, paddingLeft: 18, paddingRight: 14, alignSelf: 'auto', borderRadius: 14 }]}>
          <Text style={[st.btnSmText, { color: TINT_INK }]}>{cta}</Text>
          <Svg width={15} height={15} viewBox="0 0 24 24"><Path d={cta === 'Hide' ? 'M6 15l6-6 6 6' : 'M5 12h14M13 6l6 6-6 6'} stroke={TINT_INK} strokeWidth={2.4} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>
        </View>
      </View> : null}
    </Pressable>
  );
}

/** One ranked option for a gap. The category picture is a small marker, not a product photo, so it stays thumbnail-sized (48, like the bag and checkout); the advantage reads first. */
const TINT_INK = '#111114';

const TONES: Record<string, string> = { cleanser: 'silver', exfoliant: 'steel', toner: 'steel', serum: 'lilac', spf: 'silver', sun: 'silver', moisturizer: 'lilac', mask: 'lilac', foundation: 'silver', concealer: 'silver', powder: 'lilac', blush: 'lilac', lips: 'lilac', mascara: 'steel', shampoo: 'steel', conditioner: 'lilac', leave_in: 'silver', styler: 'lilac', oil: 'silver', body_wash: 'steel', body_lotion: 'lilac', body_scrub: 'silver', deodorant: 'steel' };
const toneOf = (c: string) => TONES[c] ?? ['lilac', 'silver', 'steel'][[...c].reduce((a, ch) => a + ch.charCodeAt(0), 0) % 3];

/** Frosted separation: a section as a soft frosted plate on the flat grey ground. */
export function Panel({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return <View {...fill('frost-panel')} style={[{ borderRadius: 26, padding: 22, gap: 16, backgroundColor: 'rgba(250,250,252,0.85)', borderWidth: 1, borderColor: '#FFFFFF' }, style]}>{children}</View>;
}

/** The product as a glass bubble: the category icon floats inside a glossy sphere, a frosted chip sits on its lower edge. */
/**
 * A glass ball, built layer for layer from the Juicy "Taste mix" balls in Figma: the contents, a blue glass tint
 * toward the rim, a darker edge falloff low on the right, a soft highlight and a sharp glint up top-left, and a soft
 * shadow on the ground below. (Juicy's coloured rings are left out on purpose.)
 */
export function Bubble({ category, size = 84, chip, item }: { category: string; size?: number; chip?: React.ReactNode; lead?: boolean; item?: Item }) {
  const tone = toneOf(category);
  // The product's own shade colours the glass (a red lipstick glows red), when we know it.
  const shade = shadeOf(item);
  const web = (k: string, extra?: object) => (Platform.OS === 'web' ? ({ dataSet: { fill: k, ...extra } } as any) : {});
  return (
    <View style={{ width: chip ? Math.max(size + 40, 140) : size, height: chip ? size + 20 : size + 6, alignItems: 'center' }}>
      {/* Shadow on the ground (Figma: 80% wide, 22% tall, under the ball) */}
      <View {...web('ball-shadow')} pointerEvents="none" style={{ position: 'absolute', top: size * 0.82, width: size * 0.8, height: size * 0.22, borderRadius: size }} />
      <View {...web('ball', { tone })} style={{ width: size, height: size, borderRadius: size / 2, borderWidth: 0, backgroundColor: '#EEE9F3', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
        {/* Contents fill the sphere, as in the reference: a soft, enlarged copy behind, the product crisp in front. */}
        <Image {...web('ball-scene')} source={iconFor(category)} style={{ position: 'absolute', width: size * 1.7, height: size * 1.7, left: -size * 0.35, top: -size * 0.3 }} resizeMode="cover" />
        <Image source={iconFor(category)} style={{ width: size * 0.64, height: size * 0.64, marginTop: size * 0.06 }} resizeMode="contain" />
        <View {...web('ball-tint')} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, borderRadius: size }} />
        {shade ? <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, borderRadius: size, backgroundColor: shade, opacity: Platform.OS === 'web' ? 0.9 : 0.45, ...(Platform.OS === 'web' ? ({ mixBlendMode: 'color' } as any) : {}) }} /> : null}
        <View {...web('ball-edge')} pointerEvents="none" style={{ position: 'absolute', left: '8%', top: '10%', width: '105%', height: '105%', borderRadius: size }} />
        <View {...web('ball-bounce')} pointerEvents="none" style={{ position: 'absolute', left: '20%', bottom: '3%', width: '60%', height: '22%', borderRadius: size }} />
        <View {...web('ball-soft')} pointerEvents="none" style={{ position: 'absolute', left: '13%', top: '3%', width: '74%', height: '42%', borderRadius: size }} />
        {/* The glare: a long streak that hugs the rim from the left round to the top, not a blob. */}
        <View {...web('ball-arc')} pointerEvents="none" style={{ position: 'absolute', left: '5%', top: '5%', width: '90%', height: '90%', borderRadius: size }} />
        <View {...web('ball-glint')} pointerEvents="none" style={{ position: 'absolute', left: '26%', top: '11%', width: '30%', height: '4.5%', borderRadius: size }} />
      </View>
      {chip ? <View {...fill('bubble-chip')} style={{ position: 'absolute', bottom: 0, flexDirection: 'row', alignItems: 'center', gap: 5, height: 30, paddingHorizontal: 12, borderRadius: 15, backgroundColor: 'rgba(255,255,255,0.9)', borderWidth: HAIR, borderColor: 'rgba(20,20,40,0.08)' }}>{chip}</View> : null}
    </View>
  );
}

/** The system sans (SF Pro on Apple devices), as in the glass-ball reference. */
export const SYS = Platform.OS === 'web' ? '-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "Helvetica Neue", Inter_600SemiBold, sans-serif' : undefined;
const HAIR = Platform.OS === 'web' ? 0.5 : StyleSheet.hairlineWidth;

/** A gap as a glass-ball card: hairline-edged white card, the step's product in a glass ball, its kind on a frosted chip, the name below. */
export function GapBall({ gap, selected, onPress, price }: { gap: Gap; selected?: boolean; onPress: () => void; price?: string }) {
  const c = KIND_COLOR[gap.kind];
  return (
    <Pressable onPress={() => { haptic('select'); onPress(); }} accessibilityRole="button" accessibilityState={{ expanded: selected }} accessibilityLabel={`${gap.title}. ${KIND_LABEL[gap.kind]}`}
      style={({ hovered }: PS) => ({ flexGrow: 1, flexBasis: 130, maxWidth: 340, alignItems: 'center', gap: 16, paddingTop: 26, paddingBottom: 24, paddingHorizontal: 12, borderRadius: 30,
        backgroundColor: '#FFFFFF', borderWidth: selected ? 1 : HAIR, borderColor: selected ? '#8F86C6' : 'rgba(20,20,40,0.10)',
        shadowColor: '#14142A', shadowOpacity: hovered ? 0.10 : 0.06, shadowRadius: 18, shadowOffset: { width: 0, height: 8 } })}>
      <Bubble category={gap.fills[0]} size={78} chip={
        <><View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: c.fg }} /><Text numberOfLines={1} style={{ fontFamily: SYS ?? F.medium, fontWeight: '500', fontSize: 13, color: '#5E5E66' }}>{KIND_LABEL[gap.kind]}</Text></>
      } />
      <View style={{ alignItems: 'center', gap: 4 }}>
        <Text {...({ dataSet: { grad: 'name' } } as any)} style={{ fontFamily: SYS ?? F.semibold, fontWeight: '600', fontSize: 16, lineHeight: 21, letterSpacing: -0.3, color: '#1D1D22', textAlign: 'center' }}>{gap.title}</Text>
        {price ? <Text style={{ fontFamily: SYS ?? F.regular, fontWeight: '400', fontSize: 13, color: '#8A8A93' }}>{price}</Text> : null}
      </View>
    </Pressable>
  );
}

/** A ranked option as a bubble card (shop and gap report): bubble, its advantage on the chip, name, price, Add. */
export function PickBubble({ item, gain, badge, why, inBag, onAdd, fit }: { item: Item; gain?: number; badge?: 'best' | 'value'; why?: string; inBag?: boolean; onAdd: () => void; fit: number }) {
  const chip = badge ? (
    <><Ico name={badge === 'best' ? 'crown' : 'tag'} size={12} color={badge === 'best' ? '#5F55A3' : '#1E7B45'} /><Text style={{ fontFamily: F.semibold, fontSize: 12, color: badge === 'best' ? '#5F55A3' : '#1E7B45' }}>{badge === 'best' ? 'Best for you' : 'Best value'}</Text></>
  ) : <Text style={{ fontFamily: F.semibold, fontSize: 12, color: C.gray2 }}>{`${fit}% match`}</Text>;
  return (
    <View style={{ flexGrow: 1, flexBasis: 140, maxWidth: 200, alignItems: 'center', gap: 8, paddingTop: 14, paddingBottom: 12, paddingHorizontal: 12, borderRadius: 24, backgroundColor: '#fff', borderWidth: 1, borderColor: '#EEF0F3' }}>
      <Bubble category={item.category} item={item} chip={chip} size={66} lead={badge === 'best'} />
      <View style={{ alignItems: 'center', gap: 2, alignSelf: 'stretch' }}>
        <Text {...({ dataSet: { grad: 'name' } } as any)} style={{ fontFamily: SYS ?? F.semibold, fontWeight: '600', fontSize: 14, lineHeight: 19, letterSpacing: -0.2, color: C.ink, textAlign: 'center' }}>{item.name}</Text>
        <Text style={{ fontFamily: SYS ?? F.semibold, fontWeight: '600', fontSize: 15, color: C.ink, textAlign: 'center', fontVariant: ['tabular-nums'] }}>{item.price != null ? money(item.price) : 'At store'}</Text>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        {gain ? <><Ico name="up" size={11} color={BLUE} /><Text style={{ fontFamily: F.semibold, fontSize: 12, color: BLUE }}>{`+${gain} fit`}</Text></> : null}
        {why ? <Text style={[st.meta, { fontSize: 12, textAlign: 'center' }]}>{gain ? `· ${why}` : why}</Text> : null}
      </View>
      <Pressable {...(inBag ? {} : fill('chrome-key'))} onPress={() => { haptic(); onAdd(); }} accessibilityRole="button" accessibilityLabel={inBag ? `Remove ${item.name} from bag` : `Add ${item.name} to bag`}
        style={({ hovered }: PS) => [st.btnSm, st.tint, { borderRadius: 12 }, { alignSelf: 'stretch', height: 34, flexDirection: 'row', gap: 5 }, hovered && { backgroundColor: 'rgba(94,106,206,0.24)' }, inBag && { backgroundColor: '#E5F4EA', borderColor: '#CDEBD6' }]}>
        <Ico name={inBag ? 'check' : 'plus'} size={13} color={inBag ? '#1E7B45' : TINT_INK} />
        <Text style={[st.btnSmText, { color: inBag ? '#1E7B45' : TINT_INK }]}>{inBag ? 'Added' : 'Add'}</Text>
      </Pressable>
    </View>
  );
}

export function PickRow({ rank, item, fit, gain, badge, why, inBag, onAdd }: { rank: number; item: Item; fit: number; gain?: number; badge?: 'best' | 'value'; why?: string; inBag?: boolean; onAdd: () => void }) {
  const lead = badge === 'best';
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 18, backgroundColor: '#fff', borderWidth: 1.5, borderColor: lead ? '#E7C98B' : '#EEF0F3' }}>
      <Text style={{ width: 16, textAlign: 'center', fontFamily: F.semibold, fontSize: 13, color: C.gray2 }} accessibilityLabel={`Rank ${rank}`}>{rank}</Text>
      <View style={{ width: 48, height: 48, borderRadius: 12, backgroundColor: lead ? '#FFF8E8' : '#F4F5F7', alignItems: 'center', justifyContent: 'center' }}><Image source={iconFor(item.category)} style={{ width: 38, height: 38 }} /></View>
      <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
          {badge ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 999, backgroundColor: badge === 'best' ? '#5F55A3' : '#1E7B45' }}>
              <Ico name={badge === 'best' ? 'crown' : 'tag'} size={11} color="#fff" />
              <Text style={{ fontFamily: F.semibold, fontSize: 11, color: '#fff' }}>{badge === 'best' ? 'Best for you' : 'Best value'}</Text>
            </View>
          ) : null}
          {gain ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }} accessibilityLabel={`Raises your fit by ${gain}`}>
              <Ico name="up" size={11} color={BLUE} /><Text style={{ fontFamily: F.semibold, fontSize: 12, color: BLUE }}>{`+${gain} fit`}</Text>
            </View>
          ) : <Text style={[st.meta, { fontSize: 12 }]}>{`${fit}% match`}</Text>}
        </View>
        <Text style={{ fontFamily: F.semibold, fontSize: 15, color: C.ink }} numberOfLines={2}>{item.name}</Text>
        <Text style={[st.meta, { fontSize: 12 }]} numberOfLines={1}>{[item.brand, why].filter(Boolean).join(' · ')}</Text>
      </View>
      <View style={{ alignItems: 'flex-end', gap: 6 }}>
        <Text style={{ fontFamily: F.semibold, fontSize: 14, color: C.ink }}>{item.price != null ? money(item.price) : 'At store'}</Text>
        <Pressable {...(inBag ? {} : fill('chrome-key'))} onPress={() => { haptic(); onAdd(); }} accessibilityRole="button" accessibilityLabel={inBag ? `Remove ${item.name} from bag` : `Add ${item.name} to bag`}
          style={({ hovered }: PS) => [st.btnSm, st.tint, { borderRadius: 12 }, { height: 32, paddingHorizontal: 12, flexDirection: 'row', gap: 4 }, hovered && { backgroundColor: 'rgba(94,106,206,0.24)' }, inBag && { backgroundColor: '#E5F4EA', borderColor: '#CDEBD6' }]}>
          <Ico name={inBag ? 'check' : 'plus'} size={13} color={inBag ? '#1E7B45' : TINT_INK} />
          <Text style={[st.btnSmText, { color: inBag ? '#1E7B45' : TINT_INK }]}>{inBag ? 'Added' : 'Add'}</Text>
        </Pressable>
      </View>
    </View>
  );
}

export function ProductCard({ item, fit, best, inBag, onAdd, width, why, gain, badge }: { item: Item; fit: number; best?: boolean; inBag?: boolean; onAdd: () => void; width?: number; why?: string; gain?: number; badge?: 'best' | 'value' }) {
  const tag = badge === 'best' || best ? 'Best for you' : badge === 'value' ? 'Best value' : `${fit}% match`;
  return (
    <View style={[{ gap: 12 }, width ? { width } : { flex: 1, minWidth: 0 }]}>
      <View style={[st.tile, (badge === 'best' || best) && { backgroundColor: '#FFF8E8' }, badge === 'value' && { backgroundColor: '#EEF7F0' }]}>
        <Image source={iconFor(item.category)} style={{ width: '68%', height: '68%' }} resizeMode="contain" />
        <View style={[st.fit, (badge === 'best' || best) && { backgroundColor: PALETTE.garnet }, badge === 'value' && { backgroundColor: '#1E7B45' }, { flexDirection: 'row', alignItems: 'center', gap: 4 }]}>
          {badge ? <Ico name={badge === 'value' ? 'tag' : 'crown'} size={12} color="#fff" /> : null}
          <Text style={[st.fitText, badge && { color: '#fff' }]}>{tag}</Text>
        </View>
        {gain ? <View style={{ position: 'absolute', top: 10, right: 10, flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999, backgroundColor: '#fff' }} accessibilityLabel={`Raises your fit by ${gain}`}>
          <Ico name="up" size={11} color={BLUE} /><Text style={{ fontFamily: F.semibold, fontSize: 12, color: BLUE }}>{`+${gain} fit`}</Text>
        </View> : null}
      </View>
      <View style={{ gap: 3, paddingHorizontal: 4 }}>
        <Text style={st.meta} numberOfLines={1}>{item.brand || CATEGORY_LABEL[item.category]}</Text>
        <Text style={st.cardTitle} numberOfLines={2}>{item.name}</Text>
        {why ? <Text style={[st.meta, { color: '#7E3A4C' }]} numberOfLines={2}>{why}</Text> : null}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 4 }}>
        <Text style={st.price}>{item.price ? `about ${money(item.price)}` : ''}</Text>
        <View style={{ flex: 1 }} />
        <Pressable {...(inBag ? {} : fill('garnet'))} onPress={() => { haptic(); onAdd(); }} style={({ hovered }: PS) => [st.btnSm, inBag && { backgroundColor: '#E5F4EA' }, hovered && { ...HOVER_RIM, backgroundColor: inBag ? '#CFEBD8' : PALETTE.garnetDeep }]}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><Ico name={inBag ? 'check' : 'bag'} size={14} color={inBag ? '#1E7B45' : '#fff'} /><Text style={[st.btnSmText, inBag && { color: '#1E7B45' }]}>{inBag ? 'In bag' : 'Add'}</Text></View></Pressable>
      </View>
    </View>
  );
}

// ── Start-page teaser: a wash day filling in, left to right, on a loop ───────
function HRail({ filled }: { filled: boolean }) {
  const v = useRef(new Animated.Value(filled ? 1 : 0)).current;
  useEffect(() => { Animated.timing(v, { toValue: filled ? 1 : 0, duration: filled ? 480 : 0, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start(); }, [filled]);
  return (
    <View style={{ flex: 1, height: 2, marginTop: 9, borderRadius: 1, backgroundColor: '#DDE1E8', overflow: 'hidden' }}>
      <Animated.View {...fill('cateye')} style={{ height: 2, backgroundColor: BLUE, width: v.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }} />
    </View>
  );
}

function TeaserStep({ label, sub, state }: { label: string; sub: string; state: 'done' | 'next' | 'empty' }) {
  const v = useRef(new Animated.Value(state === 'done' ? 1 : 0)).current;
  useEffect(() => { Animated.timing(v, { toValue: state === 'done' ? 1 : 0, duration: state === 'done' ? 320 : 0, useNativeDriver: true }).start(); }, [state]);
  return (
    <View style={{ width: 68, alignItems: 'center', gap: 6 }}>
      <Node state={state} check={false} />
      <Text style={{ fontFamily: state === 'empty' ? F.medium : F.semibold, fontSize: 12, color: state === 'empty' ? C.gray : C.ink, textAlign: 'center' }} numberOfLines={1}>{label}</Text>
      <Animated.Text style={{ fontFamily: F.regular, fontSize: 11, color: C.gray, opacity: v, marginTop: -3 }} numberOfLines={1}>{sub}</Animated.Text>
    </View>
  );
}

/** A short, looping simulation of adding a wash-day routine step by step. Generic names only. */
const TEASER: Record<string, { title: string; steps: string[][] }> = {
  hair: { title: 'Wash day', steps: [['Pre-poo', 'Oil'], ['Shampoo', 'Added'], ['Condition', 'Conditioner'], ['Hair oil', 'Oil'], ['Style', 'Styler']] },
  skin: { title: 'Morning skin', steps: [['Cleanse', 'Cleanser'], ['Tone', 'Toner'], ['Serum', 'Added'], ['Moisturize', 'Cream'], ['SPF', 'Sunscreen']] },
  makeup: { title: 'Everyday makeup', steps: [['Primer', 'Prep'], ['Base', 'Added'], ['Conceal', 'Concealer'], ['Mascara', 'Lashes'], ['Lips', 'Color']] },
  body: { title: 'Body', steps: [['Wash', 'Body wash'], ['Scrub', 'Added'], ['Lotion', 'Moisture'], ['Oil', 'Seal'], ['Deodorant', 'Daily']] },
};
export function LinearTeaser({ area = 'hair' }: { area?: string }) {
  const narrow = useWindowDimensions().width < 420;
  const t = TEASER[area] ?? TEASER.hair;
  const steps = narrow ? t.steps.filter((_, i) => i !== 3) : t.steps;
  const [n, setN] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => setN(x => (x >= steps.length + 2 ? 0 : x + 1)), n === 0 ? 700 : n >= steps.length ? 1500 : 1000);
    return () => clearTimeout(t);
  }, [n, steps.length]);
  const done = Math.min(n, steps.length);
  const complete = done === steps.length;
  return (
    <View style={{ borderRadius: 24, backgroundColor: PALETTE.frost, borderWidth: 1, borderColor: '#FFFFFF', paddingHorizontal: 16, paddingTop: 14, paddingBottom: 12, gap: 12, maxWidth: 560 }} accessibilityLabel="Example: adding a wash day routine step by step">
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Text style={{ fontFamily: F.semibold, fontSize: 13, color: C.ink, flex: 1 }}>{t.title}</Text>
        <Text style={{ fontFamily: F.semibold, fontSize: 12, color: complete ? '#8C6D35' : BLUE }}>{complete ? 'Routine complete' : `${done}/${steps.length} added`}</Text>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
        {steps.map(([label, sub], i) => (
          <React.Fragment key={label + i}>
            {i > 0 ? <HRail filled={i - 1 < done} /> : null}
            <TeaserStep label={label} sub={sub} state={i < done ? 'done' : i === done ? 'next' : 'empty'} />
          </React.Fragment>
        ))}
      </View>
    </View>
  );
}

/**
 * Under a gap's 3 picks: refresh for 3 more, up to 3 times. After that (or when we run out), ask whether
 * price is the problem: yes shows the cheapest matches first; no asks what else was off.
 */
/**
 * A gap's picks, focused like Spotify's "Great picks!": the 3 products overlapping, one title, one line,
 * one main action (add the best pick). Everything else waits behind "See all 3".
 */
export function PicksFocus({ gap, picks, inBag, onToggle, more }: { gap: Gap; picks: { item: Item; gain: number; fit: number; match?: string | null }[]; inBag: (i: Item) => boolean; onToggle: (i: Item) => void; more: boolean }) {
  const [all, setAll] = useState(false);
  const best = picks[0];
  if (!best) return null;
  const added = inBag(best.item);
  const s = useRoutine();
  const line = [best.item.name, best.item.price != null ? money(best.item.price) : null, best.match].filter(Boolean).join(' · ');
  const note = lookNote(best.item, s);
  return (
    <View style={{ alignItems: 'center', gap: 14, paddingVertical: 22, paddingHorizontal: 18, borderRadius: 28, backgroundColor: 'rgba(255,255,255,0.72)', borderWidth: 0.5, borderColor: 'rgba(20,20,40,0.10)' }}>
      <View style={{ flexDirection: 'row' }}>
        {picks.slice(0, 3).map((p, n) => <View key={p.item.id} style={{ marginLeft: n ? -18 : 0, zIndex: 3 - n }}><Bubble category={p.item.category} item={p.item} size={64} /></View>)}
      </View>
      <Text {...({ dataSet: { grad: 'title' } } as any)} style={{ fontFamily: SYS ?? F.semibold, fontWeight: '600', fontSize: 24, lineHeight: 29, letterSpacing: -0.5, color: '#1D1D22', textAlign: 'center' }}>{`Picks for your ${gap.title.toLowerCase()}`}</Text>
      <View style={{ alignItems: 'center', gap: 4 }}>
        <Text style={{ fontFamily: SYS ?? F.semibold, fontWeight: '600', fontSize: 15, lineHeight: 21, color: '#1D1D22', textAlign: 'center' }}>{line}</Text>
        {note ? <Text style={{ fontFamily: SYS ?? F.medium, fontSize: 14, lineHeight: 20, color: '#4A4858', textAlign: 'center' }}>{note}</Text> : null}
      </View>
      <View style={{ width: '100%', maxWidth: 320 }}>
        <Btn label={added ? 'Added to bag' : 'Add the best pick'} onPress={() => onToggle(best.item)} />
      </View>
      <Pressable onPress={() => setAll(v => !v)} accessibilityRole="button" hitSlop={8}>
        <Text style={{ fontFamily: SYS ?? F.semibold, fontWeight: '600', fontSize: 15, color: '#5F55A3' }}>{all ? 'Hide' : `See all ${picks.length}`}</Text>
      </Pressable>
      {all ? (
        <View style={{ alignSelf: 'stretch', gap: 10 }}>
          {picks.map((p, n) => {
            const on = inBag(p.item);
            return (
              <View key={p.item.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: 10, borderTopWidth: n ? 0.5 : 0, borderTopColor: 'rgba(20,20,40,0.10)' }}>
                <Bubble category={p.item.category} item={p.item} size={40} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={{ fontFamily: SYS ?? F.semibold, fontWeight: '600', fontSize: 14, lineHeight: 19, color: '#1D1D22' }}>{p.item.name}</Text>
                  <Text style={{ fontFamily: SYS ?? F.medium, fontSize: 12, color: '#6C6A80' }}>{[p.item.price != null ? money(p.item.price) : 'At store', p.match, p.gain ? `+${p.gain} fit` : null].filter(Boolean).join(' · ')}</Text>
                </View>
                {/* The store link, right on the pick. */}
                {storeLinks(p.item)[0] ? (
                  <Pressable onPress={() => openStore(p.item, storeLinks(p.item)[0], 'gaps')} accessibilityRole="link" accessibilityLabel={`Buy ${p.item.name} at ${storeLinks(p.item)[0].name}`} accessibilityHint="Opens in a new tab"
                    style={({ hovered, pressed }: any) => ({ height: 30, paddingHorizontal: 10, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? '#EDEDF1' : hovered ? '#F4F4F6' : '#FFFFFF', borderWidth: 1, borderColor: 'rgba(17,17,20,0.14)' })}>
                    <Text style={{ fontFamily: SYS ?? F.semibold, fontWeight: '600', fontSize: 12, color: '#111114' }}>{`${storeLinks(p.item)[0].name} ↗`}</Text>
                  </Pressable>
                ) : null}
                <Pressable {...(on ? {} : fill('chrome-key'))} onPress={() => onToggle(p.item)} accessibilityRole="button" accessibilityLabel={on ? `Remove ${p.item.name} from bag` : `Add ${p.item.name} to bag`}
                  style={{ height: 30, paddingHorizontal: 12, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? '#E5F4EA' : '#DADADA', borderWidth: 1.5, borderColor: on ? '#CDEBD6' : '#161616' }}>
                  <Text style={{ fontFamily: SYS ?? F.semibold, fontWeight: '600', fontSize: 12, color: on ? '#1E7B45' : '#111114' }}>{on ? 'Added' : 'Add'}</Text>
                </Pressable>
              </View>
            );
          })}
          <MorePicks gap={gap} more={more} />
        </View>
      ) : null}
    </View>
  );
}

export function MorePicks({ gap, more }: { gap: Gap; more: boolean }) {
  const s = useRoutine();
  const r = s.refresh?.[gap.id];
  const n = r?.n ?? 0;
  const [asking, setAsking] = useState(false);
  const set = (v: { n: number; cheap?: boolean; why?: string } | undefined) =>
    setRoutine(x => { const { [gap.id]: _, ...rest } = x.refresh ?? {}; return { ...x, refresh: v ? { ...rest, [gap.id]: v } : rest }; });
  const t = { fontFamily: SYS ?? F.medium, fontSize: 13, lineHeight: 18, color: '#6C6A80' };
  if (r?.why) return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
      <Text style={t}>{r.why === 'price' ? 'Lowest prices first.' : 'Thanks. That helps us pick better.'}</Text>
      <Pressable onPress={() => { setAsking(false); set(undefined); }} accessibilityRole="button" hitSlop={8}><Text style={[t, { color: '#111114', fontWeight: '600', textDecorationLine: 'underline' }]}>Start over</Text></Pressable>
    </View>
  );
  if (n < MAX_REFRESH && more) return (
    <View style={{ flexDirection: 'row' }}>
      <ChipBtn label={`More options · ${MAX_REFRESH - n} left`} icon="refresh" onPress={() => { haptic('select'); set({ n: n + 1 }); }} />
    </View>
  );
  // Only one set of picks exists and they haven't refreshed: nothing to offer yet, so stay quiet.
  if (!more && n === 0) return null;
  if (asking) return (
    <View style={{ gap: 8 }}>
      <Text style={t}>What was off?</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {['Ingredients', 'Finish or shade', 'Brand', 'Something else'].map(w => <ChipBtn key={w} label={w} onPress={() => set({ n, why: w })} />)}
      </View>
    </View>
  );
  return (
    <View style={{ gap: 8 }}>
      <Text style={t}>{more ? 'Still not right? Is it the price?' : 'That’s every match we have. Is it the price?'}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        <ChipBtn label="Yes, show cheaper" onPress={() => set({ n: 0, cheap: true, why: 'price' })} />
        <ChipBtn label="No, something else" onPress={() => setAsking(true)} />
      </View>
    </View>
  );
}

export function NeedInfo({ goals }: { goals: boolean }) {
  return (
    <View style={{ gap: 16, maxWidth: 520, paddingTop: 8 }}>
      <Image source={icon3d(goals ? 'conditioner' : 'learn')} style={{ width: 72, height: 72 }} />
      <Text {...({ dataSet: { grad: 'title' } } as any)} style={[st.h1, { fontSize: 30, lineHeight: 36 }]}>{goals ? 'Add your routine first' : 'A few questions first'}</Text>
      <Text style={st.sub}>{goals ? 'Add a product you use, or skip a step you don’t do. Then we match picks to your routine.' : 'Answer a few quick questions to see your gaps.'}</Text>
      <Btn label={goals ? 'Add my routine' : 'Start'} onPress={() => router.push(goals ? '/routine/build' : '/routine/about')} style={{ alignSelf: 'flex-start' }} />
    </View>
  );
}

/** Amazon Associates disclosure: shown wherever Moi shows store links (Amazon requires it next to the links). */
export const AFFILIATE_NOTE = 'As an Amazon Associate, Moi earns from qualifying purchases. Prices are Moi’s estimates; the store shows the current price.';
export function AffiliateNote({ center }: { center?: boolean }) {
  return <Text style={{ fontFamily: F.regular, fontSize: 11, lineHeight: 15, color: '#8E9298', textAlign: center ? 'center' : 'left' }}>{AFFILIATE_NOTE}</Text>;
}

/** Moi is thinking: three dots that rise and fade in turn, inside a chat bubble. */
export function TypingDots({ label = 'Moi is thinking' }: { label?: string }) {
  const v = useRef([0, 1, 2].map(() => new Animated.Value(0))).current;
  useEffect(() => {
    const loops = v.map((d, i) => Animated.loop(Animated.sequence([
      Animated.delay(i * 160),
      Animated.timing(d, { toValue: 1, duration: 320, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      Animated.timing(d, { toValue: 0, duration: 320, easing: Easing.in(Easing.quad), useNativeDriver: true }),
      Animated.delay((2 - i) * 160 + 200),
    ])));
    loops.forEach(l => l.start());
    return () => loops.forEach(l => l.stop());
  }, [v]);
  return (
    <View accessibilityRole="progressbar" accessibilityLabel={label} style={{ flexDirection: 'row', gap: 5, alignItems: 'center', height: 20 }}>
      {v.map((d, i) => (
        <Animated.View key={i} style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: '#6C6A80', opacity: d.interpolate({ inputRange: [0, 1], outputRange: [0.35, 1] }), transform: [{ translateY: d.interpolate({ inputRange: [0, 1], outputRange: [0, -4] }) }] }} />
      ))}
    </View>
  );
}

export function WhereToBuy({ item }: { item: Item }) {
  return (
    <View style={st.wtb}>
      {retailerLinks(item).map((r, i) => (
        <Pressable key={r.name} onPress={() => openStore(item, r, 'gaps')} style={({ pressed, hovered }: PS) => [st.wtbRow, i > 0 && st.wtbDiv, hovered && { backgroundColor: '#ECEDEF' }, pressed && { backgroundColor: C.pressed }]}>
          <Text style={[st.cardTitle, { flex: 1, fontFamily: F.medium }]}>{r.name}</Text>
          <Text style={[st.meta, { color: BLUE, fontFamily: F.semibold }]}>Check price ↗</Text>
        </Pressable>
      ))}
      <View style={{ paddingHorizontal: 14, paddingVertical: 10 }}><AffiliateNote /></View>
    </View>
  );
}

export function ScoreBar({ score, after }: { score: number; after?: number }) {
  return (
    <View style={st.bar}>
      {after && after > score ? <View style={[st.barFill, { width: `${after}%`, backgroundColor: '#A9C3F6', position: 'absolute' }]} /> : null}
      <View style={[st.barFill, { width: `${score}%` }]} />
    </View>
  );
}

export const st = StyleSheet.create({
  sidebar: { width: 248, backgroundColor: '#F1F3F5', paddingHorizontal: 18, paddingVertical: 28, gap: 4 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 10, paddingBottom: 24 },
  brandText: { fontFamily: F.semibold, fontSize: 17, color: C.ink },
  nav: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingHorizontal: 12, height: 48, borderRadius: 14, borderWidth: 1.5, borderColor: 'transparent' },
  navOn: { backgroundColor: '#fff' },
  navAddon: { marginTop: 12, borderTopWidth: 1, borderTopColor: '#E3E5E8', borderTopLeftRadius: 0, borderTopRightRadius: 0, paddingTop: 12, height: 56 },
  navText: { fontFamily: F.medium, fontSize: 16, color: '#2A2D36' },
  side: { width: 320, flexGrow: 0, backgroundColor: 'transparent' },
  mHeader: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, height: 52 },
  topBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 12, paddingBottom: 4, minHeight: 60 },
  menuBtn: { width: 44, height: 44, borderRadius: 22, borderWidth: 1.5, borderColor: 'transparent', backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 10, shadowOffset: { width: 0, height: 3 } },
  tip: { flexDirection: 'row', alignItems: 'center', backgroundColor: PALETTE.garnet, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 7 },
  tipArrow: { position: 'absolute', left: -4, top: '50%', marginTop: -4, width: 8, height: 8, backgroundColor: PALETTE.garnet, transform: [{ rotate: '45deg' }] },
  tipText: { fontFamily: F.semibold, fontSize: 13, color: '#fff' },
  menuScrim: { flex: 1, backgroundColor: 'rgba(20,20,24,0.28)' },
  menuPanel: { position: 'absolute', left: 0, top: 0, bottom: 0, backgroundColor: '#F8F9FA', paddingHorizontal: 16, paddingTop: 28, paddingBottom: 24, shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 24, shadowOffset: { width: 6, height: 0 } },
  wFooter: { paddingHorizontal: 72, paddingVertical: 16, borderTopWidth: 1, borderTopColor: '#E9ECF1', backgroundColor: PALETTE.pearl },
  menuHead: { fontFamily: F.semibold, fontSize: 11, letterSpacing: 0.6, textTransform: 'uppercase', color: '#8A8D98', paddingHorizontal: 12, paddingTop: 22, paddingBottom: 6 },
  menuGroup: { gap: 2, padding: 4, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.55)' },
  mFooter: { paddingHorizontal: 24, paddingTop: 12, paddingBottom: 16, backgroundColor: PALETTE.pearl, gap: 8 },
  tabbar: { flexDirection: 'row', backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: '#F0F1F3', paddingTop: 8, paddingBottom: 6 },
  tab: { flex: 1, alignItems: 'center', gap: 3 },
  tabText: { fontFamily: F.medium, fontSize: 11, color: C.gray },
  h1: { fontFamily: F.display, color: C.ink, letterSpacing: -0.5 },
  // Subheads: a lilac-grey, quieter than the title but warmer than plain grey.
  sub: { fontFamily: F.medium, fontSize: 15, lineHeight: 22, color: '#6C6A80' },
  label: { fontFamily: F.semibold, fontSize: 11, letterSpacing: 1.2, textTransform: 'uppercase', color: '#7D74B0' },
  meta: { fontFamily: F.medium, fontSize: 13, color: '#9A9EA4' },
  pill: { paddingHorizontal: 16, height: 40, borderRadius: 20, justifyContent: 'center', backgroundColor: '#fff', borderWidth: 1.5, borderColor: '#D3D6DB' },
  pillOn: { backgroundColor: PALETTE.garnet, borderColor: PALETTE.garnet },
  pillText: { fontFamily: F.medium, fontSize: 14, color: C.ink },
  btn: { height: 54, borderRadius: 18, backgroundColor: PALETTE.garnet, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 28, borderWidth: 1.5, borderColor: PALETTE.garnet },
  btnSec: { backgroundColor: '#fff', borderWidth: 1.5, borderColor: '#C9CDD3' },
  btnText: { fontFamily: F.semibold, fontSize: 16, color: '#fff' },
  chipBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 36, paddingHorizontal: 14, borderRadius: 18, borderWidth: 1.5, borderColor: '#C9CDD3', backgroundColor: '#fff', alignSelf: 'flex-start' },
  chipBtnText: { fontFamily: F.semibold, fontSize: 14, color: C.ink },
  btnSm: { height: 36, borderRadius: 12, backgroundColor: PALETTE.garnet, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14, alignSelf: 'flex-start', borderWidth: 1.5, borderColor: PALETTE.garnet },
  btnSmText: { fontFamily: F.semibold, fontSize: 13, color: '#fff' },
  // Secondary actions inside a list: a see-through darker lavender, quieter than the page's main button.
  tint: { backgroundColor: '#DADADA', borderColor: '#161616' },
  seg: { flexDirection: 'row', backgroundColor: '#EEF0F3', borderRadius: 999, padding: 4 },
  segItem: { flex: 1, height: 40, borderRadius: 999, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18, borderWidth: 1.5, borderColor: 'transparent' },
  segOn: { backgroundColor: '#fff', shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } },
  segText: { fontFamily: F.medium, fontSize: 14, color: C.gray },
  node: { width: 14, height: 14, borderRadius: 7, borderWidth: 2, borderColor: BLUE, backgroundColor: '#fff' },
  nodeEmpty: { borderColor: '#B8BEC6', borderStyle: 'dashed', borderWidth: 1.5, backgroundColor: C.bg },
  nodeOn: { width: 18, height: 18, borderRadius: 9, borderWidth: 5 },
  rail: { flex: 1, width: 2, backgroundColor: '#E1E4E8', marginTop: 2, overflow: 'hidden', borderRadius: 1 },
  stepFloat: { borderRadius: 20, shadowColor: '#5B67C9', shadowOpacity: 0.22, shadowRadius: 18, shadowOffset: { width: 0, height: 10 }, elevation: 6 },
  stepCard: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff', borderRadius: 20, paddingHorizontal: 16, paddingVertical: 14, borderWidth: 1.5, borderColor: 'transparent' },
  stepEmpty: { backgroundColor: 'transparent', borderWidth: 1.5, borderColor: '#C9CDD2', borderStyle: 'dashed' },
  stepOn: { backgroundColor: BLUE },
  skipNode: { width: 20, height: 20, borderRadius: 10, backgroundColor: '#E6E8EB', alignItems: 'center', justifyContent: 'center' },
  skipDash: { width: 8, height: 2, borderRadius: 1, backgroundColor: C.gray },
  stepQuiet: { backgroundColor: 'transparent', paddingVertical: 10 },
  stepNext: { backgroundColor: '#fff', borderWidth: 1.5, borderColor: PALETTE.icy, borderStyle: 'dashed', shadowColor: PALETTE.cobalt, shadowOpacity: 0.12, shadowRadius: 16, shadowOffset: { width: 0, height: 6 } },
  upNext: { backgroundColor: PALETTE.ice, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  upNextText: { fontFamily: F.semibold, fontSize: 11, color: BLUE },
  stepIcon: { width: 40, height: 40 },
  stepTitle: { flex: 1, fontFamily: F.semibold, fontSize: 16, color: C.ink },
  stepSub: { fontFamily: F.regular, fontSize: 14, lineHeight: 19, color: PALETTE.quiet },
  scrim: { flex: 1, backgroundColor: 'rgba(20,20,24,0.35)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: '#fff', borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, paddingBottom: 36, gap: 14 },
  dialog: { width: 540, borderRadius: 28, paddingBottom: 24 },
  sheetTitle: { flex: 1, fontFamily: F.display, fontSize: 30, color: C.ink, paddingVertical: 2, outlineStyle: 'none' } as any,
  current: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#F4F7FE', borderRadius: 16, padding: 12 },
  search: { height: 48, borderRadius: 24, borderWidth: 1, borderColor: '#E3E5E8', paddingHorizontal: 18, justifyContent: 'center' },
  searchInput: { fontFamily: F.regular, fontSize: 15, color: C.ink, outlineStyle: 'none' } as any,
  ingCta: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 16, borderWidth: 1.5, borderColor: BLUE, borderStyle: 'dashed', padding: 12, backgroundColor: '#F4F7FE' },
  msg: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#F4F5F7', borderRadius: 14, padding: 12 },
  result: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, paddingHorizontal: 6, borderRadius: 14, borderWidth: 1.5, borderColor: 'transparent' },
  resultIcon: { width: 44, height: 44, borderRadius: 12 },
  tag: { fontFamily: F.medium, fontSize: 12, color: C.gray2, backgroundColor: '#F1F3F5', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, overflow: 'hidden' },
  cardTitle: { fontFamily: F.semibold, fontSize: 15, lineHeight: 20, color: C.ink },
  gap: { backgroundColor: '#fff', borderRadius: 24, padding: 18, gap: 14, borderWidth: 2, borderColor: 'transparent' },
  gapIcon: { width: 56, height: 56, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  kind: { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  kindText: { fontFamily: F.semibold, fontSize: 11 },
  gapTitle: { fontFamily: F.semibold, fontSize: 17, color: C.ink },
  why: { fontFamily: F.regular, fontSize: 14, lineHeight: 20, color: PALETTE.quiet },
  tile: { aspectRatio: 1, borderRadius: 20, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  fit: { position: 'absolute', top: 10, left: 10, backgroundColor: '#E5F4EA', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999 },
  fitText: { fontFamily: F.semibold, fontSize: 11, color: '#1E7B45' },
  price: { fontFamily: F.semibold, fontSize: 15, color: C.ink },
  wtb: { borderRadius: 16, borderWidth: 1, borderColor: '#EEF0F3', overflow: 'hidden' },
  wtbRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 12 },
  wtbDiv: { borderTopWidth: 1, borderTopColor: '#EEF0F3' },
  bar: { height: 8, borderRadius: 4, backgroundColor: '#E6E8EB', overflow: 'hidden' },
  barFill: { height: 8, borderRadius: 4, backgroundColor: BLUE },
});

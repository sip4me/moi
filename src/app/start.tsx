import { router } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { Image, PanResponder, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import Svg, { Circle, Path, Text as SvgText } from 'react-native-svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import { INK, Key, ring, useSiteWide, WINE } from '../components/home/Site';
import { SHADES } from '../components/routine/MeCard';
import { ThemePicker } from '../components/routine/ThemePicker';
import { Logo } from '../components/ui';
import { haptic } from '../lib/haptics';
import { setRoutine, useRoutine, type Area } from '../lib/routine/model';
import { fill } from '../lib/routine/shine';
import { F } from '../theme';

/** usemoi.com/start: five quick questions before the plans, so Moi already knows what to build (after the reference:
 *  logo and Skip on top, back button and progress bar, one big question, then Next). Answers go into the routine. */

type Opt = { label: string; icon: string };
const GOALS: Opt[] = [
  { label: 'Find products that work', icon: 'M5 12.5l4.5 4.5L19 7.5' },
  { label: 'Build a routine', icon: 'M5 6h14M5 12h14M5 18h9' },
  { label: 'Recreate a look I love', icon: 'M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.6 6.7 19.4l1.2-6L3.4 9.3l6-.7z' },
  { label: 'Spend less on beauty', icon: 'M12 3v18M16.5 7.5C16 6 14.3 5 12 5c-2.8 0-4.5 1.4-4.5 3.3 0 4.6 9 2.7 9 7.4 0 1.9-1.8 3.3-4.5 3.3-2.4 0-4.1-1-4.6-2.6' },
];
const AREAS: (Opt & { key: Area })[] = [
  { key: 'skin', label: 'Skin', icon: 'M12 3c3 4 6 7.5 6 11a6 6 0 0 1-12 0c0-3.5 3-7 6-11z' },
  { key: 'makeup', label: 'Makeup', icon: 'M9 21h6M10 21V11h4v10M10.5 11l.5-7h2l.5 7' },
  { key: 'hair', label: 'Hair', icon: 'M7 21c0-6 1-11 5-15M12 21c0-6 1-10 4-13M17 21c0-4 .5-7 2-9' },
  { key: 'body', label: 'Body', icon: 'M8 4h8l-1 4H9zM9 8c-1 3-1 9 0 12h6c1-3 1-9 0-12' },
];
const PAINS: Opt[] = [
  { label: 'Products that don’t suit me', icon: 'M6 6l12 12M18 6L6 18' },
  { label: 'Too many choices', icon: 'M4 6h16M4 12h16M4 18h16' },
  { label: 'Money wasted on duds', icon: 'M3 7h18v10H3zM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z' },
  { label: 'Not sure what I’m missing', icon: 'M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14M12 17.5v.5' },
];
const SPEND = [0, 10, 25, 50, 75, 100, 150, 200, 300];
const UNUSED = [0, 1, 2, 3, 5, 8, 10, 15, 20];
/** Moi-made faces (generated, fictional people), each wearing one shade, for the "Great picks!" circles. */
const FACES: Record<string, any> = {
  Nude: require('../../assets/faces/face_nude.jpg'),
  Peach: require('../../assets/faces/face_peach.jpg'),
  Coral: require('../../assets/faces/face_coral.jpg'),
  Terracotta: require('../../assets/faces/face_terracotta.jpg'),
  Bronze: require('../../assets/faces/face_bronze.jpg'),
  Gold: require('../../assets/faces/face_gold.jpg'),
  Rose: require('../../assets/faces/face_rose.jpg'),
  Mauve: require('../../assets/faces/face_mauve.jpg'),
  Berry: require('../../assets/faces/face_berry.jpg'),
  Plum: require('../../assets/faces/face_plum.jpg'),
  Red: require('../../assets/faces/face_red.jpg'),
  Cocoa: require('../../assets/faces/face_cocoa.jpg'),
};
/** Looks matched to a shade (for now Moi-made; later, pins from Moi's Pinterest boards). */
const SHADE_LOOK: Record<string, { name: string; tags: string[] }> = {
  Nude: { name: 'Soft nude glow', tags: ['Nude lip', 'Satin', 'Everyday'] },
  Peach: { name: 'Peachy fresh', tags: ['Peach cheek', 'Dewy', 'Daytime'] },
  Coral: { name: 'Coral pop', tags: ['Coral lip', 'Glossy', 'Summer'] },
  Terracotta: { name: 'Sunbaked terracotta', tags: ['Terracotta', 'Matte', 'Warm'] },
  Bronze: { name: 'Bronzed eyes', tags: ['Bronze lid', 'Shimmer', 'Evening'] },
  Gold: { name: 'Golden hour', tags: ['Gold lid', 'Shimmer', 'Glam'] },
  Rose: { name: 'Rosy everyday', tags: ['Rose lip', 'Soft', 'Everyday'] },
  Mauve: { name: 'Mauve mood', tags: ['Mauve lip', 'Satin', 'Office'] },
  Berry: { name: 'Berry stain', tags: ['Berry lip', 'Velvet', 'Date night'] },
  Plum: { name: 'Plum noir', tags: ['Plum lip', 'Matte', 'Bold'] },
  Red: { name: 'Classic red', tags: ['Red lip', 'Matte', 'Statement'] },
  Cocoa: { name: 'Cocoa brown', tags: ['Brown lip', '90s', 'Warm'] },
};
/** Moi's Pinterest page (set EXPO_PUBLIC_PINTEREST_URL). Each look links to its pin once the boards are synced. */
const PINTEREST_URL = process.env.EXPO_PUBLIC_PINTEREST_URL ?? '';
const GOAL_LINE: Record<string, string> = {
  'Find products that work': 'with products that work for you',
  'Build a routine': 'built step by step',
  'Recreate a look I love': 'built around the looks you love',
  'Spend less on beauty': 'that only buys what you need',
};
const AVG_PRODUCT = 18; // a typical beauty product, for the "sitting on your shelf" estimate

function Icon({ d, on }: { d: string; on: boolean }) {
  return (
    <View style={{ width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? WINE : '#F6EEF1' }}>
      <Svg width={22} height={22} viewBox="0 0 24 24"><Path d={d} stroke={on ? '#FFF' : WINE} strokeWidth={1.9} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>
    </View>
  );
}

function Choice({ o, on, onPress, multi }: { o: Opt; on: boolean; onPress: () => void; multi?: boolean }) {
  return (
    <Pressable onPress={onPress} accessibilityRole={multi ? 'checkbox' : 'radio'} accessibilityState={{ checked: on }} accessibilityLabel={o.label}
      style={({ hovered, pressed, focused }: any) => ({ flexDirection: 'row', alignItems: 'center', gap: 16, padding: 14, paddingRight: 20, borderRadius: 24, backgroundColor: pressed ? '#FBF6F8' : '#FFF', borderWidth: on ? 2 : 1, borderColor: on ? WINE : hovered ? 'rgba(17,17,20,0.2)' : 'rgba(17,17,20,0.07)', shadowColor: '#2A2F45', shadowOpacity: 0.06, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, transform: [{ scale: pressed ? 0.99 : 1 }], ...ring(focused) })}>
      <Icon d={o.icon} on={on} />
      <Text style={{ flex: 1, fontFamily: F.semibold, fontSize: 18, color: '#111114' }}>{o.label}</Text>
      <View style={{ width: 26, height: 26, borderRadius: 13, borderWidth: 2, borderColor: on ? WINE : 'rgba(17,17,20,0.2)', alignItems: 'center', justifyContent: 'center', backgroundColor: on ? WINE : 'transparent' }}>
        {on ? <Svg width={14} height={14} viewBox="0 0 24 24"><Path d="M5 12.5l4.5 4.5L19 7.5" stroke="#FFF" strokeWidth={3} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg> : null}
      </View>
    </Pressable>
  );
}

/** A stepped slider (after the reference): big number on top, dots along the track, ends labelled. */
function Slider({ steps, value, onChange, show, unit, left, right }: { steps: number[]; value: number; onChange: (i: number) => void; show: (v: number) => string; unit: string; left: string; right: string }) {
  const [w, setW] = useState(1);
  const dragging = useRef(false);
  const pick = (x: number) => { const i = Math.max(0, Math.min(steps.length - 1, Math.round((x / w) * (steps.length - 1)))); if (i !== value) { haptic('select'); onChange(i); } };
  // Web: pointer events on the track (click or drag). Phones in the native app: a pan responder.
  const fromPointer = (e: any) => { const r = e.currentTarget.getBoundingClientRect(); pick(e.clientX - r.left); };
  const web = Platform.OS === 'web' ? {
    onPointerDown: (e: any) => { dragging.current = true; e.currentTarget.setPointerCapture?.(e.pointerId); fromPointer(e); },
    onPointerMove: (e: any) => { if (dragging.current) fromPointer(e); },
    onPointerUp: () => { dragging.current = false; },
  } : {};
  const x0 = useRef(0);
  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => Platform.OS !== 'web', onMoveShouldSetPanResponder: () => Platform.OS !== 'web',
    onPanResponderGrant: e => { x0.current = e.nativeEvent.locationX; pick(x0.current); },
    onPanResponderMove: (_, g) => pick(x0.current + g.dx),
  })).current;
  const pct = value / (steps.length - 1);
  return (
    <View style={{ borderRadius: 32, backgroundColor: 'rgba(255,255,255,0.85)', borderWidth: 1, borderColor: '#FFF', padding: 28, paddingBottom: 22, shadowColor: '#2A2F45', shadowOpacity: 0.07, shadowRadius: 24, shadowOffset: { width: 0, height: 10 } }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'center', gap: 8 }}>
        <Text style={{ fontFamily: F.bold, fontSize: 72, lineHeight: 80, letterSpacing: -2, color: '#111114' }}>{show(steps[value])}</Text>
        <Text style={{ fontFamily: F.medium, fontSize: 22, color: '#4A4F63' }}>{unit}</Text>
      </View>
      <View accessibilityRole="adjustable" accessibilityLabel={`${show(steps[value])} ${unit}`}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={e => onChange(Math.max(0, Math.min(steps.length - 1, value + (e.nativeEvent.actionName === 'increment' ? 1 : -1))))}
        {...({ tabIndex: 0, onKeyDown: (e: any) => { if (e.key === 'ArrowRight') onChange(Math.min(steps.length - 1, value + 1)); if (e.key === 'ArrowLeft') onChange(Math.max(0, value - 1)); } } as object)}
        onLayout={e => setW(e.nativeEvent.layout.width)} {...pan.panHandlers} {...(web as object)}
        style={{ height: 44, justifyContent: 'center', marginTop: 18, ...({ cursor: 'pointer', touchAction: 'none' } as object) }}>
        <View style={{ height: 14, borderRadius: 7, backgroundColor: '#F1EAEE' }} />
        <View style={{ position: 'absolute', left: 0, width: `${pct * 100}%`, height: 14, borderRadius: 7, backgroundColor: WINE }} />
        {steps.map((_, i) => <View key={i} pointerEvents="none" style={{ position: 'absolute', left: `${(i / (steps.length - 1)) * 100}%`, marginLeft: -2.5, width: 5, height: 5, borderRadius: 3, backgroundColor: i <= value ? 'rgba(255,255,255,0.85)' : 'rgba(158,53,80,0.25)' }} />)}
        <View pointerEvents="none" style={{ position: 'absolute', left: `${pct * 100}%`, marginLeft: -20, width: 40, height: 40, borderRadius: 20, backgroundColor: '#FFF', borderWidth: 3, borderColor: WINE, alignItems: 'center', justifyContent: 'center', shadowColor: WINE, shadowOpacity: 0.3, shadowRadius: 10 }}>
          <View style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: WINE }} />
        </View>
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 }}>
        <Text style={{ fontFamily: F.medium, fontSize: 15, color: '#6C6F7E' }}>{left}</Text>
        <Text style={{ fontFamily: F.medium, fontSize: 15, color: '#6C6F7E' }}>{right}</Text>
      </View>
    </View>
  );
}

/** "It adds up.": what they could keep, drawn as a curve that grows from a day to a year, numbers counting up. */
function Savings({ yearly, unused, spend }: { yearly: number; unused: number; spend: string }) {
  const [p, setP] = useState(0);
  React.useEffect(() => {
    let raf = 0; const t0 = Date.now(); const dur = 1600;
    const tick = () => { const k = Math.min(1, (Date.now() - t0) / dur); setP(1 - Math.pow(1 - k, 3)); if (k < 1) raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  const pts = [{ k: 'Day', v: yearly / 365 }, { k: 'Week', v: yearly / 52 }, { k: 'Month', v: yearly / 12 }, { k: 'Year', v: yearly }];
  const W = 560, H = 300, padX = 50, top = 50, base = H - 40;
  const x = (i: number) => padX + (i * (W - 2 * padX)) / 3;
  const y = (v: number) => base - (v / yearly) * (base - top);
  // A smooth curve through the four points, revealed left to right.
  const N = 60;
  const curve = Array.from({ length: N + 1 }, (_, j) => {
    const t = (j / N) * 3, i = Math.min(2, Math.floor(t)), f = t - i;
    const ease = f * f * (3 - 2 * f);
    return [x(i) + f * (x(i + 1) - x(i)), y(pts[i].v + ease * (pts[i + 1].v - pts[i].v))];
  });
  const shown = curve.slice(0, Math.max(2, Math.round(p * N) + 1));
  const d = shown.map(([a, b], j) => `${j ? 'L' : 'M'}${a.toFixed(1)} ${b.toFixed(1)}`).join(' ');
  const area = `${d} L${shown[shown.length - 1][0].toFixed(1)} ${base} L${x(0)} ${base} Z`;
  const fmt = (v: number) => (v < 10 ? `$${v.toFixed(2)}` : `$${Math.round(v).toLocaleString('en-US')}`);
  return (
    <View style={{ gap: 18 }}>
      <View style={{ borderRadius: 32, backgroundColor: 'rgba(255,255,255,0.85)', borderWidth: 1, borderColor: '#FFF', paddingVertical: 18, paddingHorizontal: 10 }}>
        <Svg width="100%" height={H} viewBox={`0 0 ${W} ${H}`} accessibilityLabel={`You could keep about ${fmt(yearly)} a year`}>
          {[0, 1, 2, 3].map(i => <Path key={i} d={`M${padX - 20} ${top + i * ((base - top) / 3)} H${W - padX + 20}`} stroke="rgba(17,17,20,0.08)" strokeDasharray="4 6" />)}
          <Path d={`M${padX - 20} ${base} H${W - padX + 20}`} stroke="rgba(17,17,20,0.18)" />
          <Path d={area} fill={WINE} opacity={0.08} />
          <Path d={d} stroke={WINE} strokeWidth={4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          {pts.map((pt, i) => {
            const on = p >= i / 3 - 0.001; if (!on) return null;
            const k = Math.min(1, p * 3 - i + 1);
            return (
              <React.Fragment key={pt.k}>
                <Circle cx={x(i)} cy={y(pt.v)} r={i === 3 ? 9 : 7} fill="#FFF" stroke={WINE} strokeWidth={3.5} />
                <SvgText x={x(i)} y={y(pt.v) - 18} fontSize={i === 3 ? 22 : 17} fontWeight="700" fontFamily="Inter_700Bold, Inter, sans-serif" fill="#111114" textAnchor="middle">{fmt(pt.v * Math.max(0, k))}</SvgText>
              </React.Fragment>
            );
          })}
          {pts.map((pt, i) => <SvgText key={pt.k} x={x(i)} y={H - 10} fontSize={16} fontFamily="Inter_500Medium, Inter, sans-serif" fill="#4A4F63" textAnchor="middle">{pt.k}</SvgText>)}
        </Svg>
      </View>
      <Text style={{ fontFamily: F.regular, fontSize: 16, lineHeight: 23, color: '#4A4F63' }}>
        About what you could keep by only buying what works for you{unused ? `, counting the ${unused} product${unused === 1 ? '' : 's'} you said sit unused at about $${AVG_PRODUCT} each` : ', counting just one skipped dud a month'}. You spend about {spend} a month on beauty.
      </Text>
    </View>
  );
}

export default function Start() {
  const wide = useSiteWide();
  const [step, setStep] = useState(0);
  const [goal, setGoal] = useState<string | null>(null);
  const [area, setArea] = useState<Area | null>(null);
  const [spend, setSpend] = useState(3);
  const [unused, setUnused] = useState(3);
  const [pains, setPains] = useState<string[]>([]);
  const [shades, setShades] = useState<string[]>([]);
  const TOTAL = 10; // five questions, what Moi found, then what they could save
  const money = (v: number) => (v >= 300 ? '$300+' : `$${v}`);
  const shelf = UNUSED[unused] * AVG_PRODUCT;
  // What they could keep in a year: the products they said go unused (about $18 each), and at least one skipped dud a month.
  const yearly = Math.max(shelf, 12 * AVG_PRODUCT);

  const save = () => {
    const sp = SPEND[spend];
    const budget = sp < 25 ? 'Under $25' : sp <= 60 ? '$25–60' : sp <= 120 ? '$60–120' : 'No limit';
    setRoutine(r => ({
      ...r, welcomed: true,
      ...(area ? { areas: [area] } : {}),
      hair: { ...r.hair, budget: r.hair.budget ?? budget },
      prefs: { ...(r.prefs ?? {}), onb_goal: goal ? [goal] : [], onb_pains: pains, onb_spend: [money(sp)], onb_unused: [String(UNUSED[unused])] },
      me: { ...(r.me ?? {}), ...(shades.length ? { shades } : {}) },
    }));
  };
  const next = () => {
    haptic();
    save(); // every answer is kept on their profile as they go
    if (step < TOTAL - 1) { setStep(step + 1); return; }
    save(); router.push('/routine/plans');
  };
  // Skip goes straight to the plans. Back from there returns to the first question.
  const skip = () => { haptic(); save(); setStep(0); router.push({ pathname: '/routine/plans', params: { from: 'skip' } }); };
  const [picked, setPicked] = useState<string | null>(null);
  const ready = [!!goal, !!area, true, true, pains.length > 0 || shades.length > 0, true, !!picked, true, true, true][step];

  const titles = [
    'What’s your beauty goal?',
    'Where should Moi start?',
    'How much do you spend on beauty a month?',
    'How many products are sitting unused?',
    'Pick your 3 favorite shades.',
    '',
    'Your 3 looks.',
    'Here’s what Moi found.',
    'It adds up.',
    'Pick your look.',
  ];
  const scroller = useRef<any>(null);
  const [full, setFull] = useState(false);
  const theme = useRoutine().theme;
  useEffect(() => { scroller.current?.scrollTo({ y: 0, animated: false }); }, [step]);
  const subs = ['', 'You can add more later.', 'Moi keeps every pick inside it.', 'Be honest. Everyone has a few.', 'Moi tunes every pick to them.', '', 'Matched to your shades. Pick one to recreate.', '', '', 'Make Moi feel like yours.'];

  return (
    <View {...fill('glass-bg')} style={{ flex: 1, backgroundColor: '#E6E7E2' }}>
      <SafeAreaView style={{ flex: 1 }}>
        <View style={{ flex: 1, width: '100%', maxWidth: 640, alignSelf: 'center', paddingTop: 18, paddingBottom: 24 }}>
          <View style={{ paddingHorizontal: wide ? 24 : 20 }}>
          {/* Logo and Skip */}
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Pressable onPress={() => router.push('/')} accessibilityRole="link" accessibilityLabel="Moi home" style={({ focused }: any) => ({ borderRadius: 8, ...ring(focused) })}>
              <Logo size={34} color="#111114" />
            </Pressable>
            <Pressable onPress={skip} accessibilityRole="button" hitSlop={10} style={({ hovered, pressed, focused }: any) => ({ paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, backgroundColor: pressed ? 'rgba(17,17,20,0.1)' : hovered ? 'rgba(17,17,20,0.05)' : 'transparent', ...ring(focused) })}>
              <Text style={{ fontFamily: F.semibold, fontSize: 16, color: INK }}>Skip</Text>
            </Pressable>
          </View>
          {/* Back and progress */}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 18 }}>
            <Pressable onPress={() => { haptic('select'); step ? setStep(step - 1) : router.back(); }} accessibilityRole="button" accessibilityLabel="Back"
              style={({ hovered, pressed, focused }: any) => ({ width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? '#EFEFF1' : '#FFF', borderWidth: 1, borderColor: hovered ? 'rgba(17,17,20,0.2)' : 'rgba(17,17,20,0.08)', ...ring(focused) })}>
              <Svg width={18} height={18} viewBox="0 0 24 24"><Path d="M15 5l-7 7 7 7" stroke="#111114" strokeWidth={2.2} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>
            </Pressable>
            <View accessibilityRole="progressbar" accessibilityValue={{ min: 1, max: TOTAL, now: step + 1 }} style={{ flex: 1, flexDirection: 'row', gap: 6 }}>
              {Array.from({ length: TOTAL }).map((_, i) => <View key={i} style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: i <= step ? WINE : 'rgba(255,255,255,0.9)' }} />)}
            </View>
          </View>
          </View>

          {/* The question scrolls; the header and the Next button stay put. */}
          <ScrollView ref={scroller} style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: wide ? 24 : 20, paddingBottom: 28 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          {titles[step] ? <Text accessibilityRole="header" style={{ fontFamily: F.display, fontSize: wide ? 52 : 40, lineHeight: wide ? 58 : 46, color: '#111114', marginTop: wide ? 48 : 34 }}>{titles[step]}</Text> : null}
          {subs[step] ? <Text style={{ fontFamily: F.regular, fontSize: 16, color: '#4A4F63', marginTop: 8 }}>{subs[step]}</Text> : null}

          <View style={{ marginTop: 28, gap: 12 }}>
            {step === 0 ? GOALS.map(o => <Choice key={o.label} o={o} on={goal === o.label} onPress={() => { haptic('select'); setGoal(o.label); }} />) : null}
            {step === 1 ? AREAS.map(o => <Choice key={o.key} o={o} on={area === o.key} onPress={() => { haptic('select'); setArea(o.key); }} />) : null}
            {step === 2 ? <Slider steps={SPEND} value={spend} onChange={setSpend} show={money} unit="a month" left="$0" right="$300+" /> : null}
            {step === 3 ? <Slider steps={UNUSED} value={unused} onChange={setUnused} show={v => (v >= 20 ? '20+' : String(v))} unit={UNUSED[unused] === 1 ? 'product' : 'products'} left="None" right="20+" /> : null}
            {step === 4 ? (
              <View style={{ borderRadius: 32, backgroundColor: 'rgba(255,255,255,0.85)', borderWidth: 1, borderColor: '#FFF', padding: 20 }}>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center' }}>
                  {SHADES.map(sh => {
                    const i = shades.indexOf(sh.name); const on = i >= 0;
                    return (
                      <Pressable key={sh.name} onPress={() => { haptic('select'); if (!on && shades.length >= 3) { setFull(true); return; } setFull(false); setShades(on ? shades.filter(x => x !== sh.name) : [...shades, sh.name]); }}
                        accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={sh.name} {...({ 'aria-checked': on } as object)}
                        style={({ hovered, pressed, focused }: any) => ({ width: 76, alignItems: 'center', gap: 6, paddingVertical: 8, borderRadius: 18, backgroundColor: on ? '#F6EEF1' : hovered ? '#F7F7F9' : 'transparent', transform: [{ scale: pressed ? 0.96 : 1 }], ...ring(focused) })}>
                        <View style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: sh.hex, borderWidth: on ? 3 : 1, borderColor: on ? '#111114' : 'rgba(0,0,0,0.08)', alignItems: 'center', justifyContent: 'center' }}>
                          {on ? <Text style={{ fontFamily: F.bold, fontSize: 15, color: '#FFF' }}>{i + 1}</Text> : null}
                        </View>
                        <Text style={{ fontFamily: on ? F.semibold : F.regular, fontSize: 12, color: '#3A3F52' }}>{sh.name}</Text>
                      </Pressable>
                    );
                  })}
                </View>
                <Text accessibilityLiveRegion="polite" style={{ fontFamily: F.medium, fontSize: 14, color: full ? WINE : '#4A4F63', textAlign: 'center', marginTop: 12 }}>
                  {full ? 'You’ve picked 3. Tap one to swap it out.' : `${shades.length} of 3 picked`}
                </Text>
                <View style={{ height: 1, backgroundColor: 'rgba(17,17,20,0.07)', marginVertical: 16 }} />
                <Text style={{ fontFamily: F.semibold, fontSize: 16, color: '#111114', marginBottom: 10 }}>What’s been hardest?</Text>
                <View style={{ gap: 8 }}>
                  {PAINS.map(o => <Choice key={o.label} o={o} multi on={pains.includes(o.label)} onPress={() => { haptic('select'); setPains(pains.includes(o.label) ? pains.filter(x => x !== o.label) : [...pains, o.label]); }} />)}
                </View>
              </View>
            ) : null}
            {/* "Great picks!": their 3 shades as glossy marbles, then into their routine (after Spotify's playlist moment). */}
            {step === 5 ? (
              <View style={{ alignItems: 'center', gap: 18, paddingTop: wide ? 120 : 90 }}>
                <View style={{ flexDirection: 'row' }} accessibilityElementsHidden importantForAccessibility="no">
                  {(shades.length ? shades : ['Rose', 'Nude', 'Berry']).slice(0, 3).map((n, i) => {
                    const hex = SHADES.find(x => x.name === n)?.hex ?? '#C96F7E';
                    return (
                      <View key={n} style={{ width: 96, height: 96, borderRadius: 48, marginLeft: i ? -24 : 0, backgroundColor: hex, borderWidth: 4, borderColor: '#F4F3EF', overflow: 'hidden', zIndex: 3 - i,
                        ...({ boxShadow: '0 10px 24px rgba(31,36,48,0.18)' } as object) }}>
                        {FACES[n] ? <Image source={FACES[n]} style={{ width: '100%', height: '100%' }} resizeMode="cover" /> : null}
                      </View>
                    );
                  })}
                </View>
                <Text accessibilityRole="header" style={{ fontFamily: F.display, fontSize: wide ? 48 : 40, color: '#111114', textAlign: 'center' }}>Great picks!</Text>
                <Text style={{ fontFamily: F.regular, fontSize: 17, lineHeight: 24, color: '#3A3F52', textAlign: 'center' }}>We’ve made a routine to get you there.</Text>
                <Pressable onPress={next} accessibilityRole="button" accessibilityLabel="Recreate this look"
                  style={({ hovered, pressed, focused }: any) => ({ marginTop: 14, height: 60, paddingHorizontal: 40, minWidth: 260, borderRadius: 30, alignItems: 'center', justifyContent: 'center',
                    backgroundColor: pressed ? '#EFEFF1' : '#FFFFFF', borderWidth: 1, borderColor: hovered ? 'rgba(17,17,20,0.25)' : 'rgba(17,17,20,0.08)', transform: [{ scale: pressed ? 0.97 : hovered ? 1.02 : 1 }],
                    ...({ boxShadow: '0 10px 28px rgba(31,36,48,0.14)', transition: 'transform .14s ease' } as object), ...ring(focused) })}>
                  <Text style={{ fontFamily: F.bold, fontSize: 19, letterSpacing: -0.3, color: '#111114' }}>Recreate this look</Text>
                </Pressable>
                <Pressable onPress={() => { haptic('select'); save(); setStep(TOTAL - 1); }} accessibilityRole="button" hitSlop={8}
                  style={({ hovered, pressed, focused }: any) => ({ paddingHorizontal: 16, paddingVertical: 8, borderRadius: 12, backgroundColor: pressed ? 'rgba(158,53,80,0.12)' : hovered ? 'rgba(158,53,80,0.06)' : 'transparent', ...ring(focused) })}>
                  <Text style={{ fontFamily: F.semibold, fontSize: 17, color: WINE }}>Not now</Text>
                </Pressable>
              </View>
            ) : null}
            {/* "Your 3 looks": matched to their shades, each from Moi's Pinterest. Pick one to recreate (no Pinterest login needed). */}
            {step === 6 ? (
              <View style={{ gap: 14, marginTop: 6 }} accessibilityRole="radiogroup">
                {(shades.length ? shades : ['Rose', 'Nude', 'Berry']).slice(0, 3).map(n => {
                  const look = SHADE_LOOK[n] ?? { name: n, tags: [n] };
                  const on = picked === n;
                  return (
                    <Pressable key={n} onPress={() => { haptic('select'); setPicked(n); setRoutine(r => ({ ...r, lookText: look.name })); }}
                      accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={`${look.name}. ${look.tags.join(', ')}`} {...({ 'aria-checked': on } as object)}
                      style={({ hovered, pressed, focused }: any) => ({ flexDirection: 'row', gap: 14, padding: 10, borderRadius: 24, backgroundColor: '#FFF', borderWidth: on ? 2.5 : 1, borderColor: on ? WINE : hovered ? 'rgba(17,17,20,0.25)' : 'rgba(17,17,20,0.08)', transform: [{ scale: pressed ? 0.99 : 1 }], ...ring(focused) })}>
                      <View style={{ width: wide ? 140 : 108, height: wide ? 170 : 132, borderRadius: 16, overflow: 'hidden', backgroundColor: SHADES.find(x => x.name === n)?.hex ?? '#DDD' }}>
                        {FACES[n] ? <Image source={FACES[n]} style={{ width: '100%', height: '100%' }} resizeMode="cover" /> : null}
                        {/* Says where it's from: Moi's Pinterest (only once the looks really come from the boards). */}
                        {PINTEREST_URL ? <View style={{ position: 'absolute', left: 6, bottom: 6, flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 7, paddingVertical: 3, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.92)' }}>
                          <Svg width={11} height={11} viewBox="0 0 24 24"><Circle cx={12} cy={12} r={11} fill="#E60023" /><Path d="M12.3 5.5c-3.6 0-5.4 2.6-5.4 4.7 0 1.3.5 2.4 1.5 2.8.2.1.3 0 .4-.2l.1-.6c.1-.2 0-.3-.1-.5-.3-.4-.5-.9-.5-1.6 0-2 1.5-3.8 4-3.8 2.2 0 3.4 1.3 3.4 3.1 0 2.4-1 4.4-2.6 4.4-.9 0-1.5-.7-1.3-1.6.2-1 .7-2.2.7-2.9 0-.7-.4-1.2-1.1-1.2-.9 0-1.6.9-1.6 2.2 0 .8.3 1.3.3 1.3l-1 4.4c-.3 1.3 0 2.9 0 3 0 .1.1.1.2 0 .1-.1 1-1.3 1.4-2.5l.5-2.1c.3.5 1 .9 1.8.9 2.4 0 4-2.2 4-5.1 0-2.2-1.9-4.3-4.7-4.3z" fill="#FFF" /></Svg>
                          <Text style={{ fontFamily: F.semibold, fontSize: 10.5, color: '#111114' }}>Pinterest</Text>
                        </View> : null}
                      </View>
                      <View style={{ flex: 1, justifyContent: 'center', gap: 8 }}>
                        <Text style={{ fontFamily: F.semibold, fontSize: 18, color: '#111114' }}>{look.name}</Text>
                        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                          {look.tags.map(t => <View key={t} style={{ paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999, backgroundColor: '#F4F1F2' }}><Text style={{ fontFamily: F.medium, fontSize: 12, color: '#4A4F63' }}>{t}</Text></View>)}
                        </View>
                        <Text style={{ fontFamily: F.semibold, fontSize: 14, color: on ? WINE : '#4A4F63' }}>{on ? '✓ Recreating this look' : 'Recreate this look'}</Text>
                        {PINTEREST_URL ? (
                          <Text accessibilityRole="link" onPress={() => { if (typeof window !== 'undefined') window.open(PINTEREST_URL, '_blank', 'noopener'); }} style={{ fontFamily: F.medium, fontSize: 12.5, color: '#4A4F63', textDecorationLine: 'underline' }}>View on Pinterest ↗</Text>
                        ) : null}
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            ) : null}
            {step === 9 ? <ThemePicker value={theme} onChange={k => setRoutine(r => (r.theme === k ? r : { ...r, theme: k }))} /> : null}
            {step === 8 ? <Savings yearly={yearly} unused={UNUSED[unused]} spend={money(SPEND[spend])} /> : null}
            {step === 7 ? (
              <View style={{ borderRadius: 32, backgroundColor: 'rgba(255,255,255,0.85)', borderWidth: 1, borderColor: '#FFF', padding: 28, gap: 18 }}>
                {shelf > 0 ? (
                  <View style={{ alignItems: 'center' }}>
                    <Text style={{ fontFamily: F.bold, fontSize: 64, letterSpacing: -2, color: WINE }}>${shelf}</Text>
                    <Text style={{ fontFamily: F.medium, fontSize: 16, color: '#4A4F63', textAlign: 'center' }}>is about what’s sitting unused on your shelf.</Text>
                  </View>
                ) : null}
                {[
                  `A ${area ?? 'beauty'} routine ${GOAL_LINE[goal ?? ''] ?? 'built around you'}`,
                  `Picks inside your ${money(SPEND[spend])} a month`,
                  shades.length ? `Every color tuned to ${shades.join(', ')}` : 'Colors tuned to your shades',
                  'Only what’s missing, so nothing else goes unused',
                ].map(t => (
                  <View key={t} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
                    <Svg width={22} height={22} viewBox="0 0 24 24"><Circle cx={12} cy={12} r={11} fill={WINE} /><Path d="M7 12.5l3.2 3.2L17 9" stroke="#FFF" strokeWidth={2.4} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>
                    <Text style={{ flex: 1, fontFamily: F.medium, fontSize: 17, color: '#111114' }}>{t}</Text>
                  </View>
                ))}
              </View>
            ) : null}
          </View>
          </ScrollView>

          <View style={{ paddingHorizontal: wide ? 24 : 20, paddingTop: 12 }}>
          {step === 5 ? null : <Key label={step === TOTAL - 1 ? 'Pick your plan' : 'Next'} height={58} wide disabled={!ready} onPress={next} chevron={step < TOTAL - 1} />}
          </View>
        </View>
      </SafeAreaView>
    </View>
  );
}

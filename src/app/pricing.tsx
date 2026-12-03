import { router } from 'expo-router';
import React from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { INK, Key, Panel, ring, SitePage, useSiteWide, WINE } from '../components/home/Site';
import { SiteFooter } from '../components/home/SiteFooter';
import { checkoutRoutine, redeemRef, useFounding, useOffer } from '../lib/routine/access';
import { ShareWeek } from '../components/routine/ShareWeek';
import { setRoutine } from '../lib/routine/model';
import { haptic } from '../lib/haptics';
import { F } from '../theme';

/** usemoi.com/pricing: three plans side by side, each with a Try Moi key (layout after the reference: icon, name, line,
 *  price, note, key, then what's included). Prices are the live Stripe prices. */

type Plan = { name: string; line: string; price: string; note: string; was?: string; plus?: string; perks: string[]; to: string; icon: 0 | 1 | 2; tag?: string };

// Plan stickers, in order: the baby bird with a rattle, the dove with a letter, then Moi's royal crown.
const STICKERS = [require('../../assets/sticker-bird-rattle.webp'), require('../../assets/sticker-dove.webp'), require('../../assets/crown-pink.png')];
const STICKER_ALT = ['A baby bird carrying a rattle', 'A dove carrying a letter', 'Moi’s royal crown'];
function Sticker({ level }: { level: 0 | 1 | 2 }) {
  return <Image source={STICKERS[level]} resizeMode="contain" style={{ width: 92, height: 80 }} accessibilityLabel={STICKER_ALT[level]} />;
}

function Check() {
  return <Svg width={18} height={18} viewBox="0 0 24 24"><Path d="M5 12.5l4.5 4.5L19 7.5" stroke={INK} strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>;
}

function Card({ p, wide }: { p: Plan; wide: boolean }) {
  return (
    <View style={{ flex: wide ? 1 : undefined, maxWidth: wide ? 400 : undefined, borderRadius: 28, padding: wide ? 32 : 26, backgroundColor: 'rgba(255,255,255,0.72)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.9)', shadowColor: '#2A2F45', shadowOpacity: 0.08, shadowRadius: 30, shadowOffset: { width: 0, height: 16 } }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <Sticker level={p.icon} />
        {p.tag ? <View style={{ paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, backgroundColor: '#F3E5CD' }}><Text style={{ fontFamily: F.semibold, fontSize: 12, color: '#7A5A1E' }}>{p.tag}</Text></View> : null}
      </View>
      <Text accessibilityRole="header" style={{ fontFamily: F.display, fontSize: 44, lineHeight: 50, color: '#111114', marginTop: 22 }}>{p.name}</Text>
      <Text style={{ fontFamily: F.regular, fontSize: 17, color: '#4A4F63', marginTop: 2 }}>{p.line}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 10, marginTop: 26 }}>
        <Text style={{ fontFamily: F.semibold, fontSize: 32, letterSpacing: -0.8, color: '#111114' }}>{p.price}</Text>
        {p.was ? <Text style={{ fontFamily: F.regular, fontSize: 16, color: '#8A8DA0', textDecorationLine: 'line-through' }}>{p.was}</Text> : null}
      </View>
      <Text style={{ fontFamily: F.regular, fontSize: 14, lineHeight: 20, color: '#5E6272', marginTop: 6, minHeight: wide ? 40 : undefined }}>{p.note}</Text>
      <View style={{ marginTop: 24 }}><Key label="Try Moi" height={52} wide onPress={() => { haptic(); router.push(p.to as any); }} /></View>
      <View style={{ height: 1, backgroundColor: 'rgba(17,17,20,0.1)', marginVertical: 26 }} />
      {p.plus ? <Text style={{ fontFamily: F.semibold, fontSize: 15, color: '#111114', marginBottom: 14 }}>{p.plus}</Text> : null}
      <View style={{ gap: 14 }}>
        {p.perks.map(k => (
          <View key={k} style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
            <View style={{ marginTop: 1 }}><Check /></View>
            <Text style={{ flex: 1, fontFamily: F.regular, fontSize: 15, lineHeight: 21, color: '#2A2F45' }}>{k}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

type Pick = 0 | 1 | 2 | 3;
const GOALS: { label: string; plan: Pick }[] = [
  { label: 'Just exploring', plan: 0 },
  { label: 'My everyday routine', plan: 2 },
  { label: 'A whole year of glow-ups', plan: 3 },
];
/** Free, Weekly, Monthly, Yearly → bird, dove, dove, crown. */
const LEVEL: (0 | 1 | 2)[] = [0, 1, 1, 2];

function Radio({ on }: { on: boolean }) {
  return (
    <View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: on ? WINE : 'rgba(17,17,20,0.25)', alignItems: 'center', justifyContent: 'center' }}>
      {on ? <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: WINE }} /> : null}
    </View>
  );
}

/** Pricing (after the reference): a goal question and the three plans as a list you pick from on the left; on the right,
 *  what the picked plan includes, its sticker in the corner, one Try Moi key and the price terms in plain words. */
export function PricingSection({ initial = 2, top, simple }: { initial?: Pick; top?: React.ReactNode; simple?: boolean }) {
  const wide = useSiteWide();
  const offer = useOffer();
  const f = useFounding();
  const founding = f?.open ?? true;
  const [pick, setPick] = React.useState<Pick>(initial);
  const [busy, setBusy] = React.useState(false);
  const [err, setErr] = React.useState('');
  // Picking a plan, any plan, is what opens the chat. Free: 4 messages and 1 scan. Royal plans: Stripe checkout.
  const go = async () => {
    haptic(); setErr('');
    redeemRef().catch(() => {}); // picked a plan: counts for the friend who shared Moi
    if (pick === 0) { setRoutine(r => ({ ...r, plan: 'free', menuSeen: false, saved: true })); router.replace('/routine/chat'); return; }
    setBusy(true);
    try {
      const r = await checkoutRoutine(pick === 3 ? 'routine_founder' : pick === 1 ? 'routine_weekly' : 'routine_standard');
      if (r === 'test') { setRoutine(x => ({ ...x, plan: 'royal' })); router.push({ pathname: '/routine/plans', params: { status: 'success' } }); }
    } catch { setErr('Checkout couldn’t open. Check your connection and try again.'); }
    setBusy(false);
  };
  const choose = (i: Pick) => { haptic('select'); setPick(i); };
  // Royal plans start with a 3-day free trial: $0 today, the first charge 3 days after they sign up.
  const charge = (() => { const d = new Date(Date.now() + 3 * 86400000); return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }); })();
  const trial = (price: string, per: string) => [<Text key="b" style={{ fontFamily: F.semibold, color: '#111114' }}>$0 today.</Text>, ` Then ${price} a ${per} from ${charge} unless you cancel.`];
  // Short on purpose: one line per plan, at most three things it includes.
  const plans = [
    { name: 'Free trial', line: '4 messages and 1 scan', price: '$0', per: '', was: undefined as string | undefined, to: '/routine/chat',
      has: ['4 messages with Moi', '1 scan of your face or a product'], not: ['Unlimited messages and scans'],
      terms: [<Text key="b" style={{ fontFamily: F.semibold, color: '#111114' }}>$0 today. </Text>, 'No card needed.'] },
    { name: 'Royal Weekly', line: 'Unlimited, week to week', price: '$7', per: '/wk', to: '/routine/plans',
      has: ['Unlimited messages and scans', 'Every gap in your routine and its fix', 'Cancel any week'], not: [],
      terms: [<Text key="b" style={{ fontFamily: F.semibold, color: '#111114' }}>$7 a week.</Text>, ' Cancel anytime.'] },
    { name: 'Royal Monthly', line: 'Unlimited messages', price: '$10', per: '/mo', to: '/routine/plans',
      has: ['Unlimited messages and scans', 'Every gap in your routine and its fix', 'Picks matched to you'], not: [],
      terms: trial('$10', 'month') },
    { name: 'Royal Yearly', line: '$38 a year', price: '$3.17', per: '/mo', badge: 'BEST VALUE', to: '/routine/plans?want=routine_founder',
      has: ['Everything in Royal', 'Save 68% on the $10 monthly price', ...(founding ? ['Database access for life (first 1,000)'] : [])], not: [],
      terms: trial('$38', 'year') },
  ];
  const p = plans[pick];
  const link = (label: string, href: string) => <Text accessibilityRole="link" onPress={() => router.push(href as any)} {...({ dataSet: { ink: 'link' } } as object)} style={{ textDecorationLine: 'underline', color: INK }}>{label}</Text>;
  const list = (
    <View accessibilityRole="radiogroup" style={{ gap: 12 }}>
      {plans.map((x, i) => {
        const on = pick === i;
        return (
          <Pressable key={x.name} onPress={() => choose(i as Pick)} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={`${x.name}, ${x.price}${x.per === '/wk' ? ' a week' : x.per ? ' a month' : ''}`}
            style={({ hovered, pressed, focused }: any) => ({ flexDirection: 'row', alignItems: 'center', gap: 16, paddingVertical: 20, paddingHorizontal: 20, borderRadius: 22, backgroundColor: pressed ? '#F6F3F5' : '#FFF', borderWidth: on ? 2.5 : 1, borderColor: on ? WINE : hovered ? 'rgba(17,17,20,0.25)' : 'rgba(17,17,20,0.08)', transform: [{ scale: pressed ? 0.99 : 1 }], ...ring(focused) })}>
            <Radio on={on} />
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: F.semibold, fontSize: 18, color: '#111114' }}>{x.name}</Text>
              <Text style={{ fontFamily: F.regular, fontSize: 14, color: '#5E6272', marginTop: 2 }}>{x.line}</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={{ fontFamily: F.semibold, fontSize: 22, letterSpacing: -0.5, color: '#111114' }}>{x.price}<Text style={{ fontFamily: F.regular, fontSize: 13, color: '#5E6272' }}>{x.per}</Text></Text>
              {x.was ? <Text style={{ fontFamily: F.regular, fontSize: 13, color: '#8A8DA0', textDecorationLine: 'line-through' }}>{x.was}/mo</Text> : null}
            </View>
            {x.badge ? (
              <View style={{ position: 'absolute', top: -11, right: 18, paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999, backgroundColor: WINE }}>
                <Text style={{ fontFamily: F.semibold, fontSize: 11, letterSpacing: 1.2, color: '#FFF' }}>{x.badge}</Text>
              </View>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
  // The in-app paywall: one column, nothing extra. Title, the three plans, what the pick includes, one key, the terms.
  if (simple) return (
    <View style={{ width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: 20, gap: 18 }}>
      {top}
      <Text accessibilityRole="header" style={{ fontFamily: F.display, fontSize: wide ? 52 : 42, lineHeight: wide ? 58 : 48, color: '#111114', marginTop: 8 }}>Pick your plan.</Text>
      <ShareWeek />
      {list}
      <View style={{ gap: 10, marginTop: 6 }}>
        <Text style={{ fontFamily: F.semibold, fontSize: 13, letterSpacing: 1.6, color: '#111114' }}>{p.name.toUpperCase()} INCLUDES</Text>
        {p.has.map(k => (
          <View key={k} style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
            <Svg width={16} height={16} viewBox="0 0 24 24"><Path d="M5 12.5l4.5 4.5L19 7.5" stroke={WINE} strokeWidth={2.6} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>
            <Text style={{ flex: 1, fontFamily: F.regular, fontSize: 16, color: '#111114' }}>{k}</Text>
          </View>
        ))}
        {p.not.map(k => (
          <View key={k} style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
            <View style={{ width: 16, alignItems: 'center' }}><View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: '#8A8DA0' }} /></View>
            <Text style={{ flex: 1, fontFamily: F.regular, fontSize: 16, color: '#8A8DA0', textDecorationLine: 'line-through' }}>{k}</Text>
          </View>
        ))}
      </View>
      <View style={{ marginTop: 10 }}><Key label={busy ? 'Opening checkout…' : 'Try Moi'} height={58} wide disabled={busy} onPress={go} /></View>
      {err ? <Text accessibilityRole="alert" style={{ fontFamily: F.medium, fontSize: 14, color: '#B3261E', textAlign: 'center' }}>{err}</Text> : null}
      <Text style={{ fontFamily: F.regular, fontSize: 15, color: '#3A3F52', textAlign: 'center' }}>{p.terms}</Text>
      <Text style={{ fontFamily: F.regular, fontSize: 12, color: '#8A8DA0', textAlign: 'center' }}>{link('Terms', '/terms')} · {link('Privacy', '/privacy')}</Text>
    </View>
  );
  return (
    <Panel id="pricing">
    <View style={{ width: '100%', alignItems: 'center', paddingHorizontal: wide ? 56 : 8 }}>
      <View style={{ width: '100%', maxWidth: 1120, paddingHorizontal: wide ? 0 : 10 }}>
        {/* The picked plan's sticker, in the section's top-right corner. */}
        <View pointerEvents="none" style={{ position: 'absolute', top: wide ? -30 : -14, right: wide ? 0 : 4 }}>
          <Image key={pick} source={STICKERS[LEVEL[pick]]} resizeMode="contain" style={{ width: wide ? 130 : 66, height: wide ? 112 : 58 }} accessibilityLabel={STICKER_ALT[LEVEL[pick]]} />
        </View>
        {top}
        <Text style={{ fontFamily: F.semibold, fontSize: 13, letterSpacing: 3, color: '#8A8DA0', textAlign: 'center', marginTop: wide ? 0 : 52 }}>PRICING</Text>
        <Text accessibilityRole="header" style={{ fontFamily: F.display, fontSize: wide ? 72 : 46, lineHeight: wide ? 80 : 52, color: WINE, textAlign: 'center', marginTop: 6 }}>Pick your plan.</Text>
        <Text style={{ fontFamily: F.display, fontSize: wide ? 24 : 20, color: INK, textAlign: 'center', marginTop: 4 }}>Start free. Go Royal later.</Text>

        <View style={{ flexDirection: wide ? 'row' : 'column', gap: wide ? 56 : 28, marginTop: wide ? 48 : 28 }}>
          {/* Left: goal question and the three plans. */}
          <View style={{ flex: wide ? 1 : undefined, gap: 14 }}>
            <Text style={{ fontFamily: F.semibold, fontSize: 17, color: '#111114', textAlign: 'center' }}>What’s your beauty goal?</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, marginBottom: 8 }}>
              {GOALS.map(g => {
                const on = pick === g.plan;
                return (
                  <Pressable key={g.label} onPress={() => choose(g.plan)} accessibilityRole="button" accessibilityState={{ selected: on }}
                    style={({ hovered, pressed, focused }: any) => ({ paddingHorizontal: 16, height: 42, borderRadius: 21, justifyContent: 'center', backgroundColor: on ? WINE : pressed ? '#E6E6EA' : hovered ? '#F4F4F6' : '#FFF', borderWidth: 1, borderColor: on ? WINE : 'rgba(17,17,20,0.1)', transform: [{ scale: pressed ? 0.97 : 1 }], ...ring(focused) })}>
                    <Text style={{ fontFamily: F.medium, fontSize: 15, color: on ? '#FFF' : '#111114' }}>{g.label}</Text>
                  </Pressable>
                );
              })}
            </View>
            <View accessibilityRole="radiogroup" style={{ gap: 12 }}>
              {plans.map((x, i) => {
                const on = pick === i;
                return (
                  <Pressable key={x.name} onPress={() => choose(i as Pick)} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={`${x.name}, ${x.price}${x.per === '/wk' ? ' a week' : x.per ? ' a month' : ''}`}
                    style={({ hovered, pressed, focused }: any) => ({ flexDirection: 'row', alignItems: 'center', gap: 16, paddingVertical: 20, paddingHorizontal: 20, borderRadius: 22, backgroundColor: pressed ? '#F6F3F5' : '#FFF', borderWidth: on ? 2.5 : 1, borderColor: on ? WINE : hovered ? 'rgba(17,17,20,0.25)' : 'rgba(17,17,20,0.08)', transform: [{ scale: pressed ? 0.99 : 1 }], ...ring(focused) })}>
                    <Radio on={on} />
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontFamily: F.semibold, fontSize: 18, color: '#111114' }}>{x.name}</Text>
                      <Text style={{ fontFamily: F.regular, fontSize: 14, color: '#5E6272', marginTop: 2 }}>{x.line}</Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={{ fontFamily: F.semibold, fontSize: 26, letterSpacing: -0.6, color: '#111114' }}>{x.price}<Text style={{ fontFamily: F.regular, fontSize: 13, color: '#5E6272' }}>{x.per}</Text></Text>
                      {x.was ? <Text style={{ fontFamily: F.regular, fontSize: 13, color: '#8A8DA0', textDecorationLine: 'line-through' }}>{x.was}/mo</Text> : null}
                    </View>
                    {x.badge ? (
                      <View style={{ position: 'absolute', top: -11, right: 18, paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999, backgroundColor: WINE }}>
                        <Text style={{ fontFamily: F.semibold, fontSize: 11, letterSpacing: 1.2, color: '#FFF' }}>{x.badge}</Text>
                      </View>
                    ) : null}
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Right: what the picked plan includes, one key and the terms. */}
          <View style={{ flex: wide ? 1 : undefined, gap: 14, justifyContent: 'center', paddingTop: wide ? 60 : 0 }}>
            <Text style={{ fontFamily: F.semibold, fontSize: 13, letterSpacing: 2.4, color: '#8A8DA0' }}><Text style={{ color: WINE }}>{p.name.toUpperCase()}</Text> INCLUDES</Text>
            <View style={{ gap: 12 }}>
              {p.has.map(k => (
                <View key={k} style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
                  <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: WINE, alignItems: 'center', justifyContent: 'center', marginTop: 1 }}><Svg width={13} height={13} viewBox="0 0 24 24"><Path d="M5 12.5l4.5 4.5L19 7.5" stroke="#FFF" strokeWidth={3} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg></View>
                  <Text style={{ flex: 1, fontFamily: F.medium, fontSize: 17, lineHeight: 24, color: '#111114' }}>{k}</Text>
                </View>
              ))}
              {p.not.map(k => (
                <View key={k} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
                  <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: 'rgba(17,17,20,0.08)', alignItems: 'center', justifyContent: 'center' }}><Svg width={10} height={10} viewBox="0 0 24 24"><Path d="M6 6l12 12M18 6L6 18" stroke="#8A8DA0" strokeWidth={3} strokeLinecap="round" /></Svg></View>
                  <Text style={{ fontFamily: F.regular, fontSize: 17, color: '#8A8DA0', textDecorationLine: 'line-through' }}>{k}</Text>
                  <View style={{ paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, backgroundColor: WINE }}><Text style={{ fontFamily: F.semibold, fontSize: 11, letterSpacing: 1, color: '#FFF' }}>ROYAL</Text></View>
                </View>
              ))}
            </View>
            <View style={{ marginTop: 14 }}><Key label={busy ? 'Opening checkout…' : 'Try Moi'} height={58} wide disabled={busy} onPress={go} /></View>
            {err ? <Text accessibilityRole="alert" style={{ fontFamily: F.medium, fontSize: 14, color: '#B3261E', textAlign: 'center' }}>{err}</Text> : null}
            <Text style={{ fontFamily: F.regular, fontSize: 16, lineHeight: 23, color: '#3A3F52', textAlign: 'center' }}>{p.terms}</Text>
            <Text style={{ fontFamily: F.regular, fontSize: 13, color: '#8A8DA0', textAlign: 'center' }}>Payments are handled by Stripe. Cancel anytime from your profile.</Text>
            <Text style={{ fontFamily: F.regular, fontSize: 13, color: '#8A8DA0', textAlign: 'center' }}>{link('Terms', '/terms')} · {link('Privacy', '/privacy')}</Text>
          </View>
        </View>
      </View>
    </View>
    </Panel>
  );
}

export default function Pricing() {
  return <SitePage current="Pricing"><PricingSection /><SiteFooter /></SitePage>;
}

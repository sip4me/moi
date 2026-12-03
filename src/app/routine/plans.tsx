import { router, useLocalSearchParams } from 'expo-router';
import Svg, { Path } from 'react-native-svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PricingSection } from '../pricing';
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Image, Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { Confetti } from '../../components/routine/Confetti';
import { celebrate } from '../../components/routine/Celebrate';
import { openPortal } from '../../lib/billing';
import { Btn, Bubble, Heading, Shell, useWide } from '../../components/routine/Kit';
import { Logo } from '../../components/ui';
import { haptic } from '../../lib/haptics';
import { checkoutRoutine, countdown, FOUNDING_CAP, refreshAccess, ROUTINE_PLANS, spinOffer, useAccess, useFounding, useOffer, type RoutinePlan } from '../../lib/routine/access';
import { useWheel, Wheel, WheelNote } from '../../components/routine/Wheel';
import { analyze, gapArea, picksFor } from '../../lib/routine/gaps';
import { shouldLine } from '../../lib/routine/looks';
import { hasInfo, lookTitle, setRoutine, useCatalog, useRoutine } from '../../lib/routine/model';
import { syncHeld } from '../../lib/routine/nudges';
import { fill } from '../../lib/routine/shine';
import { useStore } from '../../state/store';
import { LINKS } from '../../config';
import { C, F } from '../../theme';

const crown = require('../../../assets/crown-pink.png');

/** Moi Routine paywall: the full product database and picks. Yearly $38 (first 1,000 keep database access for life), monthly $10, weekly $7. */
export default function Plans() {
  const { status, plan: lastPlan, want, from } = useLocalSearchParams<{ status?: string; plan?: string; want?: string; from?: string }>();
  // Skipped the questions: offer a way back to the first one.
  const toQuestions = () => { haptic('select'); if (router.canGoBack()) router.back(); else router.replace('/start'); };
  const s = useRoutine();
  const cat = useCatalog();
  const wide = useWide();
  const a = useAccess();
  const f = useFounding();
  const founding = f?.open ?? true;
  // The launch offer leads with one plan: $4 a month.
  const pick: RoutinePlan = want === 'routine_founder' ? 'routine_founder' : 'routine_monthly'; // the pricing page can ask for yearly
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [justPaid, setJustPaid] = useState(false);
  const offer = useOffer();
  // The crown pops in on the celebration.
  const pop = useRef(new Animated.Value(0)).current;
  useEffect(() => { if (a.ok) Animated.spring(pop, { toValue: 1, friction: 4, tension: 60, useNativeDriver: true }).start(); }, [a.ok, pop]);
  useEffect(() => { if (a.ok && (status === 'success' || justPaid)) celebrate('Welcome to Royal', true); }, [a.ok, status, justPaid]);
  // Just paid: a moment of celebration, then straight into the chat, with the "Tap to explore" hint on the menu.
  useEffect(() => {
    if (!a.ok || !(status === 'success' || justPaid)) return;
    setRoutine(r => ({ ...r, plan: 'royal', menuSeen: false, saved: true }));
    const t = setTimeout(() => router.replace('/routine/chat'), 1800);
    return () => clearTimeout(t);
  }, [a.ok, status, justPaid]);
  const { account } = useStore();
  const signedIn = !!account && !account.anonymous;
  // After payment: make the account profile (the tracker's sign-up screen attaches an email or phone to this account).
  const toProfile = () => (signedIn ? router.replace('/routine/profile') : router.replace({ pathname: '/sign-in', params: { mode: 'signup', next: '/routine/profile' } }));

  // Back from Stripe: wait for the webhook to mark the subscription, then go to the report.
  const [waiting, setWaiting] = useState(status === 'success');
  const [round, setRound] = useState(0); // "Check again" starts another round of polling
  useEffect(() => {
    if (status !== 'success') return;
    let alive = true, tries = 0;
    setWaiting(true);
    const poll = async () => { await refreshAccess(); if (!alive) return; if (++tries < 15) setTimeout(poll, 1500); else setWaiting(false); };
    poll();
    return () => { alive = false; };
  }, [status, round]);
  useEffect(() => { if (a.ok && waiting) { setWaiting(false); haptic('success'); } }, [a.ok, waiting]);

  // Payment didn't go through: back from Stripe without paying, or checkout couldn't open.
  const [failed, setFailed] = useState<'' | 'cancel' | 'error'>(status === 'cancel' ? 'cancel' : '');
  const buy = async (plan?: RoutinePlan, spin = false) => {
    setBusy(true); setErr(''); setFailed('');
    try {
      const r = await checkoutRoutine(plan ?? (offer.open || pick === 'routine_founder' ? pick : 'routine_standard'), spin);
      if (r === 'test') { haptic('success'); setJustPaid(true); }
    } catch { setFailed('error'); haptic('tap'); }
    setBusy(false);
  };
  const help = () => Linking.openURL(LINKS.contact);
  const [skipDecline, setSkipDecline] = useState(false);
  // "Not now": a discount wheel first; turning that down too warns that the routine won't be kept.
  const [stage, setStage] = useState<'' | 'wheel' | 'won' | 'leave'>('');
  const [won, setWon] = useState<number | null>(null);
  const wheel = useWheel();
  const spin = async () => {
    setErr('');
    try { const r = await spinOffer(); if (r.again) { setWon(r.percent); setStage('won'); return; } wheel.spinTo(r.percent, () => { setWon(r.percent); setStage('won'); haptic('success'); }); }
    catch { setErr('The wheel couldn’t spin. Check your connection and try again.'); }
  };
  // Leaving keeps their work: Moi holds the routine and picks for 7 days (home shows "welcome back"), then starts fresh.
  const HOLD_DAYS = 7;
  const leave = () => {
    const until = Date.now() + HOLD_DAYS * 86400000;
    setRoutine(r => ({ ...r, welcomed: true, heldUntil: r.heldUntil && r.heldUntil > Date.now() ? r.heldUntil : until }));
    syncHeld(until, lookTitle(s));
    router.replace('/routine/welcome');
  };
  // Free plan: 4 messages and 1 photo scan (their face or a product), then Royal.
  const startFree = () => { haptic('select'); setRoutine(r => ({ ...r, plan: 'free' })); router.replace('/routine/chat'); };
  // Paid: nothing is held any more, it's theirs.
  useEffect(() => { if (a.ok && s.heldUntil) { setRoutine(r => ({ ...r, heldUntil: undefined })); syncHeld(null); } }, [a.ok, s.heldUntil]);

  const H = { fontFamily: F.medium, fontWeight: '500' as const, fontSize: wide ? 28 : 23, lineHeight: wide ? 33 : 28, letterSpacing: -0.7, color: '#111114', textAlign: 'center' as const };
  const G = { dataSet: { grad: 'title' } } as any; // the steel-to-ink title gradient used on every page
  const small = { fontFamily: F.regular, letterSpacing: -0.2, fontSize: 13, color: '#6C6A80', textAlign: 'center' as const };
  if (a.ok) {
    // Just paid (back from Stripe, or a test unlock): the celebration. Later visits: a calm "your plan" page.
    const fresh = status === 'success' || justPaid;
    const unlocked = ['Every gap and its fix', 'Picks matched to you', 'Your routines on any device'];
    return (
      <Shell active="plans"
        footer={<View style={{ width: wide ? 420 : '100%', gap: 12, alignItems: 'center' }}>
          <View style={{ width: '100%' }}><Btn label={hasInfo(s) ? 'See my picks' : 'Start with my goals'} onPress={() => router.replace(hasInfo(s) ? '/routine/gaps' : '/routine/about')} /></View>
          <Pressable onPress={toProfile} accessibilityRole="button" hitSlop={8}>
            <Text style={{ fontFamily: F.medium, fontWeight: '500', letterSpacing: -0.4, fontSize: 15, color: '#111114' }}>{signedIn ? 'My profile' : 'Save my account'}</Text>
          </Pressable>
        </View>}>
        {fresh ? <Confetti /> : null}
        <View style={{ alignItems: 'center', gap: 16, maxWidth: 460, alignSelf: 'center', width: '100%', paddingTop: 12 }}>
          <Animated.Image source={crown} resizeMode="contain" style={{ width: 96, height: 96, transform: [{ rotate: '-14deg' }, { scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }) }], opacity: pop }} />
          <Text {...G} style={[H, { fontSize: 26, lineHeight: 31 }]}>{a.founder ? `Founding Royal #${a.spot}` : fresh ? 'You’re Royal!' : 'Your plan is active'}</Text>
          <Text style={[small, { fontSize: 14, lineHeight: 20, color: '#4A4858' }]}>{a.test ? 'Test mode: payments aren’t on yet, so this device is unlocked.' : a.founder ? 'Payment done. Database access is yours for life, even if you cancel.' : 'Payment done. Everything is unlocked.'}</Text>
          <View style={{ alignSelf: 'stretch', gap: 10, padding: 18, borderRadius: 24, backgroundColor: 'rgba(255,255,255,0.75)', borderWidth: 0.5, borderColor: 'rgba(20,20,40,0.10)' }}>
            {unlocked.map(x => (
              <View key={x} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: '#111114', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#fff', fontSize: 12, fontWeight: '600' }}>✓</Text></View>
                <Text style={{ fontFamily: F.medium, fontWeight: '500', letterSpacing: -0.4, fontSize: 14, color: '#111114' }}>{x}</Text>
              </View>
            ))}
          </View>
          {!fresh && !a.test ? (
            <Pressable onPress={async () => { const r = await openPortal(); if (r !== 'opened') setErr('Billing isn’t available yet.'); }} accessibilityRole="button" hitSlop={8}>
              <Text style={[small, { textDecorationLine: 'underline' }]}>Manage billing</Text>
            </Pressable>
          ) : null}
          {err ? <Text style={small}>{err}</Text> : null}
        </View>
      </Shell>
    );
  }
  // Result screens: confirming, still processing, didn't go through. Same layout as the celebration.
  const textBtn = (label: string, on: () => void, danger?: boolean) => (
    <Pressable onPress={on} accessibilityRole="button" hitSlop={8}
      style={({ pressed, focused }: any) => ({ paddingVertical: 6, paddingHorizontal: 10, borderRadius: 10, opacity: pressed ? 0.6 : 1, ...(focused ? { outlineStyle: 'solid', outlineWidth: 2, outlineColor: '#5F4FC4' } : {}) } as any)}>
      {({ hovered }: any) => <Text style={{ fontFamily: F.medium, fontWeight: '500', letterSpacing: -0.4, fontSize: 15, color: danger ? '#B42318' : '#111114', textDecorationLine: hovered ? 'underline' : 'none' }}>{label}</Text>}
    </Pressable>
  );
  const result = (o: { dim?: boolean; spin?: boolean; title: string; sub: string; main?: { label: string; on: () => void; off?: boolean }; alt?: { label: string; on: () => void; danger?: boolean }; art?: React.ReactNode; note?: React.ReactNode }) => (
    <Shell active="plans" glass
      footer={o.main ? <View style={{ width: wide ? 420 : '100%', gap: 12, alignItems: 'center' }}>
        <View style={{ width: '100%' }}><Btn label={busy ? 'Opening checkout…' : o.main.label} disabled={busy || o.main.off} onPress={busy || o.main.off ? undefined : o.main.on} /></View>
        {o.alt ? textBtn(o.alt.label, o.alt.on, o.alt.danger) : null}
      </View> : undefined}>
      <View style={{ alignItems: 'center', gap: 14, maxWidth: 420, alignSelf: 'center', width: '100%', marginTop: 28, paddingVertical: 28, paddingHorizontal: 22, borderRadius: 28, backgroundColor: 'rgba(255,255,255,0.92)', borderWidth: 1, borderColor: 'rgba(17,17,20,0.08)' }}>
        {o.art ?? <Image source={crown} resizeMode="contain" style={{ width: 84, height: 84, transform: [{ rotate: '-14deg' }], opacity: o.dim ? 0.35 : 1 }} />}
        {o.spin ? <ActivityIndicator color={C.gray} /> : null}
        <Text {...G} style={[H, { fontSize: 23, lineHeight: 28 }]}>{o.title}</Text>
        <Text style={[small, { fontSize: 14, lineHeight: 20, color: '#4A4858' }]}>{o.sub}</Text>
        {o.note}
        {err && o.art ? <Text accessibilityRole="alert" style={{ fontFamily: F.semibold, fontSize: 13, color: '#B42318', textAlign: 'center' }}>{err}</Text> : null}
        {o.main && o.alt?.on !== help && !o.art && !o.alt?.danger ? <Pressable onPress={help} accessibilityRole="link" hitSlop={8}><Text style={[small, { textDecorationLine: 'underline' }]}>Need help? hello@usemoi.com</Text></Pressable> : null}
      </View>
    </Shell>
  );
  if (waiting) return result({ spin: true, title: 'Confirming your payment', sub: 'This takes a few seconds. Keep this page open.' });
  if (status === 'success') {
    // Back from Stripe as paid, but the confirmation hasn't arrived yet.
    return result({ title: 'Your payment is processing', sub: 'Stripe is still confirming it. You won’t be charged twice.', main: { label: 'Check again', on: () => setRound(n => n + 1) }, alt: { label: 'Email us', on: help } });
  }
  if ((a.declined || status === 'declined') && !failed && !skipDecline) {
    // A charge was declined: usually not enough balance, or an expired card.
    return result({
      dim: true,
      title: 'Your card was declined',
      sub: 'Your bank turned down the payment. This usually means there wasn’t enough balance or the card expired. Update your card or use another one to keep Royal.',
      main: { label: 'Update my card', on: async () => { try { const r = await openPortal(); if (r !== 'opened') buy(); } catch { setFailed('error'); } } },
      alt: { label: 'See other plans', on: () => { setSkipDecline(true); router.setParams({ status: undefined as any }); } },
    });
  }
  if (failed) {
    const again = ROUTINE_PLANS[lastPlan as RoutinePlan] ? (lastPlan as RoutinePlan) : undefined;
    return result({
      dim: true,
      title: 'Payment didn’t go through',
      sub: failed === 'error' ? 'Checkout couldn’t open. Check your connection and try again. No charge was made.' : 'No charge was made. If your card was declined, try another card. Your routine and picks are saved.',
      main: { label: 'Try again', on: () => buy(again) },
      alt: { label: 'Back to plans', on: () => { setFailed(''); router.setParams({ status: undefined as any }); } },
    });
  }

  if (stage === 'wheel') return result({
    art: <Wheel turn={wheel.turn} />, title: 'Before you go, spin for a discount', sub: 'Every slice is real: 20%, 30% or 50% off your first payment.', note: <WheelNote />,
    main: { label: wheel.spinning ? 'Spinning…' : 'Spin the wheel', on: spin, off: wheel.spinning },
    alt: wheel.spinning ? undefined : { label: 'No thanks', on: () => setStage('leave') },
  });
  if (stage === 'won' && won) {
    const base = ROUTINE_PLANS[offer.open ? pick : 'routine_standard'];
    const cents = { routine_monthly: 1000, routine_founder: 3800, routine_yearly: 3800, routine_standard: 1000, routine_weekly: 700 }[offer.open ? pick : 'routine_standard'];
    const now = `$${((cents * (100 - won)) / 10000).toFixed(2)}`;
    return result({
      art: <View style={{ paddingHorizontal: 18, paddingVertical: 10, borderRadius: 16, backgroundColor: '#111114' }}><Text style={{ fontFamily: F.semibold, fontWeight: '600', letterSpacing: -0.6, fontSize: 34, color: '#F0A6BE' }}>{`${won}% OFF`}</Text></View>,
      title: `You won ${won}% off`,
      sub: `Your first payment is ${now} instead of ${base.price}. Then ${base.price} ${cents >= 3800 ? 'a year' : 'a month'}, cancel anytime.`,
      main: { label: `Claim ${won}% off`, on: () => buy(offer.open ? pick : 'routine_standard', true) },
      alt: { label: 'No thanks', on: () => setStage('leave') },
    });
  }
  if (stage === 'leave') return result({
    dim: true, title: 'Leave for now?', sub: `We’ll hold your routine and picks for ${HOLD_DAYS} days. Royal keeps them for good, on any device.`,
    main: { label: 'Keep building', on: () => setStage(won ? 'won' : '') },
    alt: { label: 'Leave for now', on: leave },
  });

  // Not on a plan yet: the three plans (Free, Royal, Royal Yearly). Picking one, Free included, opens the chat.
  const back = from === 'skip' ? (
    <Pressable onPress={toQuestions} accessibilityRole="button" accessibilityLabel="Back to the questions"
      style={({ hovered, pressed, focused }: any) => ({ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, height: 40, paddingLeft: 10, paddingRight: 14, borderRadius: 20, backgroundColor: pressed ? '#EFEFF1' : '#FFF', borderWidth: 1, borderColor: hovered ? 'rgba(17,17,20,0.2)' : 'rgba(17,17,20,0.08)', transform: [{ scale: pressed ? 0.97 : 1 }], ...(focused ? ({ outlineStyle: 'solid', outlineWidth: 2, outlineColor: '#5F4FC4', outlineOffset: 2 } as object) : {}) })}>
      <Svg width={16} height={16} viewBox="0 0 24 24"><Path d="M15 5l-7 7 7 7" stroke="#111114" strokeWidth={2.2} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>
      <Text style={{ fontFamily: F.semibold, fontSize: 14, color: '#111114' }}>Answer the questions</Text>
    </Pressable>
  ) : null;
  return (
    <View {...fill('glass-bg')} style={{ flex: 1, backgroundColor: '#E6E7E2' }}>
      <SafeAreaView style={{ flex: 1 }}>
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingTop: 12, paddingBottom: 48 }} showsVerticalScrollIndicator={false}>
          <PricingSection simple initial={want === 'routine_founder' ? 3 : 2} top={back} />
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

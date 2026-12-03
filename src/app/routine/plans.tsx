import { router, useLocalSearchParams } from 'expo-router';
import Svg, { Path } from 'react-native-svg';
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Image, Linking, Pressable, Text, View } from 'react-native';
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

/** Moi Routine paywall: the full product database and picks. Yearly $29.74 (first 1,000 keep database access for life) or monthly $4. */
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
    const cents = { routine_monthly: 400, routine_founder: 2974, routine_yearly: 2974, routine_standard: 1000 }[offer.open ? pick : 'routine_standard'];
    const now = `$${((cents * (100 - won)) / 10000).toFixed(2)}`;
    return result({
      art: <View style={{ paddingHorizontal: 18, paddingVertical: 10, borderRadius: 16, backgroundColor: '#111114' }}><Text style={{ fontFamily: F.semibold, fontWeight: '600', letterSpacing: -0.6, fontSize: 34, color: '#F0A6BE' }}>{`${won}% OFF`}</Text></View>,
      title: `You won ${won}% off`,
      sub: `Your first payment is ${now} instead of ${base.price}. Then ${base.price} ${cents >= 2974 ? 'a year' : 'a month'}, cancel anytime.`,
      main: { label: `Claim ${won}% off`, on: () => buy(offer.open ? pick : 'routine_standard', true) },
      alt: { label: 'No thanks', on: () => setStage('leave') },
    });
  }
  if (stage === 'leave') return result({
    dim: true, title: 'Leave for now?', sub: `We’ll hold your routine and picks for ${HOLD_DAYS} days. Royal keeps them for good, on any device.`,
    main: { label: 'Keep building', on: () => setStage(won ? 'won' : '') },
    alt: { label: 'Leave for now', on: leave },
  });

  // Figma "34 · Paywall": one headline, a phone showing their own plan, one button, one price line.
  // Launch offer: 3 days from their first look at this page. After it ends, the plan is $10 a month.
  const offerOn = offer.open;
  const plan: RoutinePlan = offerOn || pick === 'routine_founder' ? pick : 'routine_standard';
  const p = ROUTINE_PLANS[plan];
  const yearly = (plan as string) === 'routine_founder';
  const off = yearly ? 75 : 60; // $29.74/yr vs $120/yr, $4/mo vs $10/mo
  // Same gaps the report shows: only ones with something to buy (clashes carry advice).
  const gaps = hasInfo(s) ? analyze(s, cat).gaps.filter(g => g.kind === 'clash' || picksFor(g, s, cat, 1).length > 0) : [];
  const fit = hasInfo(s) ? analyze(s, cat).score : 0;
  const fixed = gaps.map(g => picksFor(g, s, cat, 1)[0]?.item).filter((i): i is NonNullable<typeof i> => !!i);
  const after = hasInfo(s) ? analyze(s, cat, fixed).score : 0;
  const should = shouldLine(s, [...gaps].sort((x, y) => y.weight - x.weight), gapArea);
  return (
    <Shell active="plans"
      footer={<View style={{ width: wide ? 420 : '100%', gap: 10, alignItems: 'center' }}>
        <Text style={{ fontFamily: F.medium, fontWeight: '500', letterSpacing: -0.4, fontSize: 16, color: '#111114' }}>{`✓  ${!offerOn ? 'Unlimited searches · Cancel anytime' : yearly && founding ? 'Lifetime database access' : 'Cancel anytime'}`}</Text>
        <View style={{ width: '100%' }}><Btn label={busy ? 'Opening checkout…' : 'Continue'} disabled={busy} onPress={busy ? undefined : () => buy()} /></View>
        {textBtn('Not now', () => setStage('wheel'))}
      </View>}>
      <View style={{ alignItems: 'center', gap: 18, maxWidth: 520, alignSelf: 'center', width: '100%' }}>
        <View style={{ alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', justifyContent: from === 'skip' ? 'space-between' : 'flex-end' }}>
          {from === 'skip' ? (
            <Pressable onPress={toQuestions} accessibilityRole="button" accessibilityLabel="Back to the questions"
              style={({ hovered, pressed, focused }: any) => ({ flexDirection: 'row', alignItems: 'center', gap: 6, height: 40, paddingLeft: 10, paddingRight: 14, borderRadius: 20, backgroundColor: pressed ? '#EFEFF1' : '#FFF', borderWidth: 1, borderColor: hovered ? 'rgba(17,17,20,0.2)' : 'rgba(17,17,20,0.08)', transform: [{ scale: pressed ? 0.97 : 1 }], ...(focused ? ({ outlineStyle: 'solid', outlineWidth: 2, outlineColor: '#5F4FC4', outlineOffset: 2 } as object) : {}) })}>
              <Svg width={16} height={16} viewBox="0 0 24 24"><Path d="M15 5l-7 7 7 7" stroke="#111114" strokeWidth={2.2} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>
              <Text style={{ fontFamily: F.semibold, fontSize: 14, color: '#111114' }}>Answer the questions</Text>
            </Pressable>
          ) : null}
          <Pressable onPress={() => router.push({ pathname: '/sign-in', params: { mode: 'signin', next: '/routine/plans' } })} accessibilityRole="button" hitSlop={8}>
            <Text style={{ fontFamily: F.regular, letterSpacing: -0.2, fontSize: 14, color: '#8E9298' }}>Restore</Text>
          </Pressable>
        </View>
        {offerOn && !offer.loading ? (
          <View style={{ alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 16, borderRadius: 18, backgroundColor: '#111114' }}>
            <View style={{ paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10, backgroundColor: '#F0A6BE' }}><Text style={{ fontFamily: F.semibold, fontWeight: '600', letterSpacing: -0.6, fontSize: 14, color: '#111114' }}>{`${off}% OFF`}</Text></View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: F.medium, fontWeight: '500', letterSpacing: -0.4, fontSize: 14, color: '#fff' }}>{`Ends in ${countdown(offer.left)}`}</Text>
              <Text style={{ fontFamily: F.regular, letterSpacing: -0.2, fontSize: 12, color: 'rgba(255,255,255,0.75)' }}>Then $10/month with unlimited searches.</Text>
            </View>
          </View>
        ) : null}
        {/* Their goal first, like Cal AI's "You should lose…". */}
        {should ? (
          <View style={{ alignSelf: 'stretch', alignItems: 'center', gap: 6, paddingVertical: 14, paddingHorizontal: 16, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.75)', borderWidth: 0.5, borderColor: 'rgba(20,20,40,0.10)' }}>
            <Text style={{ fontFamily: F.medium, fontWeight: '500', fontSize: 13, letterSpacing: 0.6, color: '#6C6A80', textTransform: 'uppercase' }}>You should:</Text>
            <Text style={{ fontFamily: F.medium, fontWeight: '500', letterSpacing: -0.4, fontSize: 16, lineHeight: 21, color: '#111114', textAlign: 'center' }}>{should}</Text>
          </View>
        ) : null}
        <View style={{ alignItems: 'center' }}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}><Text {...G} style={H}>Unlock</Text><Logo size={wide ? 38 : 32} color="#111114" /><Text {...G} style={H}>to get</Text></View>
          <Text {...G} style={H}>there faster.</Text>
        </View>
        {/* Their own plan, shown on a phone. */}
        <View style={{ width: 236, borderRadius: 38, borderWidth: 9, borderColor: '#111114', backgroundColor: '#fff', paddingTop: 34, paddingBottom: 14, paddingHorizontal: 12, gap: 10, shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 24, shadowOffset: { width: 0, height: 12 } }}>
          <View style={{ position: 'absolute', top: 8, alignSelf: 'center', width: 70, height: 18, borderRadius: 9, backgroundColor: '#111114' }} />
          <View style={{ alignItems: 'center', gap: 6 }}>
            <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: '#111114', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#fff', fontSize: 12, fontWeight: '600' }}>✓</Text></View>
            <Text style={{ fontFamily: F.medium, fontWeight: '500', letterSpacing: -0.4, fontSize: 14, lineHeight: 18, color: '#111114', textAlign: 'center' }}>Your routine plan is ready!</Text>
          </View>
          <View style={{ backgroundColor: '#F4F4F7', borderRadius: 14, padding: 8, gap: 6 }}>
            <Text style={{ fontFamily: F.medium, fontWeight: '500', letterSpacing: -0.4, fontSize: 11, color: '#111114' }}>{gaps.length ? `${gaps.length} gap${gaps.length === 1 ? '' : 's'} to fix` : 'Your routine'}</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {(gaps.length ? gaps.slice(0, 4) : []).map(g => (
                <View key={g.id} style={{ width: '47%', flexGrow: 1, flexDirection: 'row', alignItems: 'center', gap: 6, padding: 6, borderRadius: 10, backgroundColor: '#fff' }}>
                  <Bubble category={g.fills[0]} size={22} />
                  <Text numberOfLines={1} style={{ flex: 1, fontFamily: F.regular, letterSpacing: -0.2, fontSize: 10, color: '#111114' }}>{g.title}</Text>
                </View>
              ))}
            </View>
            {fit ? <View style={{ gap: 4, padding: 6, borderRadius: 10, backgroundColor: '#fff' }}>
              <Text style={{ fontFamily: F.regular, letterSpacing: -0.2, fontSize: 10, color: '#111114' }}>{`Routine fit  ${after}/100`}</Text>
              <View style={{ height: 4, borderRadius: 2, backgroundColor: '#ECEEF2' }}><View style={{ height: 4, borderRadius: 2, width: `${after}%`, backgroundColor: '#3FA45B' }} /></View>
            </View> : null}
          </View>
        </View>
        <View style={{ alignItems: 'center', gap: 6 }}>
          {offerOn ? (
            <>
              <Text style={[small, { color: '#111114' }]}>
                <Text style={{ textDecorationLine: 'line-through', color: '#8E9298' }}>{yearly ? '$120/year' : '$10/month'}</Text>
                {yearly ? `  Just ${p.price}/year ($2.48/mo)` : `  Just ${p.price}/month`}
              </Text>
            </>
          ) : <Text style={small}>{`${p.price}/month · Unlimited searches`}</Text>}
        </View>
        {f && founding && yearly && offerOn ? <Text style={small}>{`${(f.left ?? FOUNDING_CAP).toLocaleString()} of ${FOUNDING_CAP.toLocaleString()} founding spots left`}</Text> : null}
        {err ? <Text style={{ fontFamily: F.semibold, fontSize: 14, color: '#A8576A' }}>{err}</Text> : null}
      </View>
    </Shell>
  );
}

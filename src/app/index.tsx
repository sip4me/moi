import { Redirect, router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Image, Platform, Pressable, Text, TextInput, View } from 'react-native';
import { INK, Key, Panel, SitePage, useSiteWide, WINE } from '../components/home/Site';
import { FaqSection } from '../components/home/FaqSection';
import { SiteFooter } from '../components/home/SiteFooter';
import { PricingSection } from './pricing';
import Svg, { Path } from 'react-native-svg';
import { oauth, type Provider } from '../lib/auth';
import { haptic } from '../lib/haptics';
import { isHydrated } from '../lib/routine/model';
import { useStore } from '../state/store';
import { F } from '../theme';

const shelf = require('../../assets/home-cherub-shelf.webp');
// Google and Apple sign-up show once they're switched on in Supabase (EXPO_PUBLIC_SOCIAL=1).
const SOCIAL = process.env.EXPO_PUBLIC_SOCIAL === '1';
// Counted from Moi's product database (December 2026): 75,084 products, 10,248 with ingredients read, 5,381 shades color-measured.
const METRIC = 'Picks from 75,000+ products.';
// The headline's pink, lit from the top: a lighter rose above, the brand wine in the middle, a deeper wine below.
const HEADLINE_GRADIENT = 'linear-gradient(180deg, #C2577A 0%, #A63A58 45%, #9E3550 60%, #7C2440 100%)';

const STEPS = [
  { n: '1', title: 'Tell Moi your goals', line: 'Hair, skin or makeup. Say what you want, or show a look you love.' },
  { n: '2', title: 'Snap your shelf', line: 'Moi reads what you already own and finds the gaps.' },
  { n: '3', title: 'Get your routine', line: 'Each step, in order, with picks that fit your hair, skin and budget.' },
];

/** usemoi.com (Figma "Home · laptop 1440 / mobile 390"): "beauty is genius", an email card, and the cherub shelf. */
function Home() {
  const wide = useSiteWide();
  const [email, setEmail] = useState('');
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const id = window.location.hash.slice(1);
    if (id) setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 350);
  }, []);
  const ok = /^\S+@\S+\.\S+$/.test(email.trim());
  const go = () => {
    if (!ok) return;
    haptic('success');
    router.push({ pathname: '/sign-in', params: { mode: 'signup', email: email.trim(), send: '1', next: '/routine/chat' } });
  };
  const link = (label: string, href: string) => (
    <Text accessibilityRole="link" onPress={() => router.push(href as any)} {...({ dataSet: { ink: 'link' } } as object)} style={{ color: INK, textDecorationLine: 'underline' }}>{label}</Text>
  );
  const [useEmail, setUseEmail] = useState(!SOCIAL);
  const [err, setErr] = useState('');
  const social = async (p: Provider) => { haptic(); setErr(''); const e = await oauth(p); if (e) setErr(e.toLowerCase().includes('not enabled') ? `${p === 'google' ? 'Google' : 'Apple'} sign-in isn’t switched on yet. Use email for now.` : e); };
  const ring = (focused?: boolean) => (focused ? ({ outlineStyle: 'solid', outlineWidth: 2, outlineColor: '#5F4FC4', outlineOffset: 3 } as object) : {});
  const socialBtn = (p: Provider) => {
    const dark = p === 'apple';
    return (
      <Pressable key={p} onPress={() => social(p)} accessibilityRole="button" accessibilityLabel={`Sign up with ${dark ? 'Apple' : 'Google'}`}
        style={({ hovered, pressed, focused }: any) => ({ height: 58, borderRadius: 29, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: dark ? (pressed ? '#222' : hovered ? '#1A1A1A' : '#000') : (pressed ? '#EFEFEF' : hovered ? '#F7F7F7' : '#FFF'), borderWidth: dark ? 0 : 1, borderColor: 'rgba(17,17,20,0.1)', transform: [{ scale: pressed ? 0.98 : 1 }], ...ring(focused) })}>
        <View style={{ position: 'absolute', left: 22 }}>
          {dark
            ? <Svg width={20} height={24} viewBox="0 0 814 1000"><Path fill="#FFF" d="M788 341c-6 4-108 62-108 190 0 148 130 200 134 202-1 3-21 72-69 142-43 62-88 124-156 124s-86-40-165-40c-77 0-104 41-166 41s-106-57-156-127C44 791 0 669 0 553 0 367 121 268 240 268c63 0 116 42 156 42 38 0 97-44 169-44 27 0 126 2 192 97zM554 167c30-35 51-84 51-133 0-7-1-14-2-20-48 2-106 32-140 73-27 31-53 80-53 130 0 8 1 15 2 18 3 1 9 2 14 2 43 0 97-29 128-70z" /></Svg>
            : <Svg width={22} height={22} viewBox="0 0 48 48"><Path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" /><Path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" /><Path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" /><Path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" /></Svg>}
        </View>
        <Text style={{ fontFamily: F.semibold, fontSize: 17, color: dark ? '#FFF' : '#111114' }}>{`Sign up with ${dark ? 'Apple' : 'Google'}`}</Text>
      </Pressable>
    );
  };
  const card = (
    <View style={{ width: '100%', maxWidth: 470, alignSelf: 'center', borderRadius: 28, padding: wide ? 29 : 24, gap: 14, backgroundColor: 'rgba(255,255,255,0.62)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.9)' }}>
      {useEmail ? <>
        <TextInput value={email} onChangeText={setEmail} onSubmitEditing={go} placeholder="Enter your email" placeholderTextColor="#8A8DA0" autoFocus={SOCIAL}
          keyboardType="email-address" autoCapitalize="none" autoComplete="email" accessibilityLabel="Your email"
          style={{ height: 56, borderRadius: 16, backgroundColor: '#FFFFFF', paddingHorizontal: 20, fontFamily: F.regular, fontSize: 16, color: '#111114', borderWidth: 1, borderColor: 'rgba(17,17,20,0.06)', ...({ outlineStyle: 'none' } as object) }} />
        <Key label="Continue with email" height={56} wide disabled={!ok} onPress={go} />
        <Text style={{ fontFamily: F.regular, fontSize: 13, color: '#5E6272', textAlign: 'center' }}>We’ll send you a code. No password needed.</Text>
      </> : <>
        {socialBtn('google')}
        {socialBtn('apple')}
      </>}
      {err ? <Text accessibilityRole="alert" style={{ fontFamily: F.medium, fontSize: 13, color: '#B42318', textAlign: 'center' }}>{err}</Text> : null}
      {SOCIAL ? <Pressable onPress={() => { haptic('select'); setErr(''); setUseEmail(v => !v); }} accessibilityRole="button" hitSlop={8} style={{ alignSelf: 'center' }}>
        {({ hovered, pressed }: any) => <Text style={{ fontFamily: F.medium, fontSize: 14, color: INK, opacity: pressed ? 0.55 : 1, textDecorationLine: hovered ? 'underline' : 'none' }}>{useEmail ? 'Use Google or Apple' : 'Use email instead'}</Text>}
      </Pressable> : null}
      <Text style={{ fontFamily: F.regular, fontSize: 12, lineHeight: 18, color: '#6C6F7E', textAlign: 'center' }}>By continuing, you agree to Moi’s {link('Terms', '/terms')} and {link('Privacy Policy', '/privacy')}.</Text>
    </View>
  );
  const media = (
    <View style={{ width: wide ? 560 : '100%', aspectRatio: 560 / 720, borderRadius: 28, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.85)', backgroundColor: '#E2E3DD' }}>
      <Image source={shelf} style={{ width: '100%', height: '100%' }} resizeMode="cover" accessibilityLabel="A carved cherub holding up a shelf with two perfume bottles" />
    </View>
  );
  return (
    <SitePage>
      <Panel first>
      <View style={{ width: '100%', maxWidth: 1440, alignSelf: 'center', paddingHorizontal: wide ? 70 : 20, flexDirection: wide ? 'row' : 'column', alignItems: 'center', justifyContent: 'space-between', gap: wide ? 40 : 24 }}>
        <View style={{ flex: wide ? 1 : undefined, maxWidth: wide ? 620 : undefined, width: '100%', alignItems: 'center' }}>
          <Text accessibilityRole="header" style={{ fontFamily: F.display, fontSize: wide ? 108 : 64, lineHeight: wide ? 118 : 76, color: WINE, textAlign: 'center', ...(Platform.OS === 'web' ? ({ backgroundImage: HEADLINE_GRADIENT, WebkitBackgroundClip: 'text', backgroundClip: 'text', WebkitTextFillColor: 'transparent', color: 'transparent', paddingBottom: 6, WebkitTextStroke: '1.2px rgba(158,53,80,0.6)' } as object) : {}) }}>Beauty is genius.</Text>
          <Text style={{ fontFamily: F.display, fontSize: wide ? 30 : 23, color: INK, marginTop: wide ? 18 : 8, textAlign: 'center' }}>Routines for every aesthetic ambition.</Text>
          <View style={{ marginTop: wide ? 26 : 18, alignItems: 'center', gap: 10, marginBottom: wide ? 44 : 24 }}>
            <Key label="Start free trial" height={52} onPress={() => router.push('/routine/chat')} />
            <Text style={{ fontFamily: F.medium, fontSize: 12, letterSpacing: 0.2, color: '#6C6F7E', textAlign: 'center' }}>{METRIC}</Text>
          </View>
          {card}
        </View>
        {media}
      </View>
      {/* How it works: three short steps (the nav's "How it works" scrolls here). */}
      </Panel>
      <Panel id="how-it-works">
      <View style={{ width: '100%', maxWidth: 760, alignSelf: 'center', paddingHorizontal: wide ? 70 : 20 }}>
        <Text accessibilityRole="header" style={{ fontFamily: F.display, fontSize: wide ? 56 : 40, color: '#111114', textAlign: 'center' }}>How it works</Text>
        <View style={{ flexDirection: 'column', gap: 14, marginTop: 28 }}>
          {STEPS.map(s => (
            <View key={s.n} style={{ flexDirection: 'row', alignItems: 'center', gap: 20, borderRadius: 24, padding: 24, backgroundColor: 'rgba(255,255,255,0.62)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.9)' }}>
              <Text style={{ fontFamily: F.display, fontSize: 44, lineHeight: 48, color: WINE, width: 34, textAlign: 'center' }}>{s.n}</Text>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={{ fontFamily: F.semibold, fontSize: 18, color: '#111114' }}>{s.title}</Text>
                <Text style={{ fontFamily: F.regular, fontSize: 15, lineHeight: 21, color: '#4A4F63' }}>{s.line}</Text>
              </View>
            </View>
          ))}
        </View>
      </View>
      </Panel>
      <PricingSection />
      <FaqSection />
      <SiteFooter />
    </SitePage>
  );
}

/** The front door. On the web: the usemoi.com home page. A tapped reminder (/?n=<id>) still goes to the tracker. */
export default function Index() {
  const { hydrated, onboarded } = useStore();
  if (Platform.OS !== 'web') {
    if (!hydrated || !isHydrated()) return null;
    return <Redirect href="/routine/welcome" />;
  }
  if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('n')) {
    if (!hydrated || !isHydrated()) return null;
    return <Redirect href={onboarded ? '/(tabs)' : '/onboarding'} />;
  }
  return <Home />;
}

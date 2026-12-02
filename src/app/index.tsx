import { Redirect, router } from 'expo-router';
import React, { useState } from 'react';
import { Image, Platform, Pressable, Text, TextInput, View } from 'react-native';
import { INK, Key, SitePage, useSiteWide, WINE } from '../components/home/Site';
import { haptic } from '../lib/haptics';
import { isHydrated } from '../lib/routine/model';
import { useStore } from '../state/store';
import { F } from '../theme';

const shelf = require('../../assets/home-cherub-shelf.webp');

const STEPS = [
  { n: '1', title: 'Tell Moi your goals', line: 'Hair, skin or makeup. Say what you want, or show a look you love.' },
  { n: '2', title: 'Snap your shelf', line: 'Moi reads what you already own and finds the gaps.' },
  { n: '3', title: 'Get your routine', line: 'Each step, in order, with picks that fit your hair, skin and budget.' },
];

/** usemoi.com (Figma "Home · laptop 1440 / mobile 390"): "beauty is genius", an email card, and the cherub shelf. */
function Home() {
  const wide = useSiteWide();
  const [email, setEmail] = useState('');
  const ok = /^\S+@\S+\.\S+$/.test(email.trim());
  const go = () => {
    if (!ok) return;
    haptic('success');
    router.push({ pathname: '/sign-in', params: { mode: 'signup', email: email.trim(), send: '1', next: '/routine/chat' } });
  };
  const link = (label: string, href: string) => (
    <Text accessibilityRole="link" onPress={() => router.push(href as any)} style={{ color: INK, textDecorationLine: 'underline' }}>{label}</Text>
  );
  const card = (
    <View style={{ width: '100%', maxWidth: 470, alignSelf: 'center', borderRadius: 28, padding: wide ? 29 : 24, gap: 14, backgroundColor: 'rgba(255,255,255,0.62)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.9)' }}>
      <TextInput value={email} onChangeText={setEmail} onSubmitEditing={go} placeholder="Enter your email" placeholderTextColor="#8A8DA0"
        keyboardType="email-address" autoCapitalize="none" autoComplete="email" accessibilityLabel="Your email"
        style={{ height: 56, borderRadius: 16, backgroundColor: '#FFFFFF', paddingHorizontal: 20, fontFamily: F.regular, fontSize: 16, color: '#111114', borderWidth: 1, borderColor: 'rgba(17,17,20,0.06)' }} />
      <Key label="Continue with email" height={56} wide disabled={!ok} onPress={go} />
      <Text style={{ fontFamily: F.regular, fontSize: 13, color: '#5E6272', textAlign: 'center' }}>We’ll send you a code. No password needed.</Text>
      <Text style={{ fontFamily: F.regular, fontSize: 12, lineHeight: 18, color: '#6C6F7E', textAlign: 'center' }}>By continuing, you agree to Moi’s {link('Terms', '/terms')} and {link('Privacy Policy', '/privacy')}.</Text>
    </View>
  );
  const media = (
    <View style={{ width: wide ? 560 : '100%', aspectRatio: 560 / 720, borderRadius: 28, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.85)', backgroundColor: '#EFE3EA' }}>
      <Image source={shelf} style={{ width: '100%', height: '100%' }} resizeMode="cover" accessibilityLabel="A carved cherub holding up a shelf with two perfume bottles" />
    </View>
  );
  return (
    <SitePage>
      <View style={{ width: '100%', maxWidth: 1440, alignSelf: 'center', paddingHorizontal: wide ? 70 : 20, marginTop: wide ? 36 : 18, flexDirection: wide ? 'row' : 'column', alignItems: 'center', justifyContent: 'space-between', gap: wide ? 40 : 24 }}>
        <View style={{ flex: wide ? 1 : undefined, maxWidth: wide ? 620 : undefined, width: '100%', alignItems: 'center' }}>
          <Text accessibilityRole="header" style={{ fontFamily: F.display, fontSize: wide ? 108 : 64, lineHeight: wide ? 112 : 70, color: WINE, textAlign: 'center' }}>beauty is genius</Text>
          <Text style={{ fontFamily: F.displayItalic, fontSize: wide ? 30 : 23, color: INK, marginTop: wide ? 18 : 8, marginBottom: wide ? 56 : 24, textAlign: 'center' }}>Yours is a routine you love.</Text>
          {card}
        </View>
        {media}
      </View>
      {/* How it works: three short steps (the nav's "How it works" scrolls here). */}
      <View nativeID="how-it-works" style={{ width: '100%', maxWidth: 1300, alignSelf: 'center', paddingHorizontal: wide ? 70 : 20, marginTop: wide ? 96 : 48 }}>
        <Text accessibilityRole="header" style={{ fontFamily: F.display, fontSize: wide ? 56 : 40, color: '#111114', textAlign: 'center' }}>How it works</Text>
        <View style={{ flexDirection: wide ? 'row' : 'column', gap: 16, marginTop: 28 }}>
          {STEPS.map(s => (
            <View key={s.n} style={{ flex: wide ? 1 : undefined, borderRadius: 24, padding: 24, gap: 8, backgroundColor: 'rgba(255,255,255,0.62)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.9)' }}>
              <Text style={{ fontFamily: F.display, fontSize: 34, color: WINE }}>{s.n}</Text>
              <Text style={{ fontFamily: F.semibold, fontSize: 18, color: '#111114' }}>{s.title}</Text>
              <Text style={{ fontFamily: F.regular, fontSize: 15, lineHeight: 21, color: '#4A4F63' }}>{s.line}</Text>
            </View>
          ))}
        </View>
        <View style={{ alignItems: 'center', marginTop: 28, gap: 14 }}>
          <Key label="Try Moi" height={52} onPress={() => router.push('/routine/chat')} />
          <Pressable onPress={() => router.push('/pricing')} accessibilityRole="link" hitSlop={8}>
            {({ hovered }: any) => <Text style={{ fontFamily: F.medium, fontSize: 15, color: INK, textDecorationLine: hovered ? 'underline' : 'none' }}>See plans</Text>}
          </Pressable>
        </View>
      </View>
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

import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Image, LayoutAnimation, Linking, Platform, Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Logo } from '../components/ui';
import { FAQ } from '../lib/legal/faq';
import { C, F } from '../theme';

// Same paper page and blue accent as the Terms and Privacy pages.
const INK = '#141413', MUTED = '#5E6272', BLUE = '#1F3FA8', PAPER = '#F6F0E6', EMAIL = 'hello@usemoi.com';
const SANS = Platform.OS === 'web' ? 'Inter_700Bold' : F.bold;
const SERIF = Platform.OS === 'web' ? 'Georgia, "Times New Roman", serif' : 'serif';
const river = require('../../assets/sticker-river.webp');
const web = Platform.OS === 'web' && typeof window !== 'undefined';
const ring = (f?: boolean) => (f ? ({ outlineStyle: 'solid', outlineWidth: 2, outlineColor: '#5F4FC4', outlineOffset: 2 } as any) : null);

/** usemoi.com/faq: "Frequently asked questions." with 8 answers that open in place. A link like /faq#are-my-photos-private opens that answer. */
export default function Faq() {
  const { width } = useWindowDimensions();
  const wide = width >= 960;
  const [open, setOpen] = useState<string | null>(null);
  const [all, setAll] = useState(false); // 3 questions first, the rest after See more
  useEffect(() => {
    if (!web) return;
    const id = decodeURIComponent(window.location.hash.replace('#', ''));
    if (FAQ.some(f => f.id === id)) { setOpen(id); if (FAQ.findIndex(f => f.id === id) >= 3) setAll(true); setTimeout(() => document.getElementById(id)?.scrollIntoView({ block: 'center' }), 80); }
  }, []);
  const toggle = (id: string) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    const next = open === id ? null : id;
    setOpen(next);
    if (web) try { window.history.replaceState(window.history.state, '', next ? `#${next}` : window.location.pathname); } catch {}
  };
  const pad = wide ? 48 : 28;
  return (
    <View style={{ flex: 1, backgroundColor: PAPER }}>
      <ScrollView style={{ width: '100%', overflow: 'hidden' } as any} contentContainerStyle={{ alignItems: 'center', paddingBottom: 80 }}>
        <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 420, overflow: 'hidden' }}>
          <Image source={river} accessibilityElementsHidden importantForAccessibility="no" resizeMode="contain" style={{ position: 'absolute', top: wide ? -200 : -120, right: wide ? -150 : -120, width: wide ? 440 : 230, height: wide ? 381 : 199, transform: [{ rotate: '-8deg' }] }} />
        </View>
        <View style={{ width: '100%', maxWidth: 960, paddingHorizontal: pad }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 24 }}>
            <Pressable onPress={() => router.push('/')} accessibilityRole="link" accessibilityLabel="Moi home" style={({ focused }: any) => ({ borderRadius: 12, ...ring(focused) })}>
              <Logo size={wide ? 40 : 32} color={C.ink} />
            </Pressable>
          </View>

          <View style={{ alignItems: 'center', gap: 12, paddingTop: wide ? 48 : 20, paddingBottom: wide ? 48 : 32 }}>
            <Text style={{ fontFamily: SANS, fontWeight: '700', fontSize: 13, letterSpacing: 2.4, color: BLUE }}>FAQ</Text>
            <Text accessibilityRole="header" style={{ fontFamily: SANS, fontWeight: '700', fontSize: wide ? 52 : 38, lineHeight: wide ? 58 : 44, letterSpacing: -1, color: INK, textAlign: 'center' }}>Frequently asked questions.</Text>
          </View>

          <View style={{ gap: wide ? 14 : 12 }}>
            {(all ? FAQ : FAQ.slice(0, 3)).map(f => {
              const on = open === f.id;
              return (
                <View key={f.id} nativeID={f.id} style={{ borderRadius: 22, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: on ? 'rgba(31,63,168,0.25)' : 'rgba(20,20,19,0.06)', shadowColor: '#5A4630', shadowOpacity: 0.06, shadowRadius: 16, shadowOffset: { width: 0, height: 6 } }}>
                  <Pressable onPress={() => toggle(f.id)} accessibilityRole="button" accessibilityState={{ expanded: on }} accessibilityLabel={f.q}
                    style={({ hovered, pressed, focused }: any) => ({ flexDirection: 'row', alignItems: 'center', gap: 16, paddingVertical: wide ? 26 : 20, paddingHorizontal: wide ? 28 : 20, borderRadius: 22, backgroundColor: pressed ? 'rgba(31,63,168,0.05)' : hovered ? 'rgba(31,63,168,0.025)' : 'transparent', ...ring(focused) })}>
                    <Text style={{ flex: 1, fontFamily: SANS, fontWeight: '700', fontSize: wide ? 20 : 17, lineHeight: wide ? 26 : 23, color: INK }}>{f.q}</Text>
                    <View style={{ width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? BLUE : '#FFFFFF', borderWidth: 1, borderColor: on ? BLUE : 'rgba(20,20,19,0.10)', shadowColor: '#000', shadowOpacity: on ? 0 : 0.08, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, transform: [{ rotate: on ? '180deg' : '0deg' }] }}>
                      <Svg width={14} height={14} viewBox="0 0 14 14"><Path d="M3 5.5l4 4 4-4" stroke={on ? '#FFFFFF' : BLUE} strokeWidth={2.2} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>
                    </View>
                  </Pressable>
                  {on ? (
                    <View style={{ paddingHorizontal: wide ? 28 : 20, paddingBottom: wide ? 26 : 20, paddingRight: wide ? 80 : 20 }}>
                      <Text style={{ fontFamily: SERIF, fontSize: wide ? 18 : 17, lineHeight: wide ? 29 : 27, color: '#2E2F36' }}>
                        {f.a.split(EMAIL).map((p, i, a) => (
                          <React.Fragment key={i}>{p}{i < a.length - 1 ? <Text accessibilityRole="link" onPress={() => Linking.openURL(`mailto:${EMAIL}`)} style={{ color: BLUE, textDecorationLine: 'underline' }}>{EMAIL}</Text> : null}</React.Fragment>
                        ))}
                      </Text>
                    </View>
                  ) : null}
                </View>
              );
            })}
          </View>

          <Pressable onPress={() => { LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut); setAll(a => !a); }} accessibilityRole="button" accessibilityState={{ expanded: all }}
            style={({ hovered, pressed, focused }: any) => ({ alignSelf: 'center', marginTop: 28, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 24, paddingVertical: 13, borderRadius: 999, backgroundColor: pressed ? 'rgba(31,63,168,0.10)' : hovered ? 'rgba(31,63,168,0.05)' : '#FFFFFF', borderWidth: 1.5, borderColor: BLUE, transform: [{ scale: pressed ? 0.97 : 1 }], ...ring(focused) })}>
            <Text style={{ fontFamily: SANS, fontWeight: '700', fontSize: 15, color: BLUE }}>{all ? 'See fewer' : `See more (${FAQ.length - 3})`}</Text>
            <Svg width={12} height={12} viewBox="0 0 12 12" style={{ transform: [{ rotate: all ? '180deg' : '0deg' }] }}><Path d="M2 4l4 4 4-4" stroke={BLUE} strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>
          </Pressable>
          <Text style={{ marginTop: 28, textAlign: 'center', fontFamily: F.medium, fontSize: 16, color: MUTED }}>
            Still have questions?{' '}
            <Text accessibilityRole="link" onPress={() => Linking.openURL(`mailto:${EMAIL}`)} style={{ fontFamily: SANS, fontWeight: '700', color: BLUE, textDecorationLine: 'underline' }}>Contact us</Text>
          </Text>
          <Text style={{ marginTop: 28, textAlign: 'center', fontFamily: F.medium, fontSize: 13, color: MUTED }}>
            <Text accessibilityRole="link" onPress={() => router.push('/terms')} style={{ textDecorationLine: 'underline' }}>Terms of Use</Text>
            {'  ·  '}
            <Text accessibilityRole="link" onPress={() => router.push('/privacy')} style={{ textDecorationLine: 'underline' }}>Privacy Policy</Text>
            {'  ·  © 2026 Moi'}
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

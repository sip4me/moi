import { router } from 'expo-router';
import React from 'react';
import { Linking, Pressable, Text, View } from 'react-native';
import { Logo } from '../ui';
import { haptic } from '../../lib/haptics';
import { F } from '../../theme';
import { go, INK, useSiteWide } from './Site';

/** usemoi.com footer: the Moi wordmark and line, then Product, Contact and Policies links, grouped the same way as the top bar. */
const COLS: { title: string; links: { label: string; to: string }[] }[] = [
  { title: 'PRODUCT', links: [
    { label: 'How it works', to: '/#how-it-works' },
    { label: 'Pricing', to: '/#pricing' },
    { label: 'FAQ', to: '/#faq' },
    { label: 'Try Moi', to: '/routine/chat' },
  ] },
  { title: 'CONTACT', links: [
    { label: 'Help & support', to: '/faq' },
    { label: 'Contact us', to: 'mailto:hello@usemoi.com' },
    { label: 'Your plan', to: '/routine/plans' },
    { label: 'Your profile', to: '/routine/profile' },
  ] },
  { title: 'POLICIES', links: [
    { label: 'Terms of Use', to: '/terms' },
    { label: 'Privacy Policy', to: '/privacy' },
    { label: 'Your privacy choices', to: '/privacy#4-rights-and-choices' },
  ] },
];

const open = (to: string) => {
  haptic('select');
  if (to.startsWith('mailto:')) { Linking.openURL(to); return; }
  if (to.startsWith('/#')) { go(to); return; }
  if (to.includes('#') && typeof window !== 'undefined') { window.location.assign(to); return; }
  router.push(to as any);
};

export function SiteFooter() {
  const wide = useSiteWide();
  const ring = (f?: boolean) => (f ? ({ outlineStyle: 'solid', outlineWidth: 2, outlineColor: '#5F4FC4', outlineOffset: 2 } as object) : {});
  return (
    <View accessibilityRole="contentinfo" style={{ width: '100%', maxWidth: 1300, alignSelf: 'center', paddingHorizontal: wide ? 70 : 20, marginTop: wide ? 110 : 64 }}>
      <View style={{ borderRadius: 32, padding: wide ? 48 : 26, backgroundColor: 'rgba(255,255,255,0.55)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.85)' }}>
        <View style={{ flexDirection: wide ? 'row' : 'column', justifyContent: 'space-between', gap: wide ? 40 : 32 }}>
          <View style={{ maxWidth: 420, gap: 14 }}>
            <Logo size={wide ? 40 : 34} color="#111114" />
            <Text style={{ fontFamily: F.regular, fontSize: 16, lineHeight: 24, color: '#4A4F63' }}>Your personal beauty analyst. Moi builds the routine that fits your hair, skin and budget.</Text>
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: wide ? 64 : 28 }}>
            {COLS.map(c => (
              <View key={c.title} style={{ gap: 14, minWidth: wide ? 150 : 130 }}>
                <Text accessibilityRole="header" style={{ fontFamily: F.semibold, fontSize: 12, letterSpacing: 2.4, color: '#8A8DA0' }}>{c.title}</Text>
                {c.links.map(l => (
                  <Pressable key={l.label} onPress={() => open(l.to)} accessibilityRole="link" accessibilityLabel={l.label} hitSlop={6}
                    style={({ focused }: any) => ({ alignSelf: 'flex-start', borderRadius: 6, ...ring(focused) })}>
                    {({ hovered, pressed }: any) => (
                      <Text style={{ fontFamily: F.regular, fontSize: 16, color: INK, opacity: pressed ? 0.5 : hovered ? 0.75 : 1, textDecorationLine: hovered ? 'underline' : 'none' }}>{l.label}</Text>
                    )}
                  </Pressable>
                ))}
              </View>
            ))}
          </View>
        </View>
        <View style={{ height: 1, backgroundColor: 'rgba(17,17,20,0.08)', marginTop: 36, marginBottom: 20 }} />
        <Text style={{ fontFamily: F.regular, fontSize: 13, color: '#8A8DA0' }}>© 2026 Moi · usemoi.com</Text>
      </View>
    </View>
  );
}

import { router } from 'expo-router';
import React, { useState } from 'react';
import { Linking, Modal, Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BrandText, Logo } from '../ui';
import { haptic } from '../../lib/haptics';
import { fill } from '../../lib/routine/shine';
import { F } from '../../theme';

/** usemoi.com site chrome (Figma "Home · laptop / mobile"): the Moi wordmark, the page links, Sign in and Get Moi.
 *  On a laptop the links sit in a row. On a phone they live under a round menu button. */

export const INK = '#2A2F45';
export const WINE = '#9E3550';
export const useSiteWide = () => useWindowDimensions().width >= 900;

/** Moi's Discord invite (set EXPO_PUBLIC_DISCORD_URL). The Community link shows once it's set. */
export const DISCORD_URL = process.env.EXPO_PUBLIC_DISCORD_URL ?? '';
/** Moi's Pinterest, where every look in the app lives (override with EXPO_PUBLIC_PINTEREST_URL). */
export const PINTEREST_URL = process.env.EXPO_PUBLIC_PINTEREST_URL || 'https://www.pinterest.com/moi_is_me/';
export const SITE_LINKS: { label: string; href: string }[] = [
  { label: 'How it works', href: '/#how-it-works' },
  { label: 'Pricing', href: '/#pricing' },
  { label: 'FAQ', href: '/#faq' },
  { label: 'Looks', href: PINTEREST_URL },
  { label: 'Contest', href: '/contest' },
  ...(DISCORD_URL ? [{ label: 'Community', href: DISCORD_URL }] : []),
];

export const go = (href: string) => {
  haptic();
  // Outside links (the Discord) open in a new tab, so the site stays open.
  if (/^https?:/.test(href)) { if (typeof window !== 'undefined') window.open(href, '_blank', 'noopener'); else Linking.openURL(href); return; }
  if (href.startsWith('/#')) {
    // On the home page the links scroll to their section; from any other page they open the home page there.
    const id = href.slice(2);
    const el = typeof document !== 'undefined' ? document.getElementById(id) : null;
    if (el && typeof window !== 'undefined' && window.location.pathname === '/') {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      try { window.history.replaceState(window.history.state, '', `#${id}`); } catch {}
      return;
    }
    if (typeof window !== 'undefined') { window.location.assign(href); return; }
    router.push('/' as any);
    return;
  }
  router.push(href as any);
};

// Focus rings show for keyboard use only (a mouse click shouldn't leave a ring on the link).
let keyboard = false;
if (typeof window !== 'undefined') {
  window.addEventListener('keydown', e => { if (e.key === 'Tab') keyboard = true; }, true);
  window.addEventListener('pointerdown', () => { keyboard = false; }, true);
}
export const ring = (focused?: boolean) => (focused && keyboard ? ({ outlineStyle: 'solid', outlineWidth: 2, outlineColor: '#5F4FC4', outlineOffset: 2 } as object) : {});

/** The silver key: the same chrome as the chat send button. */
export function Key({ label, onPress, height = 46, wide, disabled, chevron }: { label: string; onPress: () => void; height?: number; wide?: boolean; disabled?: boolean; chevron?: boolean }) {
  return (
    <Pressable {...fill('chrome-key')} onPress={disabled ? undefined : onPress} disabled={disabled} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled }}
      style={({ focused }: any) => ({ height, borderRadius: height / 2, paddingHorizontal: 26, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', backgroundColor: '#C9C9C9', alignSelf: wide ? 'stretch' : 'auto', ...ring(focused) })}>
      {/Moi$/.test(label)
        // "Try Moi" spells Moi with the real wordmark, crown and all, exactly as in the top-left logo.
        ? <BrandText text={label} size={16} weight="semibold" color="#1F1F1F" />
        : <Text style={{ fontFamily: F.semibold, fontSize: 15, color: '#1F1F1F' }}>{label}</Text>}
      {chevron ? <Text style={{ position: 'absolute', right: 22, fontFamily: F.semibold, fontSize: 18, color: '#1F1F1F' }}>›</Text> : null}
    </Pressable>
  );
}

function NavLink({ label, href, current }: { label: string; href: string; current?: boolean }) {
  return (
    <Pressable onPress={() => go(href)} accessibilityRole="link" accessibilityLabel={label} accessibilityState={{ selected: !!current }}
      style={({ hovered, pressed, focused }: any) => ({ height: 39, paddingHorizontal: 14, borderRadius: 999, justifyContent: 'center', backgroundColor: pressed ? 'rgba(17,17,20,0.12)' : hovered ? 'rgba(17,17,20,0.06)' : current ? 'rgba(255,255,255,0.85)' : 'transparent', ...ring(focused) })}>
      <Text style={{ fontFamily: F.medium, fontSize: 16, color: INK }}>{label}</Text>
    </Pressable>
  );
}

function SignIn({ big }: { big?: boolean }) {
  return (
    <Pressable onPress={() => go('/sign-in?mode=signin&next=%2Froutine%2Fchat')} accessibilityRole="button" accessibilityLabel="Sign in"
      style={({ hovered, pressed, focused }: any) => ({ height: big ? 46 : 39, paddingHorizontal: 18, borderRadius: 999, alignItems: 'center', justifyContent: 'center', flex: big ? 1 : undefined, backgroundColor: pressed ? '#F1F1F3' : hovered ? '#FFFFFF' : 'rgba(255,255,255,0.75)', borderWidth: big ? 1 : 0, borderColor: 'rgba(17,17,20,0.12)', ...ring(focused) })}>
      <Text style={{ fontFamily: F.medium, fontSize: big ? 15 : 16, color: INK }}>Sign in</Text>
    </Pressable>
  );
}

export function SiteNav({ current }: { current?: string }) {
  const wide = useSiteWide();
  const [open, setOpen] = useState(false);
  const logo = (
    <Pressable onPress={() => go('/')} accessibilityRole="link" accessibilityLabel="Moi home"
      style={({ hovered, pressed, focused }: any) => ({ opacity: pressed ? 0.6 : hovered ? 0.8 : 1, ...(wide ? {} : { height: 58, paddingHorizontal: 18, borderRadius: 29, backgroundColor: 'rgba(255,255,255,0.9)', justifyContent: 'center' }), ...ring(focused) })}>
      <Logo size={wide ? 38 : 32} color="#111114" />
    </Pressable>
  );
  if (wide) return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 70, paddingTop: 28, width: '100%', maxWidth: 1440, alignSelf: 'center' }}>
      {logo}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2, padding: 4, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.55)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.85)' }}>
        {SITE_LINKS.map(l => <NavLink key={l.label} {...l} current={current === l.label} />)}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, padding: 4, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.55)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.85)' }}>
        <SignIn />
        <Key label="Try Moi" height={42} onPress={() => go('/start')} />
      </View>
    </View>
  );
  const menuBtn = (icon: 'menu' | 'close', onPress: () => void) => (
    <Pressable {...fill('chrome-key')} onPress={onPress} accessibilityRole="button" accessibilityLabel={icon === 'menu' ? 'Open menu' : 'Close menu'} accessibilityState={{ expanded: icon === 'close' }}
      style={({ focused }: any) => ({ width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', backgroundColor: '#C9C9C9', ...ring(focused) })}>
      <Svg width={24} height={24} viewBox="0 0 24 24">
        {icon === 'menu'
          ? <Path d="M4 7h16M4 12h16M4 17h16" stroke="#1F1F1F" strokeWidth={2.2} strokeLinecap="round" />
          : <Path d="M6 6l12 12M18 6L6 18" stroke="#1F1F1F" strokeWidth={2.2} strokeLinecap="round" />}
      </Svg>
    </Pressable>
  );
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 16 }}>
      {logo}
      {menuBtn('menu', () => { haptic(); setOpen(true); })}
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable onPress={() => setOpen(false)} accessibilityLabel="Close menu" style={{ flex: 1, backgroundColor: 'rgba(40,36,48,0.28)', ...({ backdropFilter: 'blur(14px)' } as object) }}>
          <SafeAreaView style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 16 }}>
              {logo}
              {menuBtn('close', () => setOpen(false))}
            </View>
            <Pressable onPress={() => {}} style={{ marginHorizontal: 16, marginTop: 12, borderRadius: 28, backgroundColor: 'rgba(255,255,255,0.96)', paddingVertical: 8, paddingHorizontal: 8, shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 24, shadowOffset: { width: 0, height: 12 } }}>
              {SITE_LINKS.map(l => (
                <Pressable key={l.label} onPress={() => { setOpen(false); setTimeout(() => go(l.href), 60); }} accessibilityRole="link" accessibilityLabel={l.label}
                  style={({ hovered, pressed, focused }: any) => ({ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: 56, paddingHorizontal: 16, borderRadius: 18, backgroundColor: pressed ? '#F1EEF2' : hovered ? '#F7F5F8' : current === l.label ? '#F4F1F5' : 'transparent', ...ring(focused) })}>
                  <Text style={{ fontFamily: F.display, fontSize: 24, color: '#111114' }}>{l.label}</Text>
                  <Svg width={18} height={18} viewBox="0 0 24 24"><Path d="M9 6l6 6-6 6" stroke="#6C6A80" strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>
                </Pressable>
              ))}
              <View style={{ height: 1, backgroundColor: 'rgba(17,17,20,0.08)', marginHorizontal: 12, marginVertical: 8 }} />
              <View style={{ flexDirection: 'row', gap: 10, padding: 8 }}>
                <SignIn big />
                <View style={{ flex: 1 }}><Key label="Try Moi" onPress={() => { setOpen(false); go('/start'); }} wide /></View>
              </View>
            </Pressable>
          </SafeAreaView>
        </Pressable>
      </Modal>
    </View>
  );
}

/** A page section as its own soft, rounded panel, with room to breathe at the edges (after the reference). */
export function Panel({ id, first, children }: { id?: string; first?: boolean; children: React.ReactNode }) {
  const wide = useSiteWide();
  const r = wide ? 64 : 36;
  return (
    <View nativeID={id} style={{ width: '100%', maxWidth: 1500, alignSelf: 'center', paddingHorizontal: wide ? 32 : 8, marginTop: first ? (wide ? 12 : 6) : (wide ? 40 : 18) }}>
      {/* No box: just a hairline arc over the top of each section, its sides fading out as they curve down. */}
      {first ? null : (
        <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no"
          style={{ position: 'absolute', top: 0, left: wide ? 32 : 8, right: wide ? 32 : 8, height: r * 1.6, borderTopLeftRadius: r, borderTopRightRadius: r,
            borderTopWidth: 1, borderLeftWidth: 1, borderRightWidth: 1, borderColor: 'rgba(17,17,20,0.13)',
            ...({ maskImage: 'linear-gradient(to bottom, #000 0%, #000 35%, transparent 100%)', WebkitMaskImage: 'linear-gradient(to bottom, #000 0%, #000 35%, transparent 100%)' } as object) }} />
      )}
      <View style={{ paddingVertical: wide ? 72 : 36 }}>
        {children}
      </View>
    </View>
  );
}

/** A full page on the live pink-to-blue background. */
export function SitePage({ children, current }: { children: React.ReactNode; current?: string }) {
  return (
    <View {...fill('glass-bg')} style={{ flex: 1, backgroundColor: '#E6E7E2' }}>
      <SafeAreaView style={{ flex: 1, zIndex: 2 }}>
        <View style={{ zIndex: 3, paddingBottom: 10 }}><SiteNav current={current} /></View>
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1, paddingBottom: 64 }} showsVerticalScrollIndicator={false}>
          {children}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

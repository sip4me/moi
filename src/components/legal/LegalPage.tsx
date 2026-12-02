import { router } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { Image, Linking, Platform, Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { Logo } from '../ui';
import type { Block, Section } from '../../lib/legal/terms';
import { C, F } from '../../theme';

// Paper page with a blue accent. Type follows Anthropic's legal pages: bold sans headings, serif body text.
const INK = '#141413', NAVY = '#2A2F45', MUTED = '#5E6272', BLUE = '#1F3FA8', PAPER = '#F6F0E6';
const SANS = Platform.OS === 'web' ? 'Inter_700Bold' : F.bold;
const SERIF = Platform.OS === 'web' ? 'Georgia, "Times New Roman", serif' : 'serif';
const river = require('../../../assets/sticker-river.webp');
const EMAIL = 'hello@usemoi.com';
const ring = (f?: boolean) => (f ? ({ outlineStyle: 'solid', outlineWidth: 2, outlineColor: '#5F4FC4', outlineOffset: 2 } as any) : null);
const web = Platform.OS === 'web' && typeof document !== 'undefined';

/** Body text: "**Lead.**" at the start is bold; the support email is a mailto link. */
function Rich({ text, style }: { text: string; style: any }) {
  const m = text.match(/^\*\*(.+?)\*\*\s*(.*)$/s);
  const lead = m ? m[1] : '';
  const rest = m ? m[2] : text;
  const parts = rest.split(EMAIL);
  return (
    <Text style={style}>
      {lead ? <Text style={{ fontFamily: SERIF, fontWeight: '700', color: INK }}>{`${lead} `}</Text> : null}
      {parts.map((p, i) => (
        <React.Fragment key={i}>
          {p}
          {i < parts.length - 1 ? <Text accessibilityRole="link" onPress={() => Linking.openURL(`mailto:${EMAIL}`)} style={{ color: '#2B3FC8', textDecorationLine: 'underline' }}>{EMAIL}</Text> : null}
        </React.Fragment>
      ))}
    </Text>
  );
}

function BlockView({ b }: { b: Block }) {
  const body = { fontFamily: SERIF, fontSize: 17, lineHeight: 28, color: '#2E2F36' };
  if (typeof b === 'string') return <Rich text={b} style={body} />;
  const items = Array.isArray(b) ? b : b.ol;
  const numbered = !Array.isArray(b);
  return (
    <View style={{ gap: 12 }}>
      {items.map((t, i) => (
        <View key={i} style={{ flexDirection: 'row', gap: 12 }}>
          <Text style={[body, { width: numbered ? 22 : 10, color: numbered ? MUTED : BLUE, fontFamily: SERIF }]}>{numbered ? `${i + 1}.` : '•'}</Text>
          <View style={{ flex: 1 }}><Rich text={t} style={body} /></View>
        </View>
      ))}
    </View>
  );
}

/** A legal document page (Terms of Use, Privacy Policy): numbered contents on the left that link to each section, the text on the right. */
export function LegalPage({ title, effective, intro, sections, other }: { title: string; effective: string; intro: string[]; sections: Section[]; other: { label: string; href: string } }) {
  const { width } = useWindowDimensions();
  const wide = width >= 960;
  const [active, setActive] = useState<string>(sections[0]?.id ?? '');
  const hold = useRef(0); // after a jump, keep the clicked section highlighted while the page glides there

  const jump = (id: string, smooth = true) => {
    setActive(id); hold.current = Date.now() + 900;
    if (!web) return;
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' });
    try { window.history.replaceState(window.history.state, '', `#${id}`); } catch {}
  };

  // Open straight to a section when the link has one (for example /terms#6-subscriptions-billing-and-cancellation).
  useEffect(() => {
    if (!web) return;
    const id = decodeURIComponent(window.location.hash.replace('#', ''));
    if (id && sections.some(s => s.id === id)) setTimeout(() => jump(id, false), 60);
  }, []);

  // Highlight the section being read.
  const onScroll = () => {
    if (!web || Date.now() < hold.current) return;
    let cur = sections[0]?.id;
    for (const s of sections) { const el = document.getElementById(s.id); if (el && el.getBoundingClientRect().top < 160) cur = s.id; }
    if (cur && cur !== active) setActive(cur);
  };

  const header = (
        <View style={{ gap: 12 }}>
                <Text accessibilityRole="header" style={{ fontFamily: SANS, fontWeight: '700', fontSize: wide ? 56 : 40, lineHeight: wide ? 62 : 46, letterSpacing: -1, color: INK }}>{title}</Text>
                <Text style={{ fontFamily: F.medium, fontSize: 14, color: MUTED }}>{`Effective starting ${effective}`}</Text>
                <View style={{ gap: 14, marginTop: 12 }}>{intro.map((p, i) => <Rich key={i} text={p} style={{ fontFamily: SERIF, fontSize: 19, lineHeight: 31, color: '#2E2F36' }} />)}</View>
              </View>
  );

  const contents = (
    <View accessibilityRole={'navigation' as any} accessibilityLabel={`${title} sections`} style={{ gap: 2 }}>
      <Text style={{ fontFamily: F.semibold, fontSize: 12, letterSpacing: 0.8, textTransform: 'uppercase', color: '#8A8D98', paddingHorizontal: 12, paddingBottom: 8 }}>Contents</Text>
      {sections.map((s, i) => {
        const on = wide && s.id === active;
        return (
          <Pressable key={s.id} accessibilityRole="link" accessibilityLabel={`${i + 1}. ${s.title}`} accessibilityState={{ selected: on }}
            {...(web ? ({ href: `#${s.id}` } as any) : {})}
            onPress={(e: any) => { e?.preventDefault?.(); jump(s.id); }}
            style={({ hovered, pressed, focused }: any) => ({ flexDirection: 'row', gap: 12, paddingVertical: 8, paddingHorizontal: 12, borderRadius: 12, backgroundColor: on ? 'rgba(31,63,168,0.08)' : pressed ? 'rgba(255,255,255,0.6)' : hovered ? 'rgba(255,255,255,0.4)' : 'transparent', ...ring(focused) })}>
            <Text style={{ width: 22, fontFamily: F.medium, fontSize: 13, lineHeight: 20, color: on ? BLUE : '#8A8D98' }}>{String(i + 1).padStart(2, '0')}</Text>
            <Text style={{ flex: 1, fontFamily: on ? F.semibold : F.medium, fontSize: 14, lineHeight: 20, color: on ? INK : NAVY }}>{s.title}</Text>
          </Pressable>
        );
      })}
    </View>
  );

  return (
    <View style={{ flex: 1 }}>
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, backgroundColor: PAPER }} />
      <ScrollView onScroll={onScroll} scrollEventThrottle={64} contentContainerStyle={{ alignItems: 'center', paddingBottom: 80 }}>
        <Image source={river} accessibilityElementsHidden importantForAccessibility="no" resizeMode="contain" style={{ position: 'absolute', top: wide ? -200 : -120, right: wide ? -150 : -120, width: wide ? 440 : 230, height: wide ? 381 : 199, transform: [{ rotate: '-8deg' }] }} />
        <View style={{ width: '100%', maxWidth: 1200, paddingHorizontal: wide ? 48 : 20 }}>
          {/* Top bar */}
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 24 }}>
            <Pressable onPress={() => router.push('/')} accessibilityRole="link" accessibilityLabel="Moi home" style={({ focused }: any) => ({ borderRadius: 12, ...ring(focused) })}>
              <Logo size={wide ? 40 : 32} color={C.ink} />
            </Pressable>
            <Pressable onPress={() => router.push(other.href as any)} accessibilityRole="link"
              style={({ hovered, pressed, focused }: any) => ({ paddingHorizontal: 16, paddingVertical: 10, borderRadius: 999, backgroundColor: pressed ? 'rgba(255,255,255,0.9)' : hovered ? 'rgba(255,255,255,0.8)' : 'rgba(255,255,255,0.6)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.9)', ...ring(focused) })}>
              <Text style={{ fontFamily: F.semibold, fontSize: 14, color: NAVY }}>{other.label}</Text>
            </Pressable>
          </View>

          <View style={{ flexDirection: wide ? 'row' : 'column', gap: wide ? 64 : 28, alignItems: 'flex-start', paddingTop: wide ? 32 : 8 }}>
            {wide ? null : header}
            {/* Contents: sticky on laptops, a card above the text on phones */}
            <View style={[{ width: wide ? 300 : '100%' }, wide ? ({ position: 'sticky', top: 24 } as any) : { padding: 12, borderRadius: 24, backgroundColor: 'rgba(255,255,255,0.7)', borderWidth: 1, borderColor: 'rgba(20,20,19,0.08)' }]}>
              {contents}
            </View>

            {/* Document */}
            <View style={{ flex: wide ? 1 : undefined, width: wide ? undefined : '100%', maxWidth: 760, gap: 64 }}>
              {wide ? header : null}
              {sections.map((s, i) => (
                <View key={s.id} nativeID={s.id} style={{ gap: 18, paddingTop: 40, borderTopWidth: 1, borderTopColor: 'rgba(20,20,19,0.10)', scrollMarginTop: 24 } as any}>
                  <Pressable {...(web ? ({ href: `#${s.id}` } as any) : {})} onPress={(e: any) => { e?.preventDefault?.(); jump(s.id); }} accessibilityRole="header"
                    style={({ focused }: any) => ({ flexDirection: 'row', alignItems: 'baseline', gap: 12, borderRadius: 8, ...ring(focused) })}>
                    <Text style={{ fontFamily: SANS, fontWeight: '700', fontSize: 15, color: BLUE }}>{String(i + 1).padStart(2, '0')}</Text>
                    <Text style={{ flex: 1, fontFamily: SANS, fontWeight: '700', fontSize: wide ? 28 : 24, lineHeight: wide ? 34 : 30, letterSpacing: -0.3, color: INK }}>{s.title}</Text>
                  </Pressable>
                  {s.body.map((b, j) => <BlockView key={j} b={b} />)}
                </View>
              ))}
              <Text style={{ fontFamily: F.medium, fontSize: 13, color: MUTED }}>© 2026 Moi · hello@usemoi.com</Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

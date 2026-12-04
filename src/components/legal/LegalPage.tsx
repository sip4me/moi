import { router } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { Image, Linking, Modal, Platform, Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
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
  const isTerms = title.startsWith('Terms');
  const pair = isTerms || title.startsWith('Privacy'); // Terms and Privacy share a tab switch on phones; other pages get a plain link
  const { width } = useWindowDimensions();
  const wide = width >= 960;
  const [active, setActive] = useState<string>(sections[0]?.id ?? '');
  const [pill, setPill] = useState(false); // phones: the section pill shows once the contents list is scrolled past
  const [sheet, setSheet] = useState(false);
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
    if (web && !wide) { const c = document.getElementById('legal-contents'); const show = !!c && c.getBoundingClientRect().bottom < 0; if (show !== pill) setPill(show); }
    if (!web || Date.now() < hold.current) return;
    let cur = sections[0]?.id;
    for (const s of sections) { const el = document.getElementById(s.id); if (el && el.getBoundingClientRect().top < window.innerHeight * 0.4) cur = s.id; }
    if (cur && cur !== active) setActive(cur);
  };

  const header = (
        <View style={{ gap: 12 }}>
                <Text accessibilityRole="header" style={{ fontFamily: SANS, fontWeight: '700', fontSize: wide ? 56 : 40, lineHeight: wide ? 62 : 46, letterSpacing: -1, color: INK }}>{title}</Text>
                <Text style={{ fontFamily: F.medium, fontSize: 14, color: MUTED }}>{`Effective starting ${effective}`}</Text>
                <View style={{ gap: 14, marginTop: 12 }}>{intro.map((p, i) => <Rich key={i} text={p} style={{ fontFamily: SERIF, fontSize: wide ? 19 : 18, lineHeight: wide ? 31 : 29, color: '#2E2F36' }} />)}</View>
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
      <ScrollView style={{ width: '100%', flex: 1, overflowX: 'hidden' } as any} onScroll={onScroll} scrollEventThrottle={64} contentContainerStyle={{ alignItems: 'center', paddingBottom: 80 }}>
        <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 420, overflow: 'hidden' }}>
          <Image source={river} accessibilityElementsHidden importantForAccessibility="no" resizeMode="contain" style={{ position: 'absolute', top: wide ? -200 : -120, right: wide ? -150 : -120, width: wide ? 440 : 230, height: wide ? 381 : 199, transform: [{ rotate: '-8deg' }] }} />
        </View>
        <View style={{ width: '100%', maxWidth: 1200, paddingHorizontal: wide ? 48 : 28 }}>
          {/* Top bar */}
          <View nativeID="legal-top" style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 24 }}>
            <Pressable onPress={() => router.push('/')} accessibilityRole="link" accessibilityLabel="Moi home" style={({ focused }: any) => ({ borderRadius: 12, ...ring(focused) })}>
              <Logo size={wide ? 40 : 32} color={C.ink} />
            </Pressable>
            {wide || !pair ? (
              <Pressable onPress={() => router.push(other.href as any)} accessibilityRole="link"
                style={({ hovered, pressed, focused }: any) => ({ paddingHorizontal: 16, paddingVertical: 10, borderRadius: 999, backgroundColor: pressed ? 'rgba(255,255,255,0.9)' : hovered ? 'rgba(255,255,255,0.8)' : 'rgba(255,255,255,0.6)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.9)', ...ring(focused) })}>
                <Text style={{ fontFamily: F.semibold, fontSize: 14, color: NAVY }}>{other.label}</Text>
              </Pressable>
            ) : (
              <View accessibilityRole={'tablist' as any} style={{ flexDirection: 'row', padding: 3, borderRadius: 999, backgroundColor: 'rgba(20,20,19,0.06)' }}>
                {[['Terms', '/terms'], ['Privacy', '/privacy']].map(([l, h]) => {
                  const on = (l === 'Terms') === isTerms;
                  return (
                    <Pressable key={l} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => { if (!on) router.replace(h as any); }}
                      style={({ pressed, focused }: any) => ({ paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, backgroundColor: on ? '#FFFFFF' : pressed ? 'rgba(255,255,255,0.6)' : 'transparent', ...ring(focused) })}>
                      <Text style={{ fontFamily: SANS, fontWeight: '700', fontSize: 13, color: on ? INK : MUTED }}>{l}</Text>
                    </Pressable>
                  );
                })}
              </View>
            )}
          </View>

          <View style={{ flexDirection: wide ? 'row' : 'column', gap: wide ? 64 : 28, alignItems: 'flex-start', paddingTop: wide ? 32 : 8 }}>
            {wide ? null : header}
            {/* Contents: sticky on laptops, a card above the text on phones */}
            <View nativeID="legal-contents" style={[{ width: wide ? 300 : '100%' }, wide ? ({ position: 'sticky', top: 24 } as any) : { padding: 12, borderRadius: 24, backgroundColor: 'rgba(255,255,255,0.7)', borderWidth: 1, borderColor: 'rgba(20,20,19,0.08)' }]}>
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
              <View style={{ gap: 10, paddingTop: 28, borderTopWidth: 1, borderTopColor: 'rgba(20,20,19,0.10)', paddingBottom: wide ? 0 : 60 }}>
                <Text style={{ fontFamily: SANS, fontWeight: '700', fontSize: 15, color: INK }}>{isTerms ? 'Also read our Privacy Policy' : 'Also read our Terms of Use'}</Text>
                <Pressable onPress={() => router.push(other.href as any)} accessibilityRole="link" style={({ focused }: any) => ({ alignSelf: 'flex-start', borderRadius: 6, ...ring(focused) })}>
                  <Text style={{ fontFamily: SERIF, fontSize: 17, color: BLUE, textDecorationLine: 'underline' }}>{isTerms ? 'Privacy Policy' : 'Terms of Use'}</Text>
                </Pressable>
                <Text style={{ fontFamily: F.medium, fontSize: 13, color: MUTED, marginTop: 8 }}>© 2026 Moi · hello@usemoi.com</Text>
              </View>
            </View>
          </View>
        </View>
      </ScrollView>
      {!wide && pill ? (
        <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: 20, alignItems: 'center', paddingHorizontal: 24 }}>
          <Pressable onPress={() => setSheet(true)} accessibilityRole="button" accessibilityLabel={`Sections. Now reading ${sections.findIndex(x => x.id === active) + 1}. ${sections.find(x => x.id === active)?.title ?? ''}`}
            style={({ pressed, focused }: any) => ({ maxWidth: '100%', flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 16, paddingRight: 18, height: 48, borderRadius: 24, backgroundColor: pressed ? '#2A2F45' : INK, shadowColor: '#000', shadowOpacity: 0.22, shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, transform: [{ scale: pressed ? 0.97 : 1 }], ...ring(focused) })}>
            <Text style={{ fontFamily: SANS, fontWeight: '700', fontSize: 13, color: '#9DB4EE' }}>{String(sections.findIndex(x => x.id === active) + 1).padStart(2, '0')}</Text>
            <Text numberOfLines={1} style={{ flexShrink: 1, fontFamily: SANS, fontWeight: '700', fontSize: 14, color: '#FFFFFF' }}>{sections.find(x => x.id === active)?.title}</Text>
            <Text style={{ fontFamily: SANS, fontWeight: '700', fontSize: 14, color: 'rgba(255,255,255,0.7)' }}>{'⌃'}</Text>
          </Pressable>
        </View>
      ) : null}
      <Modal visible={sheet} transparent animationType="slide" onRequestClose={() => setSheet(false)}>
        <Pressable onPress={() => setSheet(false)} accessibilityLabel="Close sections" style={{ flex: 1, backgroundColor: 'rgba(20,20,19,0.35)', justifyContent: 'flex-end' }}>
          <Pressable onPress={() => {}} style={{ backgroundColor: PAPER, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingTop: 10, paddingBottom: 28, paddingHorizontal: 16, maxHeight: '80%' as any }}>
            <View style={{ alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: 'rgba(20,20,19,0.18)', marginBottom: 14 }} />
            <ScrollView>
              {sections.map((x, i) => {
                const on = x.id === active;
                return (
                  <Pressable key={x.id} onPress={() => { setSheet(false); setTimeout(() => jump(x.id), 250); }} accessibilityRole="link" accessibilityState={{ selected: on }}
                    style={({ pressed, focused }: any) => ({ flexDirection: 'row', gap: 14, paddingVertical: 13, paddingHorizontal: 12, borderRadius: 14, backgroundColor: on ? 'rgba(31,63,168,0.08)' : pressed ? 'rgba(20,20,19,0.05)' : 'transparent', ...ring(focused) })}>
                    <Text style={{ width: 24, fontFamily: SANS, fontWeight: '700', fontSize: 14, color: BLUE }}>{String(i + 1).padStart(2, '0')}</Text>
                    <Text style={{ flex: 1, fontFamily: on ? SANS : F.medium, fontWeight: on ? '700' : '500', fontSize: 15, color: INK }}>{x.title}</Text>
                  </Pressable>
                );
              })}
              <Pressable onPress={() => { setSheet(false); setTimeout(() => web && window.scrollTo({ top: 0, behavior: 'smooth' }), 250); setTimeout(() => web && document.getElementById('legal-top')?.scrollIntoView({ behavior: 'smooth' }), 260); }} accessibilityRole="button"
                style={({ pressed }: any) => ({ marginTop: 8, paddingVertical: 13, alignItems: 'center', borderRadius: 14, backgroundColor: pressed ? 'rgba(20,20,19,0.05)' : 'transparent' })}>
                <Text style={{ fontFamily: SANS, fontWeight: '700', fontSize: 14, color: BLUE }}>Back to top</Text>
              </Pressable>
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

import { router } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { Linking, Platform, Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { GlassBackdrop } from '../routine/Glass';
import { Logo } from '../ui';
import type { Block, Section } from '../../lib/legal/terms';
import { C, F } from '../../theme';

const INK = '#1D1D22', NAVY = '#2A2F45', MUTED = '#5E6272', ROSE = '#9E3550';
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
      {lead ? <Text style={{ fontFamily: F.semibold, color: INK }}>{`${lead} `}</Text> : null}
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
  const body = { fontFamily: F.regular, fontSize: 16, lineHeight: 26, color: '#3A3E4C' };
  if (typeof b === 'string') return <Rich text={b} style={body} />;
  const items = Array.isArray(b) ? b : b.ol;
  const numbered = !Array.isArray(b);
  return (
    <View style={{ gap: 12 }}>
      {items.map((t, i) => (
        <View key={i} style={{ flexDirection: 'row', gap: 12 }}>
          <Text style={[body, { width: numbered ? 22 : 10, color: numbered ? MUTED : ROSE, fontFamily: numbered ? F.medium : F.regular }]}>{numbered ? `${i + 1}.` : '•'}</Text>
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
                <Text accessibilityRole="header" style={{ fontFamily: F.display, fontSize: wide ? 64 : 44, lineHeight: wide ? 68 : 48, color: ROSE }}>{title}</Text>
                <Text style={{ fontFamily: F.medium, fontSize: 14, color: MUTED }}>{`Effective starting ${effective}`}</Text>
                <View style={{ gap: 14, marginTop: 12 }}>{intro.map((p, i) => <Rich key={i} text={p} style={{ fontFamily: F.regular, fontSize: 17, lineHeight: 28, color: NAVY }} />)}</View>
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
            style={({ hovered, pressed, focused }: any) => ({ flexDirection: 'row', gap: 12, paddingVertical: 8, paddingHorizontal: 12, borderRadius: 12, backgroundColor: on ? 'rgba(255,255,255,0.75)' : pressed ? 'rgba(255,255,255,0.6)' : hovered ? 'rgba(255,255,255,0.4)' : 'transparent', ...ring(focused) })}>
            <Text style={{ width: 22, fontFamily: F.medium, fontSize: 13, lineHeight: 20, color: on ? ROSE : '#8A8D98' }}>{String(i + 1).padStart(2, '0')}</Text>
            <Text style={{ flex: 1, fontFamily: on ? F.semibold : F.medium, fontSize: 14, lineHeight: 20, color: on ? INK : NAVY }}>{s.title}</Text>
          </Pressable>
        );
      })}
    </View>
  );

  return (
    <View style={{ flex: 1 }}>
      <GlassBackdrop />
      <ScrollView onScroll={onScroll} scrollEventThrottle={64} contentContainerStyle={{ alignItems: 'center', paddingBottom: 80 }}>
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
            <View style={[{ width: wide ? 300 : '100%' }, wide ? ({ position: 'sticky', top: 24 } as any) : { padding: 12, borderRadius: 24, backgroundColor: 'rgba(255,255,255,0.5)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.8)' }]}>
              {contents}
            </View>

            {/* Document */}
            <View style={{ flex: wide ? 1 : undefined, width: wide ? undefined : '100%', maxWidth: 760, gap: 40 }}>
              {wide ? header : null}
              {sections.map((s, i) => (
                <View key={s.id} nativeID={s.id} style={{ gap: 16, scrollMarginTop: 24 } as any}>
                  <Pressable {...(web ? ({ href: `#${s.id}` } as any) : {})} onPress={(e: any) => { e?.preventDefault?.(); jump(s.id); }} accessibilityRole="header"
                    style={({ focused }: any) => ({ flexDirection: 'row', alignItems: 'baseline', gap: 12, borderRadius: 8, ...ring(focused) })}>
                    <Text style={{ fontFamily: F.medium, fontSize: 15, color: ROSE }}>{String(i + 1).padStart(2, '0')}</Text>
                    <Text style={{ flex: 1, fontFamily: F.display, fontSize: wide ? 36 : 30, lineHeight: wide ? 40 : 34, color: INK }}>{s.title}</Text>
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

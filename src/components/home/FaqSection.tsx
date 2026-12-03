import React, { useState } from 'react';
import { LayoutAnimation, Linking, Pressable, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { FAQ } from '../../lib/legal/faq';
import { haptic } from '../../lib/haptics';
import { F } from '../../theme';
import { INK, useSiteWide, WINE } from './Site';

/** The FAQ on the home page: the same 8 answers as /faq, 3 first, then See more. */
export function FaqSection() {
  const wide = useSiteWide();
  const [open, setOpen] = useState<string | null>(null);
  const [all, setAll] = useState(false);
  const toggle = (id: string) => { haptic('select'); LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut); setOpen(o => (o === id ? null : id)); };
  const ring = (f?: boolean) => (f ? ({ outlineStyle: 'solid', outlineWidth: 2, outlineColor: '#5F4FC4', outlineOffset: 2 } as object) : {});
  return (
    <View nativeID="faq" style={{ width: '100%', maxWidth: 860, alignSelf: 'center', paddingHorizontal: wide ? 40 : 16, paddingTop: wide ? 96 : 56 }}>
      <Text accessibilityRole="header" style={{ fontFamily: F.display, fontSize: wide ? 64 : 44, lineHeight: wide ? 70 : 50, color: WINE, textAlign: 'center' }}>Frequently asked questions.</Text>
      <View style={{ gap: 12, marginTop: wide ? 36 : 24 }}>
        {(all ? FAQ : FAQ.slice(0, 3)).map(f => {
          const on = open === f.id;
          return (
            <View key={f.id} style={{ borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.72)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.9)' }}>
              <Pressable onPress={() => toggle(f.id)} accessibilityRole="button" accessibilityState={{ expanded: on }} accessibilityLabel={f.q}
                style={({ hovered, pressed, focused }: any) => ({ flexDirection: 'row', alignItems: 'center', gap: 16, paddingVertical: wide ? 22 : 18, paddingHorizontal: wide ? 26 : 18, borderRadius: 22, backgroundColor: pressed ? 'rgba(255,255,255,0.9)' : hovered ? 'rgba(255,255,255,0.5)' : 'transparent', ...ring(focused) })}>
                <Text style={{ flex: 1, fontFamily: F.semibold, fontSize: wide ? 18 : 16, lineHeight: wide ? 24 : 22, color: '#111114' }}>{f.q}</Text>
                <View style={{ transform: [{ rotate: on ? '45deg' : '0deg' }] }}>
                  <Svg width={20} height={20} viewBox="0 0 24 24"><Path d="M12 5v14M5 12h14" stroke={INK} strokeWidth={2} strokeLinecap="round" /></Svg>
                </View>
              </Pressable>
              {on ? <Text style={{ fontFamily: F.regular, fontSize: 15, lineHeight: 23, color: '#3A3F52', paddingHorizontal: wide ? 26 : 18, paddingBottom: 22 }}>{f.a}</Text> : null}
            </View>
          );
        })}
      </View>
      <Pressable onPress={() => { haptic('select'); LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut); setAll(a => !a); }} accessibilityRole="button" hitSlop={8}
        style={({ hovered, pressed, focused }: any) => ({ alignSelf: 'center', marginTop: 18, height: 40, paddingHorizontal: 18, borderRadius: 20, justifyContent: 'center', backgroundColor: pressed ? 'rgba(255,255,255,0.95)' : hovered ? 'rgba(255,255,255,0.7)' : 'rgba(255,255,255,0.45)', transform: [{ scale: pressed ? 0.97 : 1 }], ...ring(focused) })}>
        <Text style={{ fontFamily: F.medium, fontSize: 15, color: INK }}>{all ? 'See fewer' : `See more (${FAQ.length - 3})`}</Text>
      </Pressable>
      <Text style={{ fontFamily: F.regular, fontSize: 14, color: '#5E6272', textAlign: 'center', marginTop: 28 }}>
        Still have questions? <Text accessibilityRole="link" onPress={() => Linking.openURL('mailto:hello@usemoi.com')} {...({ dataSet: { ink: 'link' } } as object)} style={{ color: INK, textDecorationLine: 'underline' }}>Contact us</Text>
      </Text>
    </View>
  );
}

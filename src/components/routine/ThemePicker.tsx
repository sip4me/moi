// "Pick your look": swipe through Moi in each shimmery color and keep the one you love.
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { haptic } from '../../lib/haptics';
import { ring } from '../home/Site';
import { metalFace, THEMES, type Theme } from '../../lib/routine/theme';
import { F } from '../../theme';

const CARD_W = 248;
const CARD_H = 352;
const GAP = 14;

/** A light sweep that glides across the card, so the metal reads as shimmer. */
function Sheen() {
  const x = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(x, { toValue: 1, duration: 2200, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      Animated.delay(900),
    ]));
    loop.start();
    return () => loop.stop();
  }, [x]);
  return (
    <Animated.View pointerEvents="none" style={{ position: 'absolute', top: -40, bottom: -40, width: 90, opacity: 0.32, transform: [{ translateX: x.interpolate({ inputRange: [0, 1], outputRange: [-140, CARD_W + 60] }) }, { rotate: '18deg' }],
      ...(Platform.OS === 'web' ? ({ backgroundImage: 'linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.9) 50%, rgba(255,255,255,0) 100%)' } as object) : { backgroundColor: 'rgba(255,255,255,0.35)' }) }} />
  );
}

/** Moi wearing the theme: a routine card on the metal. Small text sits on white; only large text sits on the color. */
function Preview({ t, on }: { t: Theme; on: boolean }) {
  const bars = [30, 52, 44, 70, 58, 86, 74];
  return (
    <View style={{ width: CARD_W, height: CARD_H, borderRadius: 30, overflow: 'hidden', padding: 14, backgroundColor: t.metal[1],
      borderWidth: 1, borderColor: 'rgba(255,255,255,0.55)', shadowColor: '#1F2430', shadowOpacity: on ? 0.22 : 0.08, shadowRadius: on ? 24 : 10, shadowOffset: { width: 0, height: on ? 14 : 6 },
      ...(Platform.OS === 'web' ? ({ backgroundImage: metalFace(t) } as object) : {}) }}>
      <Sheen />
      <View style={{ borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.94)', padding: 14, gap: 6 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={{ fontFamily: F.bold, fontSize: 11, letterSpacing: 1.2, color: '#111114' }}>YOUR ROUTINE</Text>
          <Text style={{ fontFamily: F.bold, fontSize: 10.5, letterSpacing: 1, color: '#9E3550' }}>ROYAL</Text>
        </View>
        <Text style={{ fontFamily: F.bold, fontSize: 30, letterSpacing: -1, color: '#111114' }}>5 <Text style={{ fontSize: 15, letterSpacing: 0 }}>of 6 steps</Text></Text>
        <View style={{ height: 8, borderRadius: 4, backgroundColor: '#ECECEF', overflow: 'hidden' }}>
          <View style={{ width: '83%', height: 8, borderRadius: 4, backgroundColor: t.metal[0] }} />
        </View>
      </View>
      <Text style={{ fontFamily: F.bold, fontSize: 40, letterSpacing: -1.5, color: t.ink, marginTop: 16 }}>86%</Text>
      <Text style={{ fontFamily: F.semibold, fontSize: 15, color: t.ink, marginTop: -2 }}>fit for your look</Text>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 7, height: 70, marginTop: 14 }}>
        {bars.map((h, i) => <View key={i} style={{ flex: 1, height: `${h}%`, borderRadius: 4, backgroundColor: t.ink, opacity: i === bars.length - 2 ? 0.95 : 0.45 }} />)}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 'auto', borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.94)', paddingVertical: 10, paddingHorizontal: 12 }}>
        {[['7d', 'Streak'], ['3', 'Picks'], ['$18', 'Saved']].map(([v, k]) => (
          <View key={k}>
            <Text style={{ fontFamily: F.bold, fontSize: 16, color: '#111114' }}>{v}</Text>
            <Text style={{ fontFamily: F.medium, fontSize: 11.5, color: '#4A4F63' }}>{k}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

function Arrow({ dir, onPress, disabled }: { dir: 'left' | 'right'; onPress: () => void; disabled: boolean }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityLabel={dir === 'left' ? 'Previous color' : 'Next color'} accessibilityState={{ disabled }}
      style={({ hovered, pressed, focused }: any) => ({ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.35 : 1,
        backgroundColor: pressed ? '#EFEFF1' : '#FFF', borderWidth: 1, borderColor: hovered && !disabled ? 'rgba(17,17,20,0.25)' : 'rgba(17,17,20,0.08)', transform: [{ scale: pressed ? 0.95 : 1 }],
        ...ring(focused) })}>
      <Svg width={16} height={16} viewBox="0 0 24 24"><Path d={dir === 'left' ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'} stroke="#111114" strokeWidth={2.2} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>
    </Pressable>
  );
}

export function ThemePicker({ value, onChange }: { value?: string; onChange: (key: string) => void }) {
  const start = Math.max(0, THEMES.findIndex(t => t.key === value));
  const [i, setI] = useState(start);
  const [w, setW] = useState(0);
  const ref = useRef<any>(null);
  const step = CARD_W + GAP;
  const pad = Math.max(0, (w - CARD_W) / 2);
  const go = (n: number, animated = true) => { const k = Math.max(0, Math.min(THEMES.length - 1, n)); ref.current?.scrollTo({ x: k * step, animated }); land(k); };
  const land = (k: number) => { if (k !== i) { setI(k); haptic('select'); } onChange(THEMES[k].key); };
  useEffect(() => { if (w) go(start, false); }, [w]);
  const t = THEMES[i];
  return (
    <View onLayout={e => setW(e.nativeEvent.layout.width)} style={{ gap: 14 }}>
      <Text accessibilityLiveRegion="polite" style={{ fontFamily: F.semibold, fontSize: 18, color: '#111114', textAlign: 'center' }}>{t.name}</Text>
      {w ? (
        <ScrollView ref={ref} horizontal showsHorizontalScrollIndicator={false} snapToInterval={step} decelerationRate="fast" disableIntervalMomentum
          scrollEventThrottle={32} onScroll={e => { const k = Math.round(e.nativeEvent.contentOffset.x / step); if (k !== i && k >= 0 && k < THEMES.length) land(k); }}
          contentContainerStyle={{ paddingHorizontal: pad, gap: GAP, paddingVertical: 18 }}
          style={Platform.OS === 'web' ? ({ scrollSnapType: 'x mandatory' } as object) : undefined}>
          {THEMES.map((x, k) => (
            <Pressable key={x.key} onPress={() => go(k)} accessibilityRole="radio" accessibilityState={{ checked: k === i }} accessibilityLabel={`${x.name} theme`} {...({ 'aria-checked': k === i } as object)}
              style={{ transform: [{ scale: k === i ? 1 : 0.9 }], opacity: k === i ? 1 : 0.6, ...(Platform.OS === 'web' ? ({ scrollSnapAlign: 'center', transition: 'transform 220ms ease, opacity 220ms ease' } as object) : {}) }}>
              <Preview t={x} on={k === i} />
            </Pressable>
          ))}
        </ScrollView>
      ) : <View style={{ height: CARD_H + 36 }} />}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 16 }}>
        <Arrow dir="left" onPress={() => go(i - 1)} disabled={i === 0} />
        <View style={{ flexDirection: 'row', gap: 6 }}>
          {THEMES.map((x, k) => <View key={x.key} style={{ width: k === i ? 18 : 7, height: 7, borderRadius: 4, backgroundColor: k === i ? '#111114' : 'rgba(17,17,20,0.2)' }} />)}
        </View>
        <Arrow dir="right" onPress={() => go(i + 1)} disabled={i === THEMES.length - 1} />
      </View>
    </View>
  );
}

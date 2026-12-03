import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Image, Pressable, Text, TextInput, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { takeProductPhoto } from '../../lib/routine/capture';
import { allSteps, setRoutine, useRoutine } from '../../lib/routine/model';
import { shrinkTo } from '../../lib/routine/readLook';
import { haptic } from '../../lib/haptics';
import { C, F } from '../../theme';

/** What a person tells Moi about themselves on their profile: a photo, their three shades, the product they love most. */
export type Me = { photo?: string; shades?: string[]; loved?: string; savedLooks?: string[]; hiddenLook?: string };

export const SHADES: { name: string; hex: string; family: 'nude' | 'soft' | 'warm' | 'deep' }[] = [
  { name: 'Nude', hex: '#D9A98C', family: 'nude' },
  { name: 'Peach', hex: '#F2B48C', family: 'warm' },
  { name: 'Coral', hex: '#E9765F', family: 'warm' },
  { name: 'Terracotta', hex: '#B8583E', family: 'warm' },
  { name: 'Bronze', hex: '#A06A3E', family: 'warm' },
  { name: 'Gold', hex: '#C9A24A', family: 'warm' },
  { name: 'Rose', hex: '#D48A95', family: 'soft' },
  { name: 'Mauve', hex: '#A87B8C', family: 'soft' },
  { name: 'Berry', hex: '#8E2E4F', family: 'deep' },
  { name: 'Plum', hex: '#5E2A4A', family: 'deep' },
  { name: 'Red', hex: '#B3202E', family: 'deep' },
  { name: 'Cocoa', hex: '#6B4232', family: 'warm' },
];

type Look = { id: string; name: string; face: string; eye: string; lip: string; why: string };
const LOOKS: Record<string, Look> = {
  nude: { id: 'skin-but-better', name: 'Your skin, but better', face: 'Skin first', eye: 'Barely there', lip: 'Lip contour', why: 'Your nudes say less is more, so this keeps skin the star.' },
  warm: { id: 'sun-warmed', name: 'Sun-warmed', face: 'Toasty', eye: 'Smudged kohl', lip: 'Blurred lip', why: 'Your warm shades glow brightest with bronze and a soft, smudged eye.' },
  soft: { id: 'rose-cloud', name: 'Rose cloud', face: 'Cloud skin', eye: 'Soft metallic', lip: 'Glossy', why: 'Your soft pinks shine on blurred skin with a glossy lip.' },
  deep: { id: 'evening-siren', name: 'Evening siren', face: 'Full glam', eye: 'Siren eyes', lip: 'Bold lip', why: 'Your deep shades are made for a bold lip and a lifted eye.' },
};

/** The look Moi suggests: the family your shades lean to (first pick counts most). */
export function lookFor(shades: string[]): Look | null {
  if (!shades.length) return null;
  const score: Record<string, number> = {};
  shades.forEach((n, i) => { const f = SHADES.find(x => x.name === n)?.family; if (f) score[f] = (score[f] ?? 0) + (3 - i); });
  const top = Object.entries(score).sort((a, b) => b[1] - a[1])[0]?.[0];
  return top ? LOOKS[top] : null;
}

const meOf = (s: ReturnType<typeof useRoutine>): Me => s.me ?? {};
const setMe = (patch: Partial<Me>) => setRoutine(r => ({ ...r, me: { ...(r.me ?? {}), ...patch } }));
const ring = (focused?: boolean) => (focused ? ({ outlineStyle: 'solid', outlineWidth: 2, outlineColor: '#5F4FC4', outlineOffset: 2 } as object) : {});

/** The profile photo. Tap to add or change it. */
export function Avatar({ size = 76, fallback }: { size?: number; fallback: number }) {
  const me = meOf(useRoutine());
  const [busy, setBusy] = useState(false);
  const pick = async () => {
    haptic(); setBusy(true);
    const uri = await takeProductPhoto(true).catch(() => null);
    const small = uri ? await shrinkTo(uri, 320, true).catch(() => null) : null;
    setBusy(false);
    if (small) { setMe({ photo: small }); haptic('success'); }
  };
  return (
    <Pressable onPress={pick} accessibilityRole="button" accessibilityLabel={me.photo ? 'Change your profile photo' : 'Add your profile photo'}
      style={({ hovered, pressed, focused }: any) => ({ width: size, height: size, borderRadius: size / 2, opacity: busy ? 0.6 : 1, transform: [{ scale: pressed ? 0.97 : 1 }], ...(hovered ? { shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 10 } : {}), ...ring(focused) })}>
      {me.photo
        ? <Image source={{ uri: me.photo }} style={{ width: size, height: size, borderRadius: size / 2 }} accessibilityIgnoresInvertColors />
        : <Image source={fallback} resizeMode="contain" style={{ width: size, height: size * 1.04 }} />}
      <View style={{ position: 'absolute', right: -2, bottom: -2, width: 26, height: 26, borderRadius: 13, backgroundColor: '#111114', borderWidth: 2, borderColor: '#FFF', alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={14} height={14} viewBox="0 0 24 24"><Path d="M12 5v14M5 12h14" stroke="#FFF" strokeWidth={2.6} strokeLinecap="round" /></Svg>
      </View>
    </Pressable>
  );
}

/** Pick your 3 shades and your most-loved product; Moi suggests a look from them. */
export function MeSection() {
  const s = useRoutine();
  const me = meOf(s);
  const shades = me.shades ?? [];
  const [text, setText] = useState(me.loved ?? '');
  const owned = useMemo(() => {
    const seen = new Set<string>();
    return allSteps(s).map(x => x.step.item).filter((i): i is NonNullable<typeof i> => !!i).map(i => `${i.brand} ${i.name}`.trim()).filter(n => (seen.has(n) ? false : (seen.add(n), true))).slice(0, 6);
  }, [s]);
  const toggle = (n: string) => {
    haptic('select');
    const next = shades.includes(n) ? shades.filter(x => x !== n) : shades.length >= 3 ? [...shades.slice(1), n] : [...shades, n];
    setMe({ shades: next, hiddenLook: undefined });
  };
  const card = { borderRadius: 24, backgroundColor: '#FFFFFF', padding: 18, gap: 12, maxWidth: 640, marginTop: 24 } as const;
  return (
    <>
      <View style={card}>
        <Text accessibilityRole="header" style={{ fontFamily: F.semibold, fontSize: 18, color: C.ink }}>Get picks in colors you love</Text>
        <Text style={{ fontFamily: F.regular, fontSize: 14, lineHeight: 20, color: C.gray }}>Choose your top 3 shades. Moi tunes your picks and looks to them.</Text>
        <View accessibilityRole="list" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 4 }}>
          {SHADES.map(sh => {
            const i = shades.indexOf(sh.name);
            const on = i >= 0;
            return (
              <Pressable key={sh.name} onPress={() => toggle(sh.name)} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={`${sh.name}${on ? `, pick ${i + 1}` : ''}`}
                style={({ hovered, pressed, focused }: any) => ({ width: 64, alignItems: 'center', gap: 6, paddingVertical: 6, borderRadius: 16, backgroundColor: on ? '#F4F1F5' : hovered ? '#F7F7F9' : 'transparent', transform: [{ scale: pressed ? 0.96 : 1 }], ...ring(focused) })}>
                <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: sh.hex, borderWidth: on ? 3 : 1, borderColor: on ? '#111114' : 'rgba(0,0,0,0.08)', alignItems: 'center', justifyContent: 'center' }}>
                  {on ? <Text style={{ fontFamily: F.bold, fontSize: 14, color: '#FFF' }}>{i + 1}</Text> : null}
                </View>
                <Text style={{ fontFamily: on ? F.semibold : F.regular, fontSize: 12, color: on ? C.ink : C.gray }}>{sh.name}</Text>
              </Pressable>
            );
          })}
        </View>
        <Text style={{ fontFamily: F.medium, fontSize: 13, color: C.gray }}>{shades.length === 3 ? 'Your 3 shades are saved.' : `${3 - shades.length} more to go.`}</Text>
      </View>

      <View style={card}>
        <Text accessibilityRole="header" style={{ fontFamily: F.semibold, fontSize: 18, color: C.ink }}>Build around your holy grail</Text>
        <Text style={{ fontFamily: F.regular, fontSize: 14, lineHeight: 20, color: C.gray }}>Tell Moi the product you love most. Every pick will work with it.</Text>
        {owned.length ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {owned.map(n => {
              const on = me.loved === n;
              return (
                <Pressable key={n} onPress={() => { haptic('select'); setText(n); setMe({ loved: on ? undefined : n }); }} accessibilityRole="radio" accessibilityState={{ checked: on }}
                  style={({ hovered, pressed, focused }: any) => ({ paddingHorizontal: 14, paddingVertical: 9, borderRadius: 999, backgroundColor: on ? (hovered ? '#2A2A30' : '#111114') : pressed ? '#E2E2E6' : hovered ? '#EDEDF0' : '#F4F4F6', transform: [{ scale: pressed ? 0.97 : 1 }], ...ring(focused) })}>
                  <Text numberOfLines={1} style={{ fontFamily: F.medium, fontSize: 13, color: on ? '#FFF' : C.ink, maxWidth: 220 }}>{n}</Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}
        <TextInput value={text} onChangeText={t => setText(t.slice(0, 80))} onBlur={() => setMe({ loved: text.trim() || undefined })} onSubmitEditing={() => setMe({ loved: text.trim() || undefined })}
          placeholder="Or type it, like your favorite lip balm" placeholderTextColor="#9A9AA6" accessibilityLabel="Your most loved product"
          style={{ fontFamily: F.medium, fontSize: 15, color: C.ink, paddingVertical: 12, paddingHorizontal: 14, borderRadius: 14, backgroundColor: '#F4F4F6', ...({ outlineStyle: 'none' } as object) }} />
        {me.loved ? <Text style={{ fontFamily: F.medium, fontSize: 13, color: C.gray }}>Moi will build around {me.loved}.</Text> : null}
      </View>

      <LookCard />
    </>
  );
}

/** "A new look for you!": a suggested look from their shades, in the style of a music app's new-release card. */
export function LookCard() {
  const s = useRoutine();
  const me = meOf(s);
  const shades = me.shades ?? [];
  const look = lookFor(shades);
  const [why, setWhy] = useState(false);
  if (!look || me.hiddenLook === look.id) return null;
  const hex = shades.map(n => SHADES.find(x => x.name === n)?.hex).filter(Boolean) as string[];
  const cols = hex.length >= 3 ? hex : [...hex, ...['#D48A95', '#E9C6B5', '#A87B8C']].slice(0, 3);
  const saved = (me.savedLooks ?? []).includes(look.id);
  const tryIt = () => {
    haptic('success');
    setRoutine(r => ({ ...r, prefs: { ...r.prefs, mk_face_look: [look.face], mk_eye_look: [look.eye], mk_lip_look: [look.lip] } }));
    router.push('/routine/build?area=makeup' as any);
  };
  return (
    <View style={{ marginTop: 24, maxWidth: 640, borderRadius: 28, backgroundColor: '#7E6E82', paddingHorizontal: 22, paddingTop: 26, paddingBottom: 18, alignItems: 'center', gap: 18 }}>
      <Text accessibilityRole="header" style={{ fontFamily: F.bold, fontSize: 24, letterSpacing: -0.5, color: '#FFF', textAlign: 'center' }}>A new look for you!</Text>
      {/* Artwork: their three shades as a soft sunset, the look's name across it. */}
      <View style={{ width: 220, height: 220, borderRadius: 6, overflow: 'hidden', shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 18, shadowOffset: { width: 0, height: 10 } }}>
        <Svg width={220} height={220} viewBox="0 0 220 220">
          <Defs>
            <LinearGradient id="art" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={cols[0]} /><Stop offset="0.55" stopColor={cols[1]} /><Stop offset="1" stopColor={cols[2]} />
            </LinearGradient>
          </Defs>
          <Rect x={0} y={0} width={220} height={220} fill="url(#art)" />
          <Rect x={0} y={150} width={220} height={70} fill="#000" opacity={0.12} />
        </Svg>
        <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <Text style={{ fontFamily: F.semibold, fontSize: 10, letterSpacing: 3, color: 'rgba(255,255,255,0.9)' }}>MOI · LOOK</Text>
          <Text style={{ fontFamily: F.display, fontSize: 34, lineHeight: 38, color: '#FFF', textAlign: 'center', marginTop: 6 }}>{look.name}</Text>
        </View>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, alignSelf: 'stretch' }}>
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: F.bold, fontSize: 19, lineHeight: 24, color: '#FFF' }}>{look.name}</Text>
          <Text style={{ fontFamily: F.regular, fontSize: 15, color: 'rgba(255,255,255,0.75)', marginTop: 2 }}>{look.face} · {look.eye} · {look.lip}</Text>
        </View>
        <Pressable onPress={() => { haptic('select'); setMe({ savedLooks: saved ? (me.savedLooks ?? []).filter(x => x !== look.id) : [...(me.savedLooks ?? []), look.id] }); }}
          accessibilityRole="button" accessibilityLabel={saved ? 'Remove from saved looks' : 'Save this look'} accessibilityState={{ selected: saved }}
          style={({ hovered, pressed, focused }: any) => ({ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#FFF', backgroundColor: saved ? '#FFF' : pressed ? 'rgba(255,255,255,0.28)' : hovered ? 'rgba(255,255,255,0.15)' : 'transparent', transform: [{ scale: pressed ? 0.92 : 1 }], ...ring(focused) })}>
          <Svg width={18} height={18} viewBox="0 0 24 24">{saved
            ? <Path d="M5 12.5l4.5 4.5L19 7.5" stroke="#7E6E82" strokeWidth={2.6} fill="none" strokeLinecap="round" strokeLinejoin="round" />
            : <Path d="M12 5v14M5 12h14" stroke="#FFF" strokeWidth={2.4} strokeLinecap="round" />}</Svg>
        </Pressable>
      </View>
      <Pressable onPress={tryIt} accessibilityRole="button" accessibilityLabel="Try this look"
        style={({ hovered, pressed, focused }: any) => ({ height: 54, paddingHorizontal: 34, borderRadius: 27, backgroundColor: pressed ? '#ECECEC' : hovered ? '#F7F7F7' : '#FFF', alignItems: 'center', justifyContent: 'center', transform: [{ scale: pressed ? 0.97 : 1 }], ...ring(focused) })}>
        <Text style={{ fontFamily: F.bold, fontSize: 18, color: '#111114' }}>Try this look</Text>
      </Pressable>
      <Text style={{ fontFamily: F.regular, fontSize: 14, color: 'rgba(255,255,255,0.8)', textAlign: 'center' }}>
        Picked from your shades. <Text onPress={() => setWhy(w => !w)} accessibilityRole="button" {...({ dataSet: { ink: 'link' } } as object)} style={{ fontFamily: F.bold, color: '#FFF' }}>Why this?</Text>
      </Text>
      {why ? <Text style={{ fontFamily: F.regular, fontSize: 14, lineHeight: 20, color: '#FFF', textAlign: 'center', marginTop: -8 }}>{look.why}</Text> : null}
      <Pressable onPress={() => { haptic(); setMe({ hiddenLook: look.id }); }} accessibilityRole="button" hitSlop={8}
        style={({ hovered, pressed, focused }: any) => ({ paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10, backgroundColor: pressed ? 'rgba(255,255,255,0.22)' : hovered ? 'rgba(255,255,255,0.12)' : 'transparent', ...ring(focused) })}>
        <Text style={{ fontFamily: F.bold, fontSize: 16, color: '#FFF' }}>Dismiss</Text>
      </Pressable>
    </View>
  );
}

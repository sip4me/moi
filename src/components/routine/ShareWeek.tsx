// On the paywall: a share card with their look, their routine and their own code. When 3 friends join with
// the link, a week of Royal is free. Look: soft sky glass (sun, dashed arc, frosted tiles) with BIOLAB-style
// colour orbs; the share button is a frosted pill like an app dock.
import React, { useEffect, useState } from 'react';
import { Image, Platform, Pressable, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { haptic } from '../../lib/haptics';
import { myShare, refreshAccess } from '../../lib/routine/access';
import { useRoutine } from '../../lib/routine/model';
import { F } from '../../theme';
import { ring } from '../home/Site';

const web = (css: object) => (Platform.OS === 'web' ? (css as object) : {});
const FACE = require('../../../assets/faces/face_rose.jpg');
const AREA_WORD: Record<string, string> = { hair: 'Hair', skin: 'Skin', makeup: 'Makeup', body: 'Body', fragrance: 'Fragrance', tools: 'Tools', wellness: 'Wellness' };

/** A blurred colour orb, like the BIOLAB extracts. */
const Orb = ({ c, size, x, y }: { c: string; size: number; x: number; y: number }) => (
  <View pointerEvents="none" style={{ position: 'absolute', left: x, top: y, width: size, height: size, borderRadius: size / 2, backgroundColor: c, opacity: 0.55,
    ...web({ filter: 'blur(28px)' }) }} />
);

/** Frosted tile, like "Air Quality Index". */
function Tile({ label, value, sub, bar, icon }: { label: string; value: string; sub: string; bar: React.ReactNode; icon: string }) {
  return (
    <View style={{ flex: 1, borderRadius: 22, padding: 14, gap: 4, backgroundColor: 'rgba(255,255,255,0.82)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.95)',
      ...web({ backdropFilter: 'blur(14px)', boxShadow: '0 8px 24px rgba(40,70,120,0.10)' }) }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text style={{ fontFamily: F.semibold, fontSize: 13, color: '#14161C' }}>{label}</Text>
        <Svg width={18} height={18} viewBox="0 0 24 24"><Path d={icon} stroke="#14161C" strokeWidth={1.6} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>
      </View>
      <Text numberOfLines={1} style={{ fontFamily: F.semibold, fontSize: 24, letterSpacing: -0.5, color: '#14161C', marginTop: 4 }}>{value}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Text numberOfLines={1} style={{ fontFamily: F.regular, fontSize: 12.5, color: '#5A6070', flexShrink: 1 }}>{sub}</Text>
        <View style={{ flex: 1, minWidth: 40 }}>{bar}</View>
      </View>
    </View>
  );
}

export function ShareWeek() {
  const r = useRoutine();
  const [s, setS] = useState<{ url: string; joined: number; until?: string } | null>(null);
  const [note, setNote] = useState('');
  useEffect(() => { myShare(false).then(x => { setS(x); if (x?.until) refreshAccess(); }).catch(() => {}); }, []);
  const joined = Math.min(3, s?.joined ?? 0);
  const until = s?.until ? new Date(s.until) : null;
  const active = !!until && until.getTime() > Date.now();
  const code = s?.url.split('ref=')[1]?.toUpperCase() ?? '';
  const look = r.prefs?.onb_look?.[0] ?? r.lookText ?? 'My Moi look';
  const pic = r.prefs?.onb_look_img?.[0];
  const area = r.areas?.[0] ?? 'makeup';
  const steps = (r.beauty?.[area]?.length ?? 0) || (area === 'hair' ? r.every.length : 0);
  const share = async () => {
    haptic('select'); setNote('');
    const x = s ?? await myShare().catch(() => null);
    if (!x) { setNote('Couldn’t make your link. Check your connection and try again.'); return; }
    setS(x);
    try {
      if (Platform.OS === 'web' && typeof navigator !== 'undefined' && (navigator as any).share) { await (navigator as any).share({ url: x.url }); return; } // just the link, no message
      if (Platform.OS === 'web' && navigator?.clipboard) { await navigator.clipboard.writeText(x.url); setNote('Link copied. Send it to 3 friends.'); return; }
    } catch { /* closed the share sheet */ return; }
    setNote(x.url);
  };

  return (
    <View accessibilityLabel={`Share card. ${look}. ${active ? 'Your free week is on.' : `${joined} of 3 friends joined.`}`}
      style={{ borderRadius: 34, overflow: 'hidden', backgroundColor: '#EEF1F6', borderWidth: 1, borderColor: 'rgba(255,255,255,0.9)',
        ...web({ boxShadow: '0 24px 60px rgba(40,70,120,0.18)' }) }}>
      {/* Sky */}
      <View style={{ height: 210, padding: 20, backgroundColor: '#3E86D6',
        ...web({ backgroundImage: 'linear-gradient(170deg, #2E6FBF 0%, #4C95E0 38%, #9CC8F0 70%, #EEF1F6 100%)' }) }}>
        <Orb c="#FFD66B" size={90} x={-10} y={-10} />
        <Orb c="#8FD7C3" size={120} x={150} y={110} />
        <Orb c="#F59BD9" size={110} x={260} y={20} />
        {/* sun */}
        <View style={{ position: 'absolute', left: 22, top: 20, width: 44, height: 44, borderRadius: 22, backgroundColor: '#FFC94A',
          ...web({ backgroundImage: 'radial-gradient(circle at 35% 35%, #FFE9A6, #FFC94A 60%, #F7A531)', boxShadow: '0 0 40px rgba(255,201,74,0.8)' }) }} />
        {/* dashed arc */}
        <Svg width="100%" height={130} viewBox="0 0 340 130" preserveAspectRatio="none" style={{ position: 'absolute', left: 0, right: 0, top: 60 }}>
          <Path d="M10 128 C 90 120, 110 20, 170 18 S 250 120, 330 128" stroke="rgba(255,255,255,0.75)" strokeWidth={1.4} strokeDasharray="5 6" fill="none" />
        </Svg>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 10 }}>
          <View style={{ paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.22)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.45)' }}>
            <Text style={{ fontFamily: F.semibold, fontSize: 12, color: '#FFF' }}>{active ? 'Free week on' : '1 free week'}</Text>
          </View>
          <View style={{ width: 46, height: 46, borderRadius: 23, borderWidth: 2, borderColor: 'rgba(255,255,255,0.9)', overflow: 'hidden', backgroundColor: '#DDE6F2' }}>
            <Image source={pic ? { uri: pic } : FACE} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
          </View>
        </View>
        <View style={{ position: 'absolute', left: 20, right: 20, bottom: 22 }}>
          <Text numberOfLines={1} style={{ fontFamily: F.display, fontSize: 40, lineHeight: 46, color: '#FFF', ...web({ textShadow: '0 2px 18px rgba(20,50,100,0.35)' }) }}>{look}</Text>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={{ fontFamily: F.medium, fontSize: 14, color: 'rgba(255,255,255,0.95)' }}>My look on Moi</Text>
            <Text style={{ fontFamily: F.medium, fontSize: 14, color: 'rgba(255,255,255,0.9)' }}>usemoi.com</Text>
          </View>
        </View>
      </View>

      {/* Tiles */}
      <View style={{ flexDirection: 'row', gap: 12, paddingHorizontal: 16, marginTop: -4 }}>
        <Tile label="My routine" value={`${AREA_WORD[area] ?? 'Beauty'}`} sub={steps ? `${steps} steps` : 'Made for me'} icon="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"
          bar={<View style={{ height: 8, borderRadius: 4, ...web({ backgroundImage: 'linear-gradient(90deg, #8FD7C3, #9DB2F2, #F59BD9)' }), backgroundColor: '#9DB2F2' }} />} />
        <Tile label="My code" value={code || '······'} sub={active ? 'Week on' : `${joined} of 3`} icon="M4 7h16v4a2 2 0 0 0 0 4v4H4v-4a2 2 0 0 0 0-4zM14 7v12"
          bar={<View style={{ height: 8, borderRadius: 4, backgroundColor: 'rgba(20,22,28,0.07)', overflow: 'hidden' }}>
            <View style={{ width: `${(joined / 3) * 100}%`, height: '100%', borderRadius: 4, backgroundColor: '#4C95E0' }} />
          </View>} />
      </View>

      {/* Dock: friends and the share button */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16 }}>
        <View style={{ flex: 1, height: 60, borderRadius: 30, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', backgroundColor: 'rgba(255,255,255,0.9)', borderWidth: 1, borderColor: '#FFF',
          ...web({ boxShadow: '0 8px 22px rgba(40,70,120,0.10)' }) }} accessible accessibilityLabel={`${joined} of 3 friends joined`}>
          {[0, 1, 2].map(i => (
            <View key={i} style={{ width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: i < joined ? '#14161C' : 'transparent', borderWidth: 1.6, borderColor: i < joined ? '#14161C' : 'rgba(20,22,28,0.25)', borderStyle: i < joined ? 'solid' : 'dashed' }}>
              <Svg width={16} height={16} viewBox="0 0 24 24"><Path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" stroke={i < joined ? '#FFF' : 'rgba(20,22,28,0.45)'} strokeWidth={1.8} fill="none" strokeLinecap="round" /></Svg>
            </View>
          ))}
          <Text style={{ fontFamily: F.semibold, fontSize: 13, color: '#14161C' }}>{active ? `Until ${until!.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}` : '= free week'}</Text>
        </View>
        {!active ? (
          <Pressable onPress={share} accessibilityRole="button" accessibilityLabel="Share with 3 friends for a free week"
            style={({ hovered, pressed, focused }: any) => ({ width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? '#EEF1F6' : '#FFF', borderWidth: 1, borderColor: hovered ? 'rgba(20,22,28,0.2)' : '#FFF',
              transform: [{ scale: pressed ? 0.94 : hovered ? 1.04 : 1 }], ...web({ boxShadow: '0 10px 26px rgba(40,70,120,0.16)', transition: 'transform .14s ease' }), ...ring(focused) })}>
            <Svg width={22} height={22} viewBox="0 0 24 24"><Path d="M12 15V3M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" stroke="#14161C" strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>
          </Pressable>
        ) : null}
      </View>
      {!active ? <Text style={{ fontFamily: F.medium, fontSize: 13.5, color: '#4A4F63', textAlign: 'center', marginTop: -6, marginBottom: 14, paddingHorizontal: 16 }}>Share with 3 friends. When they join, your free week of Royal starts.</Text> : null}
      {note ? <Text accessibilityLiveRegion="polite" selectable style={{ fontFamily: F.regular, fontSize: 13, color: '#4A4F63', textAlign: 'center', marginBottom: 14, paddingHorizontal: 16 }}>{note}</Text> : null}
    </View>
  );
}

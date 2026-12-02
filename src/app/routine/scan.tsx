import { router } from 'expo-router';
import React, { useState } from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { Btn, Shell, SYS } from '../../components/routine/Kit';
import { useAccess } from '../../lib/routine/access';
import { F } from '../../theme';

const photo = require('../../../assets/scan-hair.webp');

const CHOICES = [
  { id: 'hair', title: 'Scan hair', sub: '3 photos: hairline, crown, part line', d: 'M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z' },
  { id: 'product', title: 'Check a product', sub: 'Scan the ingredient label', d: 'M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M8 9v6M11 9v6M14 9v6M16.5 9v6' },
  { id: 'upload', title: 'Upload a photo', sub: 'From your library', d: 'M5 5h14v14H5zM5 15l4-4 4 4 2-2 4 4M14.5 9.5h.01' },
] as const;

/** The scan tab: first what to scan; Scan hair opens one hero card with one action. Scanning is part of Royal, so free accounts go to the plans first. */
export function ScanHair() { return <ScanTab hair />; }
export default function ScanTab({ hair = false }: { hair?: boolean }) {
  const access = useAccess();
  const [picked, setPicked] = useState(hair);
  const start = () => router.push(access.ok ? '/scan' : '/routine/plans');
  const ring = (f?: boolean) => (f ? ({ outlineStyle: 'solid', outlineWidth: 2, outlineColor: '#5F4FC4', outlineOffset: 2 } as any) : null);
  const choose = (id: (typeof CHOICES)[number]['id']) => {
    if (id === 'hair') setPicked(true);
    if (id === 'product') router.push('/scan-label');
    if (id === 'upload') router.push(access.ok ? { pathname: '/scan', params: { from: 'library' } } : '/routine/plans');
  };
  if (!picked) return (
    <Shell active="scan">
      <Text accessibilityRole="header" style={{ fontFamily: F.display, fontSize: 30, color: '#1D1D22' }}>What do you want to <Text style={{ fontFamily: F.displayItalic, color: '#A8576A' }}>scan?</Text></Text>
      <View style={{ gap: 10 }}>
        {CHOICES.map(c => (
          <Pressable key={c.id} onPress={() => choose(c.id)} accessibilityRole="button" accessibilityLabel={c.title}
            style={({ hovered, pressed, focused }: any) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, borderRadius: 18, backgroundColor: pressed ? '#EDEDF1' : hovered ? '#FFFFFF' : 'rgba(255,255,255,0.8)', borderWidth: 1, borderColor: hovered ? 'rgba(29,29,34,0.25)' : 'rgba(29,29,34,0.08)', transform: [{ scale: pressed ? 0.985 : 1 }], ...ring(focused) })}>
            <View style={{ width: 42, height: 42, borderRadius: 12, backgroundColor: '#F3ECE1', alignItems: 'center', justifyContent: 'center' }}>
              <Svg width={22} height={22} viewBox="0 0 24 24"><Path d={c.d} stroke="#1D1D22" strokeWidth={1.8} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: SYS ?? F.semibold, fontWeight: '600', fontSize: 15, color: '#1D1D22' }}>{c.title}</Text>
              <Text style={{ fontFamily: SYS ?? F.regular, fontSize: 12.5, color: '#5E6272' }}>{c.sub}</Text>
            </View>
            <Svg width={16} height={16} viewBox="0 0 24 24"><Path d="M9 5l7 7-7 7" stroke="#1D1D22" strokeWidth={2.2} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>
          </Pressable>
        ))}
      </View>
    </Shell>
  );
  const cx = 175, cy = 170;
  return (
    <Shell glass active="scan">
      <View style={{ borderRadius: 32, overflow: 'hidden', borderWidth: 1.25, borderColor: '#C9A86A', backgroundColor: '#F1EADF', aspectRatio: 350 / 540, width: '100%', maxWidth: 420, alignSelf: 'center' }}>
        <Image source={photo} style={{ position: 'absolute', width: '100%', height: '100%' }} resizeMode="cover" accessibilityLabel="Hair seen from above with a scan grid over the crown" />
        <Svg width="100%" height="100%" viewBox="0 0 350 540" preserveAspectRatio="xMidYMid slice" style={{ position: 'absolute' }} pointerEvents="none">
          <Defs>
            <LinearGradient id="paper" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0.34" stopColor="#F3ECE1" stopOpacity="0" />
              <Stop offset="0.6" stopColor="#F3ECE1" stopOpacity="0.92" />
              <Stop offset="1" stopColor="#F1EADF" stopOpacity="1" />
            </LinearGradient>
          </Defs>
          {[1, 2, 3, 4, 5, 6].map(k => <Ellipse key={k} cx={cx} cy={cy} rx={30 * k} ry={22 * k} stroke="#fff" strokeOpacity={0.46 - k * 0.04} strokeWidth={0.8} fill="none" />)}
          {Array.from({ length: 16 }, (_, a) => { const g = (a * Math.PI) / 8; const x = Math.cos(g) * 165, y = Math.sin(g) * 132; return <Path key={a} d={`M${cx} ${cy}Q${cx + x * 0.5 + Math.sin(g) * 14} ${cy + y * 0.5 - Math.cos(g) * 10} ${cx + x} ${cy + y}`} stroke="#fff" strokeOpacity={0.3} strokeWidth={0.7} fill="none" />; })}
          {[[0, 0], [48, -20], [-62, 30], [30, 58], [-20, -70]].map(([dx, dy], i) => <Circle key={i} cx={cx + dx} cy={cy + dy} r={3.5} fill="#fff" />)}
          <Rect x="0" y="0" width="350" height="540" fill="url(#paper)" />
        </Svg>
        <View style={{ flex: 1, justifyContent: 'flex-end', padding: 22, gap: 18 }}>
          <View style={{ gap: 8, alignItems: 'center' }}>
            <Text accessibilityRole="header" style={{ fontFamily: F.display, fontSize: 38, lineHeight: 40, color: '#1D1D22', textAlign: 'center' }}>
              See what your hair <Text style={{ fontFamily: F.displayItalic, color: '#A8576A' }}>needs</Text>
            </Text>
            <Text style={{ fontFamily: SYS ?? F.regular, fontSize: 14, lineHeight: 20, color: '#5E6272', textAlign: 'center' }}>Density, porosity, frizz, oil and buildup in one scan.</Text>
          </View>
          <Btn label="Start my scan" onPress={start} />
        </View>
      </View>
      <Text style={{ fontFamily: SYS ?? F.regular, fontSize: 12, color: '#6A6E7C', textAlign: 'center' }}>3 photos. Only you can see them.</Text>
    </Shell>
  );
}

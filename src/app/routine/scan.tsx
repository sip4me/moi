import { router } from 'expo-router';
import React from 'react';
import { Image, Text, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { Btn, Shell, SYS } from '../../components/routine/Kit';
import { useAccess } from '../../lib/routine/access';
import { F } from '../../theme';

const photo = require('../../../assets/scan-hair.webp');

/** The scan tab: one hero card and one action. Scanning is part of Royal, so free accounts go to the plans first. */
export default function ScanTab() {
  const access = useAccess();
  const start = () => router.push(access.ok ? '/scan' : '/routine/plans');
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

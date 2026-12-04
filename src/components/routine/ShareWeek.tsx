// On the paywall: share Moi with 3 friends, and when 3 of them join, a week of Royal is free.
import React, { useEffect, useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { haptic } from '../../lib/haptics';
import { myShare, refreshAccess } from '../../lib/routine/access';
import { F } from '../../theme';
import { ring, WINE } from '../home/Site';

export function ShareWeek() {
  const [s, setS] = useState<{ url: string; joined: number; until?: string } | null>(null);
  const [note, setNote] = useState('');
  useEffect(() => { myShare(false).then(x => { setS(x); if (x?.until) refreshAccess(); }).catch(() => {}); }, []);
  const joined = Math.min(3, s?.joined ?? 0);
  const until = s?.until ? new Date(s.until) : null;
  const active = !!until && until.getTime() > Date.now();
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
    <View style={{ borderRadius: 22, padding: 18, gap: 12, backgroundColor: '#FFF7F9', borderWidth: 1, borderColor: 'rgba(158,53,80,0.22)' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: '#F6DDE4', alignItems: 'center', justifyContent: 'center' }}>
          <Svg width={22} height={22} viewBox="0 0 24 24"><Path d="M4 11h16v9H4zM3 7h18v4H3zM12 7v13M12 7c-1.5-3-5-3.5-5-1.2C7 7 9.5 7 12 7zm0 0c1.5-3 5-3.5 5-1.2C17 7 14.5 7 12 7z" stroke={WINE} strokeWidth={1.8} fill="none" strokeLinejoin="round" /></Svg>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: F.semibold, fontSize: 17, color: '#111114' }}>{active ? 'Your free week is on' : 'Get a free week of Royal'}</Text>
          <Text style={{ fontFamily: F.regular, fontSize: 14, lineHeight: 19, color: '#4A4F63' }}>
            {active ? `Royal is yours until ${until!.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}.` : 'Share Moi with 3 friends. When 3 join, your week starts.'}
          </Text>
        </View>
      </View>
      {!active ? (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }} accessible accessibilityLabel={`${joined} of 3 friends joined`}>
            {[0, 1, 2].map(i => <View key={i} style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: i < joined ? WINE : 'rgba(158,53,80,0.15)' }} />)}
            <Text style={{ fontFamily: F.medium, fontSize: 13, color: '#4A4F63', marginLeft: 4 }}>{joined} of 3</Text>
          </View>
          {s?.url ? <Text selectable style={{ fontFamily: F.medium, fontSize: 13, color: '#4A4F63' }}>Your code: <Text style={{ fontFamily: F.bold, color: '#111114', letterSpacing: 1 }}>{s.url.split('ref=')[1]?.toUpperCase()}</Text></Text> : null}
          <Pressable onPress={share} accessibilityRole="button" accessibilityLabel="Share Moi with friends"
            style={({ hovered, pressed, focused }: any) => ({ height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8,
              backgroundColor: pressed ? '#7E2A41' : hovered ? '#8E2F48' : WINE, transform: [{ scale: pressed ? 0.98 : 1 }], ...ring(focused) })}>
            <Svg width={16} height={16} viewBox="0 0 24 24"><Path d="M12 15V3M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" stroke="#FFF" strokeWidth={2.2} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>
            <Text style={{ fontFamily: F.semibold, fontSize: 15, color: '#FFF' }}>Share with friends</Text>
          </Pressable>
          {note ? <Text accessibilityLiveRegion="polite" selectable style={{ fontFamily: F.regular, fontSize: 13, color: '#4A4F63', textAlign: 'center' }}>{note}</Text> : null}
        </>
      ) : null}
    </View>
  );
}

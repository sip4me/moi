import { router } from 'expo-router';
import React from 'react';
import { Image, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { INK, Key, SitePage, useSiteWide, WINE } from '../components/home/Site';
import { SiteFooter } from '../components/home/SiteFooter';
import { useFounding, useOffer } from '../lib/routine/access';
import { haptic } from '../lib/haptics';
import { F } from '../theme';

/** usemoi.com/pricing: three plans side by side, each with a Try Moi key (layout after the reference: icon, name, line,
 *  price, note, key, then what's included). Prices are the live Stripe prices. */

type Plan = { name: string; line: string; price: string; note: string; was?: string; plus?: string; perks: string[]; to: string; icon: 0 | 1 | 2; tag?: string };

// Plan stickers, in order: the baby bird with a rattle, the dove with a letter, then Moi's royal crown.
const STICKERS = [require('../../assets/sticker-bird-rattle.webp'), require('../../assets/sticker-dove.webp'), require('../../assets/crown-pink.png')];
const STICKER_ALT = ['A baby bird carrying a rattle', 'A dove carrying a letter', 'Moi’s royal crown'];
function Sticker({ level }: { level: 0 | 1 | 2 }) {
  return <Image source={STICKERS[level]} resizeMode="contain" style={{ width: 92, height: 80 }} accessibilityLabel={STICKER_ALT[level]} />;
}

function Check() {
  return <Svg width={18} height={18} viewBox="0 0 24 24"><Path d="M5 12.5l4.5 4.5L19 7.5" stroke={INK} strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>;
}

function Card({ p, wide }: { p: Plan; wide: boolean }) {
  return (
    <View style={{ flex: wide ? 1 : undefined, maxWidth: wide ? 400 : undefined, borderRadius: 28, padding: wide ? 32 : 26, backgroundColor: 'rgba(255,255,255,0.72)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.9)', shadowColor: '#2A2F45', shadowOpacity: 0.08, shadowRadius: 30, shadowOffset: { width: 0, height: 16 } }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <Sticker level={p.icon} />
        {p.tag ? <View style={{ paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, backgroundColor: '#F3E5CD' }}><Text style={{ fontFamily: F.semibold, fontSize: 12, color: '#7A5A1E' }}>{p.tag}</Text></View> : null}
      </View>
      <Text accessibilityRole="header" style={{ fontFamily: F.display, fontSize: 44, lineHeight: 50, color: '#111114', marginTop: 22 }}>{p.name}</Text>
      <Text style={{ fontFamily: F.regular, fontSize: 17, color: '#4A4F63', marginTop: 2 }}>{p.line}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 10, marginTop: 26 }}>
        <Text style={{ fontFamily: F.semibold, fontSize: 32, letterSpacing: -0.8, color: '#111114' }}>{p.price}</Text>
        {p.was ? <Text style={{ fontFamily: F.regular, fontSize: 16, color: '#8A8DA0', textDecorationLine: 'line-through' }}>{p.was}</Text> : null}
      </View>
      <Text style={{ fontFamily: F.regular, fontSize: 14, lineHeight: 20, color: '#5E6272', marginTop: 6, minHeight: wide ? 40 : undefined }}>{p.note}</Text>
      <View style={{ marginTop: 24 }}><Key label="Try Moi" height={52} wide onPress={() => { haptic(); router.push(p.to as any); }} /></View>
      <View style={{ height: 1, backgroundColor: 'rgba(17,17,20,0.1)', marginVertical: 26 }} />
      {p.plus ? <Text style={{ fontFamily: F.semibold, fontSize: 15, color: '#111114', marginBottom: 14 }}>{p.plus}</Text> : null}
      <View style={{ gap: 14 }}>
        {p.perks.map(k => (
          <View key={k} style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
            <View style={{ marginTop: 1 }}><Check /></View>
            <Text style={{ flex: 1, fontFamily: F.regular, fontSize: 15, lineHeight: 21, color: '#2A2F45' }}>{k}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

export function PricingSection() {
  const wide = useSiteWide();
  const offer = useOffer();
  const f = useFounding();
  const founding = f?.open ?? true;
  const launch = offer.open;
  const plans: Plan[] = [
    { name: 'Free', line: 'Start your routine', price: '$0', note: 'Free for everyone', icon: 0, to: '/routine/chat',
      perks: ['4 questions with Moi', 'Build your routine, step by step', 'Snap your shelf to add what you own'] },
    { name: 'Royal', line: 'For your everyday routine', price: launch ? '$4' : '$10', was: launch ? '$10' : undefined, icon: 1, tag: launch ? 'Launch offer' : undefined,
      note: launch ? 'Per month, at the launch price. Cancel anytime.' : 'Per month. Cancel anytime.', to: '/routine/plans', plus: 'Everything in Free, plus:',
      perks: ['Unlimited questions with Moi', 'Every gap in your routine and its fix', 'Picks matched to your hair, skin and budget', 'Hair scans that track change over time'] },
    { name: 'Royal Yearly', line: 'For your whole year', price: '$2.48', icon: 2, tag: 'Best value',
      note: 'Per month, $29.74 billed once a year. Cancel anytime.', to: '/routine/plans?want=routine_founder', plus: 'Everything in Royal, plus:',
      perks: ['Save 38% on the monthly price', ...(founding ? ['Product database access for life (first 1,000 members)'] : []), 'Your routines on any device'] },
  ];
  return (
    <>
      <View nativeID="pricing" style={{ alignItems: 'center', width: '100%', paddingHorizontal: wide ? 70 : 16, paddingTop: wide ? 56 : 28 }}>
        <Text accessibilityRole="header" style={{ fontFamily: F.display, fontSize: wide ? 88 : 54, lineHeight: wide ? 96 : 60, color: WINE, textAlign: 'center', width: '100%' }}>Pick your plan</Text>
        <Text style={{ fontFamily: F.displayItalic, fontSize: wide ? 26 : 21, color: INK, textAlign: 'center', marginTop: 8, width: '100%' }}>Start free. Go Royal later.</Text>
        <View style={{ flexDirection: wide ? 'row' : 'column', gap: wide ? 24 : 16, marginTop: wide ? 56 : 32, width: '100%', maxWidth: 1250, justifyContent: 'center', alignItems: wide ? 'stretch' : 'stretch' }}>
          {plans.map(p => <Card key={p.name} p={p} wide={wide} />)}
        </View>
        <Text style={{ fontFamily: F.regular, fontSize: 13, color: '#5E6272', marginTop: 28, textAlign: 'center' }}>Payments are handled by Stripe. Cancel anytime from your profile.</Text>
      </View>
    </>
  );
}

export default function Pricing() {
  return <SitePage current="Pricing"><PricingSection /><SiteFooter /></SitePage>;
}

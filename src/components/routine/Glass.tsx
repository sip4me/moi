import React, { useEffect, useRef } from 'react';
import { Animated, Easing, useWindowDimensions, View, type ViewStyle } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';
import { fill } from '../../lib/routine/shine';

/**
 * The welcome screen's glassmorphism ground, shared so the start of the flow, the gap reveal and the paywall
 * feel like one brand: a grainy peach-to-teal gradient (no circles).
 * `anchor` is the box the circles gather around (defaults to the middle of the screen).
 */
export function GlassBackdrop(_: { anchor?: { w: number; h: number } }) {
  return (
    <View {...fill('glass-bg')} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, overflow: 'hidden', backgroundColor: '#EADFE6' }}>
    </View>
  );
}

/**
 * The working pages' ground: the top half of the welcome gradient (peach into lilac) fading to pearl, with the
 * same three colour circles, softer and kept to the top corners so they never sit behind a form or a list.
 */
export function SoftBackdrop() {
  // The welcome screen's own ground (same gradient, same drifting circles) for ambiance, under a frosted veil so the
  // working pages stay calm and every frosted plate reads clearly on top.
  return (
    <>
      <GlassBackdrop />
      <View {...fill('soft-frost')} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, backgroundColor: 'rgba(244,244,248,0.55)' }} />
    </>
  );
}

/** A frosted glass card with a fine white edge (web blurs what's behind it; native gets a translucent card). */
/** `solid` frosts more, for forms with small text. */
export function GlassCard({ children, style, solid }: { children: React.ReactNode; style?: ViewStyle; solid?: boolean }) {
  return (
    <View {...fill(solid ? 'glass-panel' : 'glass-card')} style={[{ borderRadius: 28, borderWidth: 1, borderColor: 'rgba(255,255,255,0.6)', backgroundColor: 'rgba(255,255,255,0.55)', padding: 20 }, style]}>
      {children}
    </View>
  );
}

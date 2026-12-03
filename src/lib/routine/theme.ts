// "Pick your look": the color Moi wears. Each theme is a shimmery metal for its preview card, plus a soft tint of the
// same color for the app's background, so dark text stays readable on every theme.
import { useEffect } from 'react';
import { Platform } from 'react-native';
import { useRoutine } from './model';

export type Theme = {
  key: string;
  name: string;
  /** The card: shadow, base, highlight (a metallic sweep runs dark → light → dark). */
  metal: [string, string, string];
  /** Text on the card, picked for contrast against the base. */
  ink: string;
  /** Second line of text on the card. */
  soft: string;
  /** The app background: four soft stops, top to bottom. Light enough for #111114 text. */
  tint: [string, string, string, string];
};

export const THEMES: Theme[] = [
  { key: 'pearl', name: 'Pearl', metal: ['#BDB9B0', '#E7E4DC', '#FFFFFF'], ink: '#111114', soft: '#4A4F63', tint: ['#F3F3EF', '#E7E8E3', '#D6D7D0', '#C3C2B9'] },
  { key: 'rose-gold', name: 'Rose Gold', metal: ['#B8786A', '#E2AE9F', '#FBE3DA'], ink: '#2A1410', soft: '#5A3A32', tint: ['#FBF1EC', '#F3DFD7', '#E8CABF', '#D9B3A6'] },
  { key: 'champagne', name: 'Champagne', metal: ['#B49556', '#E3CB98', '#FFF4D8'], ink: '#2A2110', soft: '#5C4A26', tint: ['#FBF6EA', '#F2E8D2', '#E6D7B6', '#D6C298'] },
  { key: 'garnet', name: 'Garnet', metal: ['#5E1A2C', '#9E3550', '#C9607E'], ink: '#FFFFFF', soft: '#FBE3EA', tint: ['#FBF0F2', '#F2DDE2', '#E6C4CD', '#D6A8B5'] },
  { key: 'royal-plum', name: 'Royal Plum', metal: ['#3E1A38', '#6E2F5E', '#9A5A88'], ink: '#FFFFFF', soft: '#F3E2EF', tint: ['#F7F0F5', '#EBDDE7', '#DCC6D6', '#C9ABC2'] },
  { key: 'sapphire', name: 'Sapphire', metal: ['#1A2650', '#2F4A92', '#5A78C4'], ink: '#FFFFFF', soft: '#E2E9FB', tint: ['#F0F3FA', '#DFE5F3', '#C8D2EA', '#ADBADC'] },
  { key: 'onyx', name: 'Onyx', metal: ['#141416', '#3A3A40', '#6A6A74'], ink: '#FFFFFF', soft: '#E4E4EA', tint: ['#F2F2F3', '#E3E3E6', '#CFCFD4', '#B8B8BF'] },
];

export const themeOf = (key?: string) => THEMES.find(t => t.key === key) ?? THEMES[0];

/** The card's shimmery face (web). */
export const metalFace = (t: Theme) =>
  `linear-gradient(135deg, ${t.metal[0]} 0%, ${t.metal[1]} 28%, ${t.metal[2]} 48%, ${t.metal[1]} 66%, ${t.metal[0]} 100%)`;

/** Paints the app background in the chosen theme (web). Pearl is the default look and needs nothing. */
export function useApplyTheme() {
  const key = useRoutine().theme;
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const t = themeOf(key);
    let el = document.getElementById('moi-theme') as HTMLStyleElement | null;
    if (!el) { el = document.createElement('style'); el.id = 'moi-theme'; document.head.appendChild(el); }
    el.textContent = t.key === 'pearl' ? '' :
      `html body [data-fill="glass-bg"][data-fill] { background-image: radial-gradient(60% 38% at 30% 8%, rgba(255,255,255,0.85) 0%, rgba(255,255,255,0) 70%), radial-gradient(50% 32% at 80% 40%, rgba(255,255,255,0.35) 0%, rgba(255,255,255,0) 70%), linear-gradient(180deg, ${t.tint[0]} 0%, ${t.tint[1]} 30%, ${t.tint[2]} 62%, ${t.tint[3]} 100%) !important; }`;
  }, [key]);
}

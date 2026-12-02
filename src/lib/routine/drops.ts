import { allSteps, type RoutineState } from './model';

/**
 * Weekly look drops: a small set of looks that changes every week, ordered by how much of each the
 * person already owns. The match moves as their shelf grows, so each week holds a little surprise.
 */
export type Drop = { id: string; name: string; line: string; colors: [string, string, string]; steps: string[] };

export const DROPS: Drop[] = [
  { id: 'glazed', name: 'Glazed skin', line: 'Dewy, glassy and fresh', colors: ['#F6D8C8', '#F2B9A6', '#FFFFFF'], steps: ['cleanser', 'serum', 'moisturizer', 'highlighter', 'lip_balm'] },
  { id: 'brownlip', name: '90s brown lip', line: 'Lined, matte and a little glossy', colors: ['#8A4B3A', '#B86F5A', '#E9C2B0'], steps: ['lips', 'lip_gloss', 'brows', 'bronzer', 'mascara'] },
  { id: 'cleangirl', name: 'Clean girl', line: 'Brushed brows, skin first', colors: ['#EED6C4', '#D9A58C', '#C98276'], steps: ['moisturizer', 'concealer', 'brows', 'blush', 'lip_balm', 'spf'] },
  { id: 'siren', name: 'Siren eyes', line: 'Lifted, sharp and smoky', colors: ['#2B2230', '#6B4E5E', '#C9A9A6'], steps: ['eyeliner', 'eyeshadow', 'mascara', 'concealer', 'lips'] },
  { id: 'strawberry', name: 'Strawberry makeup', line: 'Flushed cheeks, freckle glow', colors: ['#F08A8E', '#E85C6A', '#F9C9C5'], steps: ['blush', 'lip_gloss', 'highlighter', 'brows', 'mascara'] },
  { id: 'cocoa', name: 'Cocoa glam', line: 'Warm bronze, soft shimmer', colors: ['#6E4430', '#A86F4C', '#E0B48A'], steps: ['foundation', 'bronzer', 'eyeshadow', 'lips', 'highlighter', 'powder'] },
  { id: 'nomakeup', name: 'No-makeup makeup', line: 'You, on a very good day', colors: ['#F1D9CB', '#E3B9A5', '#C48F80'], steps: ['primer', 'concealer', 'brows', 'mascara', 'lip_balm'] },
  { id: 'berry', name: 'Blurred berry lip', line: 'Soft-focus, just-bitten', colors: ['#7E2747', '#B4466B', '#E7A3B8'], steps: ['lips', 'lip_balm', 'blush', 'mascara'] },
  { id: 'latte', name: 'Latte makeup', line: 'Creamy browns, toasty warmth', colors: ['#C8A487', '#9C7356', '#6A4A36'], steps: ['bronzer', 'eyeshadow', 'eyeliner', 'lips', 'lip_gloss'] },
  { id: 'barrier', name: 'Barrier reset', line: 'Calm, plump, comfortable skin', colors: ['#E8EEF2', '#C9DCE6', '#A9C7D6'], steps: ['cleanser', 'serum', 'moisturizer', 'spf', 'face_mask'] },
  { id: 'cherry', name: 'Cherry cola', line: 'Deep red lip, crisp liner', colors: ['#5A1420', '#8E2330', '#D8B2A8'], steps: ['lips', 'eyeliner', 'mascara', 'powder', 'concealer'] },
  { id: 'sunkissed', name: 'Sun-kissed', line: 'Bronzed, warm and glowy', colors: ['#E3A06E', '#C97A4E', '#F6D2A8'], steps: ['bronzer', 'blush', 'highlighter', 'lip_gloss', 'spf'] },
];

/** ISO-ish week number, so every week brings a new set. */
export const weekNo = (d = new Date()) => Math.floor((d.getTime() / 86400000 + 4) / 7);

const hash = (s: string) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };

export type ScoredDrop = Drop & { own: number; total: number; missing: string[] };

/** What the person owns, by product type. */
export const ownedCategories = (s: RoutineState) => new Set(allSteps(s).filter(x => x.step.item).map(x => x.step.item!.category));

/** This week's three looks for this person, best match first. */
export function weeklyDrops(s: RoutineState, seed = '', week = weekNo()): ScoredDrop[] {
  const have = ownedCategories(s);
  const order = DROPS.map(d => ({ d, k: hash(`${seed}:${week}:${d.id}`) })).sort((a, b) => a.k - b.k).slice(0, 3).map(x => x.d);
  return order.map(d => {
    const missing = d.steps.filter(c => !have.has(c));
    return { ...d, own: d.steps.length - missing.length, total: d.steps.length, missing };
  }).sort((a, b) => b.own / b.total - a.own / a.total);
}

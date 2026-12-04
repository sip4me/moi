import { supabase } from '../supabase';

/** Moi's look library: pins from Moi's public Pinterest boards, labeled by AI (supabase/functions/looks-sync).
 *  Moi keeps the pin link, the board feed's image link and the labels; pictures load from Pinterest and link back to the pin. */
export type LookLabels = {
  name: string; focus: 'hair' | 'makeup' | 'both'; summary: string; vibes: string[]; presentation?: string; illustrated?: boolean;
  hair_length?: string | null; hair_texture?: string | null; hair_color?: string | null; hair_technique?: string[];
  makeup_intensity?: string | null; eye_look?: string | null; lip_look?: string | null; skin_depth?: string | null; undertone?: string | null;
};
export type Look = { pin_id: string; pin_url: string; image_url: string; board_slug: string; labels: LookLabels };

/** What onboarding asks, in the library's own words. */
export type Wants = { area?: string | null; vibes: string[]; length?: string | null; texture?: string | null; depth?: string | null; undertone?: string | null };

const DEPTHS = ['fair', 'light', 'medium', 'tan', 'deep'];
const LENGTHS = ['buzz', 'pixie', 'short', 'bob', 'shoulder', 'long', 'extra_long'];

/** How well a look fits what they told Moi. Vibes count most, then hair, then complexion. */
export function score(l: LookLabels, w: Wants) {
  let s = 0;
  for (const v of l.vibes ?? []) if (w.vibes.includes(v)) s += 4;
  if (w.area === 'hair' && l.focus !== 'makeup') s += 2;
  if (w.area === 'makeup' && l.focus !== 'hair') s += 2;
  if (w.length && l.hair_length) {
    const d = Math.abs(LENGTHS.indexOf(w.length) - LENGTHS.indexOf(l.hair_length));
    s += d === 0 ? 3 : d === 1 ? 1 : 0;
  }
  if (w.texture && l.hair_texture === w.texture) s += 3;
  if (w.depth && l.skin_depth) {
    const d = Math.abs(DEPTHS.indexOf(w.depth) - DEPTHS.indexOf(l.skin_depth));
    s += d === 0 ? 3 : d === 1 ? 1.5 : 0;
  }
  if (w.undertone && l.undertone === w.undertone) s += 1;
  return s;
}

let cache: Look[] | null = null;
export async function loadLooks(): Promise<Look[]> {
  if (cache) return cache;
  const sb = supabase();
  if (!sb) return [];
  const { data } = await sb.from('looks').select('pin_id,pin_url,image_url,board_slug,labels').limit(1000);
  cache = (data ?? []) as Look[];
  return cache;
}

/** Their top 3 looks, one per board so the three feel different. */
export function topLooks(all: Look[], w: Wants, n = 3): Look[] {
  const ranked = all.map(l => ({ l, s: score(l.labels, w) })).sort((a, b) => b.s - a.s);
  const out: Look[] = []; const boards = new Set<string>();
  for (const { l } of ranked) { if (boards.has(l.board_slug)) continue; boards.add(l.board_slug); out.push(l); if (out.length === n) break; }
  return out;
}

/** Short chips for a look card. */
export function lookTags(l: LookLabels): string[] {
  const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1).replace(/_/g, ' ');
  return [l.vibes?.[0], l.hair_length && l.focus !== 'makeup' ? `${cap(l.hair_length)} hair` : null, l.hair_texture ? cap(l.hair_texture) : null, l.lip_look ?? l.eye_look]
    .filter((x): x is string => !!x).map(cap).slice(0, 3);
}

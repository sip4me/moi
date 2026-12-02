import AsyncStorage from '@react-native-async-storage/async-storage';
import { CHAT_KEY, getCatalog, setRoutine, type Item, type RoutineState } from './routine/model';

/**
 * Test build (the demo branch only): Moi answers from sample replies on the device, so no AI credits are used,
 * nothing is charged, and free messages and Royal are counted on this device only.
 */
export const DEMO = process.env.EXPO_PUBLIC_DEMO === '1';
const LEFT_KEY = 'moi-demo-left';
const FREE = 4;

const REPLIES: { match: RegExp; text: string; cats: string[] }[] = [
  { match: /frizz/, text: 'Frizz usually means moisture escaping as your hair dries. Seal it in: a leave-in on soaking wet hair, then a few drops of oil on the ends.', cats: ['leave_in', 'oil'] },
  { match: /buildup|build-up|clarif/, text: 'Buildup sits on the scalp and stops your leave-in from working. Use a clarifying shampoo once a week and massage it in with your fingertips.', cats: ['clarifying'] },
  { match: /thin/, text: 'For thinning areas, be gentle: a soft scalp massage, less tension from tight styles, and a lightweight scalp treatment. If it keeps getting worse, check with a dermatologist.', cats: ['scalp_treatment'] },
  { match: /wash day|wash-day|routine/, text: 'A simple wash day: pre-poo oil, shampoo, condition, leave-in, then oil to seal. About 40 minutes.', cats: ['shampoo', 'conditioner'] },
  { match: /skin|acne|breakout/, text: 'Keep it simple: a gentle cleanser, a moisturizer and SPF every morning. Add one active at a time.', cats: ['cleanser', 'moisturizer', 'spf'] },
  { match: /makeup|lip|look/, text: 'For an easy everyday look: skin tint, brows brushed up, mascara and a tinted lip.', cats: ['mascara', 'lips', 'lip_gloss'] },
  { match: /product|ingredient|label|fit/, text: 'Send me the ingredient list or a photo of the label and I’ll tell you if it fits your hair. In test mode I’ll show you how picks look.', cats: ['leave_in'] },
];

export async function demoChat(history: { role: string; text: string }[], s: RoutineState) {
  const royal = !!s.testUnlock;
  let left = Number((await AsyncStorage.getItem(LEFT_KEY)) ?? FREE);
  if (!royal && left <= 0) return { ok: false as const, why: 'limit' as const, limit: FREE, paywall: true };
  if (!royal) { left -= 1; await AsyncStorage.setItem(LEFT_KEY, String(left)); }
  await new Promise(r => setTimeout(r, 1400)); // feel like Moi is thinking
  const said = (history[history.length - 1]?.text ?? '').toLowerCase();
  const r = REPLIES.find(x => x.match.test(said)) ?? { text: 'Got it. Tell me a bit more, or tap one of the goals below and I’ll build from there.', cats: [] as string[] };
  const products = getCatalog().products;
  const cards = r.cats.map(c => products.find(p => p.category === c)).filter((p): p is Item => !!p).slice(0, 3)
    .map(item => ({ source: 'moi' as const, why: 'Test pick from Moi’s catalogue.', step: item.category.replace(/_/g, ' '), shadeMatch: null, item }));
  return { ok: true as const, text: `${r.text}${cards.length ? '' : ''}`, ask: null, cards, save: [], left: royal ? 99 : left, royal };
}

/** Start the test over: a fresh chat, 4 free messages again, and Royal locked again. */
export async function resetDemo() {
  await AsyncStorage.multiRemove([LEFT_KEY, CHAT_KEY]);
  setRoutine(r => ({ ...r, testUnlock: undefined }));
  if (typeof window !== 'undefined') setTimeout(() => window.location.assign('/routine/chat'), 150);
}

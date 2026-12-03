// Moi Routine paywall: plans, who has access, the founding-offer counter and the people counter.
// Access = an active subscription (Routine or tracker plan), a founding spot (lifetime database access),
// or, while Stripe isn't switched on, a test unlock kept on this device.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { Linking, Platform } from 'react-native';
import { ensureUser, supabase } from '../supabase';
import { setRoutine, useRoutine } from './model';
import { DEMO } from '../demo';

export type RoutinePlan = 'routine_founder' | 'routine_monthly' | 'routine_standard' | 'routine_weekly';
export const FOUNDING_CAP = 1000;
export const ROUTINE_PLANS: Record<RoutinePlan, { label: string; price: string; per: string; perks: string[] }> = {
  routine_founder: { label: 'Founding yearly', price: '$38', per: 'year', perks: ['Lifetime access to the product database', '$3.17 a month'] },
  routine_monthly: { label: 'Monthly', price: '$10', per: 'month', perks: ['Cancel anytime'] },
  // The regular price, once someone's 3-day launch offer has ended.
  routine_standard: { label: 'Monthly', price: '$10', per: 'month', perks: ['Unlimited searches', 'Cancel anytime'] },
  routine_weekly: { label: 'Weekly', price: '$7', per: 'week', perks: ['Cancel any week'] },
};

// ── Access ────────────────────────────────────────────────────────────────────
type Access = { loading: boolean; paid: boolean; founder: boolean; spot?: number; declined?: boolean; /** Free week from sharing with 3 friends: when it ends. */ week?: string };
let access: Access = { loading: true, paid: false, founder: false };
const subs = new Set<() => void>();
let loadP: Promise<void> | null = null;

export function refreshAccess(): Promise<void> {
  loadP = (async () => {
    const sb = supabase();
    if (!sb) { access = { loading: false, paid: false, founder: false }; return; }
    const { data } = await sb.auth.getSession();
    const uid = data.session?.user.id;
    if (!uid) { access = { loading: false, paid: false, founder: false }; return; }
    const [s, f, w] = await Promise.all([
      sb.from('subscriptions').select('status, plan').eq('user_id', uid).maybeSingle(),
      sb.from('founders').select('spot').eq('user_id', uid).maybeSingle(),
      sb.from('ref_rewards').select('until').eq('user_id', uid).maybeSingle(),
    ]);
    const until = (w.data as { until?: string } | null)?.until;
    const week = until && new Date(until).getTime() > Date.now() ? until : undefined;
    const st = (s.data as { status?: string } | null)?.status;
    // past_due / unpaid: a renewal charge failed (often not enough balance). Stripe retries; the app asks for a new card.
    access = { loading: false, paid: st === 'active' || st === 'trialing' || !!week, week, founder: !!f.data, spot: (f.data as { spot?: number } | null)?.spot, declined: st === 'past_due' || st === 'unpaid' || st === 'incomplete' };
  })().catch(() => { access = { ...access, loading: false }; }).finally(() => subs.forEach(f => f()));
  return loadP;
}

/** ok: may see the gap report and shop. */
export function useAccess() {
  const a = useSyncExternalStore(f => { subs.add(f); return () => { subs.delete(f); }; }, () => access, () => access);
  const s = useRoutine();
  if (!loadP) refreshAccess();
  const test = !!s.testUnlock;
  useEffect(() => { if ((a.paid || a.founder) && !s.saved) setRoutine(r => ({ ...r, saved: true })); }, [a.paid, a.founder, s.saved]);
  return { ...a, test, ok: a.paid || a.founder || test, loading: a.loading && !test };
}

// ── Share with 3 friends, get a free week ───────────────────────────────────
const REF_KEY = 'moi-ref';
/** Remembers the share code from a link like usemoi.com/?ref=abc1234, so it counts once they pick a plan. */
export function catchRef() {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return;
  try { const c = new URLSearchParams(window.location.search).get('ref'); if (c && /^[a-z0-9]{6,8}$/i.test(c)) localStorage.setItem(REF_KEY, c.toLowerCase()); } catch { /* private mode */ }
}
/** They picked a plan: count them for the friend who shared Moi. */
export async function redeemRef() {
  let c: string | null = null;
  try { c = Platform.OS === 'web' ? localStorage.getItem(REF_KEY) : null; } catch { /* private mode */ }
  if (!c) return;
  const sb = supabase(); if (!sb) return;
  await ensureUser();
  await sb.rpc('redeem_ref', { p_code: c }).then(() => { try { localStorage.removeItem(REF_KEY); } catch {} }, () => {});
}
/** Their share link and how many friends have joined through it. */
export async function myShare(create = true): Promise<{ url: string; joined: number; until?: string } | null> {
  const sb = supabase(); if (!sb) return null;
  if (create) await ensureUser();
  else if (!(await sb.auth.getSession()).data.session) return null; // just looking: no account made
  const [{ data: code }, { data: st }] = await Promise.all([sb.rpc('my_ref_code'), sb.rpc('ref_status')]);
  if (!code) return null;
  const s = (st ?? {}) as { joined?: number; until?: string | null };
  return { url: `https://usemoi.com/?ref=${code}`, joined: s.joined ?? 0, until: s.until ?? undefined };
}

const open = (url: string) => (Platform.OS === 'web' ? window.location.assign(url) : Linking.openURL(url));

/** Opens Stripe Checkout. Returns 'test' when Stripe isn't switched on yet: access is then unlocked on this device. */
export async function checkoutRoutine(plan: RoutinePlan, spin = false): Promise<'opened' | 'test'> {
  const sb = supabase();
  if (!sb || DEMO) { setRoutine(r => ({ ...r, testUnlock: plan, saved: true })); return 'test'; } // test build: never charges
  await ensureUser();
  const { data, error } = await sb.functions.invoke<{ configured: boolean; url?: string; error?: string }>('create-checkout', { body: { plan, ...(spin ? { spin: true } : {}) } });
  if (error) throw error;
  if (!data?.configured) { setRoutine(r => ({ ...r, testUnlock: plan, saved: true })); return 'test'; }
  if (!data.url) throw new Error(data.error ?? 'Checkout unavailable');
  open(data.url);
  return 'opened';
}

/** The "Not now" wheel: the server spins once per account and keeps the result; checkout applies it. */
export async function spinOffer(): Promise<{ percent: 20 | 30 | 50; again: boolean }> {
  const sb = supabase();
  if (!sb) return { percent: 30, again: false }; // test build without a backend
  await ensureUser();
  const { data, error } = await sb.functions.invoke<{ percent?: number; again?: boolean; error?: string }>('spin-offer', { body: {} });
  if (error || !data?.percent) throw error ?? new Error(data?.error ?? 'Spin failed');
  return { percent: data.percent as 20 | 30 | 50, again: !!data.again };
}

// ── Counters ──────────────────────────────────────────────────────────────────
/** Founding spots taken so far, refreshed every 30 seconds while shown. */
export function useFounding() {
  const [f, setF] = useState<{ taken: number; left: number; open: boolean } | null>(null);
  useEffect(() => {
    const sb = supabase();
    if (!sb) return;
    let alive = true;
    const get = () => sb.rpc('founding_status').then(({ data }) => { if (alive && data) setF(data as any); });
    get();
    const t = setInterval(get, 30000);
    return () => { alive = false; clearInterval(t); };
  }, []);
  return f;
}

const DEVICE_KEY = 'moi-device-id';
const uuid = () => globalThis.crypto?.randomUUID?.() ?? 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
  const r = (Math.random() * 16) | 0; return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
});

/** How many people use Moi (one per device). Counts this device once, then refreshes every 30 seconds. */
export function useMembers() {
  const [n, setN] = useState<number | null>(null);
  useEffect(() => {
    const sb = supabase();
    if (!sb) return;
    let alive = true;
    (async () => {
      let id = await AsyncStorage.getItem(DEVICE_KEY).catch(() => null);
      if (!id) { id = uuid(); await AsyncStorage.setItem(DEVICE_KEY, id).catch(() => {}); }
      const { data } = await sb.rpc('register_member', { p_device: id });
      if (alive && data != null) setN(Number(data));
    })().catch(() => {});
    const t = setInterval(() => sb.rpc('member_count').then(({ data }) => { if (alive && data != null) setN(Number(data)); }), 30000);
    return () => { alive = false; clearInterval(t); };
  }, []);
  return n;
}

// ── Launch offer ──────────────────────────────────────────────────────────────
/** Each person's offer runs 3 days from the first time they see the paywall; then the price is $10 a month. */
export const OFFER_MS = 3 * 24 * 60 * 60 * 1000;
const OFFER_KEY = 'moi-offer-start';
export function useOffer() {
  const [start, setStart] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    AsyncStorage.getItem(OFFER_KEY).then(v => {
      const t = Number(v);
      if (t > 0) setStart(t); else { const n = Date.now(); AsyncStorage.setItem(OFFER_KEY, String(n)); setStart(n); }
    }).catch(() => setStart(Date.now()));
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const left = start == null ? OFFER_MS : Math.max(0, start + OFFER_MS - now);
  return { loading: start == null, open: left > 0, left };
}
export const countdown = (ms: number) => {
  const s = Math.floor(ms / 1000), d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  return d ? `${d}d ${h}h ${m}m` : `${h}h ${String(m).padStart(2, '0')}m ${String(sec).padStart(2, '0')}s`;
};

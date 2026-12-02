import { ensureUser, supabase } from '../supabase';

/**
 * What the reminder sender needs to know, saved on the person's own profile row (RLS: own row only):
 * how long Moi is holding their unfinished routine, the look it's for, when they usually get ready,
 * and their time zone, so nudges land at a sensible local hour.
 */
const tz = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { return null; } };

async function save(fields: Record<string, unknown>) {
  const sb = supabase();
  const uid = await ensureUser().catch(() => null);
  if (!sb || !uid) return;
  await sb.from('profiles').upsert({ id: uid, timezone: tz(), ...fields }, { onConflict: 'id' });
}

/** Holding (or no longer holding) their routine. */
export const syncHeld = (until: number | null, look?: string) =>
  save({ held_until: until ? new Date(until).toISOString() : null, held_look: until ? (look ?? '').slice(0, 120) || null : null }).catch(() => {});

/** Their usual get-ready hour (local), or null to stop the nudge. Reminders keep their other switches. */
export async function syncReady(hour: number | null) {
  const sb = supabase();
  const uid = await ensureUser().catch(() => null);
  if (!sb || !uid) return;
  const { data } = await sb.from('profiles').select('reminders').eq('id', uid).maybeSingle();
  await save({ ready_hour: hour, reminders: { ...((data?.reminders as object) ?? {}), ready: hour != null } }).catch(() => {});
}

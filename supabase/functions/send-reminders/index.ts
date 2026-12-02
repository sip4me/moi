// Hourly reminder sender (called by pg_cron). Works in each person's own time zone and sends at most
// one reminder per slot. Two kinds of people get nudges:
//
// Hair tracker (onboarded) people:
//   8 AM  — wash day, the Sunday check-in scan, or else a brief good-morning nudge
//   1 PM  — a midday nudge, only if nothing is ticked yet today
//   8 PM  — tonight's habits (bonnet, massage, wind down…)
// Moi Routine people:
//   their get-ready hour — this week's looks, "see how much you already own"
//   11 AM — their held routine has 2 days left (push, and one email if Resend is set up)
//   5 PM  — new people saved their shared routine
//
// Copy is brief, warm and never guilt-tripping. House rules: at most 2 a day, nothing 10 PM–7 AM, and
// after 3 unopened reminders in a row it steps back to wash days and held routines only until they open one.
import { createClient } from 'npm:@supabase/supabase-js@2';
import webpush from 'npm:web-push@3.6.7';

type Summary = { washEvery?: number; washSteps?: string[]; nightSteps?: string[] };
type Profile = {
  id: string; timezone: string | null; last_wash: string | null; reminders: Record<string, boolean>; plan_summary: Summary;
  onboarded: boolean; ready_hour: number | null; held_until: string | null; held_look: string | null;
};
type Msg = { kind: string; title: string; body: string; url: string; email?: boolean };

const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
const RESEND = Deno.env.get('RESEND_API_KEY');
const SITE = 'https://usemoi.com';
const DAY = 86400000;

function localParts(tz: string | null, now = new Date()) {
  const f = new Intl.DateTimeFormat('en-CA', { timeZone: tz || 'America/Los_Angeles', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hour12: false, weekday: 'short' });
  const p = Object.fromEntries(f.formatToParts(now).map(x => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, hour: Number(p.hour) % 24, weekday: p.weekday };
}
const daysBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / DAY);
const list = (xs: string[] = []) => xs.slice(0, 3).join(', ').toLowerCase();

// This week's three looks: the same rotation the home screen shows (src/lib/routine/drops.ts).
const DROPS: [string, string][] = [
  ['glazed', 'Glazed skin'], ['brownlip', '90s brown lip'], ['cleangirl', 'Clean girl'], ['siren', 'Siren eyes'], ['strawberry', 'Strawberry makeup'], ['cocoa', 'Cocoa glam'],
  ['nomakeup', 'No-makeup makeup'], ['berry', 'Blurred berry lip'], ['latte', 'Latte makeup'], ['barrier', 'Barrier reset'], ['cherry', 'Cherry cola'], ['sunkissed', 'Sun-kissed'],
];
const hash = (s: string) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const weekNo = (d = new Date()) => Math.floor((d.getTime() / DAY + 4) / 7);
const thisWeek = () => { const w = weekNo(); return DROPS.map(([id, name]) => ({ name, k: hash(`:${w}:${id}`) })).sort((a, b) => a.k - b.k).slice(0, 3).map(x => x.name); };

/** The hair tracker's nudges (only for people using the tracker). */
function trackerMsg(p: Profile, doneToday: number, hour: number, date: string, weekday: string): Msg | null {
  const on = (k: string) => p.reminders?.[k] !== false;
  const every = p.plan_summary?.washEvery ?? 3;
  const washDay = p.last_wash ? daysBetween(p.last_wash, date) >= every : false;
  if (hour === 8) {
    if (washDay && on('wash_interval')) return { kind: 'wash', title: 'Wash day 💧', body: p.plan_summary?.washSteps?.length ? `Today: ${list(p.plan_summary.washSteps)}.` : 'Your wash routine is ready.', url: '/' };
    if (weekday === 'Sun' && on('scan')) return { kind: 'scan', title: 'Check-in scan', body: 'Same light, same spot. About a minute.', url: '/' };
    return { kind: 'morning', title: 'Good morning', body: 'Your recs are ready. One small step toward your goal?', url: '/' };
  }
  if (hour === 13 && doneToday === 0) return { kind: 'midday', title: 'Midday check-in', body: 'Tick one rec, earn a coin.', url: '/' };
  if (hour === 20 && p.plan_summary?.nightSteps?.length) return { kind: 'night', title: 'Tonight', body: `${list(p.plan_summary.nightSteps)}. Tap when done.`, url: '/' };
  return null;
}

/** Moi Routine's nudges: held routine, get-ready looks, saves of their shared routine. */
async function routineMsg(p: Profile, hour: number, now: Date): Promise<Msg | null> {
  const on = (k: string) => p.reminders?.[k] !== false;
  // Held routine with 2 days or less left: one nudge, at 11 AM.
  if (p.held_until && hour === 11) {
    const left = Date.parse(p.held_until) - now.getTime();
    if (left > 0 && left <= 2 * DAY) {
      const since = new Date(Date.parse(p.held_until) - 7 * DAY).toISOString();
      const { count } = await admin.from('notification_log').select('id', { count: 'exact', head: true }).eq('user_id', p.id).eq('kind', 'held').gte('sent_at', since);
      if (!count) {
        const look = p.held_look ? `Your ${p.held_look} look` : 'Your routine';
        return { kind: 'held', title: 'Still saving your spot 💕', body: `${look} and picks are here for ${left > DAY ? '2 more days' : 'one more day'}.`, url: '/routine/welcome', email: true };
      }
    }
  }
  // Their get-ready hour: this week's looks.
  if (p.ready_hour != null && hour === p.ready_hour && on('ready')) {
    const [a, b] = thisWeek();
    return { kind: 'ready', title: hour < 12 ? 'Getting ready?' : 'Plans tonight?', body: `New this week: ${a}, ${b} and more. See how much you already own.`, url: '/routine/welcome' };
  }
  // 5 PM: people who saved their shared routine since the last time we said so (at most a week back).
  if (hour === 17 && on('follows')) {
    const { data: last } = await admin.from('notification_log').select('sent_at').eq('user_id', p.id).eq('kind', 'follow').order('sent_at', { ascending: false }).limit(1).maybeSingle();
    const since = last?.sent_at && Date.parse(last.sent_at) > now.getTime() - 7 * DAY ? last.sent_at : new Date(now.getTime() - DAY).toISOString();
    const { count } = await admin.from('routine_follows').select('follower', { count: 'exact', head: true }).eq('owner', p.id).gt('created_at', since);
    if (count) return { kind: 'follow', title: 'Your routine is a hit', body: count === 1 ? 'Someone new saved your routine.' : `${count} people saved your routine.`, url: '/routine/profile' };
  }
  return null;
}

/** The held-routine email (only that one; everything else is push). */
async function sendEmail(userId: string, msg: Msg, logId: string) {
  if (!RESEND) return false;
  const { data } = await admin.auth.admin.getUserById(userId);
  const to = data?.user?.email;
  if (!to) return false;
  const link = `${SITE}${msg.url}?n=${logId}`;
  const html = `<!doctype html><html><body style="margin:0;background:#F4F2F6;font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif">
<div style="max-width:440px;margin:0 auto;padding:32px 20px">
<div style="background:#fff;border-radius:24px;padding:28px 24px;border:1px solid #E7E4EC">
<p style="font-size:12px;letter-spacing:1px;color:#9E3550;margin:0 0 10px;font-weight:600">MOI</p>
<h1 style="font-size:22px;line-height:28px;color:#111114;margin:0 0 10px">${msg.title}</h1>
<p style="font-size:15px;line-height:22px;color:#3A3D4A;margin:0 0 22px">${msg.body} Pick up right where you left off.</p>
<a href="${link}" style="display:block;text-align:center;background:#111114;color:#fff;text-decoration:none;font-weight:600;font-size:15px;padding:14px 18px;border-radius:16px">Pick up where I left off</a>
</div>
<p style="text-align:center;font-size:12px;line-height:18px;color:#8E9298;margin:18px 0 0">You’re getting this once because Moi is holding your routine. Questions? hello@usemoi.com</p>
</div></body></html>`;
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${RESEND}`, 'Content-Type': 'application/json', 'Idempotency-Key': `held-${logId}` },
    body: JSON.stringify({ from: 'Moi <hello@usemoi.com>', to: [to], reply_to: 'hello@usemoi.com', subject: msg.title, html, text: `${msg.body} Pick up where you left off: ${link}` }),
  });
  if (!r.ok) console.error('held email failed', r.status, await r.text());
  return r.ok;
}

Deno.serve(async req => {
  const { data: cfg } = await admin.rpc('get_push_config');
  if (!cfg || req.headers.get('x-cron-secret') !== cfg.moi_cron_secret) return new Response('Forbidden', { status: 403 });
  webpush.setVapidDetails('mailto:hello@moi.app', cfg.moi_vapid_public, cfg.moi_vapid_private);
  const now = new Date();

  const { data: tokens } = await admin.from('push_tokens').select('id, user_id, platform, token, subscription').eq('platform', 'web');
  // People with push on, plus anyone whose held routine is ending (they can still get the one email).
  const { data: held } = await admin.from('profiles').select('id').gt('held_until', now.toISOString()).lte('held_until', new Date(now.getTime() + 2 * DAY).toISOString());
  const users = [...new Set([...(tokens ?? []).map(t => t.user_id), ...(held ?? []).map(h => h.id)])];
  if (!users.length) return Response.json({ sent: 0 });
  const { data: profiles } = await admin.from('profiles').select('id, timezone, last_wash, reminders, plan_summary, onboarded, ready_hour, held_until, held_look').in('id', users);

  let sent = 0;
  for (const p of (profiles ?? []) as Profile[]) {
    const { date, hour, weekday } = localParts(p.timezone, now);
    if (p.reminders?.all === false || hour < 7 || hour >= 22) continue;
    let msg = await routineMsg(p, hour, now);
    if (!msg && p.onboarded) {
      const { count: doneToday } = await admin.from('done_log').select('lever_id', { count: 'exact', head: true }).eq('user_id', p.id).eq('day', date);
      msg = trackerMsg(p, doneToday ?? 0, hour, date, weekday);
    }
    if (!msg) continue;
    const { data: recent } = await admin.from('notification_log').select('kind, sent_at, opened_at').eq('user_id', p.id).order('sent_at', { ascending: false }).limit(5);
    const today = (recent ?? []).filter(r => localParts(p.timezone, new Date(r.sent_at)).date === date);
    if (today.length >= 2 || today.some(r => r.kind === msg!.kind)) continue;
    const ignored = (recent ?? []).slice(0, 3);
    if (ignored.length === 3 && ignored.every(r => !r.opened_at) && msg.kind !== 'wash' && msg.kind !== 'held') continue;

    const mine = (tokens ?? []).filter(t => t.user_id === p.id);
    if (!mine.length && !msg.email) continue;
    const { data: log } = await admin.from('notification_log').insert({ user_id: p.id, kind: msg.kind }).select('id').single();
    const id = log?.id ?? '';
    for (const t of mine) {
      try {
        await webpush.sendNotification(t.subscription, JSON.stringify({ title: msg.title, body: msg.body, kind: msg.kind, url: `${msg.url}?n=${id}` }));
        sent++;
      } catch (e) {
        const code = (e as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) await admin.from('push_tokens').delete().eq('id', t.id); // subscription expired
      }
    }
    if (msg.email && id && (await sendEmail(p.id, msg, id))) sent++;
  }
  return Response.json({ sent });
});

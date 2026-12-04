// "See it on you": one preview of the person's own selfie wearing the look they picked in onboarding.
// The selfie is used for this one request and never stored; the preview goes back to the app only.
// Image model: Gemini 2.5 Flash Image through Vercel AI Gateway (about $0.04 a preview).
// Limits: 1 preview per free account (usage kind 'tryon_free'), 10 a day for Royal (kind 'tryon').
// Secret: AI_GATEWAY_API_KEY. Without it: { configured: false } and the app skips the step.
import { createClient } from 'npm:@supabase/supabase-js@2';

const KEY = Deno.env.get('AI_GATEWAY_API_KEY');
const MODEL = 'google/gemini-2.5-flash-image';
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' };
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

/** The look in words the image model can follow, from the look's labels. */
function describe(l: any): string {
  const bits: string[] = [];
  if (l.focus !== 'hair') {
    if (l.makeup_intensity) bits.push(`${l.makeup_intensity} makeup`);
    if (l.eye_look) bits.push(`${l.eye_look.toLowerCase()} eyes`);
    if (l.lip_look) bits.push(`${l.lip_look.toLowerCase()} lips`);
  }
  if (l.focus !== 'makeup') {
    if (l.hair_color) bits.push(`${String(l.hair_color).replace('_', ' ')} hair colour`);
    if (l.hair_technique?.length) bits.push(l.hair_technique.join(', ').replace(/_/g, ' '));
  }
  return `${l.name}: ${l.summary ?? ''} ${bits.length ? `(${bits.join('; ')})` : ''}`.trim();
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (!KEY) return json({ configured: false });
  let claimed: { user: string; kind: string; royal: boolean } | null = null;
  try {
    const token = req.headers.get('Authorization')?.replace('Bearer ', '') ?? '';
    const { data: { user } } = await db.auth.getUser(token);
    if (!user) return json({ error: 'Sign in first' }, 401);
    const body = await req.json().catch(() => ({})) as { image?: string; pin_id?: string; look?: string };
    const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(body.image ?? '');
    if (!m || m[2].length * 0.75 > 4_000_000) return json({ error: 'That photo couldn’t be read. Try a JPG or PNG.' }, 400);

    // The look: from Moi's library when they picked a pin, else the look's name.
    let look = String(body.look ?? '').slice(0, 120);
    if (body.pin_id) {
      const { data } = await db.from('looks').select('labels').eq('pin_id', body.pin_id).maybeSingle();
      if (data?.labels) look = describe(data.labels);
    }
    if (!look) return json({ error: 'Pick a look first' }, 400);

    const { data: sub } = await db.from('subscriptions').select('status').eq('user_id', user.id).maybeSingle();
    const royal = sub?.status === 'active' || sub?.status === 'trialing';
    const kind = royal ? 'tryon' : 'tryon_free';
    const { data: used } = royal
      ? await db.rpc('claim_usage', { p_user: user.id, p_kind: kind, p_limit: 10 })
      : await db.rpc('claim_lifetime', { p_user: user.id, p_kind: kind, p_limit: 1 });
    if (used == null) return json({ configured: true, limited: true });
    claimed = { user: user.id, kind, royal };

    const prompt = `Edit this selfie so the same person is wearing this beauty look: ${look}.
Keep their face, features, skin tone, expression, pose, background and lighting exactly the same; only change makeup and hair colour or styling to match the look. Photorealistic, natural, flattering, no text or watermark.
If the photo has no clear face, return the photo unchanged.`;
    const res = await fetch('https://ai-gateway.vercel.sh/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: MODEL, modalities: ['text', 'image'],
        messages: [{ role: 'user', content: [{ type: 'image_url', image_url: { url: body.image } }, { type: 'text', text: prompt }] }],
      }),
    });
    if (!res.ok) throw new Error(`gateway ${res.status} ${(await res.text()).slice(0, 200)}`);
    const out = await res.json();
    const msg = out.choices?.[0]?.message ?? {};
    const img = msg.images?.[0]?.image_url?.url ?? msg.images?.[0]?.url
      ?? (Array.isArray(msg.content) ? msg.content.find((c: any) => c.type === 'image_url')?.image_url?.url : null);
    if (!img || !/^data:image\//.test(img)) throw new Error('no image returned');
    return json({ configured: true, preview: img });
  } catch (e) {
    console.error(e);
    if (claimed) await db.rpc(claimed.royal ? 'release_usage' : 'release_lifetime', { p_user: claimed.user, p_kind: claimed.kind });
    return json({ error: 'Moi couldn’t make the preview right now. Try again.' }, 500);
  }
});

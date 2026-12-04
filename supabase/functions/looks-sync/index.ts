// Keeps Moi's look library in step with Moi's public Pinterest boards (pinterest.com/moi_is_me).
// 1. Reads each active board's public RSS feed (public.look_boards) and adds new pins to public.looks.
// 2. Labels unlabeled pins with Claude (length, texture, colour, makeup, complexion, vibe...) so onboarding can match users to looks.
// Pins stay on Pinterest: Moi stores the pin link, Pinterest's image link and the labels only.
// Safe to call any time: it only adds new pins and labels each pin once. LABEL_PER_RUN caps AI calls per call.
// Secret: ANTHROPIC_API_KEY.
import { createClient } from 'npm:@supabase/supabase-js@2';

const KEY = Deno.env.get('ANTHROPIC_API_KEY');
const MODEL = 'claude-sonnet-5-5';
const USER = 'moi_is_me';
const LABEL_PER_RUN = 40;

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' };
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

const VIBES = ['clean girl', 'soft glam', 'full glam', 'siren', 'gothic', 'alt', 'dark feminine', 'old hollywood', 'vintage', '90s', 'y2k', 'natural', 'editorial', 'romantic', 'edgy', 'sporty'];

const TOOL = {
  name: 'labels',
  description: 'Labels describing the beauty look in the picture, used to match people with looks they can recreate.',
  input_schema: {
    type: 'object',
    properties: {
      found: { type: 'boolean', description: 'False when there is no hair or makeup look to read.' },
      name: { type: 'string', description: 'Short name for the look, 2 to 4 words, e.g. "Copper curly shag".' },
      focus: { type: 'string', enum: ['hair', 'makeup', 'both'] },
      illustrated: { type: 'boolean', description: 'True for a drawing, cartoon or illustration rather than a photo.' },
      presentation: { type: 'string', enum: ['feminine', 'masculine', 'androgynous'], description: 'How the hairstyle and makeup are styled, not a guess about the person.' },
      hair_length: { type: ['string', 'null'], enum: ['buzz', 'pixie', 'short', 'bob', 'shoulder', 'long', 'extra_long', null] },
      hair_texture: { type: ['string', 'null'], enum: ['straight', 'wavy', 'curly', 'coily', 'locs', 'braids', 'twists', null] },
      hair_color: { type: ['string', 'null'], enum: ['black', 'dark_brown', 'brown', 'caramel', 'blonde', 'platinum', 'red', 'copper', 'burgundy', 'pastel', 'vivid', 'grey', null] },
      hair_technique: { type: 'array', items: { type: 'string', enum: ['balayage', 'highlights', 'split_dye', 'ombre', 'fade', 'undercut', 'bangs', 'layers', 'updo', 'slick_back', 'blowout', 'finger_waves'] } },
      makeup_intensity: { type: ['string', 'null'], enum: ['none', 'natural', 'soft', 'full', 'dramatic', null] },
      eye_look: { type: ['string', 'null'], enum: ['Barely there', 'Micro wing', 'Smudged kohl', 'Siren eyes', 'Soft metallic', 'Smokey', 'Graphic', null] },
      lip_look: { type: ['string', 'null'], enum: ['Lip contour', 'Blurred lip', 'Glossy', 'Bold red', 'Dark lip', 'Nude', 'Pink', null] },
      skin_depth: { type: ['string', 'null'], enum: ['fair', 'light', 'medium', 'tan', 'deep', null], description: 'Complexion depth shown, for matching makeup shades. Null if unclear or illustrated.' },
      undertone: { type: ['string', 'null'], enum: ['cool', 'neutral', 'warm', 'olive', null] },
      vibes: { type: 'array', maxItems: 3, items: { type: 'string', enum: VIBES } },
      summary: { type: 'string', description: 'One sentence describing the look, no more than 18 words.' },
    },
    required: ['found', 'name', 'focus', 'illustrated', 'presentation', 'vibes', 'summary'],
  },
};

const SYSTEM = `You label beauty inspiration pictures for Moi, a beauty app that matches people with looks they can recreate.
- Describe the look only. Never name or guess who the person is, and never label ethnicity, race, age or anything personal.
- Complexion depth and undertone describe the makeup shades the look uses, so people with a similar complexion can find it.
- Use null when a field cannot be seen. Pick at most 3 vibes.
- The board the pin was saved to is a hint, not the answer: label what the picture shows.
Always answer with the labels tool.`;

function parseRss(xml: string) {
  const items: { pin_id: string; pin_url: string; image_url: string; caption: string | null }[] = [];
  for (const m of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const it = m[1].replace(/<!\[CDATA\[|\]\]>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
    // Logged-out feeds give opaque pin links, so the image's file hash is the stable id.
    const link = /<link>(https:\/\/www\.pinterest\.com\/pin\/[^<\s]+)<\/link>/.exec(it);
    const img = /<img src="(https:\/\/i\.pinimg\.com\/[^"]+\/([0-9a-f]{32})\.[a-z]+)"/.exec(it);
    if (!link || !img) continue;
    const title = /<title>([\s\S]*?)<\/title>/.exec(it)?.[1].trim() || null;
    items.push({ pin_id: img[2], pin_url: link[1], image_url: img[1].replace(/\/\d+x\//, '/736x/'), caption: title });
  }
  return items;
}

/** Pinterest's image, sent to the AI as data (Anthropic can't fetch pinimg.com itself). */
async function imageData(url: string) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`Image ${r.status}`);
  const media_type = (r.headers.get('content-type') ?? 'image/jpeg').split(';')[0];
  const buf = new Uint8Array(await r.arrayBuffer());
  let bin = ''; for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
  return { type: 'base64', media_type, data: btoa(bin) };
}

async function label(image_url: string, board: string, caption: string | null) {
  const source = await imageData(image_url);
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'x-api-key': KEY!, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({
      model: MODEL, max_tokens: 700, system: SYSTEM,
      tools: [TOOL], tool_choice: { type: 'auto' },
      messages: [{ role: 'user', content: [
        { type: 'image', source },
        { type: 'text', text: `Board: ${board}${caption ? `\nCaption: ${caption}` : ''}` },
      ] }],
    }),
  });
  if (!res.ok) throw new Error(`AI ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const out = await res.json();
  const use = out.content?.find((c: any) => c.type === 'tool_use');
  if (!use) throw new Error('No labels returned');
  return use.input;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (!KEY) return json({ configured: false });

  const { data: boards } = await db.from('look_boards').select('slug,name').eq('active', true);
  const report: Record<string, number | string> = {};
  for (const b of boards ?? []) {
    try {
      const r = await fetch(`https://www.pinterest.com/${USER}/${b.slug}.rss`, { headers: { 'user-agent': 'Mozilla/5.0 (compatible; MoiLooks/1.0)' } });
      if (!r.ok) throw new Error(`RSS ${r.status}`);
      const items = parseRss(await r.text());
      if (items.length) {
        await db.from('looks').upsert(items.map((i) => ({ ...i, board_slug: b.slug })), { onConflict: 'pin_id', ignoreDuplicates: true });
      }
      await db.from('look_boards').update({ last_synced: new Date().toISOString(), last_error: null }).eq('slug', b.slug);
      report[b.slug] = items.length;
    } catch (e) {
      const msg = String((e as Error).message ?? e);
      await db.from('look_boards').update({ last_error: msg }).eq('slug', b.slug);
      report[b.slug] = msg;
    }
  }

  const names = Object.fromEntries((boards ?? []).map((b) => [b.slug, b.name]));
  const { data: todo } = await db.from('looks').select('pin_id,board_slug,image_url,caption').is('labels', null).is('label_error', null).limit(LABEL_PER_RUN);
  let labeled = 0, failed = 0;
  await Promise.all((todo ?? []).map(async (p) => {
    try {
      const labels = await label(p.image_url, names[p.board_slug] ?? p.board_slug, p.caption);
      await db.from('looks').update({ labels, labeled_at: new Date().toISOString(), hidden: labels.found === false }).eq('pin_id', p.pin_id);
      labeled++;
    } catch (e) {
      await db.from('looks').update({ label_error: String((e as Error).message ?? e).slice(0, 300) }).eq('pin_id', p.pin_id);
      failed++;
    }
  }));
  const { count: left } = await db.from('looks').select('pin_id', { count: 'exact', head: true }).is('labels', null).is('label_error', null);
  return json({ boards: report, labeled, failed, left });
});

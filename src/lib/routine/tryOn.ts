/** "See it on you": sends a selfie (shrunk on the device) and the look they picked to the try-look function,
 *  which returns one preview. Nothing is stored: the selfie and the preview live only on this screen. */
import { ensureUser, supabase } from '../supabase';
import { shrink } from './readLook';

export type TryOn = { ok: true; preview: string } | { ok: false; why: 'off' | 'limit' | 'error'; message?: string };

export async function tryOn(photo: string, look: { pin_id?: string; name: string }): Promise<TryOn> {
  const sb = supabase();
  if (!sb) return { ok: false, why: 'off' };
  await ensureUser();
  const image = await shrink(photo);
  if (!image) return { ok: false, why: 'error', message: 'That photo couldn’t be read. Try a JPG or PNG.' };
  const { data, error } = await sb.functions.invoke<{ configured?: boolean; limited?: boolean; preview?: string; error?: string }>('try-look', { body: { image, pin_id: look.pin_id, look: look.name } });
  if (error || !data) return { ok: false, why: 'error' };
  if (data.configured === false) return { ok: false, why: 'off' };
  if (data.limited) return { ok: false, why: 'limit' };
  if (!data.preview) return { ok: false, why: 'error', message: data.error };
  return { ok: true, preview: data.preview };
}

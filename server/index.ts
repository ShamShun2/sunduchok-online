// Supabase Edge Function «sunduchok»: комнаты для игры по сети.
import './engine.js';
import './rooms.js';
import { createClient } from 'jsr:@supabase/supabase-js@2';

// deno-lint-ignore no-explicit-any
const R = (globalThis as any).SunduchokRooms;
const URL_ = Deno.env.get('SUPABASE_URL')!;
const KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const db = createClient(URL_, KEY, { auth: { persistSession: false } });

const store = {
  async get(code: string) {
    const { data, error } = await db.from('rooms').select('state,version').eq('code', code).maybeSingle();
    if (error) throw error;
    return data;
  },
  async create(code: string, state: unknown) {
    const { error } = await db.from('rooms').insert({ code, state, version: 0 });
    return !error;
  },
  async update(code: string, state: unknown, version: number) {
    const { data, error } = await db.from('rooms')
      .update({ state, version: version + 1, updated_at: new Date().toISOString() })
      .eq('code', code).eq('version', version).select('code');
    if (error) throw error;
    return !!data && data.length === 1;
  },
  async notify(code: string, v: number) {
    await fetch(`${URL_}/realtime/v1/api/broadcast`, {
      method: 'POST',
      headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: [{ topic: `sunduchok-${code}`, event: 'v', payload: { v } }] }),
    });
  },
  async cleanup() {
    await db.from('rooms').delete().lt('updated_at', new Date(Date.now() - 2 * 864e5).toISOString());
  },
};

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return new Response('Сундучок', { status: 405, headers: CORS });
  let body;
  try { body = await req.json(); } catch { return Response.json({ ok: false, error: 'Неверный запрос' }, { status: 400, headers: CORS }); }
  try {
    const r = await R.handle(body, store);
    return Response.json(r.json, { status: r.status, headers: CORS });
  } catch (e) {
    console.error('sunduchok error', e);
    return Response.json({ ok: false, error: 'Ошибка сервера' }, { status: 500, headers: CORS });
  }
});

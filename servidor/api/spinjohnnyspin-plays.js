// Apunta cada partida de Spin Johnny Spin, se guarde o no el récord, con los datos de la visita. No almacena la IP.
import { randomBytes } from 'node:crypto';
import { GAMES, MAX_MS, UUID, VERSION, digest, ip, setup, sql, tooMany, visit } from './_spinjohnnyspin.js';

const POSTS_PER_MINUTE = 60;
const NAME = /^[a-z][a-z0-9_-]{0,23}$/; // nombre corto: los mundos y obstáculos nuevos no obligan a tocar el servidor
const whole = (v, max) => v === undefined || (Number.isInteger(v) && v >= 1 && v <= max);
const named = v => v === undefined || (typeof v === 'string' && NAME.test(v));

function problem(b) {
  if (!b || typeof b !== 'object' || Array.isArray(b)) return 'Se espera un objeto JSON';
  if (!GAMES.includes(b.game)) return 'Juego desconocido';
  if (typeof b.run_id !== 'string' || !UUID.test(b.run_id)) return 'run_id no válido';
  if (typeof b.version !== 'string' || !VERSION.test(b.version)) return 'version no válida';
  if (!['mobile', 'desktop'].includes(b.device)) return 'device no válido';
  if (!['start', 'world', 'leave', 'end'].includes(b.state)) return 'state no válido';
  if (!Number.isInteger(b.time_ms) || b.time_ms < 0 || b.time_ms > MAX_MS) return 'time_ms no válido';
  if (!named(b.world)) return 'world no válido';
  if (!whole(b.world_n, 1000)) return 'world_n no válido';
  if (!whole(b.stage, 20)) return 'stage no válido';
  if (!named(b.killer)) return 'killer no válido';
}

// Clave de hoy (hora de Madrid); las de días anteriores se borran, y también los datos de la visita con más de 25 meses.
let today = {};
async function salt() {
  const day = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' });
  if (today.day !== day) {
    await sql`INSERT INTO spinjohnnyspin_day_salts VALUES (${day}, ${randomBytes(24).toString('hex')}) ON CONFLICT DO NOTHING`;
    await sql`DELETE FROM spinjohnnyspin_day_salts WHERE day < ${day}`;
    await sql`
      UPDATE spinjohnnyspin_plays SET player = NULL, country = NULL, region = NULL, city = NULL, browser = NULL, browser_version = NULL,
        os = NULL, device_type = NULL, language = NULL, referrer = NULL, utm_source = NULL, utm_medium = NULL, utm_campaign = NULL
      WHERE player IS NOT NULL AND started_at < now() - interval '25 months'`;
    const [r] = await sql`SELECT salt FROM spinjohnnyspin_day_salts WHERE day = ${day}`;
    today = { day, salt: r.salt };
  }
  return today;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const fail = (status, error) => res.status(status).json({ error });
  try {
    if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return fail(405, 'Método no permitido'); }
    if (!/^application\/json\b/i.test(req.headers['content-type'] || '')) return fail(415, 'Se espera application/json');
    let b;
    try { b = req.body; } catch { return fail(400, 'JSON no válido'); }
    const bad = problem(b);
    if (bad) return fail(400, bad);
    await setup();
    const { day, salt: s } = await salt();
    if (await tooMany(digest(s, 'spin-plays', ip(req)), POSTS_PER_MINUTE)) return fail(429, 'Demasiados envíos');
    const v = visit(req.headers, b);
    await sql`
      INSERT INTO spinjohnnyspin_plays AS p (run_id, game, version, device, day, player, time_ms, ended, world, world_n, stage, killer,
        country, region, city, browser, browser_version, os, device_type, language, referrer, utm_source, utm_medium, utm_campaign)
      VALUES (${b.run_id}, ${b.game}, ${b.version}, ${b.device}, ${day},
        ${digest(s, 'player', ip(req), req.headers['user-agent'] || '')}, ${b.time_ms}, ${b.state === 'end'},
        ${b.world ?? null}, ${b.world_n ?? null}, ${b.stage ?? null}, ${b.state === 'end' ? b.killer ?? null : null},
        ${v.country}, ${v.region}, ${v.city}, ${v.browser}, ${v.browser_version}, ${v.os}, ${v.device_type}, ${v.language},
        ${v.referrer}, ${v.utm_source}, ${v.utm_medium}, ${v.utm_campaign})
      ON CONFLICT (run_id) DO UPDATE SET
        time_ms = excluded.time_ms, world = excluded.world, world_n = excluded.world_n, stage = excluded.stage,
        killer = excluded.killer, ended = excluded.ended
      -- Los avisos pueden llegar desordenados: una partida terminada ya no cambia y el tiempo nunca baja.
      WHERE p.game = excluded.game AND NOT p.ended AND (excluded.ended OR excluded.time_ms >= p.time_ms)`;
    return res.status(204).end();
  } catch (e) {
    console.error(e);
    return fail(503, 'No disponible ahora mismo');
  }
}

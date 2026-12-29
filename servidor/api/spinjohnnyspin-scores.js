// Récords de Spin Johnny Spin. GET lista los 10 mejores; POST guarda uno.
import { GAMES, MAX_MS, UUID, VERSION, digest, ip, setup, sql, tooMany } from './_spinjohnnyspin.js';

const POSTS_PER_MINUTE = 10;

const top = async game => (await sql`
  SELECT initials, time_ms, version, created_at FROM spinjohnnyspin_scores
  WHERE game = ${game} ORDER BY time_ms DESC, id LIMIT 10`)
  .map(r => ({ initials: r.initials, time_ms: r.time_ms, version: r.version, date: new Date(r.created_at).toISOString() }));

function problem(b) {
  if (!b || typeof b !== 'object' || Array.isArray(b)) return 'Se espera un objeto JSON';
  if (!GAMES.includes(b.game)) return 'Juego desconocido';
  if (typeof b.initials !== 'string' || !/^[A-Z]{3}$/.test(b.initials)) return 'initials: 3 letras de la A a la Z';
  if (!Number.isInteger(b.time_ms) || b.time_ms <= 0 || b.time_ms > MAX_MS) return 'time_ms no válido';
  if (typeof b.version !== 'string' || !VERSION.test(b.version)) return 'version no válida';
  if (typeof b.run_id !== 'string' || !UUID.test(b.run_id)) return 'run_id no válido';
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const fail = (status, error) => res.status(status).json({ error });
  try {
    if (req.method === 'GET') {
      const game = req.query.game ?? 'spinjohnnyspin';
      if (!GAMES.includes(game)) return fail(400, 'Juego desconocido');
      await setup();
      return res.status(200).json({ scores: await top(game) });
    }
    if (req.method !== 'POST') { res.setHeader('Allow', 'GET, POST'); return fail(405, 'Método no permitido'); }
    if (!/^application\/json\b/i.test(req.headers['content-type'] || '')) return fail(415, 'Se espera application/json');
    let b;
    try { b = req.body; } catch { return fail(400, 'JSON no válido'); }
    const bad = problem(b);
    if (bad) return fail(400, bad);
    await setup();
    if (await tooMany(digest(process.env.DATABASE_URL, 'spin-scores', ip(req)), POSTS_PER_MINUTE)) return fail(429, 'Demasiados envíos, espera un minuto');

    const added = await sql`
      INSERT INTO spinjohnnyspin_scores (game, initials, time_ms, version, run_id)
      VALUES (${b.game}, ${b.initials}, ${b.time_ms}, ${b.version}, ${b.run_id})
      ON CONFLICT (run_id) DO NOTHING RETURNING id`;
    const [mine] = await sql`
      SELECT (SELECT count(*)::int + 1 FROM spinjohnnyspin_scores o WHERE o.game = s.game
        AND (o.time_ms > s.time_ms OR (o.time_ms = s.time_ms AND o.id < s.id))) AS rank
      FROM spinjohnnyspin_scores s WHERE s.run_id = ${b.run_id} AND s.game = ${b.game}`;
    if (!mine) return fail(409, 'run_id ya usado en otro juego');
    return res.status(added.length ? 201 : 200).json({ rank: mine.rank, scores: await top(b.game) });
  } catch (e) {
    console.error(e);
    return fail(503, 'Los récords no están disponibles ahora mismo');
  }
}

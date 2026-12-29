// Tablas de Spin Johnny Spin y datos de la visita: los usan spinjohnnyspin-scores.js y spinjohnnyspin-plays.js.
// post_limits es común a todos los juegos de Play.
import { createHash } from 'node:crypto';
import { neon } from '@neondatabase/serverless';

export const GAMES = ['spinjohnnyspin', 'prueba']; // "prueba" sirve para probar sin mezclar datos
export const MAX_MS = 6 * 60 * 60 * 1000;
export const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
export const VERSION = /^\d{1,3}\.\d{1,3}$/;
export const sql = neon(process.env.DATABASE_URL);

let ready;
export const setup = () => ready ??= sql.transaction([
  sql`SELECT pg_advisory_xact_lock(727004)`,
  sql`CREATE TABLE IF NOT EXISTS spinjohnnyspin_scores (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    game text NOT NULL,
    initials text NOT NULL CHECK (initials ~ '^[A-Z]{3}$'),
    time_ms integer NOT NULL CHECK (time_ms > 0),
    version text NOT NULL,
    run_id uuid NOT NULL UNIQUE,
    created_at timestamptz NOT NULL DEFAULT now())`,
  sql`CREATE INDEX IF NOT EXISTS spinjohnnyspin_scores_top ON spinjohnnyspin_scores (game, time_ms DESC, id)`,
  // Sin cookies ni recurrencia: player cambia cada día y no se puede relacionar entre días.
  sql`CREATE TABLE IF NOT EXISTS spinjohnnyspin_plays (
    run_id uuid PRIMARY KEY,
    game text NOT NULL,
    version text NOT NULL,
    device text NOT NULL CHECK (device IN ('mobile', 'desktop')),
    day date NOT NULL,
    player text,
    started_at timestamptz NOT NULL DEFAULT now(),
    time_ms integer NOT NULL DEFAULT 0,
    ended boolean NOT NULL DEFAULT false,
    world text, world_n integer, stage smallint, killer text,
    country text, region text, city text,
    browser text, browser_version text, os text, device_type text, language text,
    referrer text, utm_source text, utm_medium text, utm_campaign text)`,
  sql`CREATE INDEX IF NOT EXISTS spinjohnnyspin_plays_day ON spinjohnnyspin_plays (game, day)`,
  // Clave al azar de cada día. Al borrarla, los códigos de ese día ya no se pueden relacionar con nadie.
  sql`CREATE TABLE IF NOT EXISTS spinjohnnyspin_day_salts (day date PRIMARY KEY, salt text NOT NULL)`,
  sql`CREATE TABLE IF NOT EXISTS post_limits (
    who text NOT NULL, minute timestamptz NOT NULL, n integer NOT NULL, PRIMARY KEY (who, minute))`,
]).catch(e => { ready = undefined; throw e; });

export const digest = (...parts) => createHash('sha256').update(parts.join('\n')).digest('hex').slice(0, 32);
export const ip = req => String(req.headers['x-real-ip'] || '');

// Se guarda un código irreversible de la conexión, nunca la IP, y solo durante una hora.
export async function tooMany(who, limit) {
  const [{ n }] = await sql`
    INSERT INTO post_limits VALUES (${who}, date_trunc('minute', now()), 1)
    ON CONFLICT (who, minute) DO UPDATE SET n = post_limits.n + 1 RETURNING n`;
  if (n === 1) await sql`DELETE FROM post_limits WHERE minute < now() - interval '1 hour'`;
  return n > limit;
}

const clean = (v, max = 80) => typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, max) || null : null;
const first = (ua, list) => { for (const [name, re] of list) { const m = re.exec(ua); if (m) return [name, m[1] || null]; } return [null, null]; };

// El orden importa: casi todos los navegadores dicen ser también Chrome o Safari.
const BROWSERS = [
  ['Instagram', /Instagram (\d+)/], ['Facebook', /FBAV\/(\d+)/], ['TikTok', /(?:musical_ly|BytedanceWebview|TikTok)[^\d]*(\d+)?/],
  ['Samsung Internet', /SamsungBrowser\/(\d+)/], ['Edge', /Edg(?:e|A|iOS)?\/(\d+)/], ['Opera', /(?:OPR|OPiOS|OPT)\/(\d+)/],
  ['Firefox', /(?:Firefox|FxiOS)\/(\d+)/], ['Chrome', /(?:Chrome|CriOS|HeadlessChrome)\/(\d+)/], ['Safari', /Version\/(\d+)[^ ]* (?:Mobile\/\S+ )?Safari/],
];
const SYSTEMS = [['Android', /Android/], ['iOS', /iPhone|iPad|iPod/], ['Windows', /Windows/], ['ChromeOS', /CrOS/], ['macOS', /Macintosh/], ['Linux', /Linux/]];

const host = v => {
  v = clean(v, 500); if (!v) return null;
  try { return new URL(/^[a-z][\w+.-]*:\/\//i.test(v) ? v : 'https://' + v).hostname.replace(/^www\./, '').slice(0, 80) || null; } catch { return null; }
};

// Qué se sabe de una visita a partir de la petición. La IP no se guarda.
export function visit(headers, b) {
  const ua = String(headers['user-agent'] || ''), geo = k => { try { return clean(decodeURIComponent(headers['x-vercel-ip-' + k] || '')); } catch { return null; } };
  const [browser, version] = first(ua, BROWSERS), [os] = first(ua, SYSTEMS);
  // Un iPad se presenta como un Mac: se distingue porque el juego avisa de que es táctil.
  const ipad = os === 'macOS' && b.device === 'mobile';
  const tablet = ipad || /iPad|Tablet/.test(ua) || (os === 'Android' && !/Mobile/.test(ua));
  const lang = /^([a-z]{2,3})(?:-([a-z]{2}))?\b/i.exec(headers['accept-language'] || '');
  return {
    country: /^[A-Z]{2}$/.test(headers['x-vercel-ip-country'] || '') ? headers['x-vercel-ip-country'] : null,
    region: geo('country-region'), city: geo('city'),
    browser, browser_version: version, os: ipad ? 'iOS' : os,
    device_type: tablet ? 'tablet' : b.device,
    language: lang ? lang[1].toLowerCase() + (lang[2] ? '-' + lang[2].toUpperCase() : '') : null,
    referrer: host(b.referrer),
    utm_source: clean(b.utm_source), utm_medium: clean(b.utm_medium), utm_campaign: clean(b.utm_campaign),
  };
}

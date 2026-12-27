# Genera portada.png (960x540) y og.png (1200x630) con los dibujos del propio juego.
# Uso: python ../build.py, python portada.py ../pruebas/test.html y node portada.js; px.ttf es Pixelify Sans 700.
import base64, os, sys
here = os.path.dirname(os.path.abspath(__file__)); src = sys.argv[1]
page = open(src).read()
font = base64.b64encode(open(here + '/px.ttf', 'rb').read()).decode()
scene = r'''
const drawOrb = disc;
window.cover = async (w, h, k, o) => {
  let seed = 11; Math.random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  await document.fonts.add(await new FontFace('Px', 'url(data:font/ttf;base64,@FONT@)').load());
  W = w; H = h; cv.width = W; cv.height = H;
  STARS.forEach(s => { s[0] = Math.random(); s[1] = Math.random(); s[2] = Math.random(); });
  // Los planetas del fondo van a los lados, para que no queden detrás del título
  const orb = drawOrb; disc = (x, y, r) => {
    if (r !== 5) return; const [, , sun, dark] = S.world.sky, [sx, sy] = o.sun;
    orb(sx, sy, 11, sun, dark); g.fillStyle = '#ffe9b0'; for (let i = -18; i <= 18; i++) g.fillRect(sx + i, sy + Math.round(-i * .25), 1, 1);
    orb(...o.moon, 5, ...S.world.moon);
  };
  settle(WORLDS[0]); view = () => ({cx:o.cx, gy:o.gy});
  Object.assign(S, {mode:'cover', clock:2.05, R:o.R, toR:o.R, skinR:o.R, phi:1, ground:false, y:o.y, vy:60, dist:(w * .84 - 5) / .02, boxes:[], slabs:[], things:[], meteor:null});
  const at = px => 1 + px / o.R, thing = (kind, px, extra) => S.things.push({kind, phi:at(px), sprout:false, seen:true, born:-9, walk:0, ...extra});
  o.things.forEach(t => thing(...t));
  S.trim = S.trim.filter(d => S.things.every(p => Math.abs(near(d.phi - p.phi)) * o.R > 11));
  S.boxes = [{phi:at(o.box[0]), y:o.box[1]}];
  S.meteor = {phi:at(o.meteor[0]), t:o.meteor[1]};
  draw();
  const dot = (x, y, c) => { g.fillStyle = c; g.fillRect(x, y, 2, 2); };
  o.dots.forEach(d => dot(...d));
  const out = document.createElement('canvas'); out.width = w * k; out.height = h * k;
  const q = out.getContext('2d'); q.imageSmoothingEnabled = false; q.drawImage(cv, 0, 0, w * k, h * k);
  // Título: blanco, con Johnny en amarillo, borde de tinta y sombra, como en Run Johnny Run
  const words = [['Spin ', '#fff'], ['Johnny', '#ffd23f'], [' Spin', '#fff']];
  const font = n => q.font = n + 'px Px'; font(100); font(Math.floor((w * k - 76) / q.measureText('Spin Johnny Spin').width * 100)); q.textBaseline = 'alphabetic';
  const total = q.measureText('Spin Johnny Spin').width, x0 = (w * k - total) / 2;
  const line = (dx, dy, ink) => { let x = x0; for (const [t, c] of words) { q.fillStyle = ink || c; q.fillText(t, x + dx, o.base + dy); x += q.measureText(t).width; } };
  for (let dy = -8; dy <= 14; dy += 2) for (let dx = -8; dx <= 8; dx += 2) if (Math.abs(dx) + Math.max(0, Math.abs(dy > 6 ? dy - 6 : dy)) <= 12) line(dx, dy, INK);
  line(0, 0);
  return out.toDataURL('image/png');
};
'''.replace('@FONT@', font)
page = page.replace('window.T={', scene + 'window.T={', 1)
open(here + '/portada.html', 'w').write(page)

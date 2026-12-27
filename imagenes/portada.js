const {chromium} = require('playwright'), fs = require('fs');
(async () => {
  const b = await chromium.launch(), p = await b.newPage(); p.on('pageerror', e => console.log('ERR', e.message));
  await p.goto('file://' + __dirname + '/portada.html');
  const jobs = {
    og: [200, 105, 6, {cx:92, gy:78, R:110, y:17, sun:[172, 57], moon:[14, 78], things:[['thorn', 3], ['jelly', 62], ['snail', -44]], box:[36, 34], meteor:[-80, .66], base:152, dots:[[74, 62, '#fff'], [69, 67, '#ffd23f'], [64, 70, '#fff'], [116, 44, '#ffd23f'], [150, 48, '#ffd23f'], [139, 64, '#ffd23f']]}],
    portada: [160, 90, 6, {cx:74, gy:67, R:90, y:16, sun:[139, 48], moon:[9, 66], things:[['thorn', 3], ['jelly', 54], ['snail', -38]], box:[29, 31], meteor:[-66, .64], base:126, dots:[[56, 53, '#fff'], [51, 57, '#ffd23f'], [46, 60, '#fff'], [92, 36, '#ffd23f']]}]};
  for (const [name, a] of Object.entries(jobs)) { const u = await p.evaluate(a => cover(...a), a); fs.writeFileSync(__dirname + `/${name}.png`, Buffer.from(u.split(',')[1], 'base64')); }
  await b.close();
})();

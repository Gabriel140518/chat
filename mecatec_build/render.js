// uso: node render.js entrada.html saida.(pdf|png) [largura altura escala] -> PDF vetorial ou PNG; grava saida.campos.json com os campos data-f
const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const lista = process.argv[2].endsWith('.json') ? JSON.parse(fs.readFileSync(process.argv[2])) : [{ html: process.argv[2], out: process.argv[3], w: +process.argv[4] || 794, h: +process.argv[5] || 1123, s: +process.argv[6] || 1 }];
  const b = await chromium.launch(); 
  for (const j of lista) {
    const p = await b.newPage({ viewport: { width: j.w, height: j.h }, deviceScaleFactor: j.s || 1 }); await p.goto('file://' + j.html); await p.evaluate(() => document.fonts.ready);
    if (j.out.endsWith('.pdf')) {
      const c = await p.evaluate((H) => [...document.querySelectorAll('[data-f]')].map(e => { const r = e.getBoundingClientRect(); const pg = e.closest('.pg'); const q = pg ? pg.getBoundingClientRect() : { top: 0, left: 0 }; return { n: e.dataset.f, t: e.dataset.t || 'x', a: e.dataset.a || 'e', p: pg ? [...document.querySelectorAll('.pg')].indexOf(pg) : 0, x: r.left - q.left, y: r.top - q.top, w: r.width, h: r.height, s: +(e.dataset.s || 0), c: e.dataset.c || '' } }), j.h);
      const est = await p.evaluate(() => [...document.querySelectorAll('.pg')].map((e, i) => [i, e.scrollHeight, e.clientHeight, e.scrollWidth, e.clientWidth]).filter(v => v[1] > v[2] + 1 || v[3] > v[4] + 1)); if (est.length) console.log('ESTOURO', j.out, JSON.stringify(est));
      await p.pdf({ path: j.out, width: j.w + 'px', height: j.h + 'px', printBackground: true, pageRanges: '' }); if (c.length) fs.writeFileSync(j.out + '.campos.json', JSON.stringify(c));
    } else await p.screenshot({ path: j.out, type: j.out.endsWith('.jpg') ? 'jpeg' : 'png', ...(j.out.endsWith('.jpg') ? { quality: 92 } : {}), omitBackground: !!j.transp, clip: { x: 0, y: 0, width: j.w, height: j.h } });
    await p.close();
  }
  await b.close();
})();

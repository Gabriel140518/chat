// Separa o fundo (sem texto) e os textos de cada arte, para gerar modelos editáveis em PowerPoint. uso: node extrai.js lista.json
const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const J = JSON.parse(fs.readFileSync(process.argv[2])), b = await chromium.launch();
  await Promise.all(J.map(async j => {
    const p = await b.newPage({ viewport: { width: j.w, height: j.h } }); await p.goto('file://' + j.html); await p.evaluate(() => document.fonts.ready);
    const T = await p.evaluate(() => {
      const bloco = e => { const d = getComputedStyle(e).display; return d !== 'inline'; }, out = [], hex = c => { const m = c.match(/[\d.]+/g).map(Number); return '#' + m.slice(0, 3).map(v => Math.round(v).toString(16).padStart(2, '0')).join(''); };
      const visita = e => { if (e.tagName === 'svg' || e.tagName === 'SVG') return; const dir = e.textContent.trim() && [...e.children].every(c => c.tagName === 'BR' || c.tagName === 'svg' || !bloco(c)); if (dir && bloco(e)) {
        const ls = [[]]; const anda = (n) => { for (const c of n.childNodes) { if (c.nodeType === 3) { const t = c.textContent.replace(/\s+/g, ' '); if (t.trim() || t === ' ') { const s = getComputedStyle(c.parentElement); ls[ls.length - 1].push({ t, f: s.fontFamily.split(',')[0].replace(/"/g, ''), w: +s.fontWeight, z: parseFloat(s.fontSize), c: hex(s.color) }); } } else if (c.tagName === 'BR') ls.push([]); else if (c.tagName !== 'svg') anda(c); } }; anda(e);
        const r = document.createRange(); r.selectNodeContents(e); const q = e.getBoundingClientRect(), u = r.getBoundingClientRect(), s = getComputedStyle(e); const cen = s.display === 'grid' && s.placeItems.includes('center'); out.push({ x: cen ? q.x : u.x, y: u.y, w: cen ? q.width : Math.max(q.right - u.x, u.width), h: u.height, lh: parseFloat(s.lineHeight) / parseFloat(s.fontSize) || 1.2, ls: parseFloat(s.letterSpacing) || 0, cen, l: ls }); return; } for (const c of e.children) visita(c); };
      visita(document.body); return out; });
    await p.addStyleTag({ content: '*{color:transparent!important}' }); await p.screenshot({ path: j.fundo, type: 'jpeg', quality: 90 }); fs.writeFileSync(j.txt, JSON.stringify(T)); await p.close();
  })); await b.close();
})();

'use strict';
/* Motor da cena: relógio virtual, câmera, toque e digitação sobre o aplicativo REAL (iframe). Cada quadro depende só do seu número: dá para gravar em paralelo. */
const FPS = 30, S = s => document.querySelector(s), entre = (x, a, b) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => a + (b - a) * p;
const suave = p => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2, sai = p => 1 - Math.pow(1 - p, 4), lin = p => p, BATIDA = 60000 / 104;
let agora = 0, T = 0, fimFala = 0, ativo = null, solta = null; const fila = [], FALAS = {}, FALA_EV = [], MARCAS = [], SONS = [], VIVAS = new Map(), VISTAS = new WeakSet();
window.TMP = []; window.BASE = Date.UTC(2027, 0, 5, 13, 24); window.relogio = () => agora; let desvio = 0; window.hora = () => window.BASE + agora + desvio;
const Q = () => S('#q').contentWindow, A = s => Q().document.querySelector(s), V = c => Q().eval(c), tique = () => new Promise(r => setTimeout(r, 0));
const ev = (t, f) => fila.push({ t, f }), tr = (t, d, f, e = suave, i = null) => fila.push({ t, d, f, e, i }), som = (s, t = agora) => SONS.push({ t: Math.round(t), s });
const ate = t => T = Math.max(T, t), pausa = d => T += d;
/* câmera: o telefone vive em pontos de iPhone (393 x 852) e é ampliado por CSS, então o texto é redesenhado nítido em cada escala */
const cam = { s: 1.6, y: 426, x: 196.5, tx: 0, ty: 0, dy: 0, a: 1 }, MEIO = 1186, TOPO = 492, BASE_Y = 1896;
function poeCam() {
  const { s } = cam, largo = 417 * s > 1040; let ty = MEIO - cam.y * s; ty = Math.min(TOPO + 12 * s, Math.max(BASE_Y - 864 * s, ty)); if (864 * s + 12 * s < BASE_Y - TOPO) ty = MEIO + 4 - 426 * s;
  const tx = largo ? entre(540 - cam.x * s, 1068 - 405 * s, 12 + 12 * s) : 540 - 196.5 * s; cam.tx = tx; cam.ty = ty + cam.dy; const f = S('#fone'); f.style.transform = `translate(${cam.tx.toFixed(2)}px,${cam.ty.toFixed(2)}px) scale(${s.toFixed(5)})`; f.style.opacity = cam.a;
}
/* alvos: texto = seletor no aplicativo; com @ = seletor na cena; número = altura em pontos */
function caixa(alvo) {
  if (alvo[0] === '@') { const e = S(alvo.slice(1)); if (!e) return null; const r = e.getBoundingClientRect(); return { x: (r.left - cam.tx) / cam.s, y: (r.top - cam.ty) / cam.s, w: r.width / cam.s, h: r.height / cam.s }; }
  const e = A(alvo); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height };
}
const meio = alvo => { const c = caixa(alvo); return c && [c.x + c.w / 2, c.y + c.h / 2]; };
function camera(s, alvo = 426, d = 850, t = T, x = 196.5) { let u = null; tr(t, d, (p, c) => { const y = typeof alvo === 'number' ? alvo : (caixa(alvo) ? (u = meio(alvo)[1]) : u ?? c.y); cam.s = Math.exp(mix(Math.log(c.s), Math.log(s), p)); cam.y = mix(c.y, y, p); cam.x = mix(c.x, x, p); }, suave, () => ({ ...cam })); }
/* toque: ponto que imita o dedo */
const dedo = { x: 300, y: 900, a: 0 };
let fimToque = null;                                                     // o dedo some sozinho quando a próxima ação demora
function vai(t, alvo, d) { if (fimToque !== null && t - fimToque > 620) some(fimToque + 240); fimToque = null; let u = null; tr(t, d, (p, c) => { const m = Array.isArray(alvo) ? alvo : meio(alvo) || u; if (!m) return; u = m; dedo.x = mix(c.x, m[0], p); dedo.y = mix(c.y, m[1], p) - Math.sin(p * Math.PI) * 10; dedo.a = Math.max(dedo.a, entre(p * 3, 0, 1)); }, suave, () => ({ ...dedo })); }
const anima = (e, q, o) => e.animate(q, { fill: 'both', easing: 'cubic-bezier(.2,.8,.3,1)', duration: 240, ...o });
function aperta(alvo) {
  anima(S('#dedo i'), [{ transform: 'scale(1)' }, { transform: 'scale(.74)', offset: .32 }, { transform: 'scale(1)' }], { duration: 300 }); const u = document.createElement('u'); u.style.cssText = `transform:translate(${dedo.x}px,${dedo.y}px)`; S('#onda').replaceChildren(u);
  anima(u, [{ transform: `translate(${dedo.x}px,${dedo.y}px) scale(.8)`, opacity: .95 }, { transform: `translate(${dedo.x}px,${dedo.y}px) scale(2.3)`, opacity: 0 }], { duration: 400, easing: 'cubic-bezier(.1,.7,.3,1)' });
  const e = alvo[0] === '@' ? S(alvo.slice(1)) : A(alvo); if (e) { e.classList.add('apertado'); window.TMP.push({ t: agora + 140, f: () => e.classList.remove('apertado') }); } som('toque');
}
function toca(alvo, f = null, o = {}) { const d = o.d ?? 460; vai(T, alvo, d); T += d + 30; ev(T, () => aperta(alvo)); fimToque = T; ev(T + 170, async () => { solta0(); if (f) await f(); else { A(alvo).click(); await tique(); } }); T += o.depois ?? 330; }
const some = (t = T) => { fimToque = null; some1(t); }, some1 = t => tr(t, 220, (p, c) => dedo.a = mix(c, 0, p), lin, () => dedo.a);
/* digitação no campo real, com os mesmos eventos do teclado */
const evento = (e, n) => e.dispatchEvent(new (Q().Event)(n, { bubbles: true }));
const solta0 = () => { if (ativo) A(ativo)?.classList.remove('foco'); ativo = null; };
function digita(sel, txt, o = {}) {
  const d = Math.max(150, txt.length / (o.cps ?? 30) * 1000); let n = -1; ev(T, () => { solta0(); ativo = sel; A(sel).classList.add('foco'); });
  tr(T + 60, d, p => { const e = A(sel), k = Math.ceil(p * txt.length); if (k === n || !e) return; if (k > 0) som('tecla'); n = k; e.value = txt.slice(0, k); evento(e, 'input'); }, lin); if (o.muda !== false) ev(T + 70 + d, () => { const e = A(sel); e && evento(e, 'change'); }); T += 60 + d + (o.depois ?? 130);
}
/* rolagem da página e da folha do aplicativo */
const pagina = () => Q().document.documentElement;
function rola(alvo, foco = 330, d = 620, junto = false) { tr(T, d, (p, c) => Q().scrollTo(0, mix(c.a, c.b, p)), suave, () => { const a = Q().scrollY, b = typeof alvo === 'number' ? alvo : a + meio(alvo)[1] - foco; return { a, b: entre(b, 0, pagina().scrollHeight - 852) }; }); if (!junto) T += d; }
function rolaFolha(alvo, foco = 560, d = 420) { tr(T, d, (p, c) => { const f = A('.sh>div'); if (f) f.scrollTop = mix(c.a, c.b, p); }, suave, () => { const f = A('.sh>div'), a = f.scrollTop; return { a, b: entre(a + meio(alvo)[1] - foco, 0, f.scrollHeight - f.clientHeight) }; }); T += d; }
/* realce dourado em volta do que importa */
function realce(alvo, d = 1500, folga = 5, raio = 16) { ev(T, () => { const c = caixa(alvo), a = S('#anel'); a.style.cssText = `left:${c.x - folga}px;top:${c.y - folga}px;width:${c.w + 2 * folga}px;height:${c.h + 2 * folga}px;border-radius:${raio}px`; anima(a, [{ opacity: 0, transform: 'scale(1.05)' }, { opacity: 1, transform: 'scale(1)', offset: .16 }, { opacity: 1, transform: 'scale(1)', offset: .8 }, { opacity: 0, transform: 'scale(1)' }], { duration: d, easing: 'ease-out' }); som('realce'); }); }
/* ---------- cabeçalho ---------- */
function troca(pai, html, sobe = 40) { for (const v of [...pai.children]) { if (v.dataset.v) v.remove(); else { v.dataset.v = 1; anima(v, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateY(${-sobe * .5}px)` }], { duration: 200, easing: 'ease-in' }); } } const e = document.createElement('div'); e.innerHTML = html; pai.append(e); anima(e, [{ opacity: 0, transform: `translateY(${sobe}px)` }, { opacity: 1, transform: 'none' }], { duration: 560, delay: 130 }); }
const PASSOS = 9;
function passo(n, titulo) { if (n > 1) T = Math.ceil((Math.max(T, fimFala + 330)) / BATIDA) * BATIDA; MARCAS.push({ n, t: T, titulo }); ev(T, () => { S('#passo').innerHTML = `PASSO ${n} DE ${PASSOS}<span>DADOS DE EXEMPLO</span>`; troca(S('#tit'), titulo, 74); som('passo'); }); }
function fala(k, html) { const t = Math.max(T, fimFala + 170); FALA_EV.push({ k, t: Math.round(t) }); fimFala = t + FALAS[k].dur * 1000; if (html) ev(t - 60, () => troca(S('#ins'), html, 26)); return t; }
/* ---------- quadro ---------- */
function animacoes() {
  for (const d of [document, Q().document]) for (const a of d.getAnimations()) if (!VISTAS.has(a)) { VISTAS.add(a); a.pause(); VIVAS.set(a, agora); }
  for (const [a, t0] of VIVAS) { const fim = a.effect?.getComputedTiming().endTime ?? 0, t = agora - t0; if (t >= fim) { try { a.finish(); } catch { } VIVAS.delete(a); } else a.currentTime = t; }
}
async function assenta() { if (Q().document.querySelector('#pv')) for (let k = 0; k < 400; k++) { const e = A('#pv'); if (!e || (e.src && e.complete && e.naturalWidth)) break; await new Promise(r => setTimeout(r, 10)); } for (const i of document.images) if (!i.complete) await i.decode().catch(() => { }); }
const med = document.createElement('canvas').getContext('2d');
function cursor() { const c = S('#cur'), e = ativo && A(ativo); if (!e || e.type === 'date' || e.tagName === 'SELECT') { c.style.display = 'none'; return; } const g = Q().getComputedStyle(e), r = e.getBoundingClientRect(); med.font = `${g.fontWeight} ${g.fontSize} ${g.fontFamily}`; c.style.cssText = `display:${agora % 1000 < 620 ? 'block' : 'none'};left:${r.left + parseFloat(g.paddingLeft) + 1 + Math.min(med.measureText(e.value).width, r.width - 28)}px;top:${r.top + (r.height - 20) / 2}px`; }
async function quadro(k) {
  agora = k * 1000 / FPS; for (; ;) { const p = window.TMP.filter(x => x.t <= agora).sort((a, b) => a.t - b.t)[0]; if (!p) break; window.TMP.splice(window.TMP.indexOf(p), 1); p.f(); await tique(); }
  for (let i = 0; i < fila.length; i++) { const x = fila[i]; if (x.ok || x.t > agora) continue; if (x.d === undefined) { x.ok = 1; await x.f(); } else { if (!x.c) x.c = [x.i ? x.i() : null]; const p = entre((agora - x.t) / x.d, 0, 1); x.f(x.e(p), x.c[0]); if (p >= 1) x.ok = 1; } }
  await assenta(); animacoes(); poeCam(); S('#dedo').style.transform = `translate(${dedo.x}px,${dedo.y}px)`; S('#dedo').style.opacity = dedo.a; cursor();
  document.querySelectorAll('#prog b').forEach((b, i) => { const a = MARCAS[i]?.t ?? 1e9, z = MARCAS[i + 1]?.t ?? FIM_PASSOS; b.style.transform = `scaleX(${entre((agora - a) / (z - a), 0, 1)})`; }); Q().document.querySelectorAll('input[type=date]').forEach(e => e.classList.toggle('semdata', !e.value)); S('#sta span').textContent = new Date(window.hora()).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }); window.TOTAL = Math.ceil(FIM_CENA / 1000 * FPS); return agora;
}

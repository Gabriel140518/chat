'use strict';
/* Motor da cena: relógio virtual, câmera, toque e digitação sobre o aplicativo REAL (iframe). Cada quadro depende só do seu número: dá para gravar em paralelo.
   O aplicativo publicado é feito em React e guarda tudo no banco do aparelho; por isso cada ação espera o aplicativo terminar de verdade antes de o quadro ser fotografado. */
const FPS = 30, S = s => document.querySelector(s), entre = (x, a, b) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => a + (b - a) * p;
const suave = p => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2, sai = p => 1 - Math.pow(1 - p, 4), lin = p => p, BATIDA = 60000 / 104;
let agora = 0, T = 0, fimFala = 0, sujo = false; const fila = [], FALAS = {}, FALA_EV = [], MARCAS = [], SONS = [], VIVAS = new Map(), VISTAS = new WeakSet();
window.TMP = []; window.BD = 0; window.MUDOU = 0; window.BASE = Date.UTC(2027, 0, 5, 13, 24); window.relogio = () => agora; let desvio = 0; window.hora = () => window.BASE + agora + desvio;
const Q = () => S('#q').contentWindow, tique = () => new Promise(r => setTimeout(r, 0)), desenha = () => new Promise(r => requestAnimationFrame(() => r())), espera = ms => new Promise(r => setTimeout(r, ms));
const ev = (t, f) => fila.push({ t, f }), tr = (t, d, f, e = suave, i = null) => fila.push({ t, d, f, e, i }), som = (s, t = agora) => SONS.push({ t: Math.round(t), s });
const ate = t => T = Math.max(T, t), pausa = d => T += d;
/* alvos no aplicativo: b:texto = botão ou link com esse nome; l:rótulo = campo; sem prefixo = seletor. Com uma folha aberta, só vale o que está nela. @ = seletor na cena; número = altura em pontos */
const limpo = t => (t || '').replace(/\s+/g, ' ').trim(), nomeDe = e => limpo(e.getAttribute('aria-label') || e.innerText), aparece = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
function A(s) {
  const d = Q().document, m = /^([bl]):(.*)$/.exec(s); if (!m) return d.querySelector(s); const raiz = [...d.querySelectorAll('dialog[open]')].at(-1) ?? d, x = m[2];
  if (m[1] === 'l') { const r = [...raiz.querySelectorAll('label')].find(e => limpo(e.innerText).replace(/ \(opcional\)$/, '') === x); return r ? d.getElementById(r.htmlFor) : raiz.querySelector(`[aria-label="${x}"]`); }
  const L = [...raiz.querySelectorAll('button,a')].filter(aparece); return L.filter(e => nomeDe(e) === x).at(-1) ?? L.find(e => nomeDe(e).startsWith(x));
}
/* câmera: o telefone vive em pontos de iPhone (393 x 852) e é ampliado por CSS, então o texto é redesenhado nítido em cada escala */
const cam = { s: 1.6, tx: 0, ty: 0, dy: 0, a: 1 }, MEIO = 1186, TOPO = 492, BASE_Y = 1896;
/* posição do telefone que mostra o ponto (x, y) na escala s sem descolar das bordas do quadro. O movimento vai de uma posição já limitada a outra: assim toda câmera parte e chega devagar */
function enquadra(s, y, x) { let ty = Math.min(TOPO + 12 * s, Math.max(BASE_Y - 864 * s, MEIO - y * s)); if (876 * s < BASE_Y - TOPO) ty = MEIO + 4 - 426 * s; return { ty, tx: 417 * s > 1040 ? entre(540 - x * s, 1068 - 405 * s, 12 + 12 * s) : 540 - 196.5 * s }; }
let vez = 0; Object.assign(cam, enquadra(1.6, 426, 196.5)); window.CAM = [];
function poeCam() { const f = S('#fone'), y = cam.ty + cam.dy; f.style.transform = `translate(${cam.tx.toFixed(2)}px,${y.toFixed(2)}px) scale(${cam.s.toFixed(5)})`; f.style.opacity = cam.a; window.CAM.push([cam.s, cam.tx, y].map(v => +v.toFixed(3))); }
function caixa(alvo) {
  if (alvo[0] === '@') { const e = S(alvo.slice(1)); if (!e) return null; const r = e.getBoundingClientRect(); return { x: (r.left - cam.tx) / cam.s, y: (r.top - cam.ty - cam.dy) / cam.s, w: r.width / cam.s, h: r.height / cam.s }; }
  const e = A(alvo); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height };
}
const meio = alvo => { const c = caixa(alvo); return c && [c.x + c.w / 2, c.y + c.h / 2]; };
function camera(s, alvo = 426, d = 850, t = T, x = 196.5) { let u = 426; tr(t, d, (p, c) => { if (c.vez !== vez) return; const y = typeof alvo === 'number' ? alvo : (u = meio(alvo)?.[1] ?? u), z = enquadra(s, y, x); cam.s = Math.exp(mix(Math.log(c.s), Math.log(s), p)); cam.tx = mix(c.tx, z.tx, p); cam.ty = mix(c.ty, z.ty, p); }, suave, () => ({ ...cam, vez: ++vez })); }
/* toque: ponto que imita o dedo */
const dedo = { x: 300, y: 900, a: 0 };
let fimToque = null;                                                     // o dedo some sozinho quando a próxima ação demora
function vai(t, alvo, d) { if (fimToque !== null && t - fimToque > 620) some(fimToque + 240); fimToque = null; let u = null; tr(t, d, (p, c) => { const m = Array.isArray(alvo) ? alvo : meio(alvo) || u; if (!m) return; u = m; dedo.x = mix(c.x, m[0], p); dedo.y = mix(c.y, m[1], p) - Math.sin(p * Math.PI) * 10; dedo.a = Math.max(dedo.a, entre(p * 3, 0, 1)); }, suave, () => ({ ...dedo })); }
const anima = (e, q, o) => e.animate(q, { fill: 'both', easing: 'cubic-bezier(.2,.8,.3,1)', duration: 240, ...o }), depois = (ms, f) => window.TMP.push({ t: agora + ms, f });
function aperta(alvo) {
  anima(S('#dedo i'), [{ transform: 'scale(1)' }, { transform: 'scale(.74)', offset: .32 }, { transform: 'scale(1)' }], { duration: 300 }); const u = document.createElement('u'); u.style.cssText = `transform:translate(${dedo.x}px,${dedo.y}px)`; S('#onda').replaceChildren(u);
  anima(u, [{ transform: `translate(${dedo.x}px,${dedo.y}px) scale(.8)`, opacity: .95 }, { transform: `translate(${dedo.x}px,${dedo.y}px) scale(2.3)`, opacity: 0 }], { duration: 400, easing: 'cubic-bezier(.1,.7,.3,1)' });
  const e = alvo[0] === '@' ? S(alvo.slice(1)) : A(alvo); if (!e) throw new Error('alvo não encontrado: ' + alvo + ' em ' + (agora / 1000).toFixed(2)); e.classList.add('apertado'); depois(140, () => e.classList.remove('apertado')); som('toque');
}
function toca(alvo, f = null, o = {}) { const d = o.d ?? 460; vai(T, alvo, d); T += d + 30; ev(T, () => aperta(alvo)); fimToque = T; ev(T + 150, async () => { if (f) await f(); else { const e = A(alvo); if (!e) throw new Error('alvo sumiu: ' + alvo); e.click(); await tique(); } }); T += o.depois ?? 330; }
const some = (t = T) => { fimToque = null; some1(t); }, some1 = t => tr(t, 220, (p, c) => dedo.a = mix(c, 0, p), lin, () => dedo.a);
/* digitação no campo real, uma tecla por vez, com os mesmos eventos do teclado: o aplicativo é que formata telefone, placa e valores */
async function tecla(sel, c, tudo) { const e = A(sel); if (!e) throw new Error('campo não encontrado: ' + sel); const W = Q(), P = e.tagName === 'TEXTAREA' ? W.HTMLTextAreaElement : W.HTMLInputElement; Object.getOwnPropertyDescriptor(P.prototype, 'value').set.call(e, tudo ? c : e.value + c); e.dispatchEvent(new W.InputEvent('input', { bubbles: true, inputType: 'insertText', data: c })); som('tecla'); sujo = true; await tique(); }
function digita(sel, txt, o = {}) { const d = Math.max(150, txt.length / (o.cps ?? 28) * 1000); let n = 0; ev(T, () => { const e = A(sel); if (!e) throw new Error('campo não encontrado: ' + sel); e.focus({ preventScroll: true }); }); tr(T + 80, d, async p => { for (const k = Math.ceil(p * txt.length); n < k; n++) await tecla(sel, txt[n], o.troca && n === 0); }, lin); T += 80 + d + (o.depois ?? 150); }
const larga = () => ev(T, () => { const e = Q().document.activeElement; if (e && e !== Q().document.body) e.blur(); });
/* rolagem da página e da folha do aplicativo */
const pagina = () => Q().document.documentElement, corpoDaFolha = () => [...([...Q().document.querySelectorAll('dialog[open]')].at(-1)?.children ?? [])].find(e => /auto|scroll/.test(Q().getComputedStyle(e).overflowY));
function rola(alvo, foco = 330, d = 620, junto = false) { tr(T, d, (p, c) => Q().scrollTo(0, mix(c.a, c.b, p)), suave, () => { const a = Q().scrollY, b = typeof alvo === 'number' ? alvo : a + meio(alvo)[1] - foco; return { a, b: entre(b, 0, pagina().scrollHeight - 852) }; }); if (!junto) T += d; }
function rolaFolha(alvo, foco = 560, d = 420, junto = false) { tr(T, d, (p, c) => { if (c) c.f.scrollTop = mix(c.a, c.b, p); }, suave, () => { const f = corpoDaFolha(); if (!f) return null; const a = f.scrollTop; return { f, a, b: entre(typeof alvo === 'number' ? alvo : a + meio(alvo)[1] - foco, 0, f.scrollHeight - f.clientHeight) }; }); if (!junto) T += d; }
/* realce dourado em volta do que importa */
function realce(alvo, d = 1500, folga = 5, raio = 16) { ev(T, () => { const c = caixa(alvo), a = S('#anel'); if (!c) throw new Error('realce sem alvo: ' + alvo); a.style.cssText = `left:${c.x - folga}px;top:${c.y - folga}px;width:${c.w + 2 * folga}px;height:${c.h + 2 * folga}px;border-radius:${raio}px`; anima(a, [{ opacity: 0, transform: 'scale(1.05)' }, { opacity: 1, transform: 'scale(1)', offset: .16 }, { opacity: 1, transform: 'scale(1)', offset: .8 }, { opacity: 0, transform: 'scale(1)' }], { duration: d, easing: 'ease-out' }); som('realce'); }); }
/* ---------- cabeçalho ---------- */
function troca(pai, html, sobe = 40) { for (const v of [...pai.children]) { if (v.dataset.v) v.remove(); else { v.dataset.v = 1; anima(v, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateY(${-sobe * .5}px)` }], { duration: 200, easing: 'ease-in' }); } } const e = document.createElement('div'); e.innerHTML = html; pai.append(e); anima(e, [{ opacity: 0, transform: `translateY(${sobe}px)` }, { opacity: 1, transform: 'none' }], { duration: 560, delay: 130 }); }
const PASSOS = 9;
function passo(n, titulo, exemplo = true) { if (n > 1) T = Math.ceil((Math.max(T, fimFala + 330)) / BATIDA) * BATIDA; MARCAS.push({ n, t: T, titulo }); ev(T, () => { S('#passo').innerHTML = `PASSO ${n} DE ${PASSOS}${exemplo ? '<span>DADOS DE EXEMPLO</span>' : ''}`; troca(S('#tit'), titulo, 74); som('passo'); }); }
function fala(k, html) { const t = Math.max(T, fimFala + 170); FALA_EV.push({ k, t: Math.round(t) }); fimFala = t + FALAS[k].dur * 1000; if (html) ev(t - 60, () => troca(S('#ins'), html, 26)); return t; }
/* ---------- quadro ---------- */
async function vence() { const p = window.TMP.filter(x => x.t <= agora).sort((a, b) => a.t - b.t || (a.id ?? 0) - (b.id ?? 0))[0]; if (!p) return false; window.TMP.splice(window.TMP.indexOf(p), 1); const r = p.f(); if (r?.then) await Promise.race([r, espera(20000)]); await tique(); return true; }
const relogioTela = () => new Date(window.hora()).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
const quadros = () => [S('#q0')?.contentDocument, S('#q')?.contentDocument].filter(Boolean);
/* espera o aplicativo terminar: temporizadores vencidos, gravações no banco, desenho da tela e imagens; só então o quadro vale */
async function quieto(minimo = 3) { sujo = false; for (let k = 0, calmo = 0; k < 900 && calmo < minimo; k++) { while (await vence()); const antes = window.MUDOU; await desenha(); await tique(); calmo = window.BD > 0 || window.MUDOU !== antes || quadros().some(d => [...d.images].some(i => !i.complete)) ? 0 : calmo + 1; } }
function animacoes() {
  let acabou = false; for (const d of [document, ...quadros()]) for (const a of d.getAnimations()) if (!VISTAS.has(a)) { VISTAS.add(a); a.pause(); VIVAS.set(a, [agora, d !== document]); }
  for (const [a, [t0, app]] of VIVAS) { if (a.playState === 'idle') { VIVAS.delete(a); continue; } const fim = a.effect?.getComputedTiming().endTime ?? 0, t = agora - t0; if (t >= fim) { try { a.finish(); } catch { } VIVAS.delete(a); acabou ||= app; } else a.currentTime = t; } return acabou;
}
let med = null;                                                          // mede o texto com as fontes do próprio aplicativo
function cursor() {
  const c = S('#cur'), e = Q().document?.activeElement; if (!e || !/^(INPUT|TEXTAREA)$/.test(e.tagName) || e.type === 'file' || S('#apl').style.visibility === 'hidden' || S('#sup').children.length) { c.style.display = 'none'; return; }
  const D = Q().document; if (med?.canvas.ownerDocument !== D) med = D.createElement('canvas').getContext('2d'); const g = Q().getComputedStyle(e), r = e.getBoundingClientRect(), alt = parseFloat(g.fontSize) * 1.22; med.font = `${g.fontWeight} ${g.fontSize} ${g.fontFamily}`; med.letterSpacing = g.letterSpacing === 'normal' ? '0px' : g.letterSpacing; const w = med.measureText(e.value).width, pe = parseFloat(g.paddingLeft), pd = parseFloat(g.paddingRight);
  const x = g.textAlign === 'right' ? r.right - pd + 1 : g.textAlign === 'center' ? r.left + (r.width + w) / 2 + 1 : r.left + pe + 1 + Math.min(w, r.width - pe - pd), y = e.tagName === 'TEXTAREA' ? r.top + parseFloat(g.paddingTop) + (parseFloat(g.lineHeight) - alt) / 2 : r.top + (r.height - alt) / 2;
  const visivel = D.elementFromPoint(entre(x - 3, r.left + 2, r.right - 2), y + alt / 2) === e;                          // campo rolado para trás do rodapé não mostra cursor
  c.style.cssText = `display:${visivel && agora % 1000 < 620 ? 'block' : 'none'};left:${x}px;top:${y}px;height:${alt}px`;
}
async function quadro(k) {
  agora = k * 1000 / FPS; while (await vence()) sujo = true;
  for (let i = 0; i < fila.length; i++) { const x = fila[i]; if (x.ok || x.t > agora) continue; if (x.d === undefined) { x.ok = 1; await x.f(); sujo = true; } else { if (!x.c) x.c = [x.i ? x.i() : null]; const p = entre((agora - x.t) / x.d, 0, 1); await x.f(x.e(p), x.c[0]); if (p >= 1) x.ok = 1; } }
  if (sujo) await quieto(); for (let n = 0; animacoes() && n < 4; n++) { await desenha(); await desenha(); await quieto(2); }
  for (const i of document.images) if (!i.complete) await i.decode().catch(() => { });
  poeCam(); S('#dedo').style.transform = `translate(${dedo.x}px,${dedo.y}px)`; S('#dedo').style.opacity = dedo.a; cursor();
  document.querySelectorAll('#prog b').forEach((b, i) => { const a = MARCAS[i]?.t ?? 1e9, z = MARCAS[i + 1]?.t ?? FIM_PASSOS; b.style.transform = `scaleX(${entre((agora - a) / (z - a), 0, 1)})`; }); S('#sta span').textContent = relogioTela(); return agora;
}

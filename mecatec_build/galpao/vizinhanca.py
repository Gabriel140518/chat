"""Vista externa: pátio, rua com postes e fios, casas vizinhas, bairro ao longe, árvores com folhas e morros.
Bairro inventado: não reproduz o endereço real da oficina."""
import cenario as C; from cenario import *
RV = np.random.default_rng(2027)
CASAS = dict(casa1=(1., 1., .98), casa2=(1., .93, .77), casa3=(.80, .90, .82), casa4=(.78, .87, .95), casa5=(.97, .80, .68), casa6=(.95, .82, .58))
def materiais_ext():
    """Cria só o que ainda não existe na cena aberta."""
    q = lambda n, f: D.materials.get(n) or f()
    M_ = {n: q(n, lambda: matimg(n, 'reboco.jpg', norm='rep', rug=.85, tom=t)) for n, t in CASAS.items()}
    M_.update(tijolo=q('tijolo', lambda: matimg('tijolo', 'tijolo.jpg', norm='rep', rug=.9)), ceramica=q('ceramica', lambda: matimg('ceramica', 'ceramica.jpg', 2., .85)), ceramica2=q('ceramica2', lambda: matimg('ceramica2', 'ceramica.jpg', 2., .85, tom=(.80, .74, .70))), fibro=q('fibro', lambda: matimg('fibro', 'fibro.jpg', 2., .85)),
        folhas=q('folhas', lambda: matimg('folhas', 'folhas.jpg', norm='rep', rug=.7)), folha_e=q('folha_e', lambda: mat('folha_e', '#121A0B', .9)), mata=q('mata', lambda: mat('mata', '#2E3B1E', .95)), terreno=q('terreno', lambda: matimg('terreno', 'terreno.jpg', 18., .95)), pasto=q('pasto', lambda: matimg('pasto', 'terreno.jpg', 150., 1., tom=(.62, .74, .50))), tronco=q('tronco', lambda: mat('tronco', '#4A3A2C', .9)), vidro_e=q('vidro_e', lambda: mat('vidro_e', '#10161B', .08)),
        poste=q('poste', lambda: mat('poste', '#8E8B84', .85)), fio=q('fio', lambda: mat('fio', '#121212', .8)), caixa=q('caixa', lambda: mat('caixa', '#1F4F86', .55)), esquadria=q('esquadria', lambda: mat('esquadria', '#D9D8D2', .5)), porta=q('porta', lambda: mat('porta', '#5A3B26', .6)), portao_v=q('portao_v', lambda: mat('portao_v', '#4C5257', .5)), laje=q('laje', lambda: mat('laje', '#8B8780', .9)))
    for n, f in (('patio', lambda: matimg('patio', 'patio.jpg', norm=True, rug=.78)), ('asfalto', lambda: matimg('asfalto', 'asfalto.jpg', 2.6, .85)), ('concreto', lambda: matimg('concreto', 'aco.jpg', 5., .8, tom=(1.25, 1.2, 1.1))), ('amarelo', lambda: mat('amarelo', '#C99A2B', .6)), ('preto', lambda: mat('preto', '#0C0D0F', .5)), ('branco', lambda: mat('branco', '#E4E4E0', .6))): M_[n] = q(n, f)
    return M_
def muro(m, p, q, z0, z1, esp=.45, fora=1):
    """Parede entre dois pontos do chão, com a textura presa à altura (sujeira embaixo, escorrido em cima)."""
    p, q = A3(*p, z0), A3(*q, z0); d = q - p; L = np.linalg.norm(d); u0 = RV.uniform(0, 4); Q(m, p, d, (0, 0, z1 - z0), esp, ((u0, 0), (u0 + L / 8, 1)))
def volta(m, x0, y0, x1, y1, z0, z1, esp=.45): [muro(m, a, b, z0, z1, esp) for a, b in (((x0, y0), (x1, y0)), ((x1, y0), (x1, y1)), ((x1, y1), (x0, y1)), ((x0, y1), (x0, y0)))]
def janela(eixo, x, y, z, l, h, s):
    """Janela com vidro recuado e esquadria. eixo 'x': parede em x constante; s: sentido para fora."""
    e = .05; f = lambda u0, u1, z0, z1, d, m: bloco(m, (min(x, x + s * d), y + u0, z0), (max(x, x + s * d), y + u1, z1), 1.) if eixo == 'x' else bloco(m, (x + u0, min(y, y + s * d), z0), (x + u1, max(y, y + s * d), z1), 1.)
    f(0, l, z, z + h, .015, 'vidro_e'); [f(a, b, c, d, .05, 'esquadria') for a, b, c, d in ((-e, l + e, z - e, z), (-e, l + e, z + h, z + h + e), (-e, 0, z, z + h), (l, l + e, z, z + h), (l / 2 - .025, l / 2 + .025, z, z + h))]; f(-.10, l + .10, z - .10, z - .05, .09, 'laje')
def casa(x0, y0, x1, y1, h, par, tel='ceramica', caixa=False, perto=True):
    volta(par, x0, y0, x1, y1, 0, h); xm = (x0 + x1) / 2; hr = h + (x1 - x0) * .17
    for a, b in ((x0 - .6, xm), (x1 + .6, xm)):
        if perto: ondulada(tel, b, hr, a, h - .12, y0 - .6, y1 + .6, .21 if tel != 'fibro' else .18, .055 if tel != 'fibro' else .03, 12)
        else: s = 1 if a < b else -1; Q(tel, (a, y0 - .6, h - .12) if s > 0 else (b, y0 - .6, hr), (b - a, 0, hr - h + .12) if s > 0 else (a - b, 0, h - .12 - hr), (0, y1 - y0 + 1.2, 0), 1.2)
    for y, n in ((y0, 1), (y1, -1)): poe(par, [(x0, y, h), (x1, y, h), (xm, y, hr - .06)][::n], [[0, 1, 2, 0]], np.array([(0, .8), (1, .8), (.5, 1)])[::n])
    if perto:
        cil('ceramica2' if tel != 'fibro' else 'fibro', (xm, y0 - .6, hr + .01), (xm, y1 + .6, hr + .01), .11, seg=10, nl=30); [bloco('porta', (a, y0 - .6, h - .26), (b, y0 - .57, h - .10), 1.) for a, b in ((x0 - .6, x0 - .2), (x1 + .2, x1 + .6))]
        for z in ((1.05,) if h < 5 else (1.05, 3.95)):
            for y in np.arange(y0 + 1.5, y1 - 2, 3.4): janela('x', x0, y, z, 1.4, 1.1, -1); janela('x', x1, y, z, 1.4, 1.1, 1)
            for k, x in enumerate(np.arange(x0 + 1.2, x1 - 1.6, 3.1)):
                if k == 1 and z < 2: bloco('porta', (x, y0 - .03, 0), (x + .9, y0 + .02, 2.1), 1.); bloco('esquadria', (x - .06, y0 - .05, 2.1), (x + .96, y0 + .02, 2.16), 1.)
                else: janela('y', x, y0, z, 1.4, 1.1, -1)
    if caixa: cx, cy = x0 + (x1 - x0) * .5, y1 - 1.4; bloco('laje', (cx - 1., cy - 1., hr - .5), (cx + 1., cy + 1., hr + .55), .6); cil('caixa', (cx, cy, hr + .55), (cx, cy, hr + 1.35), .62, .76, 18, 2); cil('caixa', (cx, cy, hr + 1.35), (cx, cy, hr + 1.52), .80, .30, 18, 1)
def esfera(m, c, r, ach=1., nu=10, nv=6, irr=0.):
    a, b = np.meshgrid(np.linspace(0, 2 * np.pi, nu + 1), np.linspace(-np.pi / 2, np.pi / 2, nv + 1)); a, b = a.ravel(), b.ravel(); P = A3(*c) + np.stack([np.cos(b) * np.cos(a), np.cos(b) * np.sin(a), np.sin(b) * ach], 1) * r * (1 + irr * RV.uniform(-1, 1, len(a)))[:, None]; i = (np.arange(nv)[:, None] * (nu + 1) + np.arange(nu)).ravel(); poe(m, P, np.stack([i, i + 1, i + nu + 2, i + nu + 1], 1))
def folhas(p, u, nr, L, tom, larg=.40):
    """Losangos com base estreita: um por folha, cor por folha no mapa 'folhas'."""
    n = len(p); nz = lambda v: v / np.maximum(np.linalg.norm(v, axis=1), 1e-6)[:, None]; nr = nz(nr); u = nz(u - (u * nr).sum(1)[:, None] * nr); w = np.cross(nr, u); L = L[:, None]; W = L * larg
    P = np.stack([p - u * L, p + w * W - u * L * .15, p + u * L - nr * L * .22, p - w * W - u * L * .15], 1).reshape(-1, 3); i = np.arange(n) * 4; t = np.repeat(np.clip(tom, .01, .99), 4); poe('folhas', P, np.stack([i, i + 1, i + 2, i + 3], 1), np.stack([t, np.tile([.04, .5, .96, .5], n)], 1))
PERTO = A3((-14.5, -39), (-7.2, -26.5), (-1.6, -14), (0, -5))
def arvore(x, y, h, r, tom=.42, ralo=1.):
    """Copa em lóbulos, com galhos, miolo escuro e folhas menores quanto mais perto a câmera passa."""
    d = np.hypot(PERTO[:, 0] - x, PERTO[:, 1] - y).min(); s = float(np.clip(.0030 * d, .060, .34)); k = 15 if d < 60 else 9 if d < 120 else 5; n = int(np.clip(2.6 * 4 * np.pi * r * r * 1.3 * ralo / (2 * s * s * .40 * 2), 260, 30000) / k); base = A3(x, y, 0); fo = A3(x + RV.normal(0, .12), y + RV.normal(0, .12), h * .34); cil('tronco', base, fo, .034 * h, .024 * h, 10, 3, False)
    for j in range(k):
        a = j * 2.39996 + RV.uniform(-.3, .3); e = (j + .5) / k; ra = r * .66 * math.sqrt(max(0, 1 - (e * .97) ** 2)) * RV.uniform(.80, 1.12); c = A3(x + ra * math.cos(a), y + ra * math.sin(a), h * (.50 + .40 * e) + RV.normal(0, .02) * h); lr = r * RV.uniform(.33, .50) * (1.25 if k < 10 else 1.) * (1.5 if k < 6 else 1.)
        if d < 60 and j % 2 == 0: cil('tronco', fo - A3(0, 0, .1), c, .012 * h, .004 * h, 7, 2, False)
        esfera('folha_e', c, lr * .70, .80, 9, 6); v = RV.normal(size=(n, 3)); v /= np.linalg.norm(v, axis=1)[:, None]; p = c + v * (RV.uniform(.35, 1., n) ** .45)[:, None] * lr * A3(1, 1, .80) * (1 + .13 * np.sin(v[:, :1] * 7 + j) * np.cos(v[:, 1:2] * 6 - j)); folhas(p, np.cross(v, RV.normal(size=(n, 3))) + v * .35, v * .75 + RV.normal(0, .50, (n, 3)) + A3(0, 0, .45), s * RV.uniform(.75, 1.30, n), RV.normal(tom + RV.normal(0, .10), .17, n))
def palmeira(x, y, h, n=17):
    b = A3(x, y, 0); t = A3(x + RV.normal(0, .35), y + RV.normal(0, .35), h); cil('tronco', b, t, .17, .11, 12, 8, False)
    for j in range(n):
        a = j * 2.39996; el = RV.uniform(-.15, 1.15); c = RV.uniform(2.3, 3.0); s = np.linspace(.08, 1, 46); ho = c * s * math.cos(el * .8); ve = c * (s * math.sin(el) - .62 * s ** 2.2); e = A3(math.cos(a), math.sin(a), 0); la = A3(-math.sin(a), math.cos(a), 0); P = t + ho[:, None] * e + ve[:, None] * A3(0, 0, 1); T = np.gradient(P, axis=0)
        for sg in (-1, 1): folhas(P + sg * la * .22 * np.sin(s * np.pi * .92 + .15)[:, None] - A3(0, 0, .07), sg * la + T * 6 - A3(0, 0, .55), np.tile(A3(0, 0, 1.), (46, 1)) + sg * la * .5, .30 * np.sin(s * np.pi * .90 + .22) + .05, RV.normal(.40, .10, 46), .085)
def moita(x, y, r, tom=.6): n = 420; v = RV.normal(size=(n, 3)); v[:, 2] = np.abs(v[:, 2]); v /= np.linalg.norm(v, axis=1)[:, None]; folhas(A3(x, y, 0) + v * (RV.uniform(.2, 1, n) ** .6)[:, None] * r * A3(1, 1, .8), v + A3(0, 0, .8), RV.normal(size=(n, 3)) + A3(0, 0, .3), RV.uniform(.05, .11, n), RV.normal(tom, .2, n), .30)
def postes(y=-25.75, xs=(-66, -31, 4, 39, 74), h=8.6):
    for x in xs:
        cil('poste', (x, y, 0), (x, y, h), .16, .10, 12, 5); barra('poste', (x, y - .9, h - .35), (x, y + .9, h - .35), .09, .11); [cil('laje', (x, y + d, h - .29), (x, y + d, h - .12), .035, .05, 8, 1) for d in (-.8, -.35, .8)]; barra('poste', (x, y + .10, h - 1.7), (x, y + 2.1, h - 1.35), .05, .05); bloco('laje', (x - .13, y + 1.95, h - 1.42), (x + .13, y + 2.6, h - 1.30), .5)
    cil('portao_v', (4 - .40, y, h - 2.25), (4 - .40, y, h - 1.45), .24, .24, 18, 2); cil('laje', (4 - .40, y, h - 1.45), (4 - .40, y, h - 1.40), .26, .22, 18, 1); [cil('laje', (4 - .40 + a, y + b, h - 1.42), (4 - .40 + a, y + b, h - 1.22), .035, .045, 8, 1) for a, b in ((-.1, -.1), (.1, -.1), (0, .12))]                     # transformador
    for d, z, fl, r in ((-.8, h - .10, .55, .011), (-.35, h - .10, .60, .011), (.8, h - .10, .50, .011), (.06, h - 1.55, .75, .018), (.06, h - 1.85, .80, .018), (.06, h - 2.4, .95, .030)):
        for a, b in zip(xs[:-1], xs[1:]): u = np.linspace(0, 1, 15); P = np.stack([a + (b - a) * u, np.full(15, y + d), z - fl * 4 * u * (1 - u)], 1); [cil('fio', p, q, r, None, 6, 1, False) for p, q in zip(P[:-1], P[1:])]
def bairro():
    """Quadras ao longe, com casas simples e árvores."""
    nomes = list(CASAS) + ['tijolo', 'tijolo']; lin = [(y, x) for y in (84, 101, 128, 145, 172, 189, 216, 233, 262, 280) for x in np.arange(-250, 251, 14.5)] + [(y, x) for y in (-6, 11, 34, 52) for x in list(np.arange(-215, -55, 14.5)) + list(np.arange(56, 215, 14.5))]
    for y, x in lin:
        if RV.random() < .14: arvore(x + RV.uniform(-3, 3), y + 5, RV.uniform(6, 9.5), RV.uniform(2.6, 4.), RV.uniform(.25, .7)); continue
        lx, ly, h = RV.uniform(8, 11.5), RV.uniform(9, 13.5), RV.uniform(2.9, 3.5) if RV.random() > .20 else RV.uniform(5.7, 6.3); xx, yy = x + RV.uniform(-1.2, 1.2), y + RV.uniform(-1, 1); casa(xx - lx / 2, yy, xx + lx / 2, yy + ly, h, nomes[RV.integers(len(nomes))], ('ceramica', 'ceramica', 'ceramica2', 'fibro')[RV.integers(4)], RV.random() < .22, False)
        for z in ((1.,) if h < 5 else (1., 3.9)): [bloco('vidro_e', (a, yy - .03, z), (a + 1.3, yy + .02, z + 1.1), 2.) for a in (xx - lx / 2 + 1.2, xx + lx / 2 - 2.6)]
        if RV.random() < .42: arvore(xx + lx / 2 + 1.6, yy + RV.uniform(-3, ly + 2), RV.uniform(4.5, 8.5), RV.uniform(1.8, 3.4), RV.uniform(.2, .75))
    for y in (74, 119, 163, 207, 252): Q('asfalto', (-300, y, -.04), (600, 0, 0), (0, 7, 0), 6.)
    for x in (-54, 50): Q('asfalto', (x - 3, -15.6, -.04), (6.5, 0, 0), (0, 340, 0), 4.)
def morros():
    for rr, ha, fase, n in ((330, 1., 1., 260), (820, 2.3, 2.6, 260)):
        a = np.linspace(-2.0, 2.0, n); z = (17 + 9 * np.sin(a * 2.1 + fase) + 6 * np.sin(a * 5.3 + fase * 2) + 2.6 * np.sin(a * 13 + 2) + 1.1 * np.sin(a * 29 + fase)) * ha; k = np.linspace(0, 1, 15); P = np.concatenate([np.stack([np.sin(a) * (rr + rr * .42 * u), 20 + np.cos(a) * (rr + rr * .42 * u), -3 + z * np.sin(u * np.pi / 2) + ha * 1.4 * np.sin(a * 41 + u * 9) * u], 1) for u in k]); i = (np.arange(14)[:, None] * n + np.arange(n - 1)).ravel(); poe('pasto', P, np.stack([i + 1, i, i + n, i + n + 1], 1), P[:, :2] * A3(1, .55) + P[:, 2:] * 1.5)
        V = np.concatenate([P[RV.integers(0, len(P), 260)], *[P[np.argsort(np.linalg.norm(P - c, axis=1) * RV.uniform(.6, 1.6, len(P)))[:RV.integers(5, 26)]] for c in P[RV.integers(0, n * 11, 75)]]]); V = V + np.c_[RV.normal(0, 3.2, (len(V), 2)), np.zeros(len(V))] * ha      # árvores soltas e capões de mata
        for p in V:
            q = RV.uniform(1.1, 2.5) * (1 if rr < 500 else 1.7); m = 'folha_e' if RV.random() < .3 else 'mata'; [esfera(m, p + A3(RV.normal(0, .75) * q, RV.normal(0, .75) * q, q * RV.uniform(.35, 1.)), q * RV.uniform(.55, .95), .85, 7, 5, .24) for _ in range(3)]
def entorno():
    Q('terreno', (-1500, -900, -.45), (3000, 0, 0), (0, 2600, 0), 60.); Q('terreno', (-45, -30, -.06), (90, 0, 0), (0, 95, 0), .5); [Q('terreno', (x, -110, -.07), (205, 0, 0), (0, 430, 0), 3.) for x in (-250, 45)]; Q('terreno', (-45, 65, -.07), (90, 0, 0), (0, 255, 0), 3.); Q('terreno', (-45, -110, -.07), (90, 0, 0), (0, 80, 0), 3.); C.patio(); Q('concreto', (-60, -15.6, .02), (120, 0, 0), (0, 1.6, 0), .25); bloco('concreto', (-60, -15.75, -.05), (60, -15.6, .02), 1.5, 'yZ')
    [Q('asfalto', (x, -25, -.03), (w, 0, 0), (0, 9.25, 0), e) for x, w, e in ((-250, 210, 1.5), (-40, 80, .22), (40, 210, 1.5))]; [Q('amarelo', (-250, -20.45 + k, -.02), (500, 0, 0), (0, .1, 0), 2.) for k in (-.12, .12)]; Q('concreto', (-250, -26.8, .02), (500, 0, 0), (0, 1.8, 0), .8)
    for s, m in ((-1, 'casa2'), (1, 'casa1')): x = s * 13; [muro(m, *p, 0, 2.3, .22) for p in (((x, 40), (x, -14)) if s < 0 else ((x, -14), (x, 40)), ((x + s * .18, -14), (x + s * .18, 40)) if s < 0 else ((x + .18, 40), (x + .18, -14)))]; bloco('laje', (min(x, x + s * .18) - .03, -14.03, 2.3), (max(x, x + s * .18) + .03, 40, 2.36), .6)
    # frentes dos vizinhos: muro baixo, portão
    for x0, x1, m, g in ((-34, -13.2, 'casa4', -19.5), (13.2, 31, 'casa5', 18.5)): muro(m, (x0, -14), (g, -14), 0, 2.1, .3); muro(m, (g + 3.4, -14), (x1, -14), 0, 2.1, .3); bloco('laje', (x0, -14.05, 2.1), (g, -13.85, 2.15), .8); bloco('laje', (g + 3.4, -14.05, 2.1), (x1, -13.85, 2.15), .8); bloco('portao_v', (g, -13.97, .05), (g + 3.4, -13.9, 2.25), .4); [bloco('fio', (g + k * .34, -13.985, .1), (g + k * .34 + .02, -13.97, 2.2), 1.) for k in range(1, 10)]
    casa(-31, -1, -16.4, 11.5, 3.2, 'casa3', 'ceramica', True); casa(-29.5, 16, -17, 27, 3.1, 'casa2', 'ceramica2'); casa(16.6, -3, 28, 10, 3.4, 'casa1', 'ceramica'); casa(17, 15, 30, 25.5, 5.9, 'casa5', 'fibro', True); casa(-50, -2, -36, 10, 3.2, 'tijolo', 'fibro'); casa(35, 0, 47, 12, 3.3, 'casa4', 'ceramica2', True); casa(-21, 44, -6, 56, 3.3, 'casa6', 'ceramica'); casa(4, 46, 19, 57, 6., 'casa3', 'ceramica2'); casa(-48, 20, -34, 34, 3.3, 'casa1', 'ceramica'); casa(36, 22, 48, 34, 3.3, 'tijolo', 'ceramica', True); casa(-46, 42, -32, 54, 3.2, 'casa5', 'ceramica'); casa(26, 44, 40, 56, 3.3, 'casa2', 'fibro')
    for x, y, h, r, t in ((-15.6, -7.5, 6.2, 2.3, .40), (16.2, -8.5, 6.8, 2.6, .30), (-14.9, 14, 5.4, 1.8, .62), (-33.2, 14, 8, 3., .35), (32, 13, 7.5, 2.8, .55), (-12, 42, 8, 3., .30), (12, 41, 9, 3.3, .45), (24, 38, 7, 2.6, .66), (-27, 38, 8, 3.1, .38), (-41, 14.5, 7, 2.6, .52), (-30, -9, 5, 1.9, .70), (24.5, -9.5, 4.6, 1.7, .60), (0, 62, 9, 3.6, .33), (-30, 62, 9, 3.4, .5), (30, 62, 9, 3.4, .42), (-60, 8, 9, 3.4, .36)): arvore(x, y, h, r, t)
    [palmeira(*p) for p in ((-22.5, -8.2, 7.4), (30.5, -7.5, 8.2), (33.5, 38, 9.), (-35.5, 37.5, 8.4), (22.5, 12.4, 6.6))]; [moita(x + RV.normal(0, .3), y, RV.uniform(.25, .6), RV.uniform(.5, .85)) for x, y in [(-13.6 - RV.exponential(.8), RV.uniform(-13, 38)) for _ in range(46)] + [(13.6 + RV.exponential(.8), RV.uniform(-13, 38)) for _ in range(46)] + [q for q in ((RV.uniform(-34, 34), RV.uniform(28, 64)) for _ in range(60)) if abs(q[0]) > 11.5 or q[1] > 38.5]]
    postes(); bairro(); morros()

"""Galpão amplo da MECATEC em 3D: estrutura metálica, telhado com telhas translúcidas, piso gasto, fachada, pátio, rua e vizinhança.
Medidas arbitradas (20 x 36 m, 7 m de pé-direito): não há levantamento do imóvel real. Eixo x: largura; y: fundo; z: altura; portão em y=0."""
import sys, os, math; from pathlib import Path; sys.path.insert(0, str(Path(__file__).resolve().parents[1] / '3d'))
from cena import *; import numpy as np
TEX = Path(os.environ.get('GTEX', '/tmp/claude-0/s/418496236375/scratchpad/galpao/tex')); XP, YP, HP, HC = 10., 36., 7., 8.8; PORT = (4.6, 5.2); PORTICOS = np.linspace(.35, YP - .35, 6); VAOS = (PORTICOS[1:] + PORTICOS[:-1]) / 2
A3 = lambda *v: np.array(v, float); ACC = {}; RN = np.random.default_rng(12)
def Q(m, o, u, v, esp=.5, uv=None):
    """Retângulo subdividido, com vértices próprios. uv: ((u0,v0),(u1,v1)) ou metros."""
    o, u, v = A3(*o), A3(*u), A3(*v); lu, lv = np.linalg.norm(u), np.linalg.norm(v); nu, nv = max(1, round(lu / esp)), max(1, round(lv / esp)); a, b = np.meshgrid(np.linspace(0, 1, nu + 1), np.linspace(0, 1, nv + 1)); a, b = a.ravel(), b.ravel(); P = o + a[:, None] * u + b[:, None] * v
    U = np.stack([a * lu, b * lv], 1) + RN.uniform(0, 9, 2) if uv is None else np.stack([uv[0][0] + a * (uv[1][0] - uv[0][0]), uv[0][1] + b * (uv[1][1] - uv[0][1])], 1); i = (np.arange(nv)[:, None] * (nu + 1) + np.arange(nu)).ravel(); poe(m, P, np.stack([i, i + 1, i + nu + 2, i + nu + 1], 1), U)
MTX = None
def poe(m, P, F, U=None):
    P = np.asarray(P, float)
    if MTX is not None: M = np.array(MTX); P = P @ M[:3, :3].T + M[:3, 3]
    g = ACC.setdefault(m, [[], [], [], 0]); g[0].append(np.asarray(P, float)); g[1].append(np.asarray(F) + g[3]); g[2].append(np.zeros((len(P), 2)) if U is None else U); g[3] += len(P)
def bloco(m, a, b, esp=.5, faces='xXyYzZ'):
    (x0, y0, z0), (x1, y1, z1) = a, b; dx, dy, dz = x1 - x0, y1 - y0, z1 - z0
    for f in faces: Q(m, *{'z': ((x0, y1, z0), (dx, 0, 0), (0, -dy, 0)), 'Z': ((x0, y0, z1), (dx, 0, 0), (0, dy, 0)), 'y': ((x0, y0, z0), (dx, 0, 0), (0, 0, dz)), 'Y': ((x1, y1, z0), (-dx, 0, 0), (0, 0, dz)), 'x': ((x0, y1, z0), (0, -dy, 0), (0, 0, dz)), 'X': ((x1, y0, z0), (0, dy, 0), (0, 0, dz))}[f], esp)
def barra(m, p, q, w, h, esp=.8, cima=(0, 0, 1)):
    p, q = A3(*p), A3(*q); d = q - p; L = np.linalg.norm(d); d = d / L; c = A3(*cima); c = A3(0, 1, 0) if abs(d @ c) > .98 else c; s = np.cross(d, c); s /= np.linalg.norm(s); t = np.cross(s, d); s, t = s * w / 2, t * h / 2
    for o, u in ((-s - t, 2 * s), (s - t, 2 * t), (s + t, -2 * s), (-s + t, -2 * t)): Q(m, p + o + u, -u, d * L, esp)
    Q(m, p - s - t, 2 * t, 2 * s, 9); Q(m, q - s - t, 2 * s, 2 * t, 9)
def cil(m, p, q, r, r2=None, seg=20, nl=2, tampa=True):
    p, q = A3(*p), A3(*q); r2 = r if r2 is None else r2; d = q - p; L = np.linalg.norm(d); d /= L; s = np.cross(d, A3(0, 0, 1) if abs(d[2]) < .9 else A3(1, 0, 0)); s /= np.linalg.norm(s); t = np.cross(d, s); a = np.linspace(0, 2 * np.pi, seg + 1); C = np.cos(a)[:, None] * s + np.sin(a)[:, None] * t; k = np.linspace(0, 1, nl + 1)
    P = np.concatenate([p + d * L * u + C * (r + (r2 - r) * u) for u in k]); i = (np.arange(nl)[:, None] * (seg + 1) + np.arange(seg)).ravel(); poe(m, P, np.stack([i, i + 1, i + seg + 2, i + seg + 1], 1), np.stack([np.tile(a / 6.283, nl + 1), np.repeat(k, seg + 1) * L], 1))
    if tampa:
        for c, n, rr in ((p, -1, r), (q, 1, r2)): R_ = c + C[:-1][::n] * rr; poe(m, np.vstack([c, R_]), [[0, j + 1, (j + 1) % seg + 1, 0] for j in range(seg)])
def ondulada(m, x0, z0, x1, z1, ya, yb, passo=.25, alt=.038, ns=8, baixo=False):
    """Telha trapezoidal na água que vai de (x0,z0) a (x1,z1), entre ya e yb."""
    n = max(1, round((yb - ya) / passo)); p = (yb - ya) / n; pr = [(0, 0), (.45, 0), (.60, 1), (.85, 1), (1, 0)]; g = A3(x1 - x0, 0, z1 - z0); k = np.linspace(0, 1, ns + 1); no = A3(-(z1 - z0), 0, x1 - x0); no = no / np.linalg.norm(no); no = no if no[2] > 0 else -no
    for i in range(n):
        for (a, ha), (b, hb) in zip(pr[:-1], pr[1:]):
            A = A3(x0, ya + (i + a) * p, z0) + no * ha * alt; B = A3(x0, ya + (i + b) * p, z0) + no * hb * alt; P = np.concatenate([np.stack([A + g * u, B + g * u]) for u in k]); j = np.arange(ns) * 2; F = np.stack([j, j + 1, j + 3, j + 2], 1); v = np.cross(P[1] - P[0], P[2] - P[0])[2] > 0; F = F if v != baixo else F[:, ::-1]
            poe(m, P, F, np.stack([np.repeat(k, 2) * np.linalg.norm(g) / 3, P[:, 1] / 3], 1))
def parede(m, o, d, comp, alt, buracos, uv0=0., esp=.19, z0=0.):
    """Parede com vãos: o origem, d direção horizontal (normal = d x z)."""
    us = sorted({0., comp, *[b[k] for b in buracos for k in (0, 1)]}); zs = sorted({z0, alt, *[b[k] for b in buracos for k in (2, 3)]}); d = A3(*d)
    for a, b in zip(us[:-1], us[1:]):
        for c, e in zip(zs[:-1], zs[1:]):
            if any(h[0] <= a + 1e-6 and b <= h[1] + 1e-6 and h[2] <= c + 1e-6 and e <= h[3] + 1e-6 for h in buracos): continue
            Q(m, A3(*o) + d * a + A3(0, 0, c), d * (b - a), (0, 0, e - c), esp, (((uv0 + a) / 36, c / 7), ((uv0 + b) / 36, e / 7)))
# ------------------------------------------------ materiais
def matimg(nome, img, esc=2., rug=.6, metal=0., tom=None, rel=None, bump=.25, rugimg=None, norm=False, coat=0.):
    m = D.materials.new(nome); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; N, K = nt.nodes.new, nt.links.new; uv = N('ShaderNodeUVMap'); mp = N('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1, 1, 1) if norm else (1 / esc, 1 / esc, 1); K(uv.outputs[0], mp.inputs[0])
    def im(f, dados=False): t = N('ShaderNodeTexImage'); t.image = D.images.load(str(TEX / f), check_existing=True); t.extension = 'EXTEND' if norm is True else 'MIRROR'; t.image.colorspace_settings.name = 'Non-Color' if dados else 'sRGB'; K(mp.outputs[0], t.inputs[0]); return t.outputs[0]
    c = im(img)
    if tom: mx = N('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1; K(c, mx.inputs[6]); mx.inputs[7].default_value = hexlin(tom) if isinstance(tom, str) else (*tom, 1); c = mx.outputs[2]
    K(c, b.inputs['Base Color']); b.inputs['Metallic'].default_value = metal; b.inputs['Roughness'].default_value = rug; b.inputs['Coat Weight'].default_value = coat
    if rugimg: K(im(rugimg, True), b.inputs['Roughness'])
    if rel: bp = N('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump; bp.inputs['Distance'].default_value = .01; K(im(rel, True), bp.inputs['Height']); K(bp.outputs[0], b.inputs['Normal'])
    return m
def emissor(nome, cor, f): return mat(nome, '#000000', 1., emis=(cor, f))
def materiais():
    cin = lambda k: (k, k, k); M_ = dict(piso=matimg('piso', 'piso_cor.jpg', norm=True, rugimg='piso_rug.jpg', rel='piso_rel.png', bump=.35), parede=matimg('parede', 'parede_cor.jpg', norm=True, rug=.72, rel='parede_rel.png', bump=.5), estrutura=matimg('estrutura', 'aco.jpg', 1.4, .45, tom='#5A5E64'), telha=matimg('telha', 'telha.jpg', 1., .42, .55), telha_ex=matimg('telha_ex', 'telha.jpg', 1., .5, .35, tom=cin(.92)),
        transl=emissor('transl', '#F3F2EA', 6.5), fosco=emissor('fosco', '#EAF1F6', 3.2), led=emissor('led', '#FFF3E2', 24.), grafite=matimg('grafite', 'aco.jpg', 1.2, .42, tom='#2B2E33'), preto=mat('preto', '#0C0D0F', .5), prata=mat('prata', '#C7CBD0', .32, 1), ouro=mat('ouro', '#C6A66A', .30, 1), ouro_t=mat('ouro_t', '#C6A66A', .5),
        aco=matimg('aco', 'aco.jpg', .8, .38, .9, tom=(1.5, 1.5, 1.55)), madeira=matimg('madeira', 'madeira.jpg', 1.3, .55), borracha=mat('borracha', '#0D0D0E', .78), concreto=matimg('concreto', 'aco.jpg', 5., .8, tom=(1.25, 1.2, 1.1)), patio=matimg('patio', 'patio.jpg', norm=True, rug=.78), asfalto=matimg('asfalto', 'asfalto.jpg', 2.6, .85), terra=matimg('terra', 'terra.jpg', 9., .95), branco=mat('branco', '#E4E4E0', .6), amarelo=mat('amarelo', '#C99A2B', .6), ceramica=matimg('ceramica', 'telha.jpg', 2., .8, tom='#C0683F'), papelao=mat('papelao', '#8C6A45', .8), azul=mat('azul', '#24384F', .45), vermelho=mat('vermelho', '#7C1C17', .4), folha=mat('folha', '#3C5120', .65), folha2=mat('folha2', '#566A2A', .65), tronco=mat('tronco', '#4A3A2C', .9), reboco1=matimg('reboco1', 'aco.jpg', 4., .85, tom=(1.7, 1.55, 1.25)), reboco2=matimg('reboco2', 'aco.jpg', 4., .85, tom=(1.25, 1.45, 1.55)), morro=mat('morro', '#46543A', 1.), vidro_e=mat('vidro_e', '#10161B', .08))
    return M_
# ------------------------------------------------ peças
def estrutura():
    for y in PORTICOS:
        for s in (-1, 1): bloco('estrutura', (s * 9.8 - .13, y - .09, 0), (s * 9.8 + .13, y - .075, 6.95), 1.); bloco('estrutura', (s * 9.8 - .13, y + .075, 0), (s * 9.8 + .13, y + .09, 6.95), 1.); bloco('estrutura', (s * 9.8 - .01, y - .075, 0), (s * 9.8 + .01, y + .075, 6.95), 1.); bloco('estrutura', (s * 9.8 - .2, y - .16, 0), (s * 9.8 + .2, y + .16, .03), 9)
        zt = lambda x: 6.92 + (HC - .16 - 6.92) * (1 - abs(x) / 9.7); n = 12; xs = np.linspace(-9.7, 9.7, n + 1); barra('estrutura', (-9.7, y, 6.55), (9.7, y, 6.55), .09, .09)
        for s in (-1, 1): barra('estrutura', (s * 9.7, y, zt(9.7)), (0, y, zt(0)), .09, .09)
        for i in range(n + 1):
            barra('estrutura', (xs[i], y, 6.55), (xs[i], y, zt(xs[i])), .045, .045)
            if i < n: a, b = (xs[i], xs[i + 1]) if xs[i] < -.1 else (xs[i + 1], xs[i]); barra('estrutura', (a, y, zt(a)) if 0 else (b, y, 6.55), (b, y, 6.55) if 0 else (a, y, zt(a)), .045, .045)
    for s in (-1, 1):
        for x in (.5, 2.4, 4.3, 6.2, 8.1, 9.7): z = HC - .12 - (HC - 7.02) * x / 10.; barra('estrutura', (s * x, .1, z), (s * x, YP - .1, z), .06, .13, 1.2)
        f = lambda x: HC - (HC - HP) * x / 10.
        ys = [-.15, *[v for c in VAOS for v in (c - .5, c + .5)], YP + .3]
        for a, b in zip(ys[:-1], ys[1:]):
            tr = abs(b - a - 1) < .01
            for m, bx, dz in (('telha_ex', False, .03), ('telha', True, 0.)):
                for x0, x1, k in ((0., 1.4, 2), (1.4, 8.6, 7), (8.6, 10.5, 2)): ondulada('transl' if tr and k == 7 else m, s * x0, f(x0) + dz, s * x1, f(x1) + dz, a, b, ns=k, baixo=bx)
        bloco('telha_ex', (min(s * 10.45, s * 10.7), -.2, 6.72), (max(s * 10.45, s * 10.7), YP + .3, 6.9), 2.)
    barra('telha_ex', (0, -.2, HC + .07), (0, YP + .3, HC + .07), .5, .03, 1.5)
    for y in np.concatenate([VAOS - 1.75, VAOS + 1.75]):
        for x in (-6.4, 0, 6.4)[::2 if abs(y - 18) < 2 else 1]: bloco('branco', (x - .09, y - .62, 6.36), (x + .09, y + .62, 6.42), .6); Q('led', (x - .075, y + .60, 6.355), (.15, 0, 0), (0, -1.2, 0), .6); [barra('preto', (x, y + k, 6.42), (x, y + k, 7.4), .008, .008, 9) for k in (-.5, .5)]
def casca():
    n = lambda k: round(k); Q('piso', (-XP, 0, 0), (2 * XP, 0, 0), (0, YP, 0), .06, ((0, 1), (1, 0)))
    J = [(c - 1.3, c + 1.3, 4.7, 5.9) for c in VAOS]; Jr = [(YP - b, YP - a, c, d) for a, b, c, d in J]
    parede('parede', (-XP, YP, 0), (0, -1, 0), YP, HP + .1, Jr); parede('parede', (XP, 0, 0), (0, 1, 0), YP, HP + .1, J); parede('parede', (-10.2, 0, 0), (0, 1, 0), YP, HP, J, 0., .6) if 0 else None
    for s in (-1, 1): parede('parede', (s * 10.2, YP if s > 0 else 0, 0) if 0 else (s * 10.2, 0 if s < 0 else YP, 0), (0, 1 if s < 0 else -1, 0), YP, HP - .1, J if s < 0 else Jr, 0., .7)
    for s in (-1, 1):
        for a, b, c, d in J:
            x = s * 10.1; Q('fosco', (x, b if s > 0 else a, c), (0, (a - b) if s > 0 else (b - a), 0), (0, 0, d - c), .6) if 0 else Q('fosco', (x, a if s > 0 else b, c), (0, (b - a) if s > 0 else (a - b), 0), (0, 0, d - c), .6)
            Q('fosco', (x + s * .01, b if s > 0 else a, c), (0, (a - b) if s > 0 else (b - a), 0), (0, 0, d - c), 2.)
            for k in np.linspace(a, b, 5): bloco('grafite', (x - .035, k - .02, c), (x + .035, k + .02, d), .7)
            for k in (c, (c + d) / 2, d): bloco('grafite', (x - .035, a, k - .02), (x + .035, b, k + .02), .7)
            bloco('concreto', (min(s * 9.93, s * 10.26), a - .06, c - .07), (max(s * 9.93, s * 10.26), b + .06, c - .02), .7)
    parede('parede', (-XP, YP, 0) if 0 else (XP, YP, 0), (-1, 0, 0), 2 * XP, HC, [], 3.); parede('parede', (-XP, YP + .2, 0), (1, 0, 0), 2 * XP, HC, [], 5., .8)
    g, h = PORT; V = [(XP - g, XP + g, 0, h)]; parede('parede', (-XP, .0, 0), (-1, 0, 0), 0.01, .02, [], 0) if 0 else None
    parede('parede', (XP, .1, 0) if 0 else (-XP, .1, 0), (1, 0, 0) if 0 else (1, 0, 0), .01, .02, []) if 0 else None
    parede('parede', (XP, .1, 0), (-1, 0, 0), 2 * XP, HC, V, 11.) if 0 else None
    parede('parede', (-XP, .1, 0), (1, 0, 0), 2 * XP, HC, V, 11.) if 0 else None
    # face interna olha para +y; face externa para -y
    for (o, d, uv) in (((XP, .12, 0), (-1, 0, 0), 11.), ((-10.6, -.12, 0), (1, 0, 0), 0.)):
        c = 2 * XP if d[0] < 0 else 21.2; k = c / 2; parede('parede', o, d, c, HC if d[0] < 0 else 5.7, [(k - g, k + g, 0, h)], uv, .3 if d[0] < 0 else .11)
    for s in (-1, 1): bloco('grafite', (min(s * g, s * (g + .12)), -.16, 0), (max(s * g, s * (g + .12)), .16, h), .5)
    bloco('grafite', (-g - .12, -.16, h), (g + .12, .16, h + .14), .5)
    for s in (-1, 1): bloco('concreto', (min(s * 10., s * 10.6), -.12, 0), (max(s * 10., s * 10.6), .3, 5.7), .6, 'xXY')
    # platibanda em chapa grafite, filete dourado, letreiro
    for i in range(14): a = -10.7 + i * 21.4 / 14; bloco('grafite', (a + .006, -.34, 5.75), (a + 21.4 / 14 - .006, -.20, 9.6), .14)
    bloco('ouro_t', (-10.7, -.37, 5.66), (10.7, -.2, 5.74), .5); bloco('estrutura', (-10.7, -.2, 5.7), (10.7, .1, 9.55), 1.2, 'Yz'); bloco('grafite', (-10.72, -.38, 9.6), (10.72, .14, 9.68), .6)
    for i in range(26): z = .05 + i * .115; bloco('estrutura', (6.1, -.20, z), (9.3, -.165, z + .10), .8)          # porta de enrolar fechada
    for s in (-1, 1): x = -7.0 + s * 1.2; bloco('grafite', (-9.6, -.30, .08), (-5.0, -.24, 5.1), .5) if s < 0 else None
    [bloco('estrutura', (x, -.33, .08), (x + .07, -.30, 5.1), .6) for x in np.linspace(-9.6, -5.07, 7)]; [bloco('estrutura', (-9.6, -.33, z), (-5., -.30, z + .07), .6) for z in (.08, 2.5, 5.03)]; bloco('estrutura', (-9.8, -.36, 5.18), (4.9, -.22, 5.27), .8)
def letras(M_):
    for nome, larg, loc, rot in (('horizontal', 8.2, (0, YP - .16, 4.35), (math.pi / 2, 0, 0)), ('horizontal_institucional', 11.5, (0, -.36, 7.65), (math.pi / 2, 0, 0))):
        p = marca3d(nome, larg, mprata(M_['prata'], M_['ouro']), .05, .004); p.location = loc; p.rotation_euler = rot
def marca_na_parede(M_):
    bloco('grafite', (-5.1, YP - .16, 3.15), (5.1, YP - .02, 5.55), .3); [bloco('ouro_t', (-5.1, YP - .17, z), (5.1, YP - .02, z + .03), .4) for z in (3.12, 5.55)]
def casa(x0, y0, x1, y1, h, par, tel='ceramica'):
    bloco(par, (x0, y0, 0), (x1, y1, h), .45, 'xXyY'); xm = (x0 + x1) / 2; hr = h + (x1 - x0) * .16
    for a, b in ((x0 - .5, xm), (x1 + .5, xm)): ondulada(tel, b, hr, a, h - .1, y0 - .5, y1 + .5, .42, .07, 12)
    for y, n in ((y0, 1), (y1, -1)): poe(par, [(x0, y, h), (x1, y, h), (xm, y, hr - .1)][::n], [[0, 1, 2, 0]])
    for y in np.arange(y0 + 1.5, y1 - 2, 3.2): [bloco('vidro_e', (x - .03, y, 1.1), (x + .03, y + 1.3, 2.2), .8) for x in (x0, x1)]
    for x in np.arange(x0 + 1.2, x1 - 1.6, 3.): bloco('vidro_e', (x, y0 - .03, 1.1), (x + 1.3, y0 + .03, 2.2), .8)
def arvore(x, y, h, r, n=9500):
    cil('tronco', (x, y, 0), (x + RN.normal(0, .2), y, h * .6), .16 * h / 5, .08 * h / 5, 9, 2, False); C = [(x + r * .55 * math.cos(a), y + r * .55 * math.sin(a), h * RN.uniform(.62, .85), r * RN.uniform(.5, .72)) for a in RN.uniform(0, 6.28, 6)] + [(x, y, h * .95, r * .7)]
    for k, (cx, cy, cz, cr) in enumerate(C):
        q = n // len(C); d = RN.normal(size=(q, 3)); d /= np.linalg.norm(d, axis=1)[:, None]; p = A3(cx, cy, cz) + d * cr * RN.uniform(.72, 1.05, q)[:, None] * A3(1, 1, .72); u = np.cross(d, RN.normal(size=(q, 3))); u /= np.linalg.norm(u, axis=1)[:, None]; w = np.cross(d + .5 * RN.normal(size=(q, 3)), u); w /= np.linalg.norm(w, axis=1)[:, None]; s = RN.uniform(.045, .115, q)[:, None] * r / 2.4
        P = np.stack([p - u * s - w * s, p + u * s - w * s, p + u * s + w * s, p - u * s + w * s], 1).reshape(-1, 3); i = np.arange(q) * 4; poe('folha' if k % 2 else 'folha2', P, np.stack([i, i + 1, i + 2, i + 3], 1))
def patio():
    nx, ny = 5, 3; dx, dy = 26 / nx, 14 / ny; Q('preto', (-13, -14, -.012), (26, 0, 0), (0, 14, 0), 1.)
    for i in range(nx):
        for j in range(ny): x, y, h = -13 + i * dx, -14 + j * dy, RN.uniform(-.003, .003); Q('patio', (x + .006, y + .006, h), (dx - .012, 0, 0), (0, dy - .012, 0), .085, ((x / 26 + .5, (y + 14) / 14), ((x + dx) / 26 + .5, (y + dy + 14) / 14)))
def entorno():
    Q('terra', (-900, -900, -.45), (1800, 0, 0), (0, 1800, 0), 60.); Q('terra', (-45, -30, -.06), (90, 0, 0), (0, 95, 0), .5); [Q('terra', (x, -110, -.07), (85, 0, 0), (0, 300, 0), 3.) for x in (-130, 45)]; Q('terra', (-45, 65, -.07), (90, 0, 0), (0, 125, 0), 3.); Q('terra', (-45, -110, -.07), (90, 0, 0), (0, 80, 0), 3.); patio(); Q('concreto', (-60, -15.6, .02), (120, 0, 0), (0, 1.6, 0), .25); bloco('concreto', (-60, -15.75, -.05), (60, -15.6, .02), 1.5, 'yZ')
    [Q('asfalto', (x, -25, -.03), (w, 0, 0), (0, 9.25, 0), e) for x, w, e in ((-130, 90, 1.), (-40, 80, .22), (40, 90, 1.))]; [Q('amarelo', (-130, -20.45 + k, -.02), (260, 0, 0), (0, .1, 0), 2.) for k in (-.12, .12)]; Q('concreto', (-60, -26.8, .02), (120, 0, 0), (0, 1.8, 0), .8)
    for s in (-1, 1): bloco('reboco1', (min(s * 13, s * 13.18), -14, 0), (max(s * 13, s * 13.18), 40, 2.3), .22)
    casa(-30, 1, -16, 12, 3.2, 'reboco2'); casa(-28, 17, -17, 27, 3.1, 'reboco1'); casa(16, -3, 27, 10, 3.4, 'reboco1'); casa(17, 15, 30, 25, 5.8, 'reboco2'); casa(-50, -2, -36, 10, 3.2, 'reboco1'); casa(35, 0, 48, 12, 3.3, 'reboco2'); casa(-20, 44, -6, 56, 3.3, 'reboco1'); casa(4, 46, 19, 57, 6., 'reboco2'); casa(-48, 20, -34, 34, 3.3, 'reboco2'); casa(38, 22, 52, 34, 3.3, 'reboco1'); casa(-34, -44, -20, -31, 3.3, 'reboco1'); casa(8, -45, 24, -32, 3.4, 'reboco2')
    for x, y, h, r in ((-15, -6, 6, 2.2), (15.5, -8, 7, 2.6), (-14.8, 14, 5.4, 1.9), (-33, 14, 8, 3), (32, 13, 7.5, 2.8), (-12, 42, 8, 3), (12, 41, 9, 3.4), (24, 38, 7, 2.6), (-26, 38, 8, 3.1), (-40, 14, 7, 2.6), (44, 17, 8, 3), (-9, -29, 6, 2.2), (28, -29, 7, 2.6), (0, 62, 9, 3.6), (-30, 60, 9, 3.4), (30, 58, 9, 3.4), (60, 10, 9, 3.5), (-60, 8, 9, 3.4)): arvore(x, y, h, r)
    a = np.linspace(-2.2, 2.2, 160); z = 16 + 10 * np.sin(a * 2.1 + 1) + 7 * np.sin(a * 5.3) + 3 * np.sin(a * 13 + 2); k = np.linspace(0, 1, 9); n = len(a); P = np.concatenate([np.stack([np.sin(a) * (300 + 130 * u), 20 + np.cos(a) * (300 + 130 * u), -2 + z * np.sin(u * np.pi / 2)], 1) for u in k]); i = (np.arange(8)[:, None] * n + np.arange(n - 1)).ravel(); poe('morro', P, np.stack([i + 1, i, i + n, i + n + 1], 1))
def fecha(M_):
    for m, (v, f, u, _) in ACC.items():
        v, f, u = np.concatenate(v), np.concatenate([np.asarray(x) for x in f]), np.concatenate(u); tri = f[:, 3] == f[:, 0]; me = D.meshes.new('g_' + m); lt = np.where(tri, 3, 4); li = np.concatenate([q[:3] if t else q for q, t in zip(f, tri)]) if tri.any() else f.ravel(); me.vertices.add(len(v)); me.vertices.foreach_set('co', v.ravel()); me.loops.add(len(li)); me.loops.foreach_set('vertex_index', li.astype(np.int32)); me.polygons.add(len(f)); me.polygons.foreach_set('loop_start', np.r_[0, np.cumsum(lt)[:-1]].astype(np.int32)); me.polygons.foreach_set('loop_total', lt.astype(np.int32)); me.polygons.foreach_set('use_smooth', np.ones(len(f), bool)); me.update(calc_edges=True); me.validate()
        l = me.uv_layers.new(name='uv'); l.data.foreach_set('uv', u[li].astype(np.float32).ravel()); me.materials.append(M_[m]); add(D.objects.new('g_' + m, me))
    ACC.clear()
SOL = Vector((-.46, -.80, .47)).normalized()
def luz():
    sc = bpy.context.scene; w = sc.world; nt = w.node_tree; b = nt.nodes['Background']; s = nt.nodes.new('ShaderNodeTexSky'); s.sky_type = [t for t in ('MULTIPLE_SCATTERING', 'NISHITA', 'SINGLE_SCATTERING') if t in s.bl_rna.properties['sky_type'].enum_items.keys()][0]; s.sun_disc = False; s.sun_elevation = math.asin(SOL.z); s.sun_rotation = math.atan2(SOL.x, SOL.y); nt.links.new(s.outputs[0], b.inputs[0]); b.inputs[1].default_value = .11
    l = D.lights.new('sol', 'SUN'); l.energy = 6.2; l.angle = math.radians(.8); l.color = (1, .87, .70); o = add(D.objects.new('sol', l)); o.rotation_euler = SOL.to_track_quat('Z', 'Y').to_euler()
def cenario():
    limpar(); M_ = materiais(); estrutura(); casca(); marca_na_parede(M_); letras(M_); entorno(); luz(); return M_
if __name__ == '__main__':
    M_ = cenario(); fecha(M_); print('faces', sum(len(o.data.polygons) for o in D.objects if o.type == 'MESH'), 'vertices', sum(len(o.data.vertices) for o in D.objects if o.type == 'MESH')); sc = bpy.context.scene; sc.cycles.samples = 24; r = sc.render; r.resolution_x, r.resolution_y = 720, 405; r.image_settings.file_format = 'PNG'
    for i, (loc, alvo, mm, ex) in enumerate((((-7, -25, 11), (0, 2, 4), 24, -.3), ((.8, 1.5, 3.2), (-.5, 22, 1.6), 18, .5), ((-6.5, 17, 5.9), (4, 30, .5), 18, .5))):
        if len(sys.argv) > 2 and str(i) not in sys.argv[2:]: continue
        camera(loc, alvo, mm, 0, None); sc.view_settings.exposure = ex; r.filepath = f'{sys.argv[1]}/vista{i}.png'; t = time.time(); bpy.ops.render.render(write_still=True); print('>>', i, round(time.time() - t, 1), flush=True)

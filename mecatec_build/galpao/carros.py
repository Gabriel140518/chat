"""Carros modelados aqui, por seções transversais ao longo do comprimento e desenho ortográfico de cada vista (cor, material e relevo).
Proporções de memória, inspiradas em modelos comuns no Brasil; sem emblemas de montadora. Placas com a palavra MECATEC (7 letras), para não reproduzir placa real."""
import numpy as np, cairocffi as cairo, os, sys; from pathlib import Path; from scipy.interpolate import PchipInterpolator
sys.path.insert(0, str(Path(__file__).resolve().parent)); import cenario as G; from cenario import *
ART = TEX.parent / 'arte'; ART.mkdir(exist_ok=True)
# preset: cor sRGB, pintura, rugosidade, metal
MT = dict(vidro=((.045, .052, .06), 0, .03, 0), bor=((.05, .05, .055), 0, .62, 0), plast=((.10, .102, .107), 0, .5, 0), cromo=((.90, .91, .92), 0, .07, 1), prata=((.72, .73, .75), 0, .28, 1), farol=((.80, .83, .86), 0, .05, .75), lente=((.93, .94, .95), 0, .04, .3), verm=((.62, .02, .03), 0, .07, 0), verme=((.30, .01, .015), 0, .10, 0), pisca=((.95, .42, .05), 0, .08, 0), branca=((.88, .89, .90), 0, .08, 0), fres=((.012, .012, .013), 0, .8, 0), pint=((.5, .5, .5), 1, .30, 0), preto=((.030, .031, .034), 0, .34, 0), int=((.13, .128, .125), 0, .04, 0))
class Arte:
    def __init__(s, x0, x1, z0, z1, ppm=380, esp=False):
        s.d, s.esp = (x0, x1, z0, z1), esp; w, h = round((x1 - x0) * ppm), round((z1 - z0) * ppm); s.S = [cairo.ImageSurface(cairo.FORMAT_RGB24, w, h) for _ in range(3)]; s.C = [cairo.Context(q) for q in s.S]
        for c, b in zip(s.C, ((.5, .5, .5), (1, .30, 0), (.5, .5, .5))): c.set_source_rgb(*b); c.paint(); c.scale(ppm, -ppm); c.translate(-x0, -z1); c.set_line_join(cairo.LINE_JOIN_ROUND); c.set_line_cap(cairo.LINE_CAP_ROUND)
    def f(s, p, m='plast', r=0., alt=None, tr=None, fecha=True, cor=None):
        """Preenche a figura p (lista de pontos ou (cx,cz,raio)); tr = largura quando é só traço; r arredonda os cantos."""
        k, pt, rg, mt = MT[m]; k = cor or k
        for e in ((1, -1) if s.esp else (1,)):
            for c, col in zip(s.C, (k, (pt, rg, mt), None if alt is None else (alt,) * 3)):
                if col is None: continue
                c.new_path()
                if not isinstance(p, list): c.arc(p[0] * e, p[1], p[2], 0, 6.2832)
                else:
                    q = [np.array((x * e, z)) for x, z in p]; n = len(q)
                    if r and fecha:
                        for i in range(n):
                            a, b, d = q[i - 1], q[i], q[(i + 1) % n]; u, v = a - b, d - b; lu, lv = np.linalg.norm(u), np.linalg.norm(v); t = min(r, lu * .48, lv * .48); g, h = b + u / lu * t, b + v / lv * t; (c.line_to if i else c.move_to)(*g); c.curve_to(*(g + (b - g) * .6), *(h + (b - h) * .6), *h)
                    else: [(c.line_to if i else c.move_to)(*z) for i, z in enumerate(q)]
                    if fecha: c.close_path()
                c.set_source_rgb(*col)
                if tr: c.set_line_width(tr); c.stroke()
                else: c.fill()
    def g(s, *ps, tr=.007, fecha=False): [s.f(p, 'fres', alt=.12, tr=tr, fecha=fecha) for p in ps]              # frestas
    def v(s, p, r=.04, b=.034, mold='bor'): s.f(p, mold, r, alt=.44, tr=b); s.f(p, 'vidro', r, alt=.47)                # vidro com borracha
    def ret(s, x0, x1, z0, z1, *a, **k): s.f([(x0, z0), (x1, z0), (x1, z1), (x0, z1)], *a, **k)
    def txt(s, t, x, z, h, m='plast', esp=False, fonte='Sora-800', alt=.6):
        k, pt, rg, mt = MT[m]
        for c, col in zip(s.C, (k, (pt, rg, mt), (alt,) * 3)): c.save(); c.translate(x, z); c.scale(-1 if esp else 1, -1); c.select_font_face('Sora', cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD); c.set_font_size(h * 1.38); w = c.text_extents(t); c.move_to(-w[2] / 2 - w[0], h / 2); c.set_source_rgb(*col); c.show_text(t); c.restore()
    def salva(s, n): [q.write_to_png(str(ART / f'{n}_{k}.png')) for q, k in zip(s.S, 'cmr')]; return s.d
CH = 'zb xb zs xs zw xw zc xc zd xd ze xe zt'.split()
def tab(t): return np.array([[float(v) for v in l.split()] for l in t.strip().splitlines()])
def secoes(c):
    """Malha do corpo: anéis de seção; devolve S (n), X, Z (n, m) da metade x>0."""
    T = c['t']; f = PchipInterpolator(T[:, 0], T[:, 1:]); L = T[-1, 0]; u = np.linspace(0, 1, 12) ** 1.7 * .22; s = np.unique(np.round(np.concatenate([np.linspace(0, L, int(L / c.get('passo', .026))), u, L - u, T[:, 0]]), 4)); s = s[np.r_[True, np.diff(s) > min(.004, c.get('passo', .026) * .5)]]; V = {k: v for k, v in zip(CH, f(s).T)}; z0 = 0 * s
    P = np.stack([np.stack(p, 1) for p in ((z0, V['zb']), (V['xb'], V['zb']), (V['xs'], V['zs']), (V['xw'], V['zw']), (V['xc'], V['zc']), (V['xd'], V['zd']), (V['xe'], V['ze']), (z0, V['zt']))], 1); R = c.get('raios', (.04, .06, .24, .05, .03, .13)); cam = c.get('camber', (0, 0, .02, .035, 0, .03, .03)); ns = c.get('ns', (3, 2, 9, 10, 3, 15, 12)); A, B, Cn = [P[:, 0]], [], []
    for i in range(1, 7):
        a, b = P[:, i - 1] - P[:, i], P[:, i + 1] - P[:, i]; la, lb = np.linalg.norm(a, axis=1), np.linalg.norm(b, axis=1); r = np.minimum(R[i - 1], np.minimum(la, lb) * .48); p, q = P[:, i] + a / la[:, None] * r[:, None], P[:, i] + b / lb[:, None] * r[:, None]; t = np.linspace(0, 1, 8 if i != 6 else 12)[None, :, None]; Cn.append((1 - t) ** 2 * p[:, None] + 2 * t * (1 - t) * P[:, i][:, None] + t * t * q[:, None]); B.append(p); A.append(q)
    B.append(P[:, 7]); o = [P[:, :1]]
    for i in range(7):
        a, b = A[i], B[i]; d = b - a; u = np.linspace(0, 1, ns[i] + 2)[1:-1][None, :, None]; no = np.stack([d[:, 1], -d[:, 0]], 1); o.append(a[:, None] + d[:, None] * u + no[:, None] * cam[i] * 4 * u * (1 - u)); o.append(Cn[i] if i < 6 else P[:, 7:8])
    Q_ = np.concatenate(o, 1); return s, Q_[..., 0], Q_[..., 1]
def corpo(c):
    s, X, Z = secoes(c); n, m = X.shape; L = s[-1]; N = 2 * m - 2; x = np.concatenate([X, -X[:, m - 2:0:-1]], 1); z = np.concatenate([Z, Z[:, m - 2:0:-1]], 1); y = np.broadcast_to(s[:, None], x.shape).copy(); V = np.stack([x, y, z], 2).reshape(-1, 3); i, j = np.meshgrid(np.arange(n - 1), np.arange(N), indexing='ij'); j1 = (j + 1) % N; F = [np.stack([i * N + j, (i + 1) * N + j, (i + 1) * N + j1, i * N + j1], 2).reshape(-1, 4)]; nv = len(V); ex = []
    jb = 5; nu = 13; us = np.linspace(-1, 1, 2 * nu - 1)                                 # tampas da frente e de trás, com leve abaulado
    for k, sg, ab in ((0, -1, c.get('abf', .035)), (n - 1, 1, c.get('abt', .03))):
        rows = np.arange(jb, m); I = np.zeros((len(rows), len(us)), int); zz = Z[k, rows]; pz = np.clip(np.minimum(zz - zz[0], zz[-1] - zz) / .10, 0, 1) ** .5
        for a, r in enumerate(rows):
            I[a, 0], I[a, -1] = k * N + (0 if r == 0 else (N - r) % N if r < m - 1 else m - 1), k * N + r; I[a, 1:-1] = nv + sum(len(e) for e in ex) + np.arange(len(us) - 2); u = us[1:-1]; ex.append(np.stack([u * X[k, r], np.full(len(u), s[k]) + sg * ab * (1 - u ** 2) * pz[a], np.full(len(u), Z[k, r])], 1))
        q = np.stack([I[:-1, :-1], I[:-1, 1:], I[1:, 1:], I[1:, :-1]], 2).reshape(-1, 4); F.append(q if sg < 0 else q[:, ::-1])
    V = np.vstack([V] + ex); F = np.vstack(F); Ra = c['Ra']                                # caixas de roda: recorta e ajusta a borda ao círculo
    for ye in c['eixos']:
        ro = np.hypot(V[:, 1] - ye, V[:, 2] - c['R'] - c.get('dz', 0)); de = (ro < Ra) & (np.abs(V[:, 0]) > .47) & (V[:, 2] < c['R'] + Ra); fora = de[F].all(1); bv = np.zeros(len(V), bool); bv[F[fora].ravel()] = True; F = F[~fora]; kv = np.zeros(len(V), bool); kv[F.ravel()] = True; b = np.nonzero(bv & kv & (np.abs(V[:, 0]) > .5))[0]; a = np.arctan2(V[b, 2] - c['R'] - c.get('dz', 0), V[b, 1] - ye); V[b, 1], V[b, 2] = ye + Ra * np.cos(a), np.maximum(c['R'] + c.get('dz', 0) + Ra * np.sin(a), V[b, 2] * 0 + c['t'][:, 1].min())
        fl = (ro > Ra * .98) & (ro < Ra + .075) & (np.abs(V[:, 0]) > .5) & (V[:, 2] > c['t'][:, 1].min() + .03); V[fl, 0] += np.sign(V[fl, 0]) * c.get('flare', .010) * (1 - np.clip((ro[fl] - Ra) / .075, 0, 1)) ** 2
        for lado in (-1, 1):
            q = b[V[b, 0] * lado > 0]; q = q[np.argsort(np.arctan2(V[q, 2] - c['R'], V[q, 1] - ye))]; p = V[q]; g = p.copy(); g[:, 0] -= lado * .045; e = np.arange(len(q) - 1); w = len(q); f = np.stack([e, e + 1, e + 1 + w, e + w], 1); G.poe('preto', np.vstack([p, g]), f if lado > 0 else f[:, ::-1])
            th = np.linspace(-.35, np.pi + .35, 26); C = np.stack([0 * th, ye + (Ra + .012) * np.cos(th), c['R'] + c.get('dz', 0) + (Ra + .012) * np.sin(th)], 1); A_, B_ = C.copy(), C.copy(); A_[:, 0], B_[:, 0] = lado * .42, lado * (c['t'][:, 6].max() - .06); e = np.arange(25); f = np.stack([e, e + 1, e + 27, e + 26], 1); G.poe('fundo', np.vstack([A_, B_]), f if lado < 0 else f[:, ::-1]); G.poe('fundo', np.vstack([[lado * .42, ye, c['R']], A_]), [[0, k + 1, k + 2, 0][::lado] for k in range(25)])
    return V, F, s
def cria(nome, c, cor, metal=.55, mundo=Matrix(), capo=0., sem_roda=(), pneus=True, poeira=.25, esterco=0.):
    """Coloca um carro na cena. mundo: matriz; capo: abertura do capô em graus."""
    ant = G.MTX; G.MTX = mundo; V, F, s = corpo(c); L = s[-1]; P = V[F]; no = np.cross(P[:, 2] - P[:, 0], P[:, 3] - P[:, 1]); no /= np.maximum(np.linalg.norm(no, axis=1), 1e-9)[:, None]; ce = P.mean(1); g = np.zeros(len(F), int)                     # 0 lado, 1 frente, 2 trás, 3 cima, 4 fundo
    g[(no[:, 2] > .52) & (ce[:, 2] > .55)] = 3; g[(no[:, 1] < -.22) & (ce[:, 1] < c['sf'])] = 1; g[(no[:, 1] > .22) & (ce[:, 1] > c['st'])] = 2; g[(no[:, 2] < -.6) & (ce[:, 2] < c['t'][:, 1].min() + .14)] = 4
    U = np.zeros((len(F), 4, 2)); eixo = {0: (P[..., 1], P[..., 2]), 1: (P[..., 0], P[..., 2]), 2: (-P[..., 0], P[..., 2]), 3: (P[..., 0], P[..., 1])}; D_ = c['arte']; mats = []; esq = (g == 0) & (ce[:, 0] < 0) & ('lado2' in D_)
    for k, a in enumerate(('lado', 'frente', 'tras', 'cima')):
        x0, x1, z0, z1 = D_[a]; q = g == k; U[q, :, 0], U[q, :, 1] = ((eixo[k][0] - x0) / (x1 - x0))[q], ((eixo[k][1] - z0) / (z1 - z0))[q]
        mats.append(pintura(f'{c["nome"]}_{a}', cor, metal, poeira))
    mats.append(M_['fundo'])
    if 'lado2' in D_: mats.append(pintura(f'{c["nome"]}_lado2', cor, metal, poeira)); g[esq] = 5
    if capo:
        h0, h1, xh, zh = c['capo']; q = (g == 3) & (ce[:, 1] > h0) & (ce[:, 1] < h1) & (np.abs(ce[:, 0]) < xh); W = V[F[q]].reshape(-1, 3); r = Matrix.Translation((0, h1, zh)) @ Matrix.Rotation(-math.radians(capo), 4, 'X') @ Matrix.Translation((0, -h1, -zh)); W = np.array([r @ Vector(p) for p in W]); a = len(V); V = np.vstack([V, W, W + [0, 0, 0]]); f = np.arange(q.sum() * 4).reshape(-1, 4) + a; F = np.vstack([F[~q], f]); U = np.concatenate([U[~q], U[q]]); g = np.concatenate([g[~q], g[q]]); nn = np.array(r.to_3x3() @ Vector((0, 0, 1))); G.poe('fundo', W - nn * .022, (f - a)[:, ::-1]); cofre(c, h0, h1, xh, zh); cil('aco', (xh * .8, h0 + .25, zh - .22), tuple(r @ Vector((xh * .75, h0 + .22, zh - .05))), .006, seg=6)
    V = np.array([mundo @ Vector(p) for p in V]); me = D.meshes.new(nome); me.vertices.add(len(V)); me.vertices.foreach_set('co', V.ravel()); me.loops.add(F.size); me.loops.foreach_set('vertex_index', F.ravel().astype(np.int32)); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start', np.arange(0, F.size, 4, dtype=np.int32)); me.polygons.foreach_set('loop_total', np.full(len(F), 4, np.int32)); me.polygons.foreach_set('use_smooth', np.ones(len(F), bool)); [me.materials.append(q) for q in mats]; me.polygons.foreach_set('material_index', g.astype(np.int32)); u = me.uv_layers.new(name='uv'); u.data.foreach_set('uv', U.astype(np.float32).ravel()); me.update(calc_edges=True); me.validate(); add(D.objects.new(nome, me))
    b = c['bit']
    if pneus:
        for k, ye in enumerate(c['eixos']):
            for lado in (-1, 1):
                if (k, lado) in sem_roda: cil('aco', (lado * (b - .10), ye, c['R']), (lado * (b - .085), ye, c['R']), .13, seg=36); cil('aco', (lado * (b - .085), ye, c['R']), (lado * (b - .02), ye, c['R']), .07, .06, 24); bloco('vermelho', (min(lado * (b - .14), lado * (b - .06)), ye + .05, c['R'] - .06), (max(lado * (b - .14), lado * (b - .06)), ye + .15, c['R'] + .07), 9); continue
                roda(c['roda'], lado * b, ye, c['R'], c['larg'], lado, esterco if k == 0 else 0)
    c['extra'](c, cor, metal); G.MTX = ant
def pintura(arte, cor, metal, poeira):
    nome = f'{arte}_{cor}_{metal}_{poeira}'
    if nome in D.materials: return D.materials[nome]
    m = D.materials.new(nome); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; N, K = nt.nodes.new, nt.links.new; I = {}
    for k in 'cmr': t = N('ShaderNodeTexImage'); t.image = D.images.load(str(ART / f'{arte}_{k}.png'), check_existing=True); t.image.colorspace_settings.name = 'sRGB' if k == 'c' else 'Non-Color'; t.extension = 'EXTEND'; I[k] = t.outputs[0]
    sp = N('ShaderNodeSeparateColor'); K(I['m'], sp.inputs[0])
    def mix(f, a, c_): q = N('ShaderNodeMix'); q.data_type = 'RGBA'; [K(v, q.inputs[i]) if hasattr(v, 'links') else setattr(q.inputs[i], 'default_value', v) for i, v in ((0, f), (6, a), (7, c_))]; return q.outputs[2]
    def mt(op, a, c_): q = N('ShaderNodeMath'); q.operation = op; q.use_clamp = True; [K(v, q.inputs[i]) if hasattr(v, 'links') else setattr(q.inputs[i], 'default_value', v) for i, v in enumerate((a, c_))]; return q.outputs[0]
    ge = N('ShaderNodeNewGeometry'); xyz = N('ShaderNodeSeparateXYZ'); K(ge.outputs['Position'], xyz.inputs[0]); po = mt('MULTIPLY', mt('SUBTRACT', 1., mt('MULTIPLY', xyz.outputs[2], 1.35)), poeira * 1.6); K(mix(po, mix(sp.outputs[0], I['c'], hexlin(cor)), hexlin('#8B745C')), b.inputs['Base Color'])
    K(mt('ADD', sp.outputs[1], mt('MULTIPLY', po, .5)), b.inputs['Roughness']); K(mt('ADD', sp.outputs[2], mt('MULTIPLY', sp.outputs[0], metal)), b.inputs['Metallic']); K(mt('SUBTRACT', sp.outputs[0], mt('MULTIPLY', po, 1.5)), b.inputs['Coat Weight']); b.inputs['Coat Roughness'].default_value = .03; bp = N('ShaderNodeBump'); bp.inputs['Strength'].default_value = .55; bp.inputs['Distance'].default_value = .01; K(I['r'], bp.inputs['Height']); K(bp.outputs[0], b.inputs['Normal']); K(bp.outputs[0], b.inputs['Coat Normal']); return m
def torno_p(m, perfil, M, seg=48):
    """Sólido de revolução em torno do eixo x local; perfil [(x, r)]."""
    p = np.array(perfil, float); a = np.linspace(0, 2 * np.pi, seg + 1); P = np.stack([np.repeat(p[:, 0], seg + 1), np.outer(p[:, 1], np.cos(a)).ravel(), np.outer(p[:, 1], np.sin(a)).ravel()], 1); P = np.array([M @ Vector(q) for q in P]); k = len(p); i = (np.arange(k - 1)[:, None] * (seg + 1) + np.arange(seg)).ravel(); F = np.stack([i, i + seg + 1, i + seg + 2, i + 1], 1); G.poe(m, P, F if M.determinant() > 0 else F[:, ::-1])
def roda(tipo, x, y, R, larg, lado, ang=0.):
    M = Matrix.Translation((x, y, R)) @ Matrix.Rotation(math.radians(ang), 4, 'Z') @ Matrix.Diagonal((lado, 1, 1, 1)); h, ra = larg / 2, {'aco': .60, 'calota': .60, 'ss': .60, 'liga5': .66, 'liga6': .64}[tipo] * R
    ban = [(-h * .82, ra), (-h * .98, ra + .018), (-h, R * .82), (-h * .93, R * .95), (-h * .78, R * .99)]; sul = []
    for k in range(4): a = -h * .78 + k * h * .40; sul += [(a, R), (a + h * .28, R), (a + h * .29, R - .008), (a + h * .39, R - .008)]
    torno_p('borracha', ban + sul[:-2] + [(h * .80, R * .99), (h * .93, R * .95), (h, R * .82), (h * .98, ra + .018), (h * .86, ra)], M, 56); torno_p('jante', [(h * .84, ra + .006), (h * .90, ra), (h * .80, ra - .012), (h * .30, ra - .022)], M, 56)
    na, nr = MALHA_RODA; th = np.linspace(0, 2 * np.pi, na + 1); r = np.linspace(.001, 1, nr + 1); TH, RR = np.meshgrid(th, r); per = lambda n, f=0: np.cos(n * (TH + f)); ss = lambda v, a, b: np.clip((v - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((v - a) / (b - a), 0, 1))
    if tipo == 'liga5': w = .30 + .16 * (1 - RR); an = np.abs((TH * 5 / 6.2832 + .5) % 1 - .5) * 2; esp_ = 1 - ss(an, w, w + .13); s2 = ss(np.abs(an - 0), .03, .09); q = np.maximum(esp_ * np.maximum(s2, 1 - ss(RR, .55, .62)), np.maximum(1 - ss(RR, .22, .28), ss(RR, .92, .95))); hh = q * (.72 - .22 * RR ** 2 * 0 - .10 * (1 - RR)) * h + (1 - q) * -.35 * h; mk = np.where(q > .5, 'jante', 'fundo')
    elif tipo == 'liga6': an = np.abs((TH * 6 / 6.2832 + .5) % 1 - .5) * 2; esp_ = 1 - ss(an, .36 + .10 * RR, .50 + .10 * RR); q = np.maximum(esp_, np.maximum(1 - ss(RR, .30, .36), ss(RR, .90, .94))); hh = (q * (.62 - .16 * (1 - RR)) + (1 - q) * -.4) * h; mk = np.where(q > .5, 'jante', 'fundo')
    elif tipo == 'ss': f = (1 - ss(np.abs(RR - .66), .10, .14)) * (1 - ss(-per(8), -.35, .0)); d = .30 + .36 * ss(RR, .74, .90) + .18 * (1 - ss(RR, .30, .44)) + .10 * (1 - ss(RR, .20, .25)); hh = (d * (1 - f) + f * -.4) * h; mk = np.where(f > .5, 'fundo', np.where((RR > .84) | (RR < .24), 'cromo', 'jante'))
    elif tipo == 'aco': f = (1 - ss(np.abs(RR - .68), .07, .10)) * (1 - ss(-per(10), -.2, .1)); d = .10 + .45 * ss(RR, .76, .92) + .22 * (1 - ss(RR, .34, .48)); hh = (d * (1 - f) - .5 * f) * h; mk = np.where(f > .5, 'fundo', np.where(RR < .24, 'cromo', 'jante'))
    else: f = (1 - ss(np.abs(RR - .70), .11, .15)) * (1 - ss(-per(9), .1, .42)); hh = ((.74 + .10 * (1 - RR ** 2) - .06 * ss(np.abs(RR - .36), .0, .04) * (RR < .36)) * (1 - f) + .30 * f) * h; mk = np.where(f > .5, 'fundo', 'calota')
    rr = RR * (ra - .014); P = np.stack([hh.ravel(), (rr * np.cos(TH)).ravel(), (rr * np.sin(TH)).ravel()], 1); P = np.array(M.to_3x3()) @ P.T; P = P.T + np.array(M.translation); i, j = np.meshgrid(np.arange(nr), np.arange(na), indexing='ij'); F = np.stack([i * (na + 1) + j, (i + 1) * (na + 1) + j, (i + 1) * (na + 1) + j + 1, i * (na + 1) + j + 1], 2); F = F if lado > 0 else F[..., ::-1]; q = mk[:-1, :-1]
    for m in np.unique(q): G.poe(m, P, F[q == m])
def elip(m, c, r, n=3., seg=22):
    """Superelipsoide (retrovisores, faróis salientes)."""
    a, b = np.meshgrid(np.linspace(-np.pi / 2, np.pi / 2, seg), np.linspace(-np.pi, np.pi, 2 * seg), indexing='ij'); p = lambda v: np.sign(v) * np.abs(v) ** (2 / n); P = np.stack([c[0] + r[0] * p(np.cos(a)) * p(np.cos(b)), c[1] + r[1] * p(np.cos(a)) * p(np.sin(b)), c[2] + r[2] * p(np.sin(a))], 2).reshape(-1, 3); w = 2 * seg; i, j = np.meshgrid(np.arange(seg - 1), np.arange(w - 1), indexing='ij'); G.poe(m, P, np.stack([i * w + j, i * w + j + 1, (i + 1) * w + j + 1, (i + 1) * w + j], 2).reshape(-1, 4))
def para(m, larg, y, z, prof, alt, curva, volta=.35, dir_=1, n=2.6):
    """Para-choque: barra de seção arredondada que acompanha a frente e dobra nas laterais."""
    u = np.linspace(-1, 1, 61); x = larg * np.sin(u * np.pi / 2) ** 1; yy = y + dir_ * (curva * np.abs(u) ** 3 + volta * np.clip((np.abs(u) - .80) / .20, 0, 1) ** 1.6); t = np.stack([np.gradient(x), np.gradient(yy)], 1); t /= np.linalg.norm(t, axis=1)[:, None]; no = np.stack([t[:, 1], -t[:, 0]], 1); a = np.linspace(0, 2 * np.pi, 19); p = lambda v: np.sign(v) * np.abs(v) ** (2 / n); A = p(np.cos(a)) * prof / 2; Z_ = p(np.sin(a)) * alt / 2
    P = np.stack([x[:, None] + no[:, :1] * A, yy[:, None] + no[:, 1:] * A, z + np.broadcast_to(Z_, (61, 19))], 2).reshape(-1, 3); i, j = np.meshgrid(np.arange(60), np.arange(18), indexing='ij'); F = np.stack([i * 19 + j, (i + 1) * 19 + j, (i + 1) * 19 + j + 1, i * 19 + j + 1], 2).reshape(-1, 4); G.poe(m, P, F)
def placa(y, z, frente, m='placa', x=0.):
    s = -1 if frente else 1; bloco('fundo', (x - .205, min(y, y - s * .012), z - .07), (x + .205, max(y, y - s * .012), z + .07), 9); Q(m, (x - .20 if frente else x + .20, y + s * .003, z - .065), (.40 if frente else -.40, 0, 0), (0, 0, .13), 9, ((0, 0), (1, 1)))
def retro(c, m, cor='plast_c'): x, y, z = c['ret']; [(elip(cor, (l * (x + .10), y, z + .03), (.105, .055, .075), 3.4), elip('vidro_e', (l * (x + .10), y + .032, z + .03), (.088, .028, .060), 3.6), barra('plast_c', (l * (x - .04), y + .02, z - .03), (l * (x + .05), y + .01, z), .05, .03)) for l in (-1, 1)]
def cofre(c, h0, h1, xh, zh):
    a, b = h0 + .03, h1 - .02; x = xh - .05; zf = c['t'][:, 1].min() + .12; [Q('fundo', *q, .3) for q in (((-x, a, zf), (0, b - a, 0), (0, 0, zh - zf - .06)), ((x, b, zf), (0, a - b, 0), (0, 0, zh - zf - .06)), ((x, a, zf), (-2 * x, 0, 0), (0, 0, zh - zf - .10)), ((-x, b, zf), (2 * x, 0, 0), (0, 0, zh - zf - .04)), ((-x, a, zf), (2 * x, 0, 0), (0, b - a, 0)))]; m = (a + b) / 2; t = zh - .16
    bloco('aco', (-.30, m - .16, zf + .05), (.22, m + .20, t - .10), .2); bloco('plast_c', (-.27, m - .07, t - .10), (.19, m + .09, t - .02), .12); cil('ouro_t', (.12, m, t - .02), (.12, m, t + .005), .028, seg=14); [cil('aco', (-.22 + k * .115, m - .08, t - .08), (-.22 + k * .115, m - .27, t - .16), .024, seg=10) for k in range(4)]; bloco('plast_c', (.27, m - .15, zf + .20), (.52, m + .16, t + .02), .15); cil('plast_c', (.38, m - .13, t - .05), (.05, m - .30, t - .10), .04, seg=12)
    bloco('fundo', (-.55, b - .30, zf + .15), (-.33, b - .10, t), .15); [cil(q, (-.50 + k * .12, b - .14, t), (-.50 + k * .12, b - .14, t + .022), .013, seg=10) for k, q in enumerate(('vermelho', 'aco'))]; bloco('fundo', (-.42, a + .02, zf), (.42, a + .07, t + .02), .2); cil('preto', (-.30, a + .07, t - .03), (-.20, m - .15, t - .06), .022, seg=10); bloco('branco', (.36, b - .24, t - .18), (.52, b - .08, t - .01), .15); cil('vermelho', (.44, b - .16, t - .01), (.44, b - .16, t + .015), .024, seg=12); cil('preto', (-.05, b - .01, t - .08), (-.05, b - .12, t - .08), .12, seg=26)
M_ = {}; MALHA_RODA = (160, 26)
def prepara(mats):
    M_.update(mats); M_.update(fundo=mat('fundo', '#070708', .75), jante=mat('jante', '#B9BDC2', .30, .9), calota=mat('calota', '#A9ADB2', .38, .35), cromo=mat('cromo', '#E9EBEE', .06, 1), plast_c=mat('plast_c', '#17181A', .5), placa=chapa('placa', False), placa_p=chapa('placa_p', True), lente=mat('lente', '#DfE6EA', .04, .25, coat=1), lverm=mat('lverm', '#8E0A0C', .08, 0, coat=1), lpisca=mat('lpisca', '#E07A12', .10, 0, coat=1), refl=mat('refl', '#F2F4F6', .10, 1)); return M_
def chapa(n, preta):
    w, h = 800, 260; s = cairo.ImageSurface(cairo.FORMAT_RGB24, w, h); c = cairo.Context(s); c.set_source_rgb(*((.03, .03, .035) if preta else (.93, .93, .92))); c.paint(); c.select_font_face('Sora', cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD)
    if not preta: c.set_source_rgb(.03, .13, .48); c.rectangle(0, 0, w, 52); c.fill(); c.set_source_rgb(1, 1, 1); c.set_font_size(34); c.move_to(338, 38); c.show_text('BRASIL')
    c.set_source_rgb(*((.78, .79, .80) if preta else (.03, .03, .04))); c.set_font_size(140); e = c.text_extents('MECATEC'); k = 740 / e[2]; c.translate(30 - e[0] * k, 215 if not preta else 185); c.scale(k, 1.12); c.new_path(); c.move_to(0, 0); c.show_text('MECATEC'); s.write_to_png(str(ART / f'{n}.png')); m = mat(n, '#FFFFFF', .35); t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = D.images.load(str(ART / f'{n}.png')); m.node_tree.links.new(t.outputs[0], m.node_tree.nodes['Principled BSDF'].inputs['Base Color']); return m

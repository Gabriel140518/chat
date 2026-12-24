from cena import *
import numpy as np
from PIL import Image
from a_marca import fundo_infinito
import b_brindes as BB
def bordado_mapas(comp, larg_px, passo, nome, fundo='#0B0C0E', trama=9):
    """Gera cor, relevo e rugosidade de bordado em ponto cheio, com direcao de fio por area."""
    p = mtc.composicao(comp); b = mtc.limites(p); mg = .12; w = (b[2] - b[0]) * (1 + 2 * mg); h = (b[3] - b[1]) + (b[2] - b[0]) * 2 * mg; x0, y0 = b[0] - (b[2] - b[0]) * mg, b[1] - (b[2] - b[0]) * mg; W = larg_px; H = int(W * h / w); yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    rng = np.random.default_rng(2); cor = np.zeros((H, W, 3), np.float32); lin = lambda c: np.array([int(c[i:i+2], 16) / 255 for i in (1, 3, 5)], np.float32); cor[:] = lin(fundo); t = trama
    tr = (.5 + .5 * np.sin(2 * np.pi * (xx + yy) / t)) * .6 + .4 * (.5 + .5 * np.sin(2 * np.pi * (xx - yy) / (t * 1.0))); rel = .18 * tr; cor *= (.75 + .45 * tr[..., None]); rg = np.full((H, W), .85, np.float32); f = mtc.cores('prata')
    dirs = dict(braco_e=.45, braco_d=-.45, perna_e=1.32, perna_d=-1.32, farol_e=1.32, farol_d=-1.32, letra=0, triangulo=.0)
    for n, g in p:
        a = TMP / f'bm_{os.getpid()}.png'; cairosvg.svg2png(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{x0} {y0} {w} {h}"><path fill="#fff" fill-rule="evenodd" d="{g.d()}"/></svg>'.encode(), write_to=str(a), output_width=W, output_height=H); m = np.asarray(Image.open(a).convert('RGBA'))[..., 3].astype(np.float32) / 255
        if m.max() == 0: continue
        th = dirs.get(n, 0); u = xx * np.cos(th) + yy * np.sin(th); v = -xx * np.sin(th) + yy * np.cos(th)  # fios correm ao longo de u, espacados em v
        fio = np.floor(v / passo); jit = (np.sin(fio * 12.9898) * 43758.5453) % 1; perf = np.sqrt(np.clip(1 - ((v / passo - fio) * 2 - 1) ** 2, 0, 1)); L = passo * 26; seg = ((u + jit * L) / L) % 1; pt = 1 - .5 * np.exp(-(np.minimum(seg, 1 - seg) * 26 / .9) ** 2)
        from scipy.ndimage import distance_transform_edt as edt; d = edt(m > .5); dome = np.clip(d / (passo * 4.5), 0, 1) ** .5
        a_ = m * np.clip(d / 1.2, 0, 1); hh = .42 + .33 * dome + .25 * perf * pt; rel = rel * (1 - a_) + hh * a_; c = lin(f(n)); tom = (.55 + .45 * perf * pt) * (.93 + .14 * jit); cor = cor * (1 - a_[..., None]) + c * tom[..., None] * a_[..., None]; rg = rg * (1 - a_) + (.36 + .1 * jit) * a_
        sm = np.exp(-(edt(m <= .5) / (passo * 2.2)) ** 2) * (1 - a_); rel -= .10 * sm; cor *= (1 - .35 * sm[..., None])
    out = []
    for q, arr in (('cor', cor), ('rel', np.repeat(rel[..., None], 3, 2)), ('rg', np.repeat(rg[..., None], 3, 2))): z = TMP / f'{nome}_{q}_{os.getpid()}.png'; Image.fromarray((np.clip(arr, 0, 1) * 255).astype(np.uint8)).save(z); out.append(z)
    return out, w, h, b
def bordado():
    limpar(); (cor, rel, rg), w, h, b = bordado_mapas('simbolo', 4200, 13, 'macro'); m = mat('bord', '#111111', .5, sheen=.1); tex(m, cor, ext='EXTEND'); tex(m, rg, 'Roughness', cor=False, ext='EXTEND'); r = tex(m, rel, None, cor=False, ext='EXTEND'); bp = no(m, 'ShaderNodeBump'); bp.inputs['Strength'].default_value = .85; bp.inputs['Distance'].default_value = .045; lig(m, r.outputs[0], bp.inputs['Height']); lig(m, bp.outputs[0], bsdf(m).inputs['Normal']); W = 6; Hh = W * h / w
    n = 160; ny = int(n * h / w); im = np.asarray(Image.open(rel).convert('L').resize((n + 1, ny + 1), Image.LANCZOS)).astype(np.float32) / 255; V = [((i / n - .5) * W, (.5 - j / ny) * Hh, .10 * im[j, i] + .12 * mathutils.noise.noise(Vector((i / n * 2.6, j / ny * 1.6, 2)))) for j in range(ny + 1) for i in range(n + 1)]; F = [(j * (n + 1) + i, (j + 1) * (n + 1) + i, (j + 1) * (n + 1) + i + 1, j * (n + 1) + i + 1) for j in range(ny) for i in range(n)]
    o = malha('pano', V, F, m, True); uv = o.data.uv_layers.new()
    for l in o.data.loops: k = l.vertex_index; uv.data[l.index].uv = ((k % (n + 1)) / n, 1 - (k // (n + 1)) / ny)
    area((-5, 2.4, 1.7), (0, 0, 0), 1.6, 4, 210); area((4.5, 2.5, 3.4), (0, 0, 0), .8, 4, 110, (1, .93, .82)); area((0, -5, 5), (0, 0, 0), 5, 1, 60); area((0, 4, 5), (0, 0, 0), 5, 1, 80)
    camera((-.9, -3.1, 3.6), (-.42, -.03, .05), 74, 4, (-.4, -.1, .1)); render('03_UNIFORMES/mockup_detalhe_bordado.jpg', 1800, 1200, 96)
def bone_geo(mt, mb, O, face='simbolo'):
    """Bone de seis gomos com aba curva. Frente = -y."""
    ant = set(D.objects); nseg, nz = 144, 40; V, F = [], []
    def forma(a, t):  # a angulo, t 0 base .. 1 topo
        fr = max(0, -math.sin(a)); r0x, r0y = .80, .98; c = math.cos(t * math.pi / 2) ** (.80 - .12 * fr); z = .98 * math.sin(t * math.pi / 2) ** (1.0 - .10 * fr) + .07 * fr * math.sin(t * math.pi) ; r = c * (1 + .02 * math.sin(t * math.pi)); 
        g = abs(((a + math.pi / 2) % (math.pi / 3)) / (math.pi / 3) - 0) ; g = min(g, 1 - g); sulco = -.012 * math.exp(-(g / .018) ** 2) * (1 - t ** 6); return ((r0x * r + sulco) * math.cos(a), (r0y * r + sulco) * math.sin(a), z - .035 * math.sin(a) * (1 - t))
    for j in range(nz + 1):
        for i in range(nseg): V.append(forma(2 * math.pi * i / nseg, j / nz * .995))
    for j in range(nz):
        for i in range(nseg): a, b_ = j * nseg + i, j * nseg + (i + 1) % nseg; F.append((a, b_, b_ + nseg, a + nseg))
    cp = malha('copa', V, F, mt, True); uv = cp.data.uv_layers.new()
    for pol in cp.data.polygons:
        i0 = pol.vertices[0] % nseg
        for l in pol.loop_indices: k = cp.data.loops[l].vertex_index; i = k % nseg; uv.data[l].uv = ((nseg if i == 0 and i0 == nseg - 1 else i) / nseg * 6, k // nseg / nz * 1.6)
    cp.modifiers.new('s', 'SOLIDIFY').thickness = .02; cp.modifiers.new('ss', 'SUBSURF').render_levels = 1
    ct = torno('corte', [(0, -.2), (.34, -.2), (.34, .2), (0, .2)], None, 48); ct.scale = (1, 1, 6); ct.rotation_euler = (math.pi / 2, 0, 0); ct.location = (0, 1.5, .02); ct.hide_render = True; bo = cp.modifiers.new('bo', 'BOOLEAN'); bo.object = ct; bo.operation = 'DIFFERENCE'; bo.solver = 'EXACT'; ct.scale = (1, 1, 3)
    ti = BB.tubo('tira', [(.80 * math.cos(a) * 1.0, .98 * math.sin(a) * 1.0, .055 - .035 * math.sin(a)) for a in [math.radians(66 + i * 4) for i in range(13)]], 0, mb, perfil=BB.elipse_perfil(.012, .055))
    def traseira(x, z):
        a = math.pi / 2
        for _ in range(14):
            lo, hi = 0, 1
            for __ in range(24):
                md = (lo + hi) / 2; (lo, hi) = (md, hi) if forma(a, md)[2] < z else (lo, md)
            r_ = math.hypot(*forma(a, lo)[:2]); a = math.pi / 2 - math.asin(max(-1, min(1, x / max(r_ * .92, .01))))
        return forma(a, lo)
    BB.tubo('vies', [traseira(.336 * math.cos(math.radians(f)), .03 + .336 * math.sin(math.radians(f))) for f in range(4, 177, 6)], 0, mb, perfil=BB.elipse_perfil(.020, .030))
    # aba
    V, F = [], []; na, nr = 60, 18
    for j in range(nr + 1):
        for i in range(na + 1):
            a = math.pi + (i / na) * math.pi; a = math.pi * 1.5 + (i / na - .5) * math.radians(148); s = j / nr; u = (i / na - .5) * 2; bx, by = .80 * math.cos(a), .98 * math.sin(a); al = .78 * (1 - abs(u) ** 2.6) ** .55; x = bx * (1 + .03 * s) ; y = by - al * s; tp = max(0, 1 - abs(u) ** 2.6) ** .55; z = .014 - .035 * math.sin(a) - .09 * s * (1 - u * u) - .38 * (x / .8) ** 2 * s * tp ** .5 + .045 * (1 - u * u) * math.sin(s * math.pi); V.append((x, y, z))
    for j in range(nr):
        for i in range(na): k = j * (na + 1) + i; F.append((k, k + 1, k + na + 2, k + na + 1))
    ab = malha('aba', V, F, mb, True); s = ab.modifiers.new('s', 'SOLIDIFY'); s.thickness = .035; s.offset = 0; ab.modifiers.new('ss', 'SUBSURF').render_levels = 2
    # pespontos dourados da aba
    borda = [Vector(V[int(nr * .97) * (na + 1) + i]) for i in range(2, na - 1)]; 
    for k_, (fr, mm) in enumerate([(.93, O), (.80, mt), (.67, mt), (.54, mt)]):
        j = int(nr * fr); q = [Vector(V[j * (na + 1) + i]) + Vector((0, 0, .021)) for i in range(3, na - 2)]; c = BB.tubo('pe', [tuple(p) for p in q], .0042, mm)
    torno('botao', arred([(0, 0), (.075, 0), (.07, .03), (0, .045)], [0, .01, .02, 0]), O).location = (0, 0, .972)
    for i in range(6):
        a = math.pi / 3 * i; p = Vector(forma(a, .66)); o = torno('ilhos', [(.018, 0), (.034, 0), (.034, .012), (.018, .012)], mt, 32); o.location = p; o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = Vector((math.cos(a) * .7, math.sin(a) * .7, .75)).to_track_quat('Z', 'Y')
    # bordado frontal aplicado sobre a curvatura
    maps, w, h, b = bordado_mapas('simbolo', 1500, 7.5, 'bone'); m = mat('bb', '#111111', .5); im = tex(m, maps[0], ext='CLIP'); r = tex(m, maps[1], None, cor=False); bp = no(m, 'ShaderNodeBump'); bp.inputs['Strength'].default_value = .8; bp.inputs['Distance'].default_value = .02; lig(m, r.outputs[0], bp.inputs['Height']); lig(m, bp.outputs[0], bsdf(m).inputs['Normal'])
    al = tex(m, png('ba', 'simbolo', 'mono_branco', 1500, svg=mtc.svg('simbolo', 'mono_branco', margem=240 * .12)), None); lig(m, al.outputs[1], bsdf(m).inputs['Alpha']); L = .72; n = 40; ny = 24; V, F, uvs = [], [], []; Hh = L * h / w
    for j in range(ny + 1):
        for i in range(n + 1):
            x = (i / n - .5) * L; zc = .50 + (.5 - j / ny) * Hh
            # encontra t para altura zc, e angulo para x
            a = -math.pi / 2
            for _ in range(12):
                lo, hi = 0, 1
                for __ in range(22):
                    md = (lo + hi) / 2; (lo, hi) = (md, hi) if forma(a, md)[2] < zc else (lo, md)
                r_ = math.hypot(*forma(a, lo)[:2]); a = -math.pi / 2 + math.asin(max(-1, min(1, x / max(r_ * .92, .01))))
            p = Vector(forma(a, lo)); V.append(p + Vector((math.cos(a), math.sin(a) * .9, .35)).normalized() * .016); uvs.append((i / n, 1 - j / ny))
    for j in range(ny):
        for i in range(n): k = j * (n + 1) + i; F.append((k, k + n + 1, k + n + 2, k + 1))
    o = malha('bd', V, F, m, True); uv = o.data.uv_layers.new()
    for l in o.data.loops: uv.data[l.index].uv = uvs[l.vertex_index]
    return [o for o in D.objects if o not in ant]
def bone():
    limpar(); BB.bancada('#1B1D21', .6); BB.luzes(1.35); BB.fundo_luz(k=240, z=1.6)
    sarja = mat('sj', '#0E0F12', .85, sheen=.14); tw = no(sarja, 'ShaderNodeTexWave'); tw.inputs['Scale'].default_value = 24; tc = no(sarja, 'ShaderNodeTexCoord'); mp = no(sarja, 'ShaderNodeMapping'); mp.inputs['Rotation'].default_value = (0, 0, math.radians(38)); lig(sarja, tc.outputs['UV'], mp.inputs[0]); lig(sarja, mp.outputs[0], tw.inputs['Vector']); bp = no(sarja, 'ShaderNodeBump'); bp.inputs['Strength'].default_value = .16; bp.inputs['Distance'].default_value = .004; lig(sarja, tw.outputs[0], bp.inputs['Height']); lig(sarja, bp.outputs[0], bsdf(sarja).inputs['Normal'])
    gf = ruido(mat('gf', '#16181C', .8, sheen=.12), 260, .2, .003); O = ruido(mat('oo', '#C6A66A', .5), 100, .3, .003)
    def apoia(objs, ang, x, y):
        """Inclina o bone ate a aba e a nuca tocarem a mesa ao mesmo tempo, como na vida real."""
        pts = {n: [v.co.copy() for o in objs if o.name.startswith(n) for v in o.data.vertices] for n in ('aba', 'copa')}; g = lambda th, n: min(p.y * math.sin(th) + p.z * math.cos(th) for p in pts[n]); lo, hi = math.radians(-25), 0
        for _ in range(40): md = (lo + hi) / 2; lo, hi = (md, hi) if g(md, 'aba') > g(md, 'copa') else (lo, md)
        p = add(D.objects.new('bone', None)); [setattr(o, 'parent', p) for o in objs if o.parent is None]; p.rotation_euler = (lo, 0, ang); p.location = (x, y, -min(g(lo, 'aba'), g(lo, 'copa')) + .022); print('inclinacao', round(math.degrees(lo), 1))
    apoia(bone_geo(sarja, gf, O), math.radians(-30), -.98, -.05); apoia(bone_geo(sarja, gf, O), math.radians(150), 1.28, .62)
    camera((0, -10.4, 2.5), (-.06, 0, .56), 74, 5.6, (-.9, -.9, .6)); render('03_UNIFORMES/mockup_bone.jpg', 1800, 1200)
if __name__ == '__main__': executar(dict(bordado=bordado, bone=bone))

from cena import *
import numpy as np
from scipy.spatial import Delaunay
from scipy.interpolate import LinearNDInterpolator, NearestNDInterpolator
from shapely.geometry import Polygon as SP, Point as SPt, LineString
from shapely.prepared import prep
from PIL import Image
import uniformes_arte as U
OUT = '03_UNIFORMES'; Image.MAX_IMAGE_PIXELS = None
PX = 34  # pixels por cm na textura
def texturas(p, face, box):
    """Compoe cor e relevo (costura + bordado com direcao de ponto) a partir dos vetores."""
    x0, y0, x1, y1 = box; w, h = x1 - x0, y1 - y0; f = p.faces[face]; W = int(w * PX)
    def ras(c, fundo): 
        a = f'{TMP}/t_{os.getpid()}.png'; cairosvg.svg2png(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{x0} {y0} {w} {h}">{f"<rect x=\"{x0}\" y=\"{y0}\" width=\"{w}\" height=\"{h}\" fill=\"{fundo}\"/>" if fundo else ""}{c}</svg>'.encode(), write_to=a, output_width=W); return np.asarray(Image.open(a).convert('RGBA')).astype(np.float32) / 255
    b = ras(f['base'], '#0B0C0E')[..., :3]; r = ras(f['rel'], '#808080')[..., 0]; l = ras(''.join(U._logo(*q) for q in f['logos']), None) if f['logos'] else np.zeros((*r.shape, 4), np.float32)
    yy, xx = np.mgrid[0:r.shape[0], 0:r.shape[1]].astype(np.float32); cx = f['logos'][0][2] if f['logos'] else 0; per = .085 * PX
    th = np.where(xx / PX + x0 < cx, .35, -.35); hat = .5 + .5 * np.sin(2 * np.pi * (xx * np.cos(th) + yy * np.sin(th)) / per); a = l[..., 3:]; cor = b * (1 - a) + l[..., :3] * a * (.70 + .30 * hat[..., None]); rel = r * (1 - a[..., 0]) + a[..., 0] * (.72 + .28 * hat)
    out = []
    for n, m in (('cor', cor), ('rel', np.repeat(rel[..., None], 3, 2))): q = TMP / f'{p.nome}_{face}_{n}_{os.getpid()}.png'; Image.fromarray((m.clip(0, 1) * 255).astype(np.uint8)).save(q); out.append(q)
    rg = TMP / f'{p.nome}_{face}_rg_{os.getpid()}.png'; Image.fromarray(((.82 * (1 - a[..., 0]) + .42 * a[..., 0]) * 255).astype(np.uint8)).save(rg); return (*out, rg)
def tecido(nome, tx, trama, box):
    cor, rel, rg = tx; m = mat(nome, '#111111', .8, sheen=.12, spec=.3); tex(m, cor, ext='EXTEND'); nr = tex(m, rel, None, cor=False, ext='EXTEND'); r = tex(m, rg, 'Roughness', cor=False, ext='EXTEND')
    uv = no(m, 'ShaderNodeTexCoord'); mp = no(m, 'ShaderNodeMapping'); w, h = box[2] - box[0], box[3] - box[1]; mp.inputs['Scale'].default_value = (w, h, 1); lig(m, uv.outputs['UV'], mp.inputs[0]); alt = None
    if trama in ('piquet',): t = no(m, 'ShaderNodeTexVoronoi'); t.inputs['Scale'].default_value = 7.5; t.inputs['Randomness'].default_value = .18; lig(m, mp.outputs[0], t.inputs['Vector']); alt = t.outputs['Distance']; fo = .55
    elif trama in ('ripstop',): t = no(m, 'ShaderNodeTexBrick'); t.offset = 0; t.inputs['Scale'].default_value = 1.9; t.inputs['Mortar Size'].default_value = .035; t.inputs['Brick Width'].default_value = 1; t.inputs['Row Height'].default_value = 1; t.inputs['Color1'].default_value = t.inputs['Color2'].default_value = (.4, .4, .4, 1); t.inputs['Mortar'].default_value = (1, 1, 1, 1); lig(m, mp.outputs[0], t.inputs['Vector']); alt = t.outputs['Color']; fo = .28
    else:
        t = no(m, 'ShaderNodeTexWave'); t.inputs['Scale'].default_value = {'malha': 5.5, 'sarja': 5, 'softshell': 9, 'lona': 4}[trama]; t.inputs['Distortion'].default_value = .6; mp.inputs['Rotation'].default_value[2] = {'malha': 0, 'sarja': .8, 'softshell': .4, 'lona': 0}[trama]; lig(m, mp.outputs[0], t.inputs['Vector']); alt = t.outputs[0]; fo = {'malha': .22, 'sarja': .35, 'softshell': .08, 'lona': .45}[trama]
    b1 = no(m, 'ShaderNodeBump'); b1.inputs['Strength'].default_value = fo; b1.inputs['Distance'].default_value = .004; lig(m, alt, b1.inputs['Height']); b2 = no(m, 'ShaderNodeBump'); b2.inputs['Strength'].default_value = .9; b2.inputs['Distance'].default_value = .012; lig(m, nr.outputs[0], b2.inputs['Height']); lig(m, b1.outputs[0], b2.inputs['Normal']); lig(m, b2.outputs[0], bsdf(m).inputs['Normal']); return m
def amostrar(pol, passo):
    ls = LineString(list(pol.exterior.coords)); n = int(ls.length / passo); return [tuple(ls.interpolate(i / n, normalized=True).coords[0]) for i in range(n)]
def triang(pol, passo, seed):
    rng = np.random.default_rng(seed); x0, y0, x1, y1 = pol.bounds; bd = amostrar(pol, passo); pin = prep(pol.buffer(-passo * .55)); P = list(bd); dy = passo * .866
    for j in range(int((y1 - y0) / dy) + 2):
        for i in range(int((x1 - x0) / passo) + 2):
            q = (x0 + (i + .5 * (j % 2)) * passo, y0 + j * dy)
            if pin.contains(SPt(q)): P.append((q[0] + rng.uniform(-.08, .08) * passo, q[1] + rng.uniform(-.08, .08) * passo))
    P = np.array(P); T = Delaunay(P).simplices; cp = prep(pol.buffer(1e-6)); T = [t for t in T if cp.contains(SPt(P[t].mean(0)))]; return P, T, len(bd)
def vestir(p, frente, loc, rz=0, passo=1.05, press=1.0, seed=1, quadros=46, folga=-.045, esc=.1):
    """Costura as duas faces, simula a queda do tecido sobre a mesa e devolve o objeto (1 unidade = 10 cm)."""
    tras = 'costas' if frente == 'frente' else 'frente'; esp_ = 1 if frente == 'frente' else -1
    pf = SP(U.cont(p, frente)).buffer(0); pt = SP(U.cont(p, tras)).buffer(0); b = pf.union(pt).bounds; box = (b[0] - 1, b[1] - 1, b[2] + 1, b[3] + 1); unica = p.extra.get('camada_unica')
    A, TA, na = triang(pf, passo, seed); V = [((x) / 100, -y / 100, .030) for x, y in A]; F = [tuple(int(i) for i in t) for t in TA]; mi = [0] * len(F); UVf = [(x, y) for x, y in A]
    if not unica:
        B, TB, nb = triang(pt, passo, seed + 7); y_ab = max(c[1] for c in U.cont(p, frente)); mapa = {}
        # costura: vertices de borda coincidentes, exceto decote e barras
        ba = A[:na]; aberto = lambda q: (abs(q[0]) < 8.4 and q[1] < 12 and p.malha != 'ripstop') or q[1] > y_ab - 2.2 or (p.malha == 'ripstop' and q[1] < 1.4)
        bs = list(range(len(B))); novo = []
        from scipy.spatial import cKDTree
        kt = cKDTree(ba)
        for i, q in enumerate(B):
            if i < nb and not aberto(q):
                d, j = kt.query(q)
                if d < passo * .75: mapa[i] = int(j); continue
            mapa[i] = len(V); V.append((q[0] / 100, -q[1] / 100, .010)); UVf.append((q[0], q[1]))
        for t in TB:
            f = tuple(mapa[int(i)] for i in t)
            if len(set(f)) == 3: F.append(f[::-1]); mi.append(1)
    me = D.meshes.new(p.nome); me.from_pydata(V, [], F); me.update(); o = add(D.objects.new(p.nome, me)); bm = bmesh.new(); bm.from_mesh(me)
    if not unica: bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.faces.ensure_lookup_table(); bm.normal_update(); sinal = sum(bm.faces[i].normal.z * bm.faces[i].calc_area() for i in range(len(TA)))
    if sinal < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free()
    mf = tecido(p.nome + 'f', texturas(p, frente, box), p.malha, box); mt = tecido(p.nome + 't', texturas(p, tras, box), p.malha, box); me.materials.append(mf); me.materials.append(mt)
    w, h = box[2] - box[0], box[3] - box[1]; uv = me.uv_layers.new()
    for pol in me.polygons:
        pol.material_index = mi[pol.index]; pol.use_smooth = True
        for l in pol.loop_indices: x, y = UVf[me.loops[l].vertex_index]; uv.data[l].uv = ((x - box[0]) / w, 1 - (y - box[1]) / h)
    for i, v in enumerate(me.vertices): v.co.z += .004 * mathutils.noise.noise(Vector((v.co.x * 14, v.co.y * 14, seed * 3.1)))
    mesa = caixa('mesa_sim', 0, -.5, -.05, 4, 4, .1); mc = mesa.modifiers.new('c', 'COLLISION'); mesa.collision.thickness_outer = .004; mesa.collision.cloth_friction = 18
    c = o.modifiers.new('cl', 'CLOTH'); s = c.settings; s.quality = 6; s.mass = .25; s.tension_stiffness = s.compression_stiffness = 22; s.shear_stiffness = 8; s.bending_stiffness = {'lona': 1.6, 'softshell': 1.2, 'ripstop': .7, 'sarja': .5}.get(p.malha, .25); s.air_damping = 2.5; s.tension_damping = 8; s.shrink_min = s.shrink_max = folga
    if not unica: s.use_pressure = True; s.uniform_pressure_force = press
    c.collision_settings.use_collision = True; c.collision_settings.distance_min = .003; c.collision_settings.use_self_collision = False; c.point_cache.frame_start = 1; c.point_cache.frame_end = quadros
    sc = bpy.context.scene; sc.frame_start = 1; sc.frame_end = quadros
    for q in range(1, quadros + 1): sc.frame_set(q)
    dg = bpy.context.evaluated_depsgraph_get(); ev = o.evaluated_get(dg); nm = D.meshes.new_from_object(ev); o.modifiers.clear(); o.data = nm; D.objects.remove(mesa); sc.frame_set(1)
    for v in nm.vertices: v.co *= 10
    P3 = np.array([v.co for v in nm.vertices]); sel = np.array([i for i in range(len(A))]); Q = np.array([UVf[i] for i in sel]); L = LinearNDInterpolator(Q, P3[sel]); N = NearestNDInterpolator(Q, P3[sel])
    def sup(x, y): r = L(x, y); r = r if not np.isnan(r).any() else N(x, y); return np.array(r).reshape(3)
    if not unica:   # a camada de baixo nao pode atravessar a de cima: remove o miolo escondido e rebaixa o resto
        nf = len(A); XY = LinearNDInterpolator(P3[:nf, :2], P3[:nf, 2]); VZ = NearestNDInterpolator(P3[:nf, :2], P3[:nf, 2]); compart = {j for j in mapa.values() if j < nf}
        for i in range(nf, len(nm.vertices)):
            v = nm.vertices[i].co; z = float(XY(v.x, v.y)); z = float(VZ(v.x, v.y)) if math.isnan(z) else z; nm.vertices[i].co.z = min(v.z, z - .035)
        miolo = prep(pf.buffer(-2.6)); gola_ = prep(SP([(-13, -4), (13, -4), (13, 13), (-13, 13)])) if p.extra.get('gola') or p.malha != 'ripstop' else None; bm = bmesh.new(); bm.from_mesh(nm); fora = []
        for f in bm.faces:
            if f.material_index != 1: continue
            c = np.mean([UVf[v.index] for v in f.verts], axis=0); c = SPt(*c)
            if miolo.contains(c) and not (gola_ and gola_.contains(c)): fora.append(f)
        bmesh.ops.delete(bm, geom=fora, context='FACES'); bm.to_mesh(nm); bm.free(); print('miolo removido:', len(fora))
    o.modifiers.new('sub', 'SUBSURF').render_levels = 1; o.modifiers['sub'].levels = 0; sol = o.modifiers.new('s', 'SOLIDIFY'); sol.thickness = .018 if p.malha not in ('softshell', 'lona') else .03; sol.offset = 1
    pai = add(D.objects.new('p_' + p.nome, None)); o.parent = pai; acessorios(p, frente, sup, pai, mf); pai.location = loc; pai.rotation_euler[2] = rz; return pai
def folha(nome, pts2d, altura, m, pai, passo=.55, esp_m=.03, uvbox=None):
    """Peca fina (gola, aba) apoiada sobre a superficie simulada."""
    pol = SP(pts2d).buffer(0); P, T, n = triang(pol, passo, 3); V = [altura(x, y) for x, y in P]; o = malha(nome, V, [tuple(int(i) for i in t) for t in T], m, True); bm = bmesh.new(); bm.from_mesh(o.data)
    if sum(f.normal.z for f in bm.faces) < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
    bm.to_mesh(o.data); bm.free(); o.modifiers.new('ss', 'SUBSURF').render_levels = 1; s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = esp_m; s.offset = 1; o.parent = pai; return o
def acessorios(p, face, sup, pai, mf):
    g = p.extra.get('gola'); liso = ruido(mat('gola', '#0A0B0D', .85, sheen=.12), 60, .25, .004); O = mat('ouro', '#C6A66A', .28, 1); bt = mat('bt', '#1C1E22', .75)
    def alt(fim, alt0, fun):
        def f(x, y): s = sup(x, y); return (s[0], s[1], s[2] + fun(x, y))
        return f
    if g in ('polo', 'alta'):
        U_ = U
        if face == 'frente':
            zc = 8 if g == 'polo' else 7
            tr = [(-9.4, -.4)] + U.curva((-9.4, -.4), (-7.6, -3.4), (0, -4.6), (7.6, -3.4), (9.4, -.4))[1:] + U.curva((9.4, -.4), (5.6, 1.6), (0, 2.6), (-5.6, 1.6), (-9.4, -.4))[1:-1]
            folha('pe_tras', tr, lambda x, y: (*sup(x, max(y, 2.6) if abs(x) < 7 else y)[:2] * np.array([1, 0]) + np.array([0, -y / 10]), max(sup(x, 3)[2] * .35, .1) + .55 - .10 * (x / 9.4) ** 2 - max(0, y + 1) * .10), liso, pai)
            for s in (-1, 1):
                if g == 'polo': fo = [(.35, zc + .3)] + [(5.9, zc + 5.6)] + U.bez((5.9, zc + 5.6), (8.6, zc + 1), (11.6, 4.4), (12.2, 1.2)) + U.bez((12.2, 1.2), (11.6, -1.6), (10.4, -2.4), (8.8, -2.2)) + U.bez((8.8, -2.2), (8.2, 2.6), (4.6, zc - 1.2), (.35, zc + .3))[:-1]
                else: fo = [(.55, zc + 1.6), (3.0, zc + 2.6)] + U.bez((3.0, zc + 2.6), (7.6, zc + .6), (10.8, 3.6), (11.0, .6)) + U.bez((11, .6), (10.6, -2.2), (9.8, -3.0), (8.6, -2.8)) + U.bez((8.6, -2.8), (7.8, 2.0), (3.8, zc - 3.0), (.55, zc - 2.4))[:-1]
                fo = [(s * x, y) for x, y in fo]; ax = SP([(s * x, y) for x, y in ([(0, zc)] + U.bez((0, zc), (4.5, zc), (8.2, zc * .45), (8.6, 0)) + [(8.8, -2.4)])] + [(s * 4, -3)]).exterior
                def h(x, y, ax=ax): d = ax.distance(SPt(x, y)); q = sup(x, max(y, .2)); return (x / 10 * .985 + (q[0] - x / 10) * .5, -y / 10 + (q[1] + max(y, .2) / 10) * .5, q[2] + .035 + .26 * math.exp(-(d / 1.9) ** 2) * (1 if g == 'polo' else 1.5))
                c = folha('gola', fo, h, liso, pai)
            if g == 'polo':  # vivo dourado discreto na ponta
                pass
        else:
            fo = [(-12, 2.4)] + U.bez((-12, 2.4), (-11.4, -2.4), (-9.6, -3.4), (-7.6, -3.7)) + U.bez((-7.6, -3.7), (-3, -4.3), (3, -4.3), (7.6, -3.7)) + U.bez((7.6, -3.7), (9.6, -3.4), (11.4, -2.4), (12, 2.4)) + U.bez((12, 2.4), (6, 5.4), (-6, 5.4), (-12, 2.4))[:-1]
            def h(x, y): q = sup(x, max(y, 2.4)); return (x / 10, -y / 10, q[2] + .05 + .30 * math.exp(-((y + 3.6) / 3.2) ** 2))
            folha('gola', fo, h, liso, pai)
    elif g == 'careca':
        dec = U.DEC_F(9.6) if face == 'frente' else U.DEC_T; e = [(x, y) for x, y in dec]; full = [(-x, y) for x, y in e][::-1] + e[1:]; L_ = LineString(full).buffer(.95, single_sided=False, cap_style=2)
        folha('ribana', list(L_.exterior.coords)[:-1], lambda x, y: (x / 10, -y / 10, sup(x, y)[2] + .03), liso, pai, .5)
        if face == 'frente': 
            t = [(-9.2, .2)] + U.curva((-9.2, .2), (-7, -1.4), (0, -.6 + 0), (7, -1.4), (9.2, .2))[1:] + U.curva((9.2, .2), (4.6, 2.2), (0, 2.8), (-4.6, 2.2), (-9.2, .2))[1:-1]; folha('ribt', t, lambda x, y: (x / 10, -y / 10, .28), liso, pai, .6)
    if face == 'frente':
        for x, y in p.extra.get('botoes', []):
            q = sup(x, y); r = .055 if p.nome != 'avental_tecnico' else .085; b = torno('bt', arred([(0, 0), (r, 0), (r, .022), (r * .78, .026), (r * .7, .016), (0, .016)], [0, .004, .006, .004, .004, 0]), bt if p.nome not in ('avental_tecnico', 'calca_profissional') else O, 40); b.location = (q[0], q[1], q[2] + (.03 if p.malha != 'lona' else .035)); b.parent = pai
        if p.extra.get('puxador'):
            q = sup(0, 12); placa = caixa('px', q[0], q[1] - .10, q[2] + .07, .055, .26, .025, O, .008); placa.parent = pai; r = caixa('px2', q[0], q[1] + .05, q[2] + .06, .09, .10, .05, mat('mz', '#8F949B', .3, 1), .01); r.parent = pai
    if p.extra.get('tiras'):
        tm = ruido(mat('tira', '#15161A', .8), 200, .4, .004); 
        def tira(pts, w=.17):
            ls = LineString(U.curva(*pts, n=14)); n = 90; V, F_ = [], []
            for i in range(n + 1):
                a = ls.interpolate(i / n, True); b = ls.interpolate(min(1, i / n + .004), True); a0 = ls.interpolate(max(0, i / n - .004), True); dx, dy = b.x - a0.x, b.y - a0.y; l = math.hypot(dx, dy); nx, ny = -dy / l * w / 2, dx / l * w / 2; z = .03 + .03 * math.sin(i * .21) ** 2; V += [(a.x + nx, a.y + ny, z), (a.x - nx, a.y - ny, z + .01)]
            for i in range(n): F_.append((2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2))
            o = malha('tira', V, F_, tm, True); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = .02; o.parent = pai
        if face == 'frente': tira([(-1.3, -.1), (-1.45, .7), (-.9, 1.55), (0, 1.75), (.9, 1.55), (1.45, .7), (1.3, -.1)])
        else: tira([(-1.3, -.1), (-1.0, .8), (.1, 1.4), (1.2, 1.5), (1.5, .8), (1.3, -.1)])
        tira([(3.3, -3.15), (3.9, -3.5), (4.0, -4.8), (3.75, -6.2), (4.05, -7.4)]); tira([(-3.3, -3.15), (-3.95, -3.6), (-3.8, -5.0), (-4.1, -6.3), (-3.75, -7.2)])
def mesa_luz(k=1.25):
    m = ruido(mat('mesa', '#2A2C31', .7), .9, .25, .05, 12, rough=(.55, .82)); ruido(m, 60, .06, .006); plano('mesa', 120, 120, m)
    area((-13, 6, 8), (0, -3.5, 0), 3, 12, 2700 * k); area((13, 2, 6), (0, -3.5, 0), 2, 11, 1000 * k, (1, .94, .85)); area((0, 9, 12), (0, -3.5, 0), 12, 3, 1300 * k); area((0, -14, 14), (0, -3.5, 0), 12, 4, 900 * k)
def dupla(chave, larg=16.5, cy=-3.7, sep=4.3, w=2000, h=1300, **k):
    def f():
        limpar(); mesa_luz(1.45); p = U.PECAS[chave](); vestir(p, 'frente', (-sep, 0, 0), math.radians(1.2), seed=1, **k); vestir(p, 'costas', (sep, 0, 0), math.radians(-1.4), seed=5, **k)
        d = larg * 70 / 36; camera((0, cy - d * .16, d * .987), (0, cy, 0), 70, up=(0, 1, 0)); render(f'{OUT}/mockup_{p.nome}.jpg', w, h)
    return f
CENAS = dict(polo=dupla('polo', 17.6), camiseta=dupla('camiseta', 17.6), camisa=dupla('camisa', 19.4, sep=4.85), jaqueta=dupla('jaqueta', 20.4, sep=5.1, press=1.5), calca=dupla('calca', 20.6, -5.2, 3.9), avental=dupla('avental', 18.8, -3.6, 4.5))
if __name__ == '__main__': executar(CENAS)

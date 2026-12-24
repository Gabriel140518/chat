"""Estudio virtual MECATEC (Blender/Cycles): materiais, luz e conversao da marca vetorial em geometria."""
import sys, os, math, time
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent)); sys.path.insert(0, str(Path(__file__).resolve().parent))
import bpy, bmesh, mathutils
from mathutils import Vector, Matrix
import mtc, cairosvg
TMP = Path(os.environ.get('MTC_TMP', '/tmp/claude-0/s/418496236375/scratchpad/render')); TMP.mkdir(parents=True, exist_ok=True)
RAIZ = mtc.RAIZ
def hexlin(h, a=1):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]; return tuple((v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4) for v in c) + (a,)
D = bpy.data
def limpar():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; c = sc.cycles; c.device = 'CPU'; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'
    c.use_adaptive_sampling = True; c.adaptive_threshold = .035; c.max_bounces = 8; c.transmission_bounces = 8; c.glossy_bounces = 6; c.diffuse_bounces = 3; c.caustics_reflective = False; c.caustics_refractive = False; c.sample_clamp_indirect = 6
    sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.render.film_transparent = False
    w = D.worlds.new('W'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.012, .013, .015, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 1
    return sc
def add(o, col=None): bpy.context.scene.collection.objects.link(o); return o
def malha(nome, v, f, mat=None, suave=False):
    m = D.meshes.new(nome); m.from_pydata([tuple(p) for p in v], [], f); m.update(); o = add(D.objects.new(nome, m))
    if mat: m.materials.append(mat)
    if suave: m.polygons.foreach_set('use_smooth', [True] * len(m.polygons))
    return o
def caixa(nome, cx, cy, cz, sx, sy, sz, mat=None, chanfro=0, seg=3):
    v = [(cx + a * sx / 2, cy + b * sy / 2, cz + c * sz / 2) for a in (-1, 1) for b in (-1, 1) for c in (-1, 1)]
    o = malha(nome, v, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], mat)
    if chanfro: chanfrar(o, chanfro, seg)
    return o
def chanfrar(o, w, seg=3):
    b = o.modifiers.new('b', 'BEVEL'); b.width = w; b.segments = seg; b.limit_method = 'ANGLE'; b.angle_limit = math.radians(35); b.harden_normals = False
    o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons)); n = o.modifiers.new('n', 'WEIGHTED_NORMAL'); n.keep_sharp = True
def torno(nome, perfil, mat=None, seg=128, suave=True, ang=None):
    """Solido de revolucao em torno de z. perfil = [(r,z)...]"""
    v, f = [], []
    for i in range(seg):
        a = 2 * math.pi * i / seg; v += [(r * math.cos(a), r * math.sin(a), z) for r, z in perfil]
    n = len(perfil)
    for i in range(seg):
        for j in range(n - 1): a, b = i * n + j, ((i + 1) % seg) * n + j; f.append((a, b, b + 1, a + 1))
    o = malha(nome, v, f, mat, suave); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free(); return o
def arred(pts, r, n=6):
    """Arredonda os cantos de uma polilinha 2D (perfil)."""
    out = []
    for i, p in enumerate(pts):
        rr = r[i] if isinstance(r, (list, tuple)) else r
        if i in (0, len(pts) - 1) or rr <= 0: out.append(p); continue
        a, b = Vector(pts[i - 1]), Vector(pts[i + 1]); q = Vector(p); da, db = (a - q), (b - q); rr = min(rr, da.length * .49, db.length * .49)
        p0, p1 = q + da.normalized() * rr, q + db.normalized() * rr
        for k in range(n + 1): t = k / n; w = (1 - t) ** 2 * p0 + 2 * t * (1 - t) * q + t * t * p1; out.append((w.x, w.y))
    return out
# ---------- materiais
def mat(nome, cor='#17191D', rough=.5, metal=0, **k):
    m = D.materials.new(nome); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = hexlin(cor) if isinstance(cor, str) else cor; b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    for n, v in k.items():
        if n == 'emis': b.inputs['Emission Color'].default_value = hexlin(v[0]); b.inputs['Emission Strength'].default_value = v[1]
        else: b.inputs[{'coat': 'Coat Weight', 'coatr': 'Coat Roughness', 'trans': 'Transmission Weight', 'ior': 'IOR', 'aniso': 'Anisotropic', 'sheen': 'Sheen Weight', 'spec': 'Specular IOR Level', 'alpha': 'Alpha', 'sss': 'Subsurface Weight'}[n]].default_value = v
    return m
def no(m, tipo, **k):
    n = m.node_tree.nodes.new(tipo)
    for a, v in k.items():
        if a.startswith('i_'): n.inputs[a[2:].replace('_', ' ')].default_value = v
        else: setattr(n, a, v)
    return n
def lig(m, a, b): m.node_tree.links.new(a, b)
def bsdf(m): return m.node_tree.nodes['Principled BSDF']
def ruido(m, escala=50, forca=.1, dist=.01, detalhe=6, coord='Object', estica=None, rough=None):
    """Micro relevo e variacao de rugosidade."""
    tc = no(m, 'ShaderNodeTexCoord'); mp = no(m, 'ShaderNodeMapping'); 
    if estica: mp.inputs['Scale'].default_value = estica
    n = no(m, 'ShaderNodeTexNoise'); n.inputs['Scale'].default_value = escala; n.inputs['Detail'].default_value = detalhe
    lig(m, tc.outputs[coord], mp.inputs[0]); lig(m, mp.outputs[0], n.inputs['Vector'])
    if forca:
        b = no(m, 'ShaderNodeBump'); b.inputs['Strength'].default_value = forca; b.inputs['Distance'].default_value = dist; lig(m, n.outputs['Fac'] if 'Fac' in n.outputs else n.outputs[0], b.inputs['Height'])
        a = bsdf(m).inputs['Normal']
        if a.is_linked: lig(m, a.links[0].from_socket, b.inputs['Normal'])
        lig(m, b.outputs[0], a)
    if rough:
        r = no(m, 'ShaderNodeMapRange'); r.inputs['To Min'].default_value = rough[0]; r.inputs['To Max'].default_value = rough[1]; lig(m, n.outputs[0], r.inputs['Value']); lig(m, r.outputs[0], bsdf(m).inputs['Roughness'])
    return m
def escovado(nome='esc', cor='#C7CBD0', rough=.28, eixo=(1, 60, 60), forca=.05): 
    m = mat(nome, cor, rough, 1); return ruido(m, 12, forca, .004, 8, estica=eixo, rough=(rough - .07, rough + .1))
def tex(m, img, socket='Base Color', uv='UV', cor=True, ext='CLIP'):
    n = no(m, 'ShaderNodeTexImage', extension=ext, interpolation='Cubic'); im = D.images.load(str(img), check_existing=True); n.image = im
    if not cor: im.colorspace_settings.name = 'Non-Color'
    if socket: lig(m, n.outputs[0], bsdf(m).inputs[socket])
    return n
def M(): 
    return dict(preto=mat('preto', '#0B0C0E', .42), fosco=ruido(mat('fosco', '#0C0D0F', .55), 900, .06, .002), prata=mat('prata', '#D4D7DB', .2, 1), esc=escovado(), ouro=mat('ouro', '#C6A66A', .24, 1), ouroesc=escovado('ouroesc', '#C6A66A', .26), grafite=mat('grafite', '#1B1D21', .4), branco=mat('branco', '#F2F2EF', .5))
# ---------- marca em geometria
def forma3d(f, nome, material, prof=.1, bevel=0, escala=1, res=16):
    cu = D.curves.new(nome, 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'; cu.extrude = max(prof / 2 - bevel, .0002); cu.bevel_depth = bevel; cu.bevel_resolution = 3; cu.resolution_u = res; cu.offset = -bevel
    for c in f.cont:
        pts = [c[0]] + [g[-1] for g in c[1:]]; seg = list(c[1:]); 
        if math.dist(pts[0], pts[-1]) < 1e-4: pts = pts[:-1]
        elif True: seg.append(('L', c[0]))
        n = len(pts); s = cu.splines.new('BEZIER'); s.bezier_points.add(n - 1); s.use_cyclic_u = True; t = lambda p: Vector((p[0] * escala, -p[1] * escala, 0))
        for i, bp in enumerate(s.bezier_points): bp.co = t(pts[i]); bp.handle_left_type = bp.handle_right_type = 'FREE'
        for i in range(n):
            g = seg[i]; a, b = s.bezier_points[i], s.bezier_points[(i + 1) % n]
            if g[0] == 'L': a.handle_right = a.co.lerp(b.co, 1 / 3); b.handle_left = a.co.lerp(b.co, 2 / 3)
            else: a.handle_right = t(g[1]); b.handle_left = t(g[2])
    cu.materials.append(material); o = add(D.objects.new(nome, cu)); return o
def marca3d(comp, larg, mats, prof=.02, bevel=.002, papeis=None, so=None):
    """Cria a composicao vetorial como solido extrudado. mats: funcao papel->material. Devolve um vazio pai (centro da composicao, plano XY, frente +Z)."""
    p = mtc.composicao(comp); b = mtc.limites(p); k = larg / (b[2] - b[0]); pai = add(D.objects.new(comp, None))
    for n, f in p:
        if so and not so(n): continue
        o = forma3d(f.mover(-(b[0] + b[2]) / 2, -(b[1] + b[3]) / 2), n, mats(n), prof, bevel, k); o.parent = pai; o.location.z = prof / 2
    pai['alt'] = (b[3] - b[1]) * k; return pai
def mprata(P, O): return lambda n: O if n in mtc._OURO else P
def png(nome, comp=None, esq='prata', px=2048, svg=None):
    f = TMP / f'{nome}_{os.getpid()}.png'
    cairosvg.svg2png((svg or mtc.svg(comp, esq)).encode(), write_to=str(f), output_width=px); return f
def plano(nome, w, h, material, loc=(0, 0, 0), rot=(0, 0, 0)):
    o = malha(nome, [(-w / 2, -h / 2, 0), (w / 2, -h / 2, 0), (w / 2, h / 2, 0), (-w / 2, h / 2, 0)], [(0, 1, 2, 3)], material); uv = o.data.uv_layers.new()
    for i, c in enumerate([(0, 0), (1, 0), (1, 1), (0, 1)]): uv.data[i].uv = c
    o.location = loc; o.rotation_euler = rot; return o
def decal(img, nome='decal', cor=None, rough=.35, metal=0, **k):
    """Material com transparencia a partir do PNG da marca (serigrafia, adesivo, gravacao)."""
    m = mat(nome, '#FFFFFF', rough, metal, **k); t = tex(m, img, None if cor else 'Base Color'); lig(m, t.outputs[1], bsdf(m).inputs['Alpha'])
    if cor: bsdf(m).inputs['Base Color'].default_value = hexlin(cor)
    return m
# ---------- luz e camera
def area(loc, alvo, w, h, watts, cor=(1, 1, 1), espalha=math.pi, nome='A', vis=True):
    l = D.lights.new(nome, 'AREA'); l.shape = 'RECTANGLE'; l.size = w; l.size_y = h; l.energy = watts; l.color = cor; l.spread = espalha; o = add(D.objects.new(nome, l)); o.location = loc
    o.rotation_euler = (Vector(alvo) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); o.visible_camera = False; o.visible_glossy = vis; return o
def spot(loc, alvo, watts, ang=40, mist=.6, r=.05, cor=(1, 1, 1)):
    l = D.lights.new('S', 'SPOT'); l.energy = watts; l.spot_size = math.radians(ang); l.spot_blend = mist; l.shadow_soft_size = r; l.color = cor; o = add(D.objects.new('S', l)); o.location = loc; o.rotation_euler = (Vector(alvo) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); return o
def ponto(loc, watts, r=.05, cor=(1, 1, 1)):
    l = D.lights.new('P', 'POINT'); l.energy = watts; l.shadow_soft_size = r; l.color = cor; o = add(D.objects.new('P', l)); o.location = loc; return o
def camera(loc, alvo, mm=70, f=None, foco=None, rolo=0, shift=(0, 0), up=(0, 0, 1)):
    c = D.cameras.new('C'); c.lens = mm; c.shift_x, c.shift_y = shift; o = add(D.objects.new('C', c)); o.location = loc; z = (Vector(loc) - Vector(alvo)).normalized(); x = Vector(up).cross(z).normalized(); y = z.cross(x); o.rotation_euler = Matrix((x, y, z)).transposed().to_euler(); o.rotation_euler.rotate_axis('Z', rolo)
    if f: c.dof.use_dof = True; c.dof.aperture_fstop = f; c.dof.focus_distance = (Vector(foco or alvo) - Vector(loc)).length
    bpy.context.scene.camera = o; return o
def mundo_hdr(nome, forca=.4, rot=0):
    p = Path('/tmp/claude-0/s/418496236375/scratchpad/hdr') / f'{nome}.exr'
    w = bpy.context.scene.world.node_tree; e = w.nodes.new('ShaderNodeTexEnvironment'); e.image = D.images.load(str(p)); mp = w.nodes.new('ShaderNodeMapping'); tc = w.nodes.new('ShaderNodeTexCoord'); mp.inputs['Rotation'].default_value[2] = rot
    w.links.new(tc.outputs['Generated'], mp.inputs[0]); w.links.new(mp.outputs[0], e.inputs[0]); w.links.new(e.outputs[0], w.nodes['Background'].inputs[0]); w.nodes['Background'].inputs[1].default_value = forca
def render(dest, w=1920, h=1280, amostras=72, exp=0, pct=None):
    sc = bpy.context.scene; r = sc.render; r.resolution_x, r.resolution_y = w, h; r.resolution_percentage = pct or int(os.environ.get('MTC_PCT', 100)); sc.cycles.samples = int(os.environ.get('MTC_SPP', amostras)); sc.view_settings.exposure = exp
    dest = Path(dest); dest = dest if dest.is_absolute() else RAIZ / dest; 
    if os.environ.get('MTC_OUT'): dest = Path(os.environ['MTC_OUT']) / dest.name
    dest.parent.mkdir(parents=True, exist_ok=True); r.image_settings.file_format = 'JPEG' if dest.suffix == '.jpg' else 'PNG'; r.image_settings.quality = 93; r.filepath = str(dest); t = time.time(); bpy.ops.render.render(write_still=True); print(f'>> {dest.name} {time.time() - t:.0f}s', flush=True)
def executar(cenas):
    """Uso: python arquivo.py [nome...]"""
    alvo = sys.argv[1:] or list(cenas)
    for n in alvo: cenas[n]()

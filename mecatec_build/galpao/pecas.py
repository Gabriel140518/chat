"""Closes de peças em movimento (chaves, engrenagens, freio, injeção e turbina), com luz varrendo o metal.
uso: python pecas.py <pasta> <largura> <altura> <amostras> <quadro inicial> <passo> [plano ...]     quadros prontos são pulados"""
import sys, os; from pathlib import Path; A_ = sys.argv[1:]; sys.argv = sys.argv[:1]
sys.path[:0] = [str(Path(__file__).resolve().parents[1] / '3d'), str(Path(__file__).resolve().parent)]
from cena import *; import g_fotos as F
F.render = lambda *a, **k: None
sua = lambda x: x * x * (3 - 2 * x); lim = lambda x, a, b: min(max((x - a) / (b - a), 0.), 1.); mis = lambda a, b, u: tuple(p + (q - p) * u for p, q in zip(a, b)); QUENTE, FRIO = (1, .86, .70), (.90, .95, 1)
nomes = lambda *n: [o for o in D.objects if o.name.split('.')[0] in n]
def eixo(objs, pai):
    """Junta os objetos num eixo que gira dentro do grupo."""
    e = add(D.objects.new('eixo', None)); e.parent = pai
    for o in objs: o.parent = e
    return e
def chaves(): F.ferramentas(); return lambda u: None
def engrenagens():
    F.componentes(); g = {o.name: o for o in D.objects if o.type == 'EMPTY'}; a, b = g['e'], g['e2']; a0, b0 = a.rotation_euler[2], b.rotation_euler[2]
    def f(u): q = math.radians(360 / 34 * 2.0) * (.35 * u + .65 * u * u); a.rotation_euler[2] = a0 + q; b.rotation_euler[2] = b0 - 2 * q
    return f
def freio():
    F.freio(); e = eixo(nomes('d1', 'd1b', 'd2', 'al', 'chap', 'cubo', 'pr'), next(o for o in D.objects if o.name == 'freio'))
    def f(u): e.rotation_euler[2] = -math.radians(80) * (1 - (1 - lim(u, 0, .86)) ** 2.2)
    return f
def injecao(): F.injecao(); return lambda u: None
def turbo():
    F.turbo(); gira = nomes('cubo', 'pa', 'porca', 'eixo'); base = [o.rotation_euler[2] for o in gira]
    def f(u):
        for o, b in zip(gira, base): o.rotation_euler[2] = b - math.radians(500) * (.25 * u + .75 * u * u)
    return f
PL = dict(  # quadros, lente, abertura, fração da luz da cena, câmera(u), alvo(u), luzes(u), borrão de movimento
    chaves=(chaves, 16, 85, .20, .20, lambda u: mis((-20.5, -14.5, 6.2), (-19.4, -15.6, 6.6), sua(u)), lambda u: mis((-10.4, 1.2, .6), (-10.2, .4, .6), sua(u)), lambda u: [((-22 + 34 * u, 15, 10), (-10 + 3 * u, 0, .5), 3, 22, 15500, (1, 1, 1)), ((14, 2, 8), (-10, 0, .5), 3, 18, 6500, QUENTE)], 0),
    soquetes=(chaves, 16, 85, .22, .20, lambda u: mis((7.2, -13.5, 7.2), (8.8, -13.8, 6.8), sua(u)), lambda u: mis((16.7, 1.4, 1.3), (16.9, 1.8, 1.3), sua(u)), lambda u: [((2 + 26 * u, 14, 10), (15 + 3 * u, 1, 1), 3, 20, 13000, (1, 1, 1)), ((30, -4, 9), (16, 1, 1), 3, 16, 7500, QUENTE)], 0),
    engrenagens=(engrenagens, 16, 85, .85, .30, lambda u: mis((.10, -2.75, 1.30), (.55, -2.85, 1.12), sua(u)), lambda u: mis((1.46, .06, .20), (1.56, .04, .20), sua(u)), lambda u: [((-2.6 + 6.0 * u, 2.4, 2.6), (.9 + 1.2 * u, .1, .2), .5, 3.6, 120, (1, 1, 1)), ((3.8, -1.0, 1.5), (1.5, 0, .2), .3, 2.6, 26, QUENTE)], .5),
    freio=(freio, 16, 70, 1.0, .30, lambda u: mis((-2.55, -3.45, 3.25), (-2.20, -3.75, 3.35), sua(u)), lambda u: mis((.02, .14, 2.92), (.10, .12, 2.94), sua(u)), lambda u: [((-4.6 + 6.8 * u, -3.0, 4.6), (-.4 + 1.0 * u, 0, 2.9), .45, 3.4, 150, (1, 1, 1)), ((3.6, -2.2, 4.2), (.3, 0, 2.9), .5, 4, 90, QUENTE)], .5),
    injecao=(injecao, 30, 85, .9, .30, lambda u: mis((-4.6, -3.55, 2.15), (-3.7, -3.85, 2.02), sua(u)), lambda u: mis((-1.15, .05, 1.52), (-.55, .05, 1.50), sua(u)), lambda u: [((-4.6 + 7.6 * u, -1.6, 3.6), (-2.2 + 3.6 * u, 0, 1.4), .45, 3.4, 105, (1, 1, 1)), ((4.4, 1.8, 2.8), (-.4, 0, 1.4), .5, 4, 110, QUENTE)], 0),
    turbo=(turbo, 30, 85, 1.0, .34, lambda u: mis((.10, -4.30, 2.35), (.42, -3.95, 2.30), sua(u)), lambda u: mis((.25, -.70, 1.27), (.29, -.70, 1.30), sua(u)), lambda u: [((-3.2 + 5.6 * u, -3.0, 3.4), (.3, -.7, 1.3), .4, 2.8, 62, (1, 1, 1)), ((3.6, -.4, 2.4), (.3, -.6, 1.2), .4, 3.2, 70, QUENTE)], .5))
def em_pe(nome, mm, cam=None, alvo=None): q = list(PL[nome]); q[2] = mm; q[5] = cam or q[5]; q[6] = alvo or q[6]; return tuple(q)
# enquadramento em pé: a lente vale para o lado maior, por isso cada plano tem lente (e, quando preciso, câmera) própria
PV = dict(chaves=em_pe('chaves', 85), soquetes=em_pe('soquetes', 85), engrenagens=em_pe('engrenagens', 85), freio=em_pe('freio', 62, None, lambda u: mis((.40, .14, 2.84), (.48, .12, 2.86), sua(u))), injecao=em_pe('injecao', 85), turbo=em_pe('turbo', 85))
def prepara_plano(nome):
    cena, n, mm, fs, fr, cam, alvo, luz, bor = PL[nome]; mexe = cena(); [D.objects.remove(o) for o in list(D.objects) if o.type == 'CAMERA']; [setattr(o.data, 'energy', o.data.energy * fr) for o in D.objects if o.type == 'LIGHT']; ls = [area(*q) for q in luz(0)]; co = camera(cam(0), alvo(0), mm, fs); sc = bpy.context.scene; sc.render.use_motion_blur = bool(bor); sc.render.motion_blur_shutter = bor or .5; sc.view_settings.exposure = 0
    def passo(u):
        for o, q in zip(ls, luz(u)): o.location = q[0]; o.rotation_euler = (Vector(q[1]) - Vector(q[0])).to_track_quat('-Z', 'Y').to_euler(); o.data.energy = q[4]
        loc, al = Vector(cam(u)), Vector(alvo(u)); z = (loc - al).normalized(); x = Vector((0, 0, 1)).cross(z).normalized(); co.location = loc; co.rotation_euler = Matrix((x, z.cross(x), z)).transposed().to_euler(); co.data.dof.focus_distance = (al - loc).length; mexe(u); bpy.context.view_layer.update()
    if bor:   # o borrão precisa de quadros-chave: um trecho curto em volta do instante
        def passo_b(u, passo=passo):
            for k, d in ((0, -1), (1, 0), (2, 1)):
                passo(min(max(u + d / (n - 1), 0), 1)); [o.keyframe_insert('rotation_euler', frame=k) for o in D.objects if o.type == 'EMPTY' or o.name.split('.')[0] in ('cubo', 'pa', 'porca', 'eixo')]
            sc.frame_set(1); passo(u)
        return n, passo_b
    return n, passo
if __name__ == '__main__':
    import detalhe_util as U
    pasta = Path(A_[0]); w, h, spp = (int(x) for x in A_[1:4]); ini, salto = int(A_[4]), int(A_[5]); PL.update(PV if h > w else {})
    for nome in A_[6:] or PL:
        n = PL[nome][1]; falta = [i for i in range(ini, 29 if n > 20 else 15, salto) if not (pasta / nome / f'{i:04d}.exr').exists()]
        if not falta: continue
        _, passo = prepara_plano(nome); (pasta / nome).mkdir(parents=True, exist_ok=True); U.leve(bpy.context.scene, spp); bpy.context.scene.cycles.use_light_tree = False
        for i in falta: passo(i / (n - 1)); U.grava(bpy.context.scene, pasta / nome / f'{i:04d}.exr', w, h)

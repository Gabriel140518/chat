"""Natal: arvore em prata escovada fatiada pelas laminas douradas do simbolo (inclinacao 1:4), com o triangulo do A no topo.
Mesmo piso, metal e luzes da abertura do video; cada luz em um passe. Uso: python 3d/l_natal.py <larg> <alt> <amostras> <pasta> [passe ...]"""
from cena import *
from a_marca import *
NIV = [(.75, 1.50, .95, 1.62), (1.74, 2.36, .68, 1.25), (2.58, 3.10, .42, .92), (3.30, 4.00, .0, .58)]     # base e topo no eixo, meia largura em cima e embaixo
LAM = [(.60, .34, 1.42), (1.62, .10, 1.10), (2.47, .10, .82), (3.20, .10, .54)]                          # altura no eixo, inicio e fim
def bloco3d(nome, pts, m, e=.34, bev=.02):
    n = len(pts); a = sum(pts[i][0] * pts[(i + 1) % n][1] - pts[(i + 1) % n][0] * pts[i][1] for i in range(n)); pts = pts if a > 0 else pts[::-1]
    v = [(x, -e / 2, z) for x, z in pts] + [(x, e / 2, z) for x, z in pts]; f = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)]
    o = malha(nome, v, f, m); b = o.modifiers.new('b', 'BEVEL'); b.width = bev; b.segments = 3; b.limit_method = 'ANGLE'; b.harden_normals = False; return o
def montar():
    limpar(); sc = bpy.context.scene; sc.world.node_tree.nodes['Background'].inputs[1].default_value = 0; m = M()
    piso = mat('piso', '#07080A', .22); ruido(piso, 1.1, .10, .05, 6, rough=(.10, .42)); ruido(piso, 46, .10, .006); plano('piso', 60, 40, piso)
    fundo = ruido(mat('fundo', '#0B0C0E', .6), .8, .2, .05, 5, rough=(.45, .8)); plano('fundo', 60, 16, fundo, (0, 7.5, 8), (math.pi / 2, 0, 0)); em = {}
    for s in (-1, 1):
        for b, a, t, w in NIV: g = .008; p = [(g, b), (w, b - w / 4), (max(t, g), a - max(t, g) / 4)] + ([(g, a)] if t else []); bloco3d('nivel', [(s * x, z) for x, z in p], m['esc'])
        bloco3d('tronco', [(s * .008, 0.004), (s * .20, 0.004), (s * .16, .50), (s * .008, .54)], m['esc'], .3)
        for i, (z, x0, x1) in enumerate(LAM, 1): em.setdefault(f'lam{i}', mat(f'lam{i}', '#C6A66A', .3, .2, emis=('#FFC670', 0))); bloco3d('lamina', [(s * x0, z - x0 / 4 - .036), (s * x1, z - x1 / 4 - .036), (s * (x1 - .012), z - x1 / 4 + .036), (s * (x0 - .012), z - x0 / 4 + .036)], em[f'lam{i}'], .30, .008)
    em['topo'] = mat('topo', '#C6A66A', .3, .2, emis=('#FFC670', 0)); bloco3d('topo', [(-.25, 4.12), (.25, 4.12), (0, 4.60)], em['topo'], .22, .012); L = {}
    def luz(nome, *a): o = area(*a); L.setdefault(nome, []).append((o, o.data.energy))
    luz('contra', (0, 4.6, 7.0), (0, .2, 2.2), 6, .5, 620); luz('contra', (-4.8, 2.2, 3.0), (0, 0, 2.2), .35, 5.5, 230); luz('contra', (4.8, 2.2, 3.0), (0, 0, 2.2), .35, 5.5, 230); luz('fundo', (0, 5.2, .5), (0, 7.4, 3.4), 9, .3, 150)
    for i, x in enumerate((-6, -3, 0, 3, 6)): luz(f'tira{i}', (x, -7.2, 3.2), (x * .6, 0, 2.6), 2.2, 7, 460)
    camera((0, -14, 1.2), (0, 0, 1.2), 50, 0, None); return L, em
if __name__ == '__main__':
    w, h, spp, pasta = int(sys.argv[1]), int(sys.argv[2]), int(sys.argv[3]), Path(sys.argv[4]); pasta.mkdir(parents=True, exist_ok=True); L, em = montar(); sc = bpy.context.scene; r = sc.render; r.resolution_x, r.resolution_y, r.resolution_percentage = w, h, 100; sc.cycles.samples = spp; sc.cycles.adaptive_threshold = .02; r.use_persistent_data = True; r.image_settings.file_format = 'OPEN_EXR'; r.image_settings.color_depth = '16'; r.image_settings.exr_codec = 'ZIP'
    for n in sys.argv[5:] or ['lam1', 'lam2', 'lam3', 'lam4', 'topo', 'contra'] + [f'tira{i}' for i in range(5)] + ['fundo']:
        d = pasta / f'{n}.exr'
        if d.exists(): continue
        for k, v in L.items():
            for o, e in v: o.data.energy = e if k == n else 0; o.hide_render = k != n
        for k, mm in em.items(): bsdf(mm).inputs['Emission Strength'].default_value = 26 if k == n else 0
        bpy.context.view_layer.update(); r.filepath = str(d); t = time.time(); bpy.ops.render.render(write_still=True); print('>>', n, round(time.time() - t, 1), 's', flush=True)

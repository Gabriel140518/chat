"""Abertura do video: o simbolo em pe sobre piso molhado, laminas douradas acesas como farois.
Cada luz e gravada em separado (EXR linear) e misturada quadro a quadro no video, conforme a rotacao do motor.
Uso: python 3d/i_abertura.py <largura> <altura> <amostras> <pasta> [passe ...]"""
from cena import *
from a_marca import *
N_TIRA = 11
def montar(vertical=False):
    limpar(); sc = bpy.context.scene; sc.world.node_tree.nodes['Background'].inputs[1].default_value = 0; m = M()
    piso = mat('piso', '#07080A', .22); ruido(piso, 1.1, .10, .05, 6, rough=(.10, .42)); ruido(piso, 46, .10, .006); plano('piso', 60, 40, piso)
    fundo = ruido(mat('fundo', '#0B0C0E', .6), .8, .2, .05, 5, rough=(.45, .8)); plano('fundo', 60, 16, fundo, (0, 7.5, 8), (math.pi / 2, 0, 0))
    lam = mat('lamina', '#C6A66A', .3, .2, emis=('#FFC670', 0)); p = marca3d('simbolo', 5.2, mprata(m['esc'], lam), .42, .024); h = p['alt']; p.rotation_euler = (math.pi / 2, 0, 0); p.location = (0, 0, h / 2 + .012)
    L = {}
    def luz(nome, *a): o = area(*a); L.setdefault(nome, []).append((o, o.data.energy)); return o
    luz('contra', (0, 4.6, 5.4), (0, .2, 1.2), 7, .5, 620); luz('contra', (-5.6, 2.2, 2.6), (0, 0, 1.2), .35, 4.2, 210); luz('contra', (5.6, 2.2, 2.6), (0, 0, 1.2), .35, 4.2, 210)
    luz('fundo', (0, 5.2, .5), (0, 7.4, 2.4), 9, .3, 120)
    luz('teto', (0, -1.2, 6.8), (0, .4, 0), 8, 1.0, 420)
    for i in range(N_TIRA):
        x = -8.5 + 17 * i / (N_TIRA - 1); luz(f'tira{i:02d}', (x, -6.6, 2.5), (x, 0, 2.2), 1.7, 6.5, 420)   # faixas vizinhas se encostam: a mistura entre elas vira uma luz que anda
    if vertical: camera((0, -17.5, .98), (0, 0, 1.75), 50, 0, None)
    else: camera((0, -11.5, 1.02), (0, 0, 1.22), 47, 0, None)
    return L, lam
def passe(L, lam, nome):
    for k, v in L.items():
        for o, e in v: o.data.energy = e if k == nome else 0; o.hide_render = k != nome
    bsdf(lam).inputs['Emission Strength'].default_value = 26 if nome == 'farois' else 0
def main():
    w, h, spp, pasta = int(sys.argv[1]), int(sys.argv[2]), int(sys.argv[3]), Path(sys.argv[4]); pasta.mkdir(parents=True, exist_ok=True); L, lam = montar(h > w); sc = bpy.context.scene; nomes = sys.argv[5:] or ['farois', 'contra', 'fundo', 'teto'] + [f'tira{i:02d}' for i in range(N_TIRA)]
    r = sc.render; r.resolution_x, r.resolution_y, r.resolution_percentage = w, h, 100; sc.cycles.samples = spp; sc.cycles.adaptive_threshold = .02; r.use_persistent_data = True; r.image_settings.file_format = 'OPEN_EXR'; r.image_settings.color_depth = '16'; r.image_settings.exr_codec = 'ZIP'
    for n in nomes:
        d = pasta / f'{n}.exr'
        if d.exists(): continue
        passe(L, lam, n); bpy.context.view_layer.update(); r.filepath = str(d); t = time.time(); bpy.ops.render.render(write_still=True); print('>>', n, round(time.time() - t, 1), 's', flush=True)
if __name__ == '__main__': main()

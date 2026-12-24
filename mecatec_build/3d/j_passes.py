"""Passes extras para o video: profundidade (movimento de camera a partir de uma imagem) e luzes em separado (acender por grupo).
Uso: python 3d/j_passes.py prof <pasta> arquivo:cena ...   |   python 3d/j_passes.py luz <pasta> <larg> <alt> <amostras> arquivo:cena"""
import sys, importlib, time
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import cena
from cena import *
def saida(sc, arq, multi=False):
    r = sc.render; i = r.image_settings
    if hasattr(i, 'media_type'): i.media_type = 'MULTI_LAYER_IMAGE' if multi else 'IMAGE'
    i.file_format = 'OPEN_EXR_MULTILAYER' if multi else 'OPEN_EXR'; i.color_depth = '16' if not multi else '32'; i.exr_codec = 'ZIP'; r.filepath = str(arq)
def profundidade(pasta):
    def f(dest, w=1920, h=1280, amostras=72, exp=0, pct=None):
        sc = bpy.context.scene; r = sc.render; r.resolution_x, r.resolution_y, r.resolution_percentage = w, h, 100; c = sc.cycles; c.samples = 1; c.use_denoising = False; c.use_adaptive_sampling = False; c.max_bounces = 0; c.pixel_filter_type = 'BOX'; c.filter_width = .01; sc.camera.data.dof.use_dof = False
        m = D.materials.new('dist'); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); cd = nt.nodes.new('ShaderNodeCameraData'); em = nt.nodes.new('ShaderNodeEmission'); o = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(cd.outputs['View Z Depth'], em.inputs['Strength']); nt.links.new(em.outputs[0], o.inputs['Surface']); bpy.context.view_layer.material_override = m
        for x in D.objects:
            if x.type == 'LIGHT': x.hide_render = True
        t = time.time(); saida(sc, Path(pasta) / (Path(dest).stem + '_z.exr')); r.image_settings.color_depth = '32'; bpy.ops.render.render(write_still=True); print('>> z', Path(dest).stem, w, h, round(time.time() - t, 1), 's', flush=True)
    return f
def luzes(pasta, w, h, spp, nome):
    def f(dest, w0=1920, h0=1280, amostras=72, exp=0, pct=None):
        sc = bpy.context.scene; r = sc.render; r.resolution_x, r.resolution_y, r.resolution_percentage = w, h, 100; sc.cycles.samples = spp; r.use_persistent_data = True; bpy.context.view_layer.update(); (Path(pasta) / 'exposicao.txt').write_text(str(exp))
        fundo = sc.world.node_tree.nodes['Background'].inputs[1]; f0 = fundo.default_value; L = [(o, o.data.energy) for o in D.objects if o.type == 'LIGHT']
        # cada objeto emissor recebe copia propria do material, para acender sozinho
        E = []
        for o in D.objects:
            if o.type not in ('MESH', 'CURVE'): continue
            for sl in o.material_slots:
                if not sl.material or not sl.material.use_nodes: continue
                if not any(q.type == 'BSDF_PRINCIPLED' and q.inputs['Emission Strength'].default_value > 0 for q in sl.material.node_tree.nodes): continue
                mc = sl.material.copy(); sl.link = 'OBJECT'; sl.material = mc
                for q in sl.material.node_tree.nodes:
                    if q.type == 'BSDF_PRINCIPLED' and q.inputs['Emission Strength'].default_value > 0: E.append((o, q.inputs['Emission Strength'], q.inputs['Emission Strength'].default_value))
        P = passes(nome); print('luzes', len(L), 'emissores', len(E), sorted({o.name.split('.')[0] for o, _, _ in E}))
        for k, (fl, fe, mundo) in P.items():
            d = Path(pasta) / f'{k}.exr'
            if d.exists(): continue
            fundo.default_value = f0 if mundo else 0; nl = ne = 0
            for o, e in L: on = bool(fl(o)); o.data.energy = e if on else 0; o.hide_render = not on; nl += on
            for o, s, v in E: on = bool(fe(o)); s.default_value = v if on else 0; ne += on
            t = time.time(); saida(sc, d); bpy.ops.render.render(write_still=True); print('>>', nome, k, nl, 'luzes', ne, 'emissores', round(time.time() - t, 1), 's', flush=True)
    return f
def passes(nome):
    x = lambda o: o.matrix_world.translation.x; n = lambda o: o.name.split('.')[0]; nada = lambda o: False
    cx = lambda o: (o.matrix_world @ (sum((Vector(c) for c in o.bound_box), Vector()) / 8)).x
    if nome == 'oficina':
        faixas = [(-9, -1.05), (-1.05, 1.05), (1.05, 9)]; P = {}
        for i, (a, b) in enumerate(faixas): P[f'teto{i + 1}'] = ((lambda o, a=a, b=b: o.data.type == 'AREA' and a <= x(o) < b), (lambda o, a=a, b=b: n(o) == 'lum' and a <= cx(o) < b), False)
        P['resto'] = (lambda o: o.data.type != 'AREA', lambda o: n(o) != 'lum', True); return P
    if nome in ('media', 'pequena'):
        rua = lambda o: o.data.type == 'AREA' and o.location.y < -5; dentro = lambda o: not rua(o)
        letra = lambda o: n(o) not in ('lum', 'l1', 'dl', 'fio') and not n(o).startswith('car')
        frente = lambda o: letra(o) and (o.matrix_world.translation.y < 1)
        return dict(ceu=(rua, nada, True), letreiro=(nada, frente, False), interior=(dentro, lambda o: not frente(o), False))
if __name__ == '__main__':
    modo, pasta = sys.argv[1], Path(sys.argv[2]); pasta.mkdir(parents=True, exist_ok=True); alvo = sys.argv[3:] if modo == 'prof' else sys.argv[6:]
    for j in alvo:
        a, c = j.split(':'); mod = importlib.import_module(a); g = profundidade(pasta) if modo == 'prof' else luzes(pasta, int(sys.argv[3]), int(sys.argv[4]), int(sys.argv[5]), c)
        aqui = str(Path(__file__).resolve().parent)
        for k, mm in list(sys.modules.items()):
            if str(getattr(mm, '__file__', '') or '').startswith(aqui) and 'render' in vars(mm): mm.render = g
        fn = getattr(mod, dict(media='fachada_media', pequena='fachada_pequena', chaveiros='chaveiros', borracha='chaveiro_borracha').get(c, c), None); assert fn, c; fn()

"""Refaz só a parte externa sobre a cena com o interior já assado (a luz do interior não muda).
uso: python externo.py <bruto.blend> olhar <pasta> n1 n2 ...   (prévia com luz direta) | python externo.py <bruto.blend> <saida.blend>"""
import sys, os, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from assa import *; import vizinhanca as VZ, voo, cenario
VELHOS = {'reboco1', 'reboco2', 'ceramica', 'vidro_e', 'folha', 'folha2', 'tronco', 'terra', 'morro', 'patio', 'asfalto', 'concreto', 'amarelo'}
def separa(o, nomes):
    """Remove de o as faces destes materiais que ficam fora do galpão."""
    me = o.data; n = len(me.polygons); mi = np.zeros(n, np.int32); me.polygons.foreach_get('material_index', mi); ce = np.zeros(n * 3, np.float32); me.polygons.foreach_get('center', ce); ce = ce.reshape(-1, 3); q = [i for i, m in enumerate(me.materials) if m.name in nomes]; fora = (ce[:, 1] < .02) | (ce[:, 1] > 36.2) | (np.abs(ce[:, 0]) > 10.4); s = np.isin(mi, q) & fora; print('faces retiradas', int(s.sum()), 'de', n, 'dentro mantidas', int((np.isin(mi, q) & ~fora).sum()), flush=True)
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; me.polygons.foreach_set('select', s); me.edges.foreach_set('select', np.zeros(len(me.edges), bool)); me.vertices.foreach_set('select', np.zeros(len(me.vertices), bool)); me.polygons.foreach_set('select', s); bpy.context.tool_settings.mesh_select_mode = (False, False, True); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.separate(type='SELECTED'); bpy.ops.object.mode_set(mode='OBJECT'); [D.objects.remove(x) for x in list(D.objects) if x.name.startswith(o.name + '.')]
if __name__ == '__main__':
    t0 = time.time(); bpy.ops.wm.open_mainfile(filepath=sys.argv[1]); g = D.objects['galpao']; separa(g, VELHOS); print('separado', round(time.time() - t0), 's', flush=True)
    for n in ('ceramica', 'tronco', 'vidro_e'):                     # troca materiais antigos de mesmo nome (os do interior ficam)
        m = D.materials.get(n)
        if m and n != 'vidro_e': m.name = n + '_velho'
    M = VZ.materiais_ext(); VZ.entorno(); fecha(M); novos = [o for o in D.objects if o.name.startswith('g_')]
    for o in novos: w = o.matrix_world.copy(); o.parent = None; o.data.transform(w); o.matrix_world = Matrix()
    fo = [o for o in novos if o.name.split('.')[0] in ('g_folhas', 'g_folha_e')]; ex = [o for o in novos if o not in fo]; print('vértices folhas', sum(len(o.data.vertices) for o in fo), 'externo', sum(len(o.data.vertices) for o in ex), round(time.time() - t0), 's', flush=True); sc = bpy.context.scene
    if sys.argv[2] == 'olhar':
        r = sc.render; c = sc.cycles; c.samples = 14; c.use_denoising = True; c.use_adaptive_sampling = False; c.diffuse_bounces = 2; c.max_bounces = 4; r.resolution_x, r.resolution_y = 1120, 630; r.image_settings.file_format = 'PNG'; V = voo.rota(); cam = D.cameras.new('olho'); o = D.objects.new('olho', cam); sc.collection.objects.link(o); sc.camera = o; cam.clip_end = 60000
        for i in [int(x) for x in sys.argv[4:]]: o.matrix_world = voo.matriz(V[i]); cam.lens = V[i, 5]; sc.view_settings.exposure = V[i, 6]; r.filepath = f'{sys.argv[3]}/ext{i:03d}.png'; t = time.time(); bpy.ops.render.render(write_still=True); print('>>', i, round(time.time() - t, 1), flush=True)
        sys.exit()
    e, f = une(ex, 'externo'), une(fo, 'folhagem'); [o.data.color_attributes.remove(a) for o in (e, f) for a in list(o.data.color_attributes)]; assa(e, 56, 3, .16, .10); assa(f, 14, 2, .35, 1.)
    n = len(f.data.vertices); a, b = np.zeros(n * 4, np.float32), np.zeros(n * 4, np.float32); f.data.color_attributes['luz'].data.foreach_get('color', a); f.data.color_attributes['luz2'].data.foreach_get('color', b); f.data.color_attributes['luz'].data.foreach_set('color', .74 * a + .42 * b); f.data.color_attributes['luz2'].data.foreach_set('color', .74 * b + .42 * a)      # folha deixa passar luz
    exibe(); bpy.ops.wm.save_as_mainfile(filepath=sys.argv[2]); print('pronto', round(time.time() - t0), 's', flush=True)

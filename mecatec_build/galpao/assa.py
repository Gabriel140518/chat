"""Assa a luz difusa (sol, céu, telhas translúcidas, luminárias e rebotes) nos vértices e troca os materiais por versões rápidas de exibir.
uso: python assa.py <saida.blend> [fator de amostras]"""
from montagem import *
def une(objs, nome):
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in objs]; a = objs[0]; bpy.context.view_layer.objects.active = a; bpy.ops.object.join() if len(objs) > 1 else None; a.name = nome; return a
def limpa(q, e, n, voltas, s):
    """Filtro que preserva bordas: só mistura vizinhos com luz parecida (s = diferença relativa tolerada)."""
    i, j = e[:, 0], e[:, 1]
    for k in range(voltas):
        l = np.log(q.mean(1) + .004); w = np.exp(-((l[i] - l[j]) / s) ** 2 / 2); tw = np.bincount(i, w, n) + np.bincount(j, w, n); q = np.stack([(q[:, c] + np.bincount(i, w * q[j, c], n) + np.bincount(j, w * q[i, c], n)) / (1 + tw) for c in range(3)], 1)
    return q
def assa(o, spp, voltas, s=.16, tras=.1):
    sc = bpy.context.scene; c = sc.cycles; c.use_adaptive_sampling = False; c.use_denoising = False; c.diffuse_bounces = 5; c.max_bounces = 6; c.glossy_bounces = 2; c.sample_clamp_indirect = 6; c.sample_clamp_direct = 12; me = o.data; n = len(me.vertices); e = np.zeros(len(me.edges) * 2, np.int32); me.edges.foreach_get('vertices', e); e = e.reshape(-1, 2)
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; sc.render.bake.target = 'VERTEX_COLORS'
    for nome, sp in (('luz', spp), ('luz2', max(2, round(spp * tras)))):
        t = time.time(); me.color_attributes.new(name=nome, type='FLOAT_COLOR', domain='POINT'); me.color_attributes.active_color = me.color_attributes[nome]; me.color_attributes.render_color_index = me.color_attributes.active_color_index; c.samples = sp
        if nome == 'luz2': me.flip_normals()
        bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, target='VERTEX_COLORS', use_clear=True, margin=0)
        if nome == 'luz2': me.flip_normals()
        q = np.zeros(n * 4, np.float32); me.color_attributes[nome].data.foreach_get('color', q); q = q.reshape(-1, 4)[:, :3].astype(float); q = limpa(q, e, n, voltas, s if nome == 'luz' else s * 2)
        me.color_attributes[nome].data.foreach_set('color', np.c_[q, np.ones(n)].astype(np.float32).ravel()); print(o.name, nome, sp, 'spp', round(time.time() - t), 's; média', q.mean(0).round(3), 'p99', np.percentile(q, 99).round(2), flush=True)
def exibe():
    """Emissão = cor x luz assada; o reflexo continua calculado por raio, com fechamentos simples. Foscos não refletem."""
    for m in D.materials:
        if not m.use_nodes: continue
        nt = m.node_tree; p = nt.nodes.get('Principled BSDF'); out = next((n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL'), None); m.cycles.emission_sampling = 'NONE'; N, K = nt.nodes.new, nt.links.new
        if p is None or out is None: continue
        if p.inputs['Emission Strength'].default_value > 0: e = N('ShaderNodeEmission'); e.inputs[0].default_value = p.inputs['Emission Color'].default_value; e.inputs[1].default_value = p.inputs['Emission Strength'].default_value; K(e.outputs[0], out.inputs['Surface']); nt.nodes.remove(p); continue
        ln = {k: (p.inputs[k].links[0].from_socket if p.inputs[k].links else None) for k in ('Base Color', 'Metallic', 'Roughness', 'Normal', 'Coat Weight')}; v = {k: p.inputs[k].default_value for k in ('Metallic', 'Roughness', 'Coat Weight')}; cor, me = ln['Base Color'], ln['Metallic']; vm = v['Metallic']; vc = tuple(p.inputs['Base Color'].default_value); carro = any(m.name.startswith(k) for k in ('opala_', 'gol_', 'uno_', 'seda_', 'picape_', 'kombi_')); nor = ln['Normal'] if carro or m.name == 'piso' else None
        def liga(a, s): K(a, s) if hasattr(a, 'links') else setattr(s, 'default_value', a)
        def brilho(c, r): g = N('ShaderNodeBsdfAnisotropic'); g.distribution = 'GGX'; liga(c, g.inputs['Color']); liga(r, g.inputs['Roughness']); K(nor, g.inputs['Normal']) if nor else None; return g.outputs[0]
        def mist(f, a, b): x = N('ShaderNodeMixShader'); liga(f, x.inputs[0]); K(a, x.inputs[1]); K(b, x.inputs[2]); return x.outputs[0]
        a1, a2 = N('ShaderNodeAttribute'), N('ShaderNodeAttribute'); a1.attribute_name, a2.attribute_name = 'luz', 'luz2'; ge = N('ShaderNodeNewGeometry'); lz = N('ShaderNodeMix'); lz.data_type = 'RGBA'; K(ge.outputs['Backfacing'], lz.inputs[0]); K(a1.outputs['Color'], lz.inputs[6]); K(a2.outputs['Color'], lz.inputs[7]); mu = N('ShaderNodeMix'); mu.data_type = 'RGBA'; mu.blend_type = 'MULTIPLY'; mu.inputs[0].default_value = 1.; K(lz.outputs[2], mu.inputs[6]); liga(cor or vc, mu.inputs[7]); em_ = N('ShaderNodeEmission'); K(mu.outputs[2], em_.inputs[0]); em_.inputs[1].default_value = 1.; s = em_.outputs[0]
        if me or vm > .02: s = mist(me or vm, s, brilho(cor or vc, ln['Roughness'] or v['Roughness'])) if vm < .98 else brilho(cor or vc, ln['Roughness'] or v['Roughness'])
        if carro or m.name == 'piso' or (v['Roughness'] < .52 and vm < .5 and not me):
            f = N('ShaderNodeFresnel'); f.inputs['IOR'].default_value = 1.5 if carro else 1.45; K(nor, f.inputs['Normal']) if nor else None; r = ln['Roughness'] or (v['Roughness'] if v['Coat Weight'] < .5 else .03)
            if carro and ln['Coat Weight']: q = N('ShaderNodeMix'); q.data_type = 'FLOAT'; K(ln['Coat Weight'], q.inputs[0]); K(ln['Roughness'], q.inputs[2]); q.inputs[3].default_value = .025; r = q.outputs[0]
            s = mist(f.outputs[0], s, brilho((1, 1, 1, 1), r))
        K(s, out.inputs['Surface']); nt.nodes.remove(p)
    sc = bpy.context.scene; c = sc.cycles; c.diffuse_bounces = 0; c.glossy_bounces = 2; c.max_bounces = 2; c.transmission_bounces = 0; c.use_denoising = True; sc.world.cycles.sampling_method = 'NONE'; [D.objects.remove(o) for o in list(D.objects) if o.type == 'LIGHT']
if __name__ == '__main__' and sys.argv[1] == 'exibe':              # só refaz os materiais: assa.py exibe <bruto.blend> <saida.blend>
    bpy.ops.wm.open_mainfile(filepath=sys.argv[2]); exibe(); bpy.ops.wm.save_as_mainfile(filepath=sys.argv[3])
elif __name__ == '__main__':
    t0 = time.time(); fs = float(sys.argv[2]) if len(sys.argv) > 2 else 1.; junta(); [D.objects.remove(o) for o in list(D.objects) if o.type in ('CURVE', 'FONT')]; bpy.context.view_layer.update(); ms = [o for o in D.objects if o.type == 'MESH']
    for o in ms:                                                  # solta dos vazios e aplica as transformações
        w = o.matrix_world.copy(); o.parent = None; o.data.transform(w); o.matrix_world = Matrix()
        for u in o.data.uv_layers: u.name = 'uv'; break
        if not o.data.uv_layers: o.data.uv_layers.new(name='uv')
    car = [o for o in ms if not o.name.startswith('g_')]; par_ = [o for o in ms if o.name == 'g_parede']; pis = [o for o in ms if o.name == 'g_piso']; res = [o for o in ms if o not in car + par_ + pis]; gr = [(une(par_, 'paredes'), 400, 12, .10, 1.), (une(pis, 'piso'), 110, 5, .13, .02), (une(res, 'galpao'), 40, 3, .20, .12), (une(car, 'carros'), 44, 4, .20, .08)]; [D.objects.remove(o) for o in list(D.objects) if o.type == 'EMPTY']; print([(o.name, len(o.data.vertices), len(o.data.loops), len(o.data.materials)) for o, *_ in gr], round(time.time() - t0), 's', flush=True)
    [assa(o, max(2, round(n * fs)), v, s, k) for o, n, v, s, k in gr]; bpy.ops.wm.save_as_mainfile(filepath=sys.argv[1].replace('.blend', '_bruto.blend')); exibe(); bpy.ops.wm.save_as_mainfile(filepath=sys.argv[1]); print('pronto', round(time.time() - t0), 's', flush=True)

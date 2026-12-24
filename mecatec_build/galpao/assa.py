"""Assa a luz difusa (sol, céu, telhas translúcidas, luminárias e rebotes) nos vértices e troca os materiais por versões rápidas de exibir.
uso: python assa.py <saida.blend> [fator de amostras]"""
from montagem import *
def une(objs, nome):
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in objs]; a = objs[0]; bpy.context.view_layer.objects.active = a; bpy.ops.object.join(); a.name = nome; return a
def assa(o, spp, suav):
    sc = bpy.context.scene; c = sc.cycles; c.use_adaptive_sampling = False; c.use_denoising = False; c.diffuse_bounces = 5; c.max_bounces = 6; c.glossy_bounces = 2; c.sample_clamp_indirect = 8; me = o.data; n = len(me.vertices); e = np.zeros(len(me.edges) * 2, np.int32); me.edges.foreach_get('vertices', e); e = e.reshape(-1, 2); gr = np.maximum(np.bincount(e.ravel(), minlength=n), 1)[:, None]
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; sc.render.bake.target = 'VERTEX_COLORS'
    for nome, s in (('luz', spp), ('luz2', max(4, spp // 3))):
        t = time.time(); a = me.color_attributes.new(name=nome, type='FLOAT_COLOR', domain='POINT'); me.color_attributes.active_color = me.color_attributes[nome]; me.color_attributes.render_color_index = me.color_attributes.active_color_index; c.samples = s
        if nome == 'luz2': me.flip_normals()
        bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, target='VERTEX_COLORS', use_clear=True, margin=0)
        if nome == 'luz2': me.flip_normals()
        q = np.zeros(n * 4, np.float32); me.color_attributes[nome].data.foreach_get('color', q); q = q.reshape(-1, 4)[:, :3]
        for _ in range(suav): v = np.stack([np.bincount(e[:, 0], q[e[:, 1], k], n) + np.bincount(e[:, 1], q[e[:, 0], k], n) for k in range(3)], 1) / gr; q = np.where(gr > 1, (q + v) / 2, q)
        me.color_attributes[nome].data.foreach_set('color', np.c_[q, np.ones(n)].astype(np.float32).ravel()); print(o.name, nome, s, 'spp', round(time.time() - t), 's; média', q.mean(0).round(3), 'p99', np.percentile(q, 99).round(2), flush=True)
def exibe():
    """Emissão = cor x luz assada; o reflexo continua calculado por raio."""
    for m in D.materials:
        if not m.use_nodes: continue
        nt = m.node_tree; p = nt.nodes.get('Principled BSDF'); out = next((n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL'), None)
        if p is None or out is None or p.inputs['Emission Strength'].default_value > 0: continue
        m.cycles.emission_sampling = 'NONE'; N, K = nt.nodes.new, nt.links.new; ln = {k: (p.inputs[k].links[0].from_socket if p.inputs[k].links else None) for k in ('Base Color', 'Metallic', 'Roughness', 'Normal', 'Coat Weight', 'Coat Normal')}; cor, me = ln['Base Color'], ln['Metallic']; vm = p.inputs['Metallic'].default_value; vc = tuple(p.inputs['Base Color'].default_value)
        a1, a2 = N('ShaderNodeAttribute'), N('ShaderNodeAttribute'); a1.attribute_name, a2.attribute_name = 'luz', 'luz2'; ge = N('ShaderNodeNewGeometry'); lz = N('ShaderNodeMix'); lz.data_type = 'RGBA'; K(ge.outputs['Backfacing'], lz.inputs[0]); K(a1.outputs['Color'], lz.inputs[6]); K(a2.outputs['Color'], lz.inputs[7]); mu = N('ShaderNodeMix'); mu.data_type = 'RGBA'; mu.blend_type = 'MULTIPLY'; mu.inputs[0].default_value = 1.; K(lz.outputs[2], mu.inputs[6])
        if cor: K(cor, mu.inputs[7])
        else: mu.inputs[7].default_value = vc
        em_ = N('ShaderNodeEmission'); K(mu.outputs[2], em_.inputs[0]); em_.inputs[1].default_value = .96 * (1 - vm)
        if me: s = N('ShaderNodeMath'); s.operation = 'SUBTRACT'; s.inputs[0].default_value = .97; s.use_clamp = True; K(me, s.inputs[1]); K(s.outputs[0], em_.inputs[1])
        def brilho(metal):
            b = N('ShaderNodeBsdfPrincipled'); b.inputs['Metallic'].default_value = metal
            for k in ('Roughness', 'Normal', 'Coat Weight', 'Coat Normal'):
                if ln[k]: K(ln[k], b.inputs[k])
                elif k not in ('Normal', 'Coat Normal'): b.inputs[k].default_value = p.inputs[k].default_value
            b.inputs['Coat Roughness'].default_value = p.inputs['Coat Roughness'].default_value
            if metal and cor: K(cor, b.inputs['Base Color'])
            else: b.inputs['Base Color'].default_value = vc if metal else (0, 0, 0, 1)
            return b.outputs[0]
        if me: mx = N('ShaderNodeMixShader'); K(me, mx.inputs[0]); K(brilho(0), mx.inputs[1]); K(brilho(1), mx.inputs[2]); g = mx.outputs[0]
        else: g = brilho(1 if vm > .5 else 0)
        ad = N('ShaderNodeAddShader'); K(em_.outputs[0], ad.inputs[0]); K(g, ad.inputs[1]); K(ad.outputs[0], out.inputs['Surface']); nt.nodes.remove(p)
    sc = bpy.context.scene; c = sc.cycles; c.diffuse_bounces = 0; c.glossy_bounces = 3; c.max_bounces = 4; c.transmission_bounces = 0; c.use_denoising = True; c.use_adaptive_sampling = True; sc.world.cycles.sampling_method = 'NONE'; [D.objects.remove(o) for o in list(D.objects) if o.type == 'LIGHT']
if __name__ == '__main__':
    t0 = time.time(); fs = float(sys.argv[2]) if len(sys.argv) > 2 else 1.; junta(); [D.objects.remove(o) for o in list(D.objects) if o.type in ('CURVE', 'FONT')]; bpy.context.view_layer.update(); ms = [o for o in D.objects if o.type == 'MESH']
    for o in ms:                                                  # solta dos vazios e aplica as transformações
        w = o.matrix_world.copy(); o.parent = None; o.data.transform(w); o.matrix_world = Matrix()
        for u in o.data.uv_layers: u.name = 'uv'; break
        if not o.data.uv_layers: o.data.uv_layers.new(name='uv')
    car = [o for o in ms if not o.name.startswith('g_') and len(o.data.materials) >= 5]; car = une(car, 'carros'); arq = une([o for o in D.objects if o.type == 'MESH' and o != car], 'galpao'); [D.objects.remove(o) for o in list(D.objects) if o.type == 'EMPTY']; print([(o.name, len(o.data.vertices), len(o.data.loops), len(o.data.materials)) for o in (car, arq)], round(time.time() - t0), 's', flush=True)
    assa(arq, max(2, round(40 * fs)), 1); assa(car, max(2, round(22 * fs)), 2); exibe(); bpy.ops.wm.save_as_mainfile(filepath=sys.argv[1]); print('pronto', round(time.time() - t0), 's', flush=True)

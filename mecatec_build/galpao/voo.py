"""Voo do drone pelo galpão: trajetória e render quadro a quadro (retoma de onde parou).
uso: python voo.py <cena.blend> <pasta> horizontal|vertical [folha N | ini fim passo]   |   python voo.py rota (confere a trajetória)"""
import numpy as np, sys, os, math, time; from scipy.interpolate import PchipInterpolator; from scipy.ndimage import gaussian_filter1d
FPS = 24
# t, posição, alvo (ou None e (guinada, inclinação) em graus), distância focal, exposição
CH = [(0.0, (-14.5, -39., 15.5), (1.5, 2., 2.2), 23, -.20), (3.2, (-7.2, -26.5, 11.2), (.6, 2., 3.6), 22, -.20), (5.7, (-1.6, -14., 5.9), (.1, 4., 3.5), 20, -.15), (7.4, (.1, -5.2, 3.25), (.1, 14., 2.0), 18, .15), (9.0, (.3, 1.6, 2.95), (-.5, 18., 1.35), 18, .55), (11.4, (.9, 7.4, 2.75), (-4.6, 14.6, .75), 18, .6), (13.6, (.55, 11.6, 4.2), (.3, 17.6, .2), 17, .6), (16.2, (0., 17.4, 7.95), (8., -89.), 15, .6), (18.4, (0., 18.5, 8.0), (30., -88.), 15, .6), (20.5, (1.9, 22.7, 5.0), (-.5, 28.6, .5), 17, .55), (22.2, (2.3, 24.1, 2.55), (-.3, 29.3, .8), 19, .5), (24.1, (-.3, 23.9, 1.42), (-.2, 29.9, 1.1), 21, .5), (26.0, (-2.75, 23.2, 1.12), (-.2, 30.3, 1.42), 22, .5), (28.6, (-3.45, 22.8, 1.18), (-.18, 30.5, 1.60), 22, .5)]
# versão vertical: mais perto da fachada, picape no centro e, no alto, uma fileira de carros em pé no quadro (a lente larga da horizontal mostraria só céu e piso)
CHV = [(0.0, (-13., -37., 14.5), (.4, 2., 2.4), 27, -.20), (3.2, (-6.4, -26.5, 10.6), (.3, 2., 3.3), 22, -.20), (5.7, (-1.4, -15., 5.8), (.1, 4., 3.6), 15.5, -.15), (7.4, (.1, -5.2, 3.1), (.1, 14., 2.9), 12.4, .15), (9.0, (.2, 1.6, 2.9), (-.6, 18., 2.7), 14., .55), (11.4, (-.4, 7., 2.3), (-5.9, 12.7, 1.25), 20, .6), (13.6, (1.2, 11.6, 3.9), (1.6, 18., .4), 15.5, .6), (16.2, (5.6, 17., 7.05), (4., -88.), 16.2, .6), (18.4, (5.8, 18.6, 7.15), (14., -88.), 16.2, .6)] + [(*c[:3], c[3] * .8, c[4]) for c in CH if c[0] > 18.5]
LIGA = 21.35                                                         # instante em que o motor do Opala pega e os faróis acendem
DUR = CH[-1][0]; NQ = round(DUR * FPS)
def rota(vertical=False):
    K = CHV if vertical else CH; t = np.array([c[0] for c in K]); P = np.array([c[1] for c in K]); gu, inc = [], []
    for _, p, a, *_ in K:
        if len(a) == 2: gu.append(a[0]); inc.append(a[1]); continue
        d = np.array(a) - np.array(p); gu.append(math.degrees(math.atan2(-d[0], d[1]))); inc.append(math.degrees(math.atan2(d[2], math.hypot(d[0], d[1]))))
    f = np.arange(-60, NQ + 61) / FPS; tc = np.clip(f, 0, DUR); D_ = np.column_stack([P, gu, inc, [c[3] for c in K], [c[4] for c in K]]); V = PchipInterpolator(t, D_)(tc)
    # começa e termina em movimento: prolonga com a velocidade das pontas
    v0 = (D_[1] - D_[0]) / (t[1] - t[0]) * .9; v1 = (D_[-1] - D_[-2]) / (t[-1] - t[-2]) * .55; V += np.minimum(f, 0)[:, None] * v0 * [1, 1, 1, 1, 1, 0, 0] + np.maximum(f - DUR, 0)[:, None] * v1 * [1, 1, 1, 1, 1, 0, 0]; V = gaussian_filter1d(V, 11, axis=0, mode='nearest')
    r = np.random.default_rng(5); n = len(f); vib = np.stack([gaussian_filter1d(r.normal(size=n), s) * math.sqrt(2 * s * 1.7725) for s in (14, 17, 15, 19, 16, 18)], 1); V[:, :3] += vib[:, :3] * .012; V[:, 3:5] += vib[:, 3:5] * .11; dg = np.gradient(V[:, 3]) * FPS; vel = np.linalg.norm(np.gradient(V[:, :3], axis=0), axis=1) * FPS; rol = gaussian_filter1d(np.clip(-dg * vel * .022, -3, 3), 9) * np.clip(1 - (np.abs(V[:, 4]) - 40) / 30, 0, 1) + vib[:, 5] * .10
    return np.column_stack([V, rol])[60:60 + NQ]
def matriz(v):
    from mathutils import Matrix
    return Matrix.Translation(v[:3]) @ Matrix.Rotation(math.radians(v[3]), 4, 'Z') @ Matrix.Rotation(math.radians(90 + v[4]), 4, 'X') @ Matrix.Rotation(math.radians(v[7]), 4, 'Z')
if __name__ == '__main__':
    if sys.argv[1] == 'rota':
        V = rota('v' in sys.argv[2:]); vel = np.linalg.norm(np.gradient(V[:, :3], axis=0), axis=1) * FPS
        for y in (14.47, 21.53): i = np.nonzero(np.diff(np.sign(V[:, 1] - y)))[0]; print('treliça', y, [(round(k / FPS, 2), V[k, :3].round(2)) for k in i])
        i = np.nonzero(np.diff(np.sign(V[:, 1])))[0]; print('portão', [(round(k / FPS, 2), V[k, :3].round(2)) for k in i]); print('vel m/s', vel[::24].round(1), 'giro máx °/s', np.abs(np.gradient(V[:, 3]) * FPS).max().round(1), np.abs(np.gradient(V[:, 4]) * FPS).max().round(1), 'quadros', NQ); sys.exit()
    import bpy; bpy.ops.wm.open_mainfile(filepath=sys.argv[1]); sc = bpy.context.scene; r = sc.render; c = sc.cycles; out = sys.argv[2]; os.makedirs(out, exist_ok=True); vert = sys.argv[3] == 'vertical'; V = rota(vert); D = bpy.data
    cam = D.cameras.new('drone'); o = D.objects.new('drone', cam); sc.collection.objects.link(o); sc.camera = o; cam.sensor_fit = 'HORIZONTAL' if not vert else 'VERTICAL'; cam.sensor_width = 36; cam.sensor_height = 36 if vert else 20.25; cam.clip_start = .05; cam.clip_end = 60000
    r.resolution_x, r.resolution_y = (1080, 1920) if vert else (1920, 1080); r.fps = FPS; c.samples = int(os.environ.get('AMOSTRAS', 8)); c.use_adaptive_sampling = False; c.sample_clamp_indirect = 4; c.denoising_quality = 'BALANCED' if 'BALANCED' in c.bl_rna.properties['denoising_quality'].enum_items.keys() else c.denoising_quality; c.denoising_prefilter = 'FAST'; r.use_persistent_data = True; r.use_motion_blur = False; sc.view_layers[0].use_pass_z = True; c.sample_clamp_direct = 9.; r.image_settings.media_type = 'MULTI_LAYER_IMAGE'; r.image_settings.file_format = 'OPEN_EXR_MULTILAYER'; r.image_settings.color_depth = '16'; r.image_settings.exr_codec = 'DWAA'      # quadros nítidos com profundidade: o borrão de movimento e a média entre quadros vêm em tempo.py
    # letreiros em metal (só reflexo), chão distante, névoa de distância e faróis do Opala
    [D.objects.remove(q) for q in list(D.objects) if q.type in ('CURVE', 'FONT', 'EMPTY')]; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import cenario; cenario.letras({k: D.materials.get(k) or cenario.mat(k, h, f, 1) for k, h, f in (('prata', '#C7CBD0', .32), ('ouro', '#C6A66A', .30))}); me = D.meshes.new('longe'); me.from_pydata([(-3e4, -3e4, -2.), (3e4, -3e4, -2.), (3e4, 3e4, -2.), (-3e4, 3e4, -2.)], [], [(0, 1, 2, 3)]); ml = cenario.mat('longe', '#000000', 1.); ml.node_tree.nodes['Principled BSDF'].inputs['Emission Color'].default_value = (.16, .19, .13, 1); ml.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 1.; ml.cycles.emission_sampling = 'NONE'; me.materials.append(ml); sc.collection.objects.link(D.objects.new('longe', me))
    farol = None
    for m in D.materials:
        if not m.use_nodes: continue
        nt = m.node_tree; s = next((n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL'), None)
        if s is None or not s.inputs['Surface'].links: continue
        N, K = nt.nodes.new, nt.links.new; sup = s.inputs['Surface'].links[0].from_socket
        def mt(op, a, b=0.): q = N('ShaderNodeMath'); q.operation = op; [K(x, q.inputs[i]) if hasattr(x, 'links') else setattr(q.inputs[i], 'default_value', x) for i, x in enumerate((a, b))]; return q.outputs[0]
        if m.name == 'lente':
            g = N('ShaderNodeNewGeometry'); farol = N('ShaderNodeValue'); e = N('ShaderNodeEmission'); e.inputs[0].default_value = (1, .84, .60, 1); som = None; an = math.radians(-22)
            for lx in (-.60, .60):
                d = N('ShaderNodeVectorMath'); d.operation = 'DISTANCE'; K(g.outputs['Position'], d.inputs[0]); ly = -.05; d.inputs[1].default_value = (-.95 + lx * math.cos(an) - ly * math.sin(an), 28.05 + lx * math.sin(an) + ly * math.cos(an), .70); q = mt('ADD', mt('MULTIPLY', mt('EXPONENT', mt('MULTIPLY', mt('POWER', d.outputs['Value'], 2.), -1 / .0021)), 3.2), mt('MULTIPLY', mt('LESS_THAN', d.outputs['Value'], .15), .22)); som = q if som is None else mt('ADD', som, q)
            K(mt('MULTIPLY', som, farol.outputs[0]), e.inputs[1]); ad = N('ShaderNodeAddShader'); K(sup, ad.inputs[0]); K(e.outputs[0], ad.inputs[1]); sup = ad.outputs[0]
        cd = N('ShaderNodeCameraData'); lp = N('ShaderNodeLightPath'); f = mt('MULTIPLY', mt('SUBTRACT', 1., mt('EXPONENT', mt('MULTIPLY', cd.outputs['View Distance'], -1 / 700.))), lp.outputs['Is Camera Ray']); e = N('ShaderNodeEmission'); e.inputs[0].default_value = (.62, .70, .80, 1); e.inputs[1].default_value = 1.05; mx = N('ShaderNodeMixShader'); K(f, mx.inputs[0]); K(sup, mx.inputs[1]); K(e.outputs[0], mx.inputs[2]); K(mx.outputs[0], s.inputs['Surface'])
    if farol:
        for tt, x in ((0, 0), (LIGA - .75, 0), (LIGA - .70, 2.2), (LIGA - .55, 1.2), (LIGA - .40, 2.4), (LIGA - .25, 1.3), (LIGA - .08, 2.5), (LIGA, 9.), (LIGA + .4, 7.5), (30, 7.5)): farol.outputs[0].default_value = x; farol.outputs[0].keyframe_insert('default_value', frame=round(tt * FPS))
    o.rotation_mode = 'QUATERNION'; ant = None
    for i, v in enumerate(V):
        q = matriz(v).to_quaternion(); ant = q if ant is None or ant.dot(q) >= 0 else -q; q = ant; o.location = v[:3]; o.rotation_quaternion = q; cam.lens = v[5]; o.keyframe_insert('location', frame=i); o.keyframe_insert('rotation_quaternion', frame=i); cam.keyframe_insert('lens', frame=i)
    a = sys.argv[4:]
    if a and a[0] == 'folha': qs = np.linspace(4, NQ - 3, int(a[1])).round().astype(int); r.resolution_percentage = int(a[2]) if len(a) > 2 else 33
    else: ini, fim, ps = [int(x) for x in a] if a else (0, NQ, 1); qs = range(ini, min(fim, NQ), ps); r.resolution_percentage = int(os.environ.get('PCT', 100))
    for i in qs:
        f = f'{out}/{i:04d}.exr'
        if os.path.exists(f): continue
        t = time.time(); sc.frame_set(int(i)); r.filepath = f + '.tmp.exr'; bpy.ops.render.render(write_still=True); os.replace(f + '.tmp.exr', f); print('>>', i, round(time.time() - t, 1), flush=True)

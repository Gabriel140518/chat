"""Monta o galpão completo (carros, objetos, luz) e assa a iluminação por vértice.
uso: python montagem.py <saida.blend> [spp] | python montagem.py olhar <pasta> (teste sem assar)"""
from objetos import *; import objetos as O_, modelos as MO
def vaga(c, lado, y, cor, metal=0., bico='c', capo=0, ang=0., frente=4.35, **k):
    L = c['t'][-1, 0]; m = Matrix.Translation((lado * frente, y, 0)) @ Matrix.Rotation(math.radians(-90 * lado + ang), 4, 'Z') if bico == 'c' else Matrix.Translation((lado * (frente + L), y, 0)) @ Matrix.Rotation(math.radians(90 * lado + ang), 4, 'Z'); cria(c['nome'], c, cor, metal, m, capo, **k); return m
def monta():
    M = cenario(); prepara(M); K_.M_.update(laranja=mat('laranja', '#C9501C', .55), lamp=emissor('lamp', '#FFD49A', 60.), branca=mat('branca', '#E8E8E8', .1)); M.update(K_.M_); opala, gol, uno, seda, picape, kombi = [f() for f in (MO.opala, MO.gol, MO.uno, MO.seda, MO.picape, MO.kombi)]
    # lado esquerdo
    vaga(gol, -1, 5.15, '#E9E9E6', 0., capo=52, ang=1.5); vaga(uno, -1, 8.70, '#8C1D18', 0., ang=-1); vaga(picape, -1, 12.2, '#E4E5E4', 0., capo=50, frente=3.95, ang=1); vaga(seda, -1, 15.6, '#A9ADB1', .8, ang=-2); vaga(kombi, -1, 22.6, '#E4E0D2', 0., ang=1)
    girafa(-6.1, 17.6, 0); motor_cav(-7.6, 20.3, 200); motor_cav(-5.2, 20.6, 150, 'vermelho')
    # lado direito
    vaga(picape, 1, 5.2, '#3B3E43', .7, 'p', frente=3.95, ang=1); vaga(gol, 1, 8.7, '#B9BCC0', .8, ang=2); vaga(seda, 1, 12.2, '#101114', .4, capo=50, ang=-1); vaga(uno, 1, 15.6, '#E6E6E2', 0., ang=1, sem_roda=((0, -1),)); vaga(picape, 1, 19.2, '#8E9297', .8, frente=3.95, ang=-1); vaga(gol, 1, 22.6, '#7A1A17', .3, 'p', ang=-1.5)
    # destaque: Opala SS
    cria('opala', opala, '#B8935A', .75, Matrix.Translation((-.95, 28.05, .012)) @ Matrix.Rotation(math.radians(-22), 4, 'Z'), poeira=0., esterco=-14)
    # fora
    cria('seda', seda, '#DADBDC', .2, Matrix.Translation((-9.6, -11.2, 0)) @ Matrix.Rotation(math.radians(8), 4, 'Z')); cria('picape', picape, '#7D1512', .4, Matrix.Translation((9.9, -3.2, 0)) @ Matrix.Rotation(math.radians(176), 4, 'Z')); cria('uno', uno, '#C9C2AE', .1, Matrix.Translation((14.5, -17.2, -.03)) @ Matrix.Rotation(math.radians(-90), 4, 'Z')); cria('gol', gol, '#4A4D52', .7, Matrix.Translation((-21., -17.1, -.03)) @ Matrix.Rotation(math.radians(-90), 4, 'Z'))
    # paredes laterais
    for lado, y, f in ((-1, 4.9, lambda: (bancada(2.6), painel(2.6))), (-1, 8.9, lambda: (bancada(2.2), painel(2.2))), (-1, 18.6, lambda: (bancada(2.8), painel(2.8))), (-1, 22.6, lambda: estante(1.6)), (-1, 24.9, lambda: (estante(1.8),)), (1, 9.2, lambda: (bancada(2.6), painel(2.6))), (1, 15.9, lambda: (bancada(2.4), painel(2.4))), (1, 24.7, lambda: estante(1.8)), (1, 26.7, lambda: estante(1.8)), (-1, 26.9, lambda: estante(1.8)), (-1, 2.0, extintor), (1, 2.3, quadro), (1, 13.7, extintor), (-1, 20.9, extintor), (-1, 11.0, mangueira), (1, 11.3, mangueira), (1, 18.0, mangueira), (-1, 16.6, relogio), (1, 6.4, ventilador), (-1, 13.4, ventilador), (1, 20.4, ventilador)):
        with par(lado, y): f()
    tubos()
    # corredor e entre vagas
    carrinho(-4.7, 6.95, 100); carrinho(-3.55, 13.95, 78, 1); carrinho(3.75, 10.45, -96, 3); carrinho(5.2, 17.3, 175, 0); carrinho(-8.2, 18.9, 90, 4)
    jacare(4.35, 14.25, 160); cavalete(5.35, 14.95, 10); pneu(4.05, 17.0, .0, .28, .165); MR = Matrix.Translation((3.75, 14.35, .085)) @ VERT; K_.roda('calota', 0, 0, .28, .165, 1) if 0 else None
    with em(0, 0, 0, 0, MR @ Matrix.Translation((0, 0, -.28))): K_.roda('calota', 0, 0, .28, .165, 1)
    esteira(-3.4, 10.35, 70); bandeja(-3.6, 11.45); balde(4.0, 11.35); balde(-4.2, 7.55, 'vermelho'); lampada(-5.05, 5.35, 1.30); lampada(5.15, 12.4, 1.40); cone(-4.35, 30.2); cone(2.9, 26.4); bateria(-6.0, 6.95, 20); bateria(-5.6, 6.9, -10); escada(9.05, 21.0, 90); escada(-8.9, 14.0, -90)
    [pilha(x, y, n) for x, y, n in ((-9.4, 28.9, 6), (-8.72, 28.95, 5), (-9.4, 29.6, 6), (-8.7, 29.65, 4), (-9.4, 30.3, 5), (9.35, 6.9, 5), (-9.45, 10.9, 4), (9.4, 20.0, 4))]; [pneu(-8.0 + k * .02, 28.6 + k * .23, 0, .30, .19, Matrix.Translation((-7.75, 28.6 + k * .205, .30)) @ Matrix.Rotation(math.pi / 2, 4, 'Z')) for k in range(6)]
    compressor(-7.9, 34.6, 180); compressor(-5.7, 34.9, 180, 'grafite') if 0 else None; [tambor(x, y, c) for x, y, c in ((8.9, 34.9, 'grafite'), (9.5, 34.3, 'vermelho'), (8.25, 35.2, 'grafite'), (9.5, 34.95, 'azul'), (9.5, 33.6, 'grafite'), (8.95, 34.2, 'grafite'))]
    with em(6.2, 35.99, 180): bancada(2.6); painel(2.6)
    with em(-3.0, 35.99, 180): estante(1.8) if 0 else None
    with em(-6.0, 35.99, 180): pass
    lixeira(9.45, 28.6, -90); lixeira(9.45, 29.4, -90); motor_cav(7.9, 31.4, 30, 'ouro_t'); girafa(-8.6, 32.2, -20, 'amarelo'); [bloco(m, (x, y, 0), (x + w, y + d, h), .2) for m, x, y, w, d, h in (('papelao', 8.6, 30.6, .7, .5, .45), ('papelao', 8.65, 30.65, .5, .4, .85), ('papelao', 9.35, 31.2, .5, .6, .5), ('madeira', -9.6, 33.9, .9, .9, .12), ('papelao', -9.5, 34.0, .7, .7, .75))]
    return M
def mundo_nuvens():
    """Nuvens ralas sobre o céu calculado."""
    nt = bpy.context.scene.world.node_tree; N, K = nt.nodes.new, nt.links.new; b = nt.nodes['Background']; ceu = b.inputs[0].links[0].from_socket; g = N('ShaderNodeTexCoord'); s = N('ShaderNodeSeparateXYZ'); K(g.outputs['Generated'], s.inputs[0]); mt = lambda op, a, c=0., d=0.: (lambda q: ([K(v, q.inputs[i]) if hasattr(v, 'links') else setattr(q.inputs[i], 'default_value', v) for i, v in enumerate((a, c, d)[:len(q.inputs)])], setattr(q, 'operation', op), q.outputs[0])[-1])(N('ShaderNodeMath')); z = mt('MAXIMUM', s.outputs[2], .04); c = N('ShaderNodeCombineXYZ'); K(mt('DIVIDE', s.outputs[0], z), c.inputs[0]); K(mt('DIVIDE', s.outputs[1], z), c.inputs[1]); n = N('ShaderNodeTexNoise'); K(c.outputs[0], n.inputs['Vector']); n.inputs['Scale'].default_value = .62; n.inputs['Detail'].default_value = 9; n.inputs['Roughness'].default_value = .58; n.inputs['Distortion'].default_value = .5; r = N('ShaderNodeMapRange'); K(n.outputs[0], r.inputs[0]); r.inputs[1].default_value, r.inputs[2].default_value = .50, .74; f = N('ShaderNodeMapRange'); K(s.outputs[2], f.inputs[0]); f.inputs[1].default_value, f.inputs[2].default_value = .02, .22; mx = N('ShaderNodeMix'); mx.data_type = 'RGBA'; K(mt('MULTIPLY', mt('MULTIPLY', r.outputs[0], f.outputs[0]), .75), mx.inputs[0]); K(ceu, mx.inputs[6]); h = N('ShaderNodeHueSaturation'); h.inputs['Saturation'].default_value = .12; h.inputs['Value'].default_value = 2.3; K(ceu, h.inputs['Color']); K(h.outputs[0], mx.inputs[7]); K(mx.outputs[2], b.inputs[0])
def junta():
    M = monta(); fecha(M); mundo_nuvens(); print('objetos', len(D.objects), flush=True); return M
if __name__ == '__main__':
    t0 = time.time(); junta(); sc = bpy.context.scene; r = sc.render; ms = [o for o in D.objects if o.type == 'MESH']; print('faces', sum(len(o.data.polygons) for o in ms), 'vertices', sum(len(o.data.vertices) for o in ms), 'cantos', sum(len(o.data.loops) for o in ms), round(time.time() - t0), 's', flush=True)
    if sys.argv[1] == 'olhar':
        sc.cycles.samples = 14; r.resolution_x, r.resolution_y = 960, 540; r.image_settings.file_format = 'PNG'
        for i, (loc, alvo, mm, ex) in enumerate((((.9, .4, 3.3), (-.3, 16, .9), 18, .6), ((0, 15.5, 6.15), (0, 17.6, 0), 15, .6), ((-2.6, 22.6, 1.35), (.0, 30.2, 1.55), 20, .5), ((-10, -33, 15), (0, 3, 3), 22, -.3))):
            if len(sys.argv) > 3 and str(i) not in sys.argv[3:]: continue
            camera(loc, alvo, mm, 0, None); sc.view_settings.exposure = ex; r.filepath = f'{sys.argv[2]}/olhar{i}.png'; t = time.time(); bpy.ops.render.render(write_still=True); print('>>', i, round(time.time() - t, 1), flush=True)
    else: bpy.ops.wm.save_as_mainfile(filepath=sys.argv[1])

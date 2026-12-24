"""Closes do Opala em estúdio escuro, com luzes em separado (a montagem anima a varredura de luz e o acender dos faróis).
uso: python detalhe.py <pasta> <largura> <altura> <amostras> <quadro inicial> <passo> [plano ...]     quadros prontos são pulados; passo 0 aceita lista de quadros separada por vírgula"""
import sys, os; from pathlib import Path; A_ = sys.argv[1:]; sys.argv = sys.argv[:1]
sys.path[:0] = [str(Path(__file__).resolve().parent), str(Path(__file__).resolve().parents[1] / '3d')]
import carros, cenario as G, modelos, reflexo; from modelos import *
FINO = 3
def fino():
    """Mesma modelagem, com desenho das vistas e malhas mais densos."""
    carros.ART = Path(os.environ.get('ARTE_D', str(carros.ART) + '_d')); carros.ART.mkdir(exist_ok=True); a0 = carros.Arte.__init__
    def ini(s, x0, x1, z0, z1, ppm=380, esp=False): a0(s, x0, x1, z0, z1, ppm * FINO, esp)
    carros.Arte.__init__ = ini; t0 = carros.torno_p; carros.torno_p = lambda m, p, M, seg=48: t0(m, p, M, seg * 3); modelos.torno_p = carros.torno_p
def recorta(m, arq, img):
    """Abre um vão na pintura: onde a imagem é branca, a chapa fica transparente."""
    nt = m.node_tree; o = next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL'); s = o.inputs['Surface'].links[0].from_socket; q = nt.nodes.new('ShaderNodeTexImage'); q.image = D.images.load(str(img)); q.image.colorspace_settings.name = 'Non-Color'; q.extension = 'EXTEND'; x = nt.nodes.new('ShaderNodeMixShader'); tr = nt.nodes.new('ShaderNodeBsdfTransparent'); nt.links.new(q.outputs[0], x.inputs[0]); nt.links.new(s, x.inputs[1]); nt.links.new(tr.outputs[0], x.inputs[2]); nt.links.new(x.outputs[0], o.inputs['Surface'])
def vidro(nome, canelado=0.):
    m = mat(nome, '#FFFFFF', .0, 0, trans=1., ior=1.5)
    if canelado:
        tc = no(m, 'ShaderNodeTexCoord'); w = no(m, 'ShaderNodeTexWave', wave_type='BANDS', bands_direction='X', wave_profile='SIN'); w.inputs['Scale'].default_value = canelado; w.inputs['Distortion'].default_value = 0; lig(m, tc.outputs['Object'], w.inputs['Vector']); b = no(m, 'ShaderNodeBump'); b.inputs['Strength'].default_value = .9; b.inputs['Distance'].default_value = .0016; lig(m, w.outputs['Fac'], b.inputs['Height']); lig(m, b.outputs[0], bsdf(m).inputs['Normal'])
    return m
def frente3d(m):
    """Grade, moldura, emblema SS e faróis em relevo, no lugar do desenho plano."""
    from g_fotos import sh, SB, PT, UU; import mtc
    cr, pr, fo, pl = mat('cr3', '#ECEEF1', .05, 1), escovado('pr3', '#C9CDD2', .20, (1, 60, 60), .03), mat('fo3', '#060607', .7), ruido(mat('pl3', '#0D0E10', .38), 900, .12, .0006); ve = mat('ve3', '#A80D12', .16, 0, coat=1); g0 = set(D.objects); R_ = lambda x0, z0, x1, z1, r: SB(x0 + r, z0 + r, x1 - r, z1 - r).buffer(r, 16)
    ext, vao = R_(-.782, .568, .782, .807, .035), R_(-.766, .584, .766, .791, .022); sh(ext.difference(vao), 'moldura', cr, .034, .0055, -.006); sh(R_(-.775, .575, .775, .80, .03), 'fundo3', fo, .004, 0, -.060); sh(vao.buffer(.004).difference(vao), 'parede3', fo, .062, 0, -.058)
    [sh(SB(-.448, z - .0036, .448, z + .0036).buffer(.0004), 'barra3', pr, .018, .0026, -.012) for z in np_.arange(.606, .785, .0212)]; sh(SB(-.013, .584, .013, .791), 'meio3', pl, .024, .002, -.012)
    for s in (-1, 1):
        cx = s * .604; ch = R_(min(s * .452, s * .764), .586, max(s * .452, s * .764), .789, .012); sh(ch.difference(PT(cx, .688).buffer(.0925, 64)), 'casa3', pl, .014, .003, -.012); sh(ch.buffer(-.012).difference(ch.buffer(-.0145)), 'filete3', pr, .002, .0006, .0025)
        ant = set(D.objects); rr = .0865; torno('aro3', arred([(rr, -.02), (rr, .026), (.0905, .0345), (.0985, .028), (.1025, .010), (.1025, -.012)], [0, .003, .005, .008, .010, 0]), cr, 256); pa = lambda r: -.058 + (r / rr) ** 2 * .066
        torno('refl3', [(r, pa(r)) for r in np_.linspace(.0125, rr, 40)], m['refl3'], 256); so = lambda r: .017 + .0145 * (1 - (r / rr) ** 2); rs = np_.linspace(0, rr - .0004, 36); q = torno('lente3', [(r, so(r)) for r in rs] + [(r, so(r) - .0042) for r in rs[::-1]], vidro('liso3'), 256); q.data.materials.append(vidro('canelado3', 24.)); [setattr(f, 'material_index', 1) for f in q.data.polygons if f.normal.z < -.2]
        torno('lamp3', arred([(0, -.012), (.0062, -.012), (.0068, -.040), (.0125, -.044), (.0125, -.060), (0, -.060)], [0, .004, .001, .001, 0, 0]), m['lamp3'], 48); torno('capa3', arred([(0, -.006), (.0095, -.006), (.0095, -.013), (.0085, -.013)], [0, .002, .001, 0]), cr, 48)
        e = add(D.objects.new('eixo3', None)); [setattr(o, 'parent', e) for o in D.objects if o not in ant and o is not e and o.parent is None]; e.location = (cx, .688, -.002)
    f = mtc.texto('SS', 'Sora-700', 1., .02); b = f.caixa(); k = .064 / (b[3] - b[1]); [setattr(forma3d(f.mover(-(b[0] + b[2]) / 2, -(b[1] + b[3]) / 2), n, mm, pf, bv, k * es).location, 'xyz', (.245, .690, zz)) for n, mm, pf, bv, es, zz in (('ss3', cr, .012, .0016, 1., .010), ('ssv', ve, .003, .0008, .985, .0165))]
    pai = add(D.objects.new('frente3', None)); [setattr(o, 'parent', pai) for o in D.objects if o not in g0 and o is not pai and o.parent is None]; pai.rotation_euler = (math.pi / 2, 0, 0); pai.location = (0, -.006, 0); return pai
def lanternas3d():
    """Lanternas traseiras em relevo: lente vermelha com anéis e frisos, ponto quente da lâmpada, aro cromado e centro branco."""
    if 'lv3' in D.materials: return
    [setattr(D.objects[n], 'hide_render', True) for n in ('g_lverm', 'g_branca')]; cr = D.materials['cr3']
    def lente(nome, cor, passo, rampa, vaza):
        m = mat(nome, cor, .07, 0, coat=1); n = m.node_tree.nodes; M_ = lambda op, a, b=None, c=None: (lambda q: ([lig(m, v, q.inputs[i]) if hasattr(v, 'links') else setattr(q.inputs[i], 'default_value', v) for i, v in enumerate((a, b, c)) if v is not None], q.outputs[0])[1])(no(m, 'ShaderNodeMath', operation=op))
        s = no(m, 'ShaderNodeSeparateXYZ'); lig(m, no(m, 'ShaderNodeTexCoord').outputs['Object'], s.inputs[0]); x, y = s.outputs[0], s.outputs[1]; r = M_('SQRT', M_('ADD', M_('MULTIPLY', x, x), M_('MULTIPLY', y, y))); an = M_('MULTIPLY_ADD', M_('SINE', M_('MULTIPLY', r, 2 * math.pi / passo)), .27, .73); fr = M_('SINE', M_('MULTIPLY', M_('ARCTAN2', y, x), 40.))
        c = no(m, 'ShaderNodeValToRGB'); lig(m, M_('DIVIDE', r, .078), c.inputs[0]); e = c.color_ramp.elements
        while len(e) < len(rampa): e.new(.5)
        for q, (pos, k) in zip(e, rampa): q.position = pos; q.color = (*k, 1)
        v = no(m, 'ShaderNodeValue'); v.name = 'forca'; v.outputs[0].default_value = 0; lig(m, c.outputs[0], bsdf(m).inputs['Emission Color']); lig(m, M_('MULTIPLY', M_('MULTIPLY', M_('MULTIPLY', an, M_('MULTIPLY_ADD', fr, .10, .90)), vaza), v.outputs[0]), bsdf(m).inputs['Emission Strength'])
        b = no(m, 'ShaderNodeBump'); b.inputs['Strength'].default_value = .55; b.inputs['Distance'].default_value = .0006; lig(m, fr, b.inputs['Height']); lig(m, b.outputs[0], bsdf(m).inputs['Normal']); m.cycles.emission_sampling = 'NONE'; return m      # malha emissora densa: sem isso cada quadro demora o triplo
    ve = lente('lv3', '#7C0508', .0042, [(0, (1, .03, .010)), (.44, (1, .034, .011)), (.60, (1, .030, .010)), (.80, (.46, .006, .004)), (1, (.15, .002, .002))], 1.); br = lente('lb3', '#C9CDD0', .0036, [(0, (1, .10, .05)), (1, (1, .04, .02))], .10)
    def perfil(r0, r1, z, passo, alt): n = round((r1 - r0) / passo) * 8; return [(r0 + (r1 - r0) * k / n, z(r0 + (r1 - r0) * k / n) + alt * abs(math.sin(math.pi * (r1 - r0) * k / n / passo))) for k in range(n + 1)]
    z = lambda r: .072 - 3.4 * r * r
    for s in (-1, 1):
        for cx in (.40, .625):
            ant = set(D.objects); torno('lv3', perfil(.0355, .0752, z, .0042, .0013), ve, 288); torno('lb3', perfil(0, .0315, z, .0036, .0010), br, 288); torno('ar3', arred([(.0310, .058), (.0312, .0715), (.0333, .0735), (.0354, .0712), (.0356, .058)], [0, .0006, .0012, .0006, 0]), cr, 288); torno('ax3', arred([(.0748, .044), (.0750, .058), (.0790, .0625), (.0865, .056), (.0885, .046), (.0885, .030)], [0, .001, .0025, .003, .003, 0]), cr, 288)
            e = add(D.objects.new('eixo_lv', None)); [setattr(o, 'parent', e) for o in D.objects if o not in ant and o is not e]; e.location = (s * cx, 4.600, .715); e.rotation_euler = (-math.pi / 2, 0, 0)
def monta():
    arq = carros.ART.parent / 'cena' / 'opala_estudio.blend'
    if not arq.exists(): constroi(); bpy.ops.wm.save_as_mainfile(filepath=str(arq))
    bpy.ops.wm.open_mainfile(filepath=str(arq)); return bpy.context.scene
def constroi():
    global np_; np_ = carros.np; sc = limpar(); fino(); m = materiais(); prepara(m); m.update(K_.M_); m['branca'] = mat('branca', '#E8E8E8', .1); c = modelos.opala(); c['ns'] = (3, 2, 30, 44, 8, 60, 34); c['abf'] = .006; c['passo'] = .008; carros.MALHA_RODA = (720, 110); RA = c['Ra'] + .001; c['Ra'] = RA - .030
    ex = c['extra']; t0 = carros.torno_p; guarda = lambda mm, p, M, seg=48: None if M.translation.y < .5 and mm in ('cromo', 'lente', 'refl') and p[0][1] >= .08 else t0(mm, p, M, seg)
    def extra(*a): modelos.torno_p = guarda; ex(*a); modelos.torno_p = t0
    c['extra'] = extra; cria('opala', c, '#B8935A', .75, poeira=0.); fecha(m); [reflexo.suaviza(o, 320) for o in D.objects if o.type == 'MESH' and any(q and q.name.startswith('opala_') for q in o.data.materials)]
    a = carros.Arte(-.90, .90, .10, 1.0, esp=True); [q.set_source_rgb(0, 0, 0) or q.paint() for q in a.C]; a.f(sim([(.775, .575), (.775, .80)]), 'branca', .03, cor=(1, 1, 1)); a.S[0].write_to_png(str(carros.ART / 'furo.png')); [recorta(q, None, carros.ART / 'furo.png') for q in D.materials if q.name.startswith('opala_frente')]
    # caixas de roda: contorno exato por recorte na pintura, com aba interna
    for n in ('lado', 'lado2'):
        a = carros.Arte(-.08, 4.70, .10, 1.42); [q.set_source_rgb(0, 0, 0) or q.paint() for q in a.C]; [a.f((ye, c['R'], RA), 'branca', cor=(1, 1, 1)) for ye in c['eixos']]; a.S[0].write_to_png(str(carros.ART / f'furo_{n}.png')); [recorta(q, None, carros.ART / f'furo_{n}.png') for q in D.materials if q.name.startswith(f'opala_{n}_')]
    co = next(o for o in D.objects if o.name == 'opala'); bpy.context.view_layer.update(); aba = mat('aba3', '#0A0A0B', .45)
    for ye in c['eixos']:
        for l in (-1, 1):
            V, k = [], 0
            for a in np_.linspace(-.12, math.pi + .12, 97):
                y, z = ye + RA * math.cos(a), c['R'] + RA * math.sin(a); ok, loc, _, _ = co.ray_cast(Vector((l * 1.6, y, z)), Vector((-l, 0, 0)))
                if not ok: continue
                V += [(loc.x + l * .0015, y, z), (loc.x + l * .0015, ye + (RA - .007) * math.cos(a), c['R'] + (RA - .007) * math.sin(a)), (loc.x - l * .05, ye + (RA - .007) * math.cos(a), c['R'] + (RA - .007) * math.sin(a))]; k += 1
            malha('aba', V, [(3 * i + j, 3 * i + 3 + j, 3 * i + 4 + j, 3 * i + 1 + j) for i in range(k - 1) for j in (0, 1)], aba, True)
    lv = D.materials['lverm']; bsdf(lv).inputs['Emission Color'].default_value = (1, .012, .010, 1); rf = mat('refl3', '#F4F5F6', .03, 1); la = mat('lamp3', '#FFF6E8', .2, 0); [bsdf(q).inputs['Emission Color'].__setattr__('default_value', (1, .80, .52, 1)) for q in (rf, la)]; m.update(refl3=rf, lamp3=la); frente3d(m)
    ch = mat('chao', '#0B0C0E', .20); ruido(ch, 2.2, .10, .02, 6, rough=(.12, .34)); plano('chao', 40, 40, ch, (0, 2, 0)); return sc
def acesos(liga):
    """Lâmpadas dos faróis e lanternas."""
    for n, v in (('lamp3', 260.), ('refl3', .42), ('lverm', 0.)): bsdf(D.materials[n]).inputs['Emission Strength'].default_value = v * liga
sua = lambda x: x * x * (3 - 2 * x); lim = lambda x, a, b: min(max((x - a) / (b - a), 0.), 1.); mis = lambda a, b, u: tuple(p + (q - p) * u for p, q in zip(a, b))
FPS = 24
# cada plano: quadros, lente, abertura, câmera(u), alvo(u), luzes(u) -> lista de (posição, alvo, largura, altura, watts, cor), faróis(u)
QUENTE = (1, .86, .70); FRIO = (.90, .95, 1)
def liga(u, t0, dur):
    """Farol que acende: pulso, falha, firma."""
    d = (u - t0) * dur; return 0. if d < 0 else .55 if d < .05 else .12 if d < .10 else 1 - .25 * math.exp(-(d - .10) / .10)
PL = dict(
    perfil=(56, 45, 0, lambda u: mis((-7.4, 1.55, .74), (-7.4, 2.05, .80), sua(u)), lambda u: mis((0, 2.05, .66), (0, 2.38, .66), sua(u)), lambda u: [((3.4 - 6.4 * sua(lim(u, 0, .92)), 2.3, 3.0), (0, 2.3, .7), 7.5, .16, 260, (1, 1, 1)), ((4.5, 2.3, 2.3), (0, 2.3, .8), 8, .25, 50 * lim(u, .1, .5), QUENTE)], lambda u: 0.),
    frente=(58, 62, 5.6, lambda u: mis((0, -4.75, .58), (0, -4.10, .62), sua(u)), lambda u: (0, 0, .665), lambda u: [((0, 1.6, 3.2), (0, .9, .9), 5.5, .20, 120 * lim(u, 0, .35), (1, 1, 1)), ((0, -5.6, 2.7), (0, 0, .7), 4.2, .30, 30 * liga(u, .50, 58 / FPS), (1, .93, .84)), ((-3.6, -.6, 1.6), (-.5, .2, .7), .22, 2.6, 34 * lim(u, .08, .4), FRIO), ((3.6, -.6, 1.6), (.5, .2, .7), .22, 2.6, 34 * lim(u, .08, .4), QUENTE)], lambda u: liga(u, .50, 58 / FPS)),
    farol=(30, 85, 2.8, lambda u: mis((-1.26, -1.20, .80), (-1.08, -1.32, .77), sua(u)), lambda u: (-.50, -.02, .665), lambda u: [((-2.6 + 1.2 * u, -1.5, 2.0), (-.6, 0, .7), .22, 2.4, 26, FRIO), ((2.8, .8, 2.6), (0, .1, .8), .3, 3, 55, QUENTE)], lambda u: liga(u, .30, 30 / FPS)),
    grade=(18, 85, 3.5, lambda u: mis((.92, -1.72, .62), (.74, -1.78, .60), sua(u)), lambda u: mis((.22, -.02, .66), (.16, -.02, .66), sua(u)), lambda u: [((-3.6 + 7.2 * u, -1.9, 1.9), (-1.2 + 2.4 * u, 0, .68), .42, 2.6, 130, (1, 1, 1)), ((-2.5, 1.2, 2.8), (0, .2, .8), .3, 3, 45, QUENTE)], lambda u: .10),
    roda=(18, 85, 2.8, lambda u: mis((-2.55, -.10, .44), (-2.45, .18, .40), sua(u)), lambda u: (-.80, .82, .345), lambda u: [((-2.6, -2.6 + 6.0 * u, 1.9), (-.8, .8, .35), .35, 2.4, 95, (1, 1, 1)), ((-.6, 3.0, 2.6), (-.8, .9, .6), 2.5, .3, 40, QUENTE)], lambda u: 0.),
    capo=(28, 66, 4., lambda u: mis((-1.55, .06, 1.35), (-1.50, .24, 1.37), sua(u)), lambda u: mis((.10, .80, .92), (.12, .90, .92), sua(u)), lambda u: [((3.4, -1.55 + 3.35 * sua(lim(u, -.10, .80)), 2.0), (.3, -.95 + 3.35 * sua(lim(u, -.10, .80)), .9), 4.4, .10, 15, (1, .93, .84)), ((0, .3 + 2.4 * u, 2.6), (0, .6 + .6 * u, .9), 4.2, .5, 52, (1, 1, 1))], lambda u: 0.),
    tras=(30, 120, 4.5, lambda u: mis((1.62, 6.10, .86), (1.42, 6.22, .83), sua(u)), lambda u: (.505, 4.66, .702), lambda u: [((3.4 - 5.2 * u, 6.2, 2.1), (.6, 4.6, .8), .30, 2.6, 34, FRIO), ((-2.6, 3.6, 2.6), (0, 4.4, .9), .3, 3, 45, QUENTE)], lambda u: 0.))
# enquadramento em pé (altura maior que largura): a lente vale para o lado maior, então cada plano tem câmera própria; o perfil vira vista de cima, com a luz correndo do porta-malas ao capô
PV = dict(
    perfil=(56, 50, 0, lambda u: mis((0, -1.10, 8.4), (0, -.80, 8.0), sua(u)), lambda u: mis((0, 2.15, .6), (0, 2.35, .6), sua(u)), lambda u: [((0, 7.0 - 8.4 * sua(lim(u, 0, .95)), 3.4), (0, 6.9 - 8.4 * sua(lim(u, 0, .95)), 0), 2.0, .18, 120, (1, 1, 1)), ((-3.4, 2.3, 1.5), (0, 2.3, .8), 8, .25, 46 * lim(u, .1, .5), FRIO), ((3.4, 2.3, 1.5), (0, 2.3, .8), 8, .25, 46 * lim(u, .1, .5), QUENTE)], lambda u: 0.),
    frente=(58, 47, 5.6, lambda u: mis((0, -4.90, .92), (0, -4.25, .96), sua(u)), lambda u: (0, 0, .60), PL['frente'][5], PL['frente'][6]),
    farol=(30, 85, 2.8, PL['farol'][3], lambda u: (-.575, -.02, .672), PL['farol'][5], PL['farol'][6]),
    grade=(18, 108, 3.5, PL['grade'][3], lambda u: mis((.350, -.02, .69), (.312, -.02, .69), sua(u)), PL['grade'][5], PL['grade'][6]),
    roda=(18, 64, 2.8, PL['roda'][3], PL['roda'][4], PL['roda'][5], PL['roda'][6]),
    capo=(28, 60, 4., lambda u: mis((-.62, -1.40, 1.70), (-.48, -1.32, 1.74), sua(u)), lambda u: mis((.02, .60, .90), (.04, .70, .90), sua(u)), lambda u, f=PL['capo'][5]: [f(u)[0], ((0, .75 + 1.15 * u, 2.6), (0, .72 + .29 * u, .9), 4.2, .09, 24, (1, 1, 1))], PL['capo'][6]),
    tras=(30, 98, 4.5, PL['tras'][3], PL['tras'][4], PL['tras'][5], PL['tras'][6]))
EXTRA = dict(farol=9, tras=9)     # quadros além do fim do movimento: a câmera já parou e a luz segue
USA = dict(farol=37, grade=15, roda=15, perfil=47, tras=38, frente=57, capo=28)     # quadros que a montagem usa
def prepara_plano(nome):
    [D.objects.remove(o) for o in list(D.objects) if o.type in ('LIGHT', 'CAMERA')]; n, mm, f, cam, alvo, luz, far = PL[nome]; nome == 'tras' and lanternas3d(); ls = [area(*q[:2], q[2], q[3], q[4], q[5]) for q in luz(0)]; co = camera(cam(0), alvo(0), mm, f or None); fx = [spot((s * .604, -.10, .688), (s * .50, -3.2, 0), 0, 62, .9, .05) for s in (-1, 1)] if nome in ('frente', 'farol') else []
    if PL['perfil'] is PV['perfil']: [setattr(q.inputs['Strength'], 'default_value', 0.) for q in bpy.context.scene.world.node_tree.nodes if q.type == 'BACKGROUND']      # em pé sobra fundo em volta do carro: fica preto, sem linha de horizonte
    def passo(u):
        for o, q in zip(ls, luz(u)): o.location = q[0]; o.rotation_euler = (Vector(q[1]) - Vector(q[0])).to_track_quat('-Z', 'Y').to_euler(); o.data.energy = q[4]
        loc, al = Vector(cam(min(u, 1))), Vector(alvo(min(u, 1))); z = (loc - al).normalized(); x = Vector((0, 0, 1)).cross(z).normalized(); co.location = loc; co.rotation_euler = Matrix((x, z.cross(x), z)).transposed().to_euler(); co.data.dof.focus_distance = (al - loc).length; acesos(far(u)); [setattr(o.data, 'energy', (95. if nome == 'frente' else 30.) * far(u)) or setattr(o.data, 'color', (1, .86, .66)) for o in fx]; [setattr(D.materials[q].node_tree.nodes['forca'].outputs[0], 'default_value', 1.35 * liga(u, .35, n / FPS)) for q in ('lv3', 'lb3') if nome == 'tras']; bpy.context.view_layer.update()
    return n, passo
def leve(sc, spp):
    c = sc.cycles; c.samples = spp; c.adaptive_threshold = .05; c.adaptive_min_samples = 8; c.max_bounces = 7; c.diffuse_bounces = 1; c.glossy_bounces = 4; c.transmission_bounces = 6; c.transparent_max_bounces = 6; c.sample_clamp_indirect = 4; c.seed = 3; c.use_animated_seed = False; sc.render.use_persistent_data = True; c.denoising_prefilter = 'FAST'; c.denoising_quality = 'BALANCED'; c.use_light_tree = False     # poucas luzes: sem a árvore sai igual (40 dB) em 25% menos tempo
def grava(sc, arq, w, h):
    r = sc.render; r.resolution_x, r.resolution_y, r.resolution_percentage = w, h, 100; i = r.image_settings
    if hasattr(i, 'media_type'): i.media_type = 'IMAGE'
    i.file_format = 'OPEN_EXR'; i.color_depth = '16'; i.exr_codec = 'DWAA' if 'DWAA' in i.bl_rna.properties['exr_codec'].enum_items else 'ZIP'; r.filepath = str(arq) + '.tmp.exr'; t = time.time(); bpy.ops.render.render(write_still=True); os.replace(str(arq) + '.tmp.exr', arq); print('>>', Path(arq).parent.name, Path(arq).stem, round(time.time() - t, 1), flush=True)
if __name__ == '__main__':
    pasta = Path(A_[0]); w, h, spp = (int(x) for x in A_[1:4]); PL.update(PV if h > w else {}); lista = [int(x) for x in A_[4].split(',')]; ini, passo_q = lista[0], int(A_[5]); sc = monta(); leve(sc, spp)
    for nome in A_[6:] or PL:
        n, passo = prepara_plano(nome); (pasta / nome).mkdir(parents=True, exist_ok=True)
        for i in (lista if passo_q == 0 else range(ini, min(n + EXTRA.get(nome, 0), USA[nome]), passo_q)):
            arq = pasta / nome / f'{i:04d}.exr'
            if arq.exists(): continue
            passo(i / (n - 1)); grava(sc, arq, w, h)

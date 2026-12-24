from cena import *
from a_marca import fundo_infinito
OUT = '04_BRINDES'
def bancada(cor='#141519', r=.55, y=7):
    m = ruido(mat('banc', cor, r), 1.6, .12, .03, 10, rough=(r - .16, r + .12)); ruido(m, 220, .05, .003); return fundo_infinito(m, y, 9, 60, 3)
def luzes(k=1, quente=True):
    area((-6, 1.5, 4.5), (0, 0, .6), 1.4, 6, 420 * k); area((6.5, 2.5, 3.5), (0, 0, .6), .8, 6, 260 * k, (1, .92, .8) if quente else (1, 1, 1)); area((0, 1.2, 7.5), (0, .2, 0), 5, 1.6, 300 * k); area((-1.5, -7, 3.5), (0, 0, .6), 3, 1.6, 260 * k)
def fundo_luz(y=6.4, k=260, z=1.2, x=0): spot((x, 2.6, 4.6), (x, y, z), k * 3, 75, 1, .4)
def decal_cil(img, r, larg, z0, z1, ang, material=None, n=64, cone=0, **k):
    """Aplicacao da arte sobre corpo cilindrico (ou levemente conico)."""
    a = larg / r; v, f = [], []
    for i in range(n + 1):
        t = ang - a / 2 + a * i / n
        for z in (z0, z1): rr = r + cone * (z - z0) + .0022; v.append((rr * math.cos(t), rr * math.sin(t), z))
    for i in range(n): f.append((2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1))
    o = malha('decal', v, f, material or decal(img, **k), True); uv = o.data.uv_layers.new()
    for i in range(n):
        for j, (a_, b_) in enumerate([(i, 0), (i + 1, 0), (i + 1, 1), (i, 1)]): uv.data[i * 4 + j].uv = (a_ / n, b_)
    return o
def tubo(nome, pts, raio, m, fecha=False, tipo='NURBS', perfil=None):
    cu = D.curves.new(nome, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = raio; cu.bevel_resolution = 8; cu.resolution_u = 24; cu.use_fill_caps = True; s = cu.splines.new(tipo)
    if tipo == 'NURBS':
        s.points.add(len(pts) - 1)
        for p, c in zip(s.points, pts): p.co = (*c, 1)
        s.use_endpoint_u = not fecha; s.order_u = 4; s.use_cyclic_u = fecha
    else:
        s.points.add(len(pts) - 1)
        for p, c in zip(s.points, pts): p.co = (*c, 1)
        s.use_cyclic_u = fecha
    if perfil: cu.bevel_mode = 'OBJECT'; cu.bevel_object = perfil
    cu.materials.append(m); return add(D.objects.new(nome, cu))
def elipse_perfil(a, b):
    cu = D.curves.new('perf', 'CURVE'); s = cu.splines.new('BEZIER'); s.bezier_points.add(3); s.use_cyclic_u = True
    for p, c in zip(s.bezier_points, [(a, 0, 0), (0, b, 0), (-a, 0, 0), (0, -b, 0)]): p.co = c; p.handle_left_type = p.handle_right_type = 'AUTO'
    o = add(D.objects.new('perf', cu)); o.hide_render = True; return o
def toro(R, r, m, loc=(0, 0, 0), rot=(0, 0, 0), sc=(1, 1, 1)):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=96, minor_segments=24, location=loc, rotation=rot); o = bpy.context.object; o.scale = sc; o.data.materials.append(m); o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons)); return o
def prop(comp): return mtc.proporcao(comp)
def girar(objs, ang, loc):
    p = add(D.objects.new('g', None))
    for o in objs:
        if o.parent is None: o.parent = p
    p.rotation_euler[2] = ang; p.location = loc; return p
def caneca(loc, ang, corpo, interno, comp, esq, larg=.52, alca=math.pi, zc=.5, frente=-math.pi / 2):
    ant = set(D.objects); r, h, e = .41, .96, .04
    perf = arred([(0, .015), (r - .05, .015), (r - .04, 0), (r - .02, 0), (r, .03), (r, h), (r - e, h), (r - e, .07), (0, .06)], [0, .01, .01, .02, .02, .02, .02, .08, 0]); 
    c = torno('caneca', perf, corpo); c.data.materials.append(interno)
    for p in c.data.polygons:
        x, y, z = p.center
        if math.hypot(x, y) < r - e * .55 and z > .03: p.material_index = 1
    a = alca; d = Vector((math.cos(a), math.sin(a), 0)); P = [d * (r - .02) + Vector((0, 0, .80)), d * (r + .10) + Vector((0, 0, .82)), d * (r + .27) + Vector((0, 0, .78)), d * (r + .31) + Vector((0, 0, .50)), d * (r + .24) + Vector((0, 0, .24)), d * (r + .09) + Vector((0, 0, .19)), d * (r - .02) + Vector((0, 0, .21))]
    tubo('alca', [tuple(p) for p in P], 0, corpo, perfil=elipse_perfil(.036, .062))
    al = larg / prop(comp); decal_cil(png(f'cn_{comp}_{esq}', comp, esq), r, larg, zc - al / 2, zc + al / 2, frente, rough=.3)
    return girar([o for o in D.objects if o not in ant], ang, loc)
def canecas():
    limpar(); bancada(); luzes(.95); fundo_luz(k=200)
    pt = ruido(mat('cer', '#0B0C0E', .5, coat=.15, coatr=.35), 600, .05, .002); inn = mat('inn', '#B79A62', .28, .85); br = mat('cb', '#ECEBE6', .22, coat=.6, coatr=.08); ib = mat('ib', '#15161A', .3, coat=.5)
    caneca((-.52, -.10, 0), .0, pt, inn, 'principal', 'prata', .54, math.radians(168)); caneca((.62, .42, 0), .18, br, ib, 'simbolo', 'grafite', .40, math.radians(14), .52)
    camera((-.05, -6.6, 1.55), (.04, 0, .49), 86, 5, (-.5, -.5, .5)); render(f'{OUT}/mockup_canecas_ceramica.jpg', 1800, 1200)
def termicos():
    limpar(); bancada(); luzes(1.15); fundo_luz(k=230, z=2)
    pt = ruido(mat('pint', '#0D0E10', .46, .0, coat=.2, coatr=.3), 700, .07, .0015); aco = escovado('aco', '#C9CCD0', .22, (1, 1, 90)); gr = ruido(mat('gr', '#25282D', .45), 700, .06, .0015); O = mat('o', '#C6A66A', .22, 1); pl = mat('pl', '#0A0A0B', .35)
    # garrafa
    torno('garrafa', arred([(0, 0), (.35, 0), (.36, .02), (.36, 1.86), (.24, 2.16), (.24, 2.22), (0, 2.22)], [0, .02, .02, .22, .12, .01, 0], 10), pt); torno('anel', [(.243, 2.20), (.252, 2.20), (.252, 2.235), (.243, 2.235)], O); torno('tampa', arred([(0, 2.235), (.25, 2.235), (.25, 2.62), (0, 2.62)], [0, .012, .03, 0]), aco)
    a = decal(png('g1', 'tipografico', 'prata'), rough=.25); decal_cil(None, .36, .30, 0, 1, 0, a).hide_render = True
    # logo vertical: simbolo + nome
    al = .34 / prop('compacto'); decal_cil(png('g2', 'compacto', 'prata'), .36, .34, .98 - al / 2, .98 + al / 2, -math.pi / 2, rough=.25)
    ob1 = [o for o in D.objects if o.type == 'MESH' and o.name.split('.')[0] in ('garrafa', 'anel', 'tampa', 'decal')]; girar(ob1, 0, (-1.02, .25, 0))
    # copo termico (tumbler)
    ant = set(D.objects); r0, r1, h = .31, .405, 1.62; torno('copo', arred([(0, 0), (r0 - .02, 0), (r0, .02), (r1, h), (r1 - .02, h + .01), (0, h + .01)], [0, .02, .02, .01, .01, 0]), gr); torno('aro', [(r1 - .003, h - .05), (r1 + .006, h - .05), (r1 + .007, h + .015), (r1 - .03, h + .02)], aco); torno('tp', arred([(0, h + .02), (r1 - .035, h + .02), (r1 - .03, h + .08), (0, h + .08)], [0, .01, .02, 0]), pl)
    al = .46 / prop('horizontal'); z = .92; k = (r1 - r0) / h; decal_cil(png('g3', 'horizontal', 'prata'), r0 + k * (z - al / 2) + .002, .5, z - al / 2, z + al / 2, -math.pi / 2, cone=k, rough=.25); girar([o for o in D.objects if o not in ant], 0, (.10, -.25, 0))
    # caneca termica com alca
    ant = set(D.objects); r, h = .39, 1.05; torno('ct', arred([(0, 0), (r - .03, 0), (r - .02, .03), (r, .06), (r, h), (0, h)], [0, .01, .02, .02, .02, 0]), pt); torno('base', [(r - .028, .0), (r - .012, .0), (r - .008, .055), (r - .02, .06)], aco); torno('aro', [(r - .01, h - .02), (r + .006, h - .02), (r + .006, h + .03), (r - .03, h + .035)], aco); torno('tp', arred([(0, h + .03), (r - .03, h + .03), (r - .03, h + .11), (0, h + .11)], [0, .01, .02, 0]), pl)
    d = Vector((math.cos(.12), math.sin(.12), 0)); tubo('alca', [tuple(d * a + Vector((0, 0, b))) for a, b in [(r - .02, .90), (r + .10, .92), (r + .28, .88), (r + .31, .55), (r + .25, .24), (r + .1, .20), (r - .02, .22)]], 0, pt, perfil=elipse_perfil(.03, .07))
    al = .36 / prop('simbolo'); decal_cil(png('g4', 'simbolo', 'prata'), r, .36, .55 - al / 2, .55 + al / 2, -math.pi / 2, rough=.25); girar([o for o in D.objects if o not in ant], 0, (1.14, .05, 0))
    camera((.05, -10.6, 1.9), (.10, 0, 1.25), 82, 5.6, (0, -.4, 1)); render(f'{OUT}/mockup_termicos.jpg', 1800, 1200)
def placa_arred(nome, w, h, e, r, m, bev=.012, furo=None):
    from arte import rret
    f = rret(-w / 2, -h / 2, w, h, r)
    if furo: f = f + mtc.inverter(mtc.circ(*furo))
    return forma3d(f, nome, m, e, bev)
def corrente(p0, p1, n, m, R=.05, r=.011):
    a, b = Vector(p0), Vector(p1); q = (b - a).to_track_quat('X', 'Z')
    for i in range(n):
        t = (i + .5) / n; o = toro(R, r, m, a.lerp(b, t)); o.scale = (1.35, .85, 1); o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = q @ mathutils.Euler((math.pi / 2 * (i % 2) + .3, 0, 0)).to_quaternion()
def chaveiros():
    limpar(); m = ruido(mat('ard', '#131417', .5), 2.2, .5, .06, 12, rough=(.32, .62)); ruido(m, 90, .12, .006); plano('p', 30, 30, m)
    area((-5, 3, 4), (0, 0, 0), 1.2, 6, 300); area((5, 2.5, 3), (0, 0, 0), .8, 5, 170, (1, .92, .8)); area((0, 4.5, 6), (0, 0, 0), 6, 1.2, 230); area((0, -6, 4), (0, 0, 0), 5, .8, 60)
    aco = escovado('aco', '#D2D5D9', .24, (90, 1, 1)); O = mat('o', '#C6A66A', .22, 1); esm = mat('esm', '#08090B', .18, coat=.8, coatr=.05); cr = mat('cr', '#DADDE1', .12, 1)
    # 1: placa de aco com esmalte preto e simbolo em relevo
    ant = set(D.objects); W, Hh = 1.05, .62; placa_arred('pl', W, Hh, .07, .09, aco, .012, (-W / 2 + .0, 0, .001) if False else None).location.z = .035; placa_arred('es', W - .10, Hh - .10, .012, .055, esm, .002).location.z = .073
    p = marca3d('simbolo', .56, mprata(aco, O), .022, .003); p.location = (0, 0, .079)
    placa_arred('orelha', .22, .22, .05, .10, aco, .01).location = (-W / 2 - .05, 0, .03); toro(.075, .012, cr, (-W / 2 - .13, 0, .05), (math.pi / 2.3, 0, .2)); corrente((-W / 2 - .21, 0, .035), (-W / 2 - .62, .10, .035), 5, cr); toro(.24, .016, cr, (-W / 2 - .86, .17, .026)); toro(.24, .016, cr, (-W / 2 - .855, .165, .05), (.05, .04, 0))
    g1 = [o for o in D.objects if o not in ant]; girar(g1, math.radians(-14), (-.10, .52, 0))
    # 2: recorte do proprio simbolo em aco macico
    ant = set(D.objects); b = forma3d(contorno_simbolo(), 'base', esm, .05, .006, 1 / 240 * .98); b.location = (-.49, .245, .025); p = marca3d('simbolo', .9, mprata(aco, O), .06, .008); p.location = (0, 0, .05)
    toro(.07, .012, cr, (.415, .30, .06), (math.pi / 2.4, 0, .6)); corrente((.47, .36, .035), (.80, .62, .035), 5, cr); toro(.24, .016, cr, (.97, .78, .026)); toro(.24, .016, cr, (.975, .785, .05), (.04, -.05, 0)); girar([o for o in D.objects if o not in ant], math.radians(8), (.02, -.52, 0))
    camera((.12, -2.6, 4.6), (-.12, .02, .02), 72, 5.6, (0, -.1, .06)); render(f'{OUT}/mockup_chaveiro_metalico.jpg', 1800, 1200)
def contorno_simbolo():
    """Contorno externo unico do simbolo (com 7 unidades de borda) para pecas inteiras."""
    import pathops
    k, W, Hh, m = 30, 240, 120, 8
    return mtc.poli((k - m * .8, -m), (k + 44 + m * .45, -m), (120, 46 - m * .9 - 4), (W - k - 44 - m * .45, -m), (W - k + m * .8, -m), (W + m * 1.3, Hh + m), (W - 36 - m * .8, Hh + m), (W - 58, 78), (120, 90 + m * 1.2), (58, 78), (36 + m * .8, Hh + m), (-m * 1.3, Hh + m))
def chaveiro_borracha():
    limpar(); m = ruido(mat('ard', '#1A1C20', .6), 3, .35, .05, 12, rough=(.45, .7)); ruido(m, 120, .1, .005); plano('p', 30, 30, m)
    area((-5, 2, 4), (0, 0, 0), 1.4, 6, 320); area((5, 3, 3), (0, 0, 0), .8, 5, 150, (1, .92, .8)); area((0, 4.5, 6), (0, 0, 0), 6, 1.2, 200); area((0, -5, 5), (0, 0, 0), 5, 1, 70)
    bor = ruido(mat('pvc', '#0E0F11', .62, sheen=.15), 500, .10, .003); bor2 = ruido(mat('pvc2', '#1D1F23', .6), 500, .08, .003); S_ = ruido(mat('ps', '#B9BEC4', .5), 500, .06, .002); O = ruido(mat('po', '#BE9C5E', .5), 500, .06, .002); cr = mat('cr', '#DADDE1', .12, 1)
    ant = set(D.objects); W, Hh = 1.25, .62; placa_arred('b1', W, Hh, .075, .15, bor, .03).location.z = .038
    from arte import rret; f = rret(-W / 2 + .045, -Hh / 2 + .045, W - .09, Hh - .09, .115) + mtc.inverter(rret(-W / 2 + .06, -Hh / 2 + .06, W - .12, Hh - .12, .10)); forma3d(f, 'fio', O, .02, .003).location.z = .078
    p = marca3d('compacto', .56, mprata(S_, O), .028, .006); p.location = (.05, 0, .074); placa_arred('orelha', .26, .24, .06, .11, bor, .02).location = (-W / 2 - .07, 0, .032)
    toro(.085, .013, cr, (-W / 2 - .15, 0, .05), (math.pi / 2.3, 0, .2)); corrente((-W / 2 - .23, 0, .035), (-W / 2 - .62, -.12, .035), 5, cr); toro(.25, .016, cr, (-W / 2 - .86, -.20, .026)); toro(.25, .016, cr, (-W / 2 - .865, -.205, .05), (.05, .04, 0)); girar([o for o in D.objects if o not in ant], math.radians(12), (.24, .05, 0))
    camera((.0, -2.5, 3.9), (-.20, .0, .03), 72, 5.6, (.2, 0, .07)); render(f'{OUT}/mockup_chaveiro_emborrachado.jpg', 1800, 1200)
def caderno():
    limpar(); m = ruido(mat('ard', '#101114', .45), 1.8, .3, .05, 12, rough=(.3, .58)); ruido(m, 90, .08, .005); plano('p', 40, 40, m)
    area((-7, 3, 5), (0, 0, 0), 1.6, 7, 560); area((6, 4, 3.5), (0, 0, 0), .8, 6, 260, (1, .92, .8)); area((0, 6, 8), (0, 0, 0), 7, 1.4, 380); area((0, -8, 6), (0, 0, 0), 6, 1.4, 260)
    cour = ruido(mat('couro', '#111215', .52, spec=.4), 75, .5, .006, 3); pag = mat('pag', '#E9E6DE', .8); O = mat('o', '#C6A66A', .25, 1); el = ruido(mat('el', '#1A1B1E', .7), 400, .2, .002)
    ant = set(D.objects); W, Hh = 1.48, 2.1; placa_arred('c1', W, Hh, .02, .07, cour, .008).location.z = .012; placa_arred('mi', W - .05, Hh - .06, .13, .05, pag, .001).location = (-.012, 0, .087); placa_arred('c2', W, Hh, .022, .07, cour, .009).location.z = .163; caixa('lomb', -W / 2 + .02, 0, .087, .05, Hh - .02, .15, cour, .015)
    caixa('elast', W / 2 - .17, 0, .088, .055, Hh + .016, .186, el, .006); caixa('fita', -.35, -Hh / 2 - .10, .10, .05, .34, .004, O)
    p = marca3d('simbolo', .60, lambda n: O if n in mtc._OURO else mat('hs', '#D4D7DB', .2, 1), .003, .0005); p.location = (-.04, .12, .1735); q = marca3d('tipografico', .5, lambda n: mat('hs2', '#D4D7DB', .24, 1) if n != 'triangulo' else O, .002, .0003); q.location = (-.04, -.80, .1735)
    girar([o for o in D.objects if o not in ant], math.radians(-9), (-.42, .05, 0))
    # caneta metalica
    ant = set(D.objects); pt = mat('lac', '#0B0B0D', .2, coat=1, coatr=.05); perf = arred([(0, 0), (.012, 0), (.018, .05), (.045, .22), (.052, .70), (.052, .74)], [0, .003, .01, .05, .1, 0]); torno('ponta', perf[:8], O); torno('corpo', arred([(.018, .05), (.045, .22), (.052, .70)], [0, .05, 0]), pt); torno('anel', [(.05, .70), (.056, .70), (.056, .745), (.05, .745)], O); torno('tampa', arred([(.052, .745), (.054, 1.38), (.045, 1.42), (0, 1.42)], [0, .01, .02, 0]), pt); torno('topo', arred([(0, 1.42), (.04, 1.42), (.04, 1.45), (0, 1.45)], [0, .005, .01, 0]), O); caixa('clip', 0, .072, 1.16, .026, .012, .48, O, .005); caixa('clip2', 0, .058, 1.385, .026, .03, .03, O, .004)
    # gravacao
    a = decal(png('pen', 'tipografico', 'prata'), rough=.2, metal=1); w = .34; al = w / prop('tipografico'); v = [(-al / 2, .0535, .84), (al / 2, .0535, .84), (al / 2, .0535, .84 + w), (-al / 2, .0535, .84 + w)]
    g = [o for o in D.objects if o not in ant]; pp = girar(g, 0, (0, 0, 0)); pp.rotation_euler = (math.pi / 2, 0, 0); pai = add(D.objects.new('pc', None)); pp.parent = pai; pai.location = (.78, .72, .058); pai.rotation_euler = (0, 0, math.radians(14)); pp.rotation_euler = (math.radians(90), 0, 0)
    camera((.35, -4.4, 6.4), (.0, -.05, .05), 74, 6.3, (-.4, 0, .17)); render(f'{OUT}/mockup_caderno_caneta.jpg', 1800, 1200)
def peca_plana(nome, img, w, h, e=.006, verso='#0B0C0E', rough=.5, loc=(0, 0, 0), rz=0, curva=0, coat=0, ry=0):
    """Impresso plano (cartao, folha, etiqueta) com espessura real e textura da arte-final."""
    n = 24 if curva else 1; m = ruido(mat(nome, '#FFFFFF', rough, coat=coat, coatr=.25), 420, .035, .002); tex(m, img, ext='EXTEND'); b = mat(nome + 'b', verso, .6); v, f = [], []
    Z = lambda x, t: t + curva * (2 * x / w) ** 2
    for i in range(n + 1):
        x = -w / 2 + w * i / n
        for y in (-h / 2, h / 2): v += [(x, y, Z(x, e)), (x, y, Z(x, 0))]
    for i in range(n):
        a = i * 4; f += [(a, a + 4, a + 6, a + 2), (a + 1, a + 3, a + 7, a + 5), (a, a + 1, a + 5, a + 4), (a + 2, a + 6, a + 7, a + 3)]
    f += [(0, 2, 3, 1), (n * 4, n * 4 + 1, n * 4 + 3, n * 4 + 2)]; o = malha(nome, v, f, m); o.data.materials.append(b); uv = o.data.uv_layers.new()
    for p in o.data.polygons:
        p.material_index = 0 if p.index % 4 == 0 and p.index < 4 * n else 1
        for l in p.loop_indices: c = o.data.vertices[o.data.loops[l].vertex_index].co; uv.data[l].uv = ((c.x + w / 2) / w, (c.y + h / 2) / h)
    o.location = loc; o.rotation_euler = (0, ry, rz); return o
def arte_png(nome, a, px=2400): return a.png(TMP / f'{nome}_{os.getpid()}.png', px)
import importlib.util as _iu
def _pap(): sp = _iu.spec_from_file_location('pg', str(Path(__file__).resolve().parent.parent / '06_papelaria_grafica.py')); m = _iu.module_from_spec(sp); sp.loader.exec_module(m); return m
def sacola_geo(w, h, p, m, loc, rz, frente, corda, aberta=.0):
    """Sacola de papel com fole, vinco frontal e alca de cordao."""
    ant = set(D.objects); a, b = w / 2, p / 2; t = .012
    V = [(-a, -b, 0), (a, -b, 0), (a, b, 0), (-a, b, 0), (-a, -b, h), (a, -b, h), (a, b, h), (-a, b, h), (a - .0, 0, 0), (a - p * .16, 0, h), (-a, 0, 0), (-a + p * .16, 0, h)]
    o = malha('sac', V, [(0, 1, 5, 4), (2, 3, 7, 6), (1, 8, 9, 5), (8, 2, 6, 9), (3, 10, 11, 7), (10, 0, 4, 11), (0, 3, 2, 1)], m); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = t
    aL = w * .5; al = aL / prop(frente); d = plano('dec', aL, al, decal(png('sc_' + frente, frente, 'prata'), rough=.25, metal=.6), (0, -b - .004, h * .50), (math.pi / 2, 0, 0))
    for y in (-b, b): tubo('alca', [(-w * .2, y - .01, h - .12), (-w * .2, y - .012, h + .12), (-w * .15, y * .9, h + .55), (0, y * .85, h + .68), (w * .15, y * .9, h + .55), (w * .2, y - .012, h + .12), (w * .2, y - .01, h - .12)], .022, corda)
    for x in (-w * .2, w * .2): toro(.035, .010, mat('ilh', '#C6A66A', .25, 1), (x, -b - .008, h - .12), (math.pi / 2, 0, 0))
    return girar([o for o in D.objects if o not in ant], rz, loc)
def sacola():
    limpar(); bancada(); luzes(1.5); fundo_luz(k=260, z=2.2)
    pp = ruido(mat('pap', '#0D0E10', .62), 240, .10, .003); ruido(pp, 2.2, .10, .03); cd = ruido(mat('cd', '#A98B55', .7), 300, .5, .006)
    sacola_geo(2.2, 2.9, .9, pp, (-.55, .3, 0), math.radians(16), 'principal', cd); sacola_geo(1.35, 1.7, .6, pp, (1.45, -.35, 0), math.radians(-14), 'simbolo', cd)
    camera((.1, -13.0, 2.4), (.18, 0, 1.74), 74, 6.3, (0, -.4, 1.4)); render(f'{OUT}/mockup_sacolas.jpg', 1800, 1200)
def kit():
    P = _pap(); limpar(); m = ruido(mat('ard', '#131417', .5), 1.6, .3, .05, 12, rough=(.35, .6)); ruido(m, 90, .08, .005); plano('p', 60, 60, m)
    area((-8, 3, 6), (0, 0, 0), 2, 8, 820); area((7, 4, 4), (0, 0, 0), 1, 7, 330, (1, .92, .8)); area((0, 7, 9), (0, 0, 0), 8, 1.6, 520); area((0, -9, 8), (0, 0, 0), 7, 2, 420)
    cx = ruido(mat('cx', '#0C0D0F', .6), 260, .12, .003); es = ruido(mat('esp', '#17181B', .95), 340, .5, .006); aco = escovado('aco', '#D2D5D9', .24, (90, 1, 1)); O = mat('o', '#C6A66A', .22, 1); cr = mat('cr', '#DADDE1', .12, 1); esm = mat('esm', '#08090B', .3)
    W, H_, Z, t = 3.2, 2.3, .55, .045
    for a in [(0, 0, t / 2, W, H_, t), (-W / 2, 0, Z / 2, t, H_, Z), (W / 2, 0, Z / 2, t, H_, Z), (0, -H_ / 2, Z / 2, W + t, t, Z), (0, H_ / 2, Z / 2, W + t, t, Z)]: caixa('cx', *a, cx, .008)
    esp = caixa('espuma', 0, 0, .19, W - t - .01, H_ - t - .01, .30, es, .02)
    ag, re, ad = P.agradecimento(), P.revisao(), P.adesivos(); s = 1.0
    peca_plana('ag', arte_png('k1', ag[0]), 1.48, 1.05, .008, loc=(-.72, .46, .345)); peca_plana('rv', arte_png('k2', re[0]), .85, .54, .008, loc=(-1.03, -.62, .345)); peca_plana('ad', arte_png('k3', ad[0]), 1.0, .4, .003, rough=.22, loc=(.93, .78, .345), coat=.6)
    a = arte_png('k4', ad[1]); dm = decal(a, rough=.22); 
    esfera = malha('circ', [(math.cos(i * math.pi / 48) * .3, math.sin(i * math.pi / 48) * .3, 0) for i in range(96)], [tuple(range(96))], None); mm = mat('circ', '#FFFFFF', .22, coat=.6); tex(mm, a, ext='EXTEND'); esfera.data.materials.append(mm); uv = esfera.data.uv_layers.new()
    for l in esfera.data.loops: c = esfera.data.vertices[l.vertex_index].co; uv.data[l.index].uv = (c.x / .6 + .5, c.y / .6 + .5)
    esfera.location = (.02 - .02, -.62, .350)
    ant = set(D.objects); b = forma3d(contorno_simbolo(), 'base', esm, .05, .006, 1 / 240 * .86); b.location = (-.43, .215, .025); marca3d('simbolo', .79, mprata(aco, O), .05, .007).location = (0, 0, .05); toro(.07, .012, cr, (.36, .27, .06), (math.pi / 2.4, 0, .6)); corrente((.40, .32, .035), (.52, .56, .035), 3, cr); toro(.20, .015, cr, (.60, .74, .026)); toro(.20, .015, cr, (.605, .745, .05), (.04, -.05, 0)); girar([o for o in D.objects if o not in ant], math.radians(-4), (.92, -.42, .345))
    # tampa apoiada
    ant = set(D.objects); caixa('tp', 0, 0, .09, W + .12, H_ + .12, .30, cx, .02); q = marca3d('principal', 1.5, lambda n: O if n in mtc._OURO else mat('hs', '#D4D7DB', .2, 1), .004, .0005); q.location = (0, 0, .2405); girar([o for o in D.objects if o not in ant], math.radians(7), (-.75, 2.95, .06))
    camera((.35, -7.4, 9.6), (-.16, 1.05, .1), 72, 8, (0, 0, .35)); render(f'{OUT}/mockup_kit_entrega.jpg', 1800, 1350)
def cartoes():
    P = _pap(); limpar(); m = ruido(mat('ard', '#0F1013', .5), 1.7, .4, .05, 12, rough=(.3, .58)); ruido(m, 90, .1, .005); plano('p', 40, 40, m)
    area((-5, 3, 4), (0, 0, 0), 1.4, 6, 340); area((5, 2.5, 3), (0, 0, 0), .8, 5, 150, (1, .92, .8)); area((0, 4.5, 6), (0, 0, 0), 6, 1.2, 230); area((0, -5, 6), (0, 0, 0), 5, 1.4, 170)
    f, v = P.cartao(); a, b = arte_png('c1', f, 3000), arte_png('c2', v, 3000); import random; random.seed(4)
    for i in range(14): peca_plana('p1', a, .9, .5, .0055, loc=(-.34 + random.uniform(-.004, .004), .20 + random.uniform(-.004, .004), i * .0062), rz=math.radians(14 + random.uniform(-.5, .5)))
    for i in range(3): peca_plana('p2', b, .9, .5, .0055, loc=(.42 - i * .012, -.28 + i * .006, .001 + i * .0062), rz=math.radians(-9 + i * 2.4))
    camera((.12, -1.9, 2.35), (.05, .0, .04), 57, 7, (.1, -.1, .05)); render('06_PAPELARIA/mockup_cartao_visita.jpg', 1800, 1200)
def papelaria():
    P = _pap(); limpar(); m = ruido(mat('ard', '#141518', .55), 1.1, .3, .06, 12, rough=(.38, .62)); ruido(m, 80, .08, .006); plano('p', 80, 80, m)
    area((-10, 4, 7), (0, 0, 0), 2, 9, 1100); area((9, 5, 5), (0, 0, 0), 1.2, 8, 380, (1, .92, .8)); area((0, 9, 11), (0, 0, 0), 9, 2, 600); area((0, -9, 10), (0, 0, 0), 8, 2, 330)
    t = arte_png('t1', P.timbrado()[0], 2200); e = P.envelope(); ef, ev = arte_png('e1', e[0]), arte_png('e2', e[1]); c = P.cartao(); g = P.agradecimento()
    peca_plana('tb', t, 2.1, 2.97, .003, '#F2F2EF', .7, (-1.05, .25, 0), math.radians(8)); peca_plana('tb2', arte_png('t2', P.timbrado()[0], 2200), 2.1, 2.97, .003, '#F2F2EF', .7, (-1.0, .22, .005), math.radians(5.5)) if False else None
    peca_plana('ev', ev, 2.29, 1.14, .012, rough=.55, loc=(1.42, 1.18, 0), rz=math.radians(8)); peca_plana('ef', ef, 2.29, 1.14, .012, '#F2F2EF', .65, (1.62, .30, .013), math.radians(8))
    peca_plana('c1', arte_png('c1', c[0]), .9, .5, .02, loc=(.72, -.92, .0), rz=math.radians(8)); peca_plana('c2', arte_png('c2', c[1]), .9, .5, .02, loc=(1.72, -.78, .0), rz=math.radians(8)); peca_plana('g', arte_png('g', g[0]), 1.48, 1.05, .012, loc=(-2.95, -.35, 0), rz=math.radians(8)); peca_plana('g2', arte_png('gv', g[1]), 1.48, 1.05, .012, '#F2F2EF', .65, loc=(-3.08, .82, 0), rz=math.radians(8))
    camera((-.3, -4.2, 11.6), (-.52, .20, 0), 60, 8); render('06_PAPELARIA/mockup_papelaria_conjunto.jpg', 2100, 1300)
if __name__ == '__main__': executar(dict(canecas=canecas, termicos=termicos, chaveiros=chaveiros, borracha=chaveiro_borracha, caderno=caderno, sacola=sacola, kit=kit, cartoes=cartoes, papelaria=papelaria))

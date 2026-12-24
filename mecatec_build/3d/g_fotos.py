"""Banco de imagens tecnico: componentes modelados e fotografados no estudio virtual (sem marcas de terceiros)."""
from cena import *
from b_brindes import tubo, toro, bancada, luzes, fundo_luz, placa_arred
from shapely.geometry import Polygon as SP, Point as PT, box as SB, LineString as LS
from shapely import affinity as AF
from shapely.ops import unary_union as UU
OUT = '02_IDENTIDADE_VISUAL/DIRECAO_FOTOGRAFICA'
rad = math.radians
# ---------- ajudantes
def sh(pol, nome, m, prof, bev=.006, z=0):
    """Poligono shapely (com furos) para solido chanfrado, base em z."""
    ps = list(pol.geoms) if hasattr(pol, 'geoms') else [pol]; c = []
    for p in ps:
        for r in [p.exterior, *p.interiors]: q = [(x, -y) for x, y in list(r.coords)[:-1]]; c.append([q[0]] + [('L', t) for t in q[1:]])
    o = forma3d(mtc.Forma(c), nome, m, prof, bev, 1, 2); o.location.z = z + prof / 2; return o
def hexag(r, rot=0): return SP([(r * math.cos(rad(60 * i + rot)), r * math.sin(rad(60 * i + rot))) for i in range(6)])
def grupo(ant, nome='g', loc=(0, 0, 0), rot=(0, 0, 0), esc=1):
    p = add(D.objects.new(nome, None))
    for o in list(D.objects):
        if o not in ant and o is not p and o.parent is None: o.parent = p
    p.location = loc; p.rotation_euler = rot; p.scale = (esc,) * 3; return p
def paraf(x, y, z, r, m, h=None, arr=True):
    """Parafuso sextavado com arruela, eixo z."""
    h = h or r * .62; o = [sh(hexag(r, 11 * x * 7), 'pf', m, h, r * .07, z + r * .12)]
    if arr: o.append(torno('ar', arred([(0, 0), (r * 1.22, 0), (r * 1.22, r * .14), (0, r * .14)], [0, .003, .003, 0]), m, 48))
    for q in o[1:]: q.location = (0, 0, z)
    for q in o: q.location.x += x; q.location.y += y
    return o
def fund(cor='#A4A8AD', r=.5): m = mat('fund', cor, r, 1); ruido(m, 26, .35, .012, 8, rough=(r - .1, r + .14)); return ruido(m, 150, .3, .004)
def usin(cor='#D3D6DA', r=.2, eixo=(1, 1, 70)): return escovado('usin', cor, r, eixo, .06)
def caracol(R0, r0, r1, sec, n=140, zc=0, saida=1.0, esp=0, a0=0, sent=1):
    """Voluta: secao circular crescente ao longo de 360 graus e bocal tangencial."""
    V, F, k = [], [], 28; S = []
    for i in range(n + 1):
        t = i / n; r = r0 + (r1 - r0) * t; a = a0 + sent * 2 * math.pi * t; R = R0 + r; S.append((Vector((R * math.cos(a), R * math.sin(a), zc)), Vector((math.cos(a), math.sin(a), 0)), r))
    c, e, r = S[-1]; tg = Vector((-math.sin(a0), math.cos(a0), 0)) * sent
    for i in range(1, 13): S.append((c + tg * saida * i / 12, e, r + (.03 * i / 12)))
    for c, e, r in S:
        for j in range(k): b = 2 * math.pi * j / k; V.append(c + e * r * math.cos(b) + Vector((0, 0, 1)) * r * math.sin(b))
    for i in range(len(S) - 1):
        for j in range(k): F.append((i * k + j, i * k + (j + 1) % k, (i + 1) * k + (j + 1) % k, (i + 1) * k + j))
    F.append(tuple(range(k))); o = malha('vol', V, F, sec, True); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free(); return o, S[-1], tg
def anel_boca(c, d, r, m, larg=.10, sob=.035, furo=.05):
    """Reforco na ponta do bocal (rebordo) com furo escuro."""
    o = torno('boca', arred([(r - furo, -larg), (r + sob, -larg), (r + sob, 0), (r - furo, 0), (r - furo - .01, -.5)], [0, .02, .02, .02, 0]), m, 64); o.location = c; o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = Vector(d).to_track_quat('Z', 'Y'); return o
def rotor(m, porca, n=6):
    """Rotor compressor com pas principais e divisoras, curvatura meridional e saida inclinada para tras."""
    cub = lambda s: (.085 + .30 * s ** 2.2, .46 - .36 * (1 - (1 - s) ** 1.9)); cap = lambda s: (.262 + .125 * s ** 2.6, .43 - .235 * (1 - (1 - s) ** 1.7))
    torno('cubo', [(0, .53), (.045, .53), (.07, .50)] + [cub(i / 30) for i in range(31)] + [(.388, .085), (.385, .06), (0, .06)], m, 128)
    for q in range(2 * n):
        div = q % 2; s0 = .34 if div else 0; V, F, ns, nh = [], [], 34, 10; b = 2 * math.pi * q / (2 * n)
        for i in range(ns + 1):
            s = s0 + (1 - s0) * i / ns; (r0, z0), (r1, z1) = cub(s), cap(s)
            for j in range(nh + 1):
                h = j / nh; r, z = r0 + (r1 - r0) * h, z0 + (z1 - z0) * h; a = b + (.45 + .65 * h) * (1 - s) ** 1.8 - .42 * s ** 2.2; V.append((r * math.cos(a), r * math.sin(a), z))
        for i in range(ns):
            for j in range(nh): p = i * (nh + 1) + j; F.append((p, p + 1, p + nh + 2, p + nh + 1))
        o = malha('pa', V, F, m, True); so = o.modifiers.new('s', 'SOLIDIFY'); so.thickness = .011; so.offset = 0
    sh(hexag(.062), 'porca', porca, .07, .006, .51); torno('eixo', arred([(0, .64), (.026, .64), (.026, .5)], [0, .006, 0]), m, 32)
def turbo_geo():
    al, fe, aco, zin = fund(), fund('#4A4643', .62), usin(), mat('zin', '#C6A66A', .3, 1); ru = usin('#DDE0E4', .13, (60, 60, 60)); esc = mat('esc', '#050506', .8)
    # carcaca compressora
    _, (c, e, r), tg = caracol(.56, .10, .27, al, zc=.02, saida=.95, a0=rad(200)); anel_boca(c, tg, r, al)
    torno('front', arred([(.408, .10), (.405, .30), (.405, .44), (.455, .62), (.455, .86), (.515, .86), (.53, .84), (.53, .72), (.50, .68), (.50, .40), (.60, .27), (.80, .18), (.80, -.12), (.56, -.24), (.42, -.24)], [0, .02, .03, .05, .02, .012, .012, .015, .03, .06, .08, .05, .05, .02, 0]), al, 160)
    torno('usinado', arred([(.4555, .70), (.4555, .863), (.512, .863)], [0, .012, 0]), aco, 160); torno('contorno', [(.405, .44), (.398, .40), (.392, .30), (.40, .20), (.43, .15)], aco, 160); rotor(ru, zin)
    for i in range(8): a = rad(22.5 + 45 * i); paraf(.665 * math.cos(a), .665 * math.sin(a), .245, .042, aco)
    # mancal central
    torno('chra', arred([(.0, -.24), (.62, -.24), (.62, -.32), (.40, -.34), (.34, -.42), (.33, -.72), (.42, -.80), (.60, -.82), (.60, -.90), (0, -.90)], [0, .015, .015, .04, .05, .05, .03, .015, .015, 0]), fe, 128); toro(.615, .045, aco, (0, 0, -.86)); toro(.63, .03, aco, (0, 0, -.28))
    caixa('oleo', 0, .36, -.58, .30, .20, .26, fe, .03); 
    for s in (-1, 1): q = paraf(0, 0, 0, .04, aco); [setattr(o, 'rotation_euler', (-math.pi / 2, 0, 0)) or setattr(o, 'location', (s * .095, .462 + (0 if i else .02), -.58)) for i, o in enumerate(q)]
    # carcaca da turbina
    _, (c, e, r), tg = caracol(.52, .12, .30, fe, zc=-1.20, saida=.62, a0=rad(20)); torno('tfr', arred([(.56, -.90), (.72, -1.0), (.74, -1.42), (.50, -1.52), (.46, -1.80), (.52, -1.80), (.40, -1.80), (.40, -1.2)], [0, .05, .06, .06, .03, .01, .02, 0]), fe, 128)
    f = caixa('flg', 0, 0, 0, .86, .86, .12, fe, .04); f.location = c; f.rotation_mode = 'QUATERNION'; f.rotation_quaternion = tg.to_track_quat('Z', 'Y')
    # atuador zincado
    ant = set(D.objects); torno('at', arred([(0, .20), (.10, .20), (.215, .13), (.225, .10), (.25, .10), (.25, .065), (.225, .065), (.215, -.08), (.06, -.13), (0, -.13)], [0, .03, .04, .008, .008, .008, .008, .05, .02, 0]), zin, 96); torno('ht', [(.022, -.1), (.022, -.98)], aco, 24); torno('nip', arred([(0, .30), (.035, .30), (.035, .28), (.028, .27), (.03, .18)], .004), aco, 32); sh(hexag(.045), 'pc', aco, .05, .005, -.80); grupo(ant, 'atuador', (-.80, .66, -.10), (0, 0, 0)); caixa('sup', -.66, .60, -.24, .40, .10, .05, aco, .012); caixa('sup2', -.80, .66, -.235, .40, .34, .045, aco, .02)
def turbo():
    limpar(); bancada('#111215', .42); ant = set(D.objects); turbo_geo(); grupo(ant, 'turbo', (0, 0, 1.02), (rad(68), 0, rad(24)))
    area((-4.5, .5, 3.6), (0, 0, 1), 1.0, 4.5, 330); area((4.6, 1.8, 2.6), (0, 0, 1), .8, 4, 230, (1, .90, .76)); area((0, 1.0, 5.2), (0, 0, 1), 3.6, 1.0, 200); area((-2.4, -5.2, 3.4), (0, 0, 1), 1.8, 1.4, 130); fundo_luz(6.2, 170, 1.3)
    spot((-2.2, -5.2, 2.6), (.15, -.6, 1.2), 260, 16, .8, .25); camera((-.95, -7.0, 2.35), (-.06, 0, .98), 76, 5, (-.2, -.72, 1.1)); render(f'{OUT}/foto_turbocompressor_diesel.jpg', 1920, 1280, 90, .15)
def freio():
    limpar(); bancada('#0F1013', .4); aco = mat('disco', '#BFC3C8', .26, 1); w = no(aco, 'ShaderNodeTexWave', wave_type='RINGS', rings_direction='Z'); w.inputs['Scale'].default_value = 26; w.inputs['Distortion'].default_value = .4; w.inputs['Detail'].default_value = 4; tc = no(aco, 'ShaderNodeTexCoord'); lig(aco, tc.outputs['Object'], w.inputs['Vector']); b = no(aco, 'ShaderNodeBump'); b.inputs['Strength'].default_value = .16; b.inputs['Distance'].default_value = .004; lig(aco, w.outputs['Fac'], b.inputs['Height']); lig(aco, b.outputs[0], bsdf(aco).inputs['Normal']); bsdf(aco).inputs['Anisotropic'].default_value = .5
    fe = fund('#5A5D61', .6); ps = mat('pinca', '#0B0C0E', .3, .2, coat=.7, coatr=.12); ruido(ps, 90, .05, .003); zin = mat('zin', '#C6A66A', .3, 1); li = usin(); past = ruido(mat('past', '#2B2A29', .9), 60, .5, .01); ant = set(D.objects)
    pista = PT(0, 0).buffer(1.70, 96).difference(PT(0, 0).buffer(.98, 96)); fur = []
    for g in range(12):
        for j, (r, d) in enumerate(((1.12, 0), (1.27, 5.5), (1.42, 11), (1.57, 16.5))): a = rad(30 * g + d); fur.append(PT(r * math.cos(a), r * math.sin(a)).buffer(.042, 12))
    ran = [AF.rotate(LS([(1.05, -.02), (1.62, .30)]).buffer(.016, 8), 30 * g + 15, origin=(0, 0)) for g in range(12)]; pf = pista.difference(UU(fur)); sh(pf.difference(UU(ran)), 'd1', aco, .03, .004, .135); sh(pf, 'd1b', aco, .07, .003, .065); sh(pf, 'd2', aco, .10, .005, -.165)
    for i in range(48): a = 2 * math.pi * i / 48; o = caixa('al', 0, 0, 0, .56, .035, .135, fe); o.location = (1.36 * math.cos(a), 1.36 * math.sin(a), 0); o.rotation_euler[2] = a + .5
    torno('chap', arred([(1.0, .02), (.985, .12), (.80, .16), (.78, .46), (.70, .50), (.36, .50), (.34, .47), (.34, .0)], [0, .02, .04, .05, .03, .02, .01, 0]), fe, 128); torno('cubo', arred([(0, .60), (.20, .60), (.25, .57), (.33, .50), (.33, .3)], [0, .02, .02, .02, 0]), fe, 96)
    for i in range(5): a = rad(72 * i + 20); torno('pr', arred([(0, .92), (.055, .92), (.065, .90), (.065, .48)], [0, .012, .01, 0]), li, 32).location = (.54 * math.cos(a), .54 * math.sin(a), 0)
    # pinca fixa de 4 pistoes
    def setor(r0, r1, a0, a1, n=40): return SP([(r1 * math.cos(rad(a0 + (a1 - a0) * i / n)), r1 * math.sin(rad(a0 + (a1 - a0) * i / n))) for i in range(n + 1)] + [(r0 * math.cos(rad(a1 - (a1 - a0) * i / n)), r0 * math.sin(rad(a1 - (a1 - a0) * i / n))) for i in range(n + 1)])
    C = 40; meio = setor(1.02, 1.98, C - 33, C + 33).buffer(-.09, 12).buffer(.09, 12); sh(meio, 'pc1', ps, .34, .06, .24); sh(meio, 'pc2', ps, .34, .06, -.58); ponte = setor(1.76, 1.98, C - 33, C + 33); jan = UU([setor(1.70, 2.1, C - 13, C - 3.0), setor(1.70, 2.1, C + 3.0, C + 13)]).buffer(.01); sh(ponte.difference(jan).buffer(-.02).buffer(.02), 'pt', ps, .70, .02, -.35)
    for s in (-1, 1): a = rad(C + s * 15); torno('pi', arred([(0, .66), (.20, .66), (.235, .62), (.25, .54)], [0, .05, .03, 0]), ps, 64).location = (1.40 * math.cos(a), 1.40 * math.sin(a), 0); torno('pi2', arred([(0, .668), (.10, .668), (.105, .655)], .004), li, 48).location = (1.40 * math.cos(a), 1.40 * math.sin(a), 0)
    for d in (-29.0, 0, 29.0): a = rad(C + d); paraf(1.86 * math.cos(a), 1.86 * math.sin(a), .575, .055, zin)
    sh(setor(1.05, 1.66, C - 24, C + 24), 'pb', li, .05, .006, .185); sh(setor(1.05, 1.66, C - 22, C + 22), 'pm', past, .035, .004, .155); a = rad(C + 25); torno('sang', arred([(0, .74), (.022, .74), (.03, .70), (.03, .66), (.045, .65), (.045, .56)], .004), li, 24).location = (1.62 * math.cos(a), 1.62 * math.sin(a), 0)
    grupo(ant, 'freio', (0, 0, 1.72), (rad(83), 0, rad(-26)))
    area((-4.8, -1.0, 4.2), (0, 0, 1.6), 1.2, 5, 330); area((5.2, .6, 3), (0, 0, 1.6), .7, 5, 260, (1, .9, .76)); area((0, 1.2, 6.2), (0, 0, 1.6), 4.4, 1, 260); area((3.4, -5.4, 4.6), (.8, 0, 2.6), 2.2, 1.2, 190); area((-1.6, -6, 1.2), (0, 0, 1.6), 1.6, 1.2, 50); fundo_luz(6.4, 190, 1.9, .4)
    camera((-1.9, -10.6, 3.0), (.22, 0, 1.98), 74, 7, (.6, -.8, 2.2)); render(f'{OUT}/foto_sistema_de_freio.jpg', 1920, 1280, 90, .1)
def chave_comb(tam, m, comp, ouro=None):
    """Chave combinada: estria de 12 pontos, haste em I e boca a 15 graus. tam em mm; 1 unidade = 1 cm."""
    s = tam / 10; L = comp; re = s * .82; rb = s * 1.05; h = s * .42
    est = UU([hexag(s / 2 / math.cos(rad(30)) * 1.02, 0), hexag(s / 2 / math.cos(rad(30)) * 1.02, 30)]); anel = PT(0, 0).buffer(re, 48); haste = SP([(0, -h * .92), (L, -h * .72), (L, h * .72), (0, h * .92)]); boca = PT(L, 0).buffer(rb, 48).union(AF.rotate(SB(L - .1, -rb * .93, L + rb * .86, rb * .93), 15, origin=(L, 0)).intersection(PT(L, 0).buffer(rb * 1.18, 48)))
    ras = AF.rotate(SB(L - s * .30, -s / 2, L + 3 * s, s / 2).union(AF.scale(PT(L - s * .30, 0).buffer(s / 2, 24), .45, 1)), 15, origin=(L, 0)); corpo = UU([anel, haste, boca]).buffer(-.10 * s).buffer(.10 * s).buffer(.16 * s).buffer(-.16 * s).difference(est).difference(ras); ant = set(D.objects)
    sh(corpo, 'cv', m, .30 * s + .16, .035); sh(anel.buffer(.0).difference(est), 'cvA', m, .52 * s + .16, .05, -.06); c = SP([(re * 1.35, -h * .46), (L - rb * 1.25, -h * .36), (L - rb * 1.25, h * .36), (re * 1.35, h * .46)]).buffer(.05, 8); r = mat('reb', '#8E949B', .42, 1); sh(c, 'reb', r, .012, 0, .30 * s + .152)
    f = mtc.texto(str(tam), 'Sora-600', h * .62, .05); b = f.caixa(); o = forma3d(f.mover(L * .5 - (b[0] + b[2]) / 2, -(b[1] + b[3]) / 2), 'num', mat('num', '#0B0C0E', .5), .03, 0); o.location.z = .30 * s + .176; return ant
def soquete(tam, m, alt=2.6, ouro=None):
    s = tam / 10; R = max(s * .72, .62); ant = set(D.objects); est = UU([hexag(s / 2 / math.cos(rad(30)), 0), hexag(s / 2 / math.cos(rad(30)), 30)]); sh(PT(0, 0).buffer(R - .035, 48).difference(est), 'sq', m, alt * .5, .03, alt * .5)
    torno('sqe', arred([(0, .02), (R * .92, 0), (R, .10), (R, alt * .30), (R - .05, alt * .33), (R - .05, alt * .40), (R, alt * .43), (R, alt - .03), (R - .04, alt)], [0, .04, .04, .02, .02, .02, .02, .02, 0]), m, 96); ouro and torno('sa', [(R - .045, alt * .335), (R - .035, alt * .34), (R - .035, alt * .39), (R - .045, alt * .395)], ouro, 96); torno('fd', [(0, alt * .52), (s * .6, alt * .52)], mat('esc', '#060607', .7), 48); return ant
def ferramentas():
    limpar(); esp = ruido(mat('esp', '#101114', .85), 70, .5, .02, 8); ruido(esp, 6, .1, .03); plano('p', 90, 90, esp); cr = mat('cr', '#D5D8DC', .2, 1); O = mat('o', '#C6A66A', .24, 1); pt = ruido(mat('cabo', '#0C0D0F', .6), 60, .2, .01)
    x = 0
    for i, (t, L) in enumerate(((24, 24.5), (22, 22.8), (19, 20.6), (17, 18.8), (14, 16.4), (13, 15.2))): a = chave_comb(t, cr, L); g = grupo(a, 'c', (-11.5, 9.0 - x, .06), (0, 0, 0)); x += t / 10 * 1.06 + 1.12
    for i, t in enumerate((10, 11, 12, 13, 14, 15, 17, 19)): grupo(soquete(t, cr, 2.7, O), 's', (15.6 + (i % 2) * 2.7, 8.4 - i * 1.62, .02))
    # catraca com cabo emborrachado e anel dourado
    ant = set(D.objects); cab = UU([PT(0, 0).buffer(1.75, 48), SP([(0, -1.0), (4.2, -.62), (4.2, .62), (0, 1.0)])]).buffer(-.3).buffer(.3); sh(cab, 'ct', cr, 1.3, .16); torno('sel', arred([(0, 1.42), (1.05, 1.42), (1.15, 1.32), (1.15, 1.2)], [0, .05, .03, 0]), cr, 64); sh(PT(0, 0).buffer(.5, 24), 'sel2', O, .1, .03, 1.42); h = torno('cb', arred([(0, 0), (.55, 0), (.62, .5), (.62, 1.1), (.80, 1.4), (.92, 4), (.90, 9), (1.02, 12), (.92, 13.4), (0, 13.6)], [0, .05, .1, .1, .2, 2, 2, 1, .5, 0]), pt, 64); h.rotation_euler = (0, math.pi / 2, 0); h.location = (4.0, 0, .75); a_ = torno('an', arred([(.60, .55), (.76, .55), (.76, .95), (.60, .95)], .03), O, 64); a_.rotation_euler = (0, math.pi / 2, 0); a_.location = (4.0, 0, .75)
    for k in range(9): q = toro(.93, .05, pt, (9.0 + k * .62, 0, .75), (0, math.pi / 2, 0))
    grupo(ant, 'cat', (-7.4, -11.4, .1), (0, 0, rad(2)))
    k = 105; area((-26, 14, 20), (2, 0, 0), 5, 26, 190 * k); area((28, 10, 14), (2, 0, 0), 3, 26, 110 * k, (1, .9, .78)); area((2, 22, 28), (2, 0, 0), 26, 5, 120 * k); area((0, -30, 20), (0, 0, 0), 22, 4, 30 * k)
    camera((-8, -36, 40), (3.4, -1.9, .4), 58, 7, (1, -2, .5)); render(f'{OUT}/foto_ferramentas.jpg', 1920, 1280, 90, .1)
def injecao():
    limpar(); bancada('#101115', .4); fe, aco, li, zin, pt = fund('#8D9298', .42), usin('#C9CDD2', .24), mat('li', '#DADDE1', .14, 1), mat('zin', '#C6A66A', .28, 1), ruido(mat('pt', '#0B0C0E', .5), 120, .15, .004)
    # tubo distribuidor
    ant = set(D.objects); r = torno('rail', arred([(0, -3.1), (.13, -3.1), (.13, -2.85), (.19, -2.8), (.19, 2.8), (.13, 2.85), (.13, 3.1), (0, 3.1)], [0, .02, .02, .03, .03, .02, .02, 0]), fe, 96); r.rotation_euler = (0, math.pi / 2, 0); r.location = (0, .95, 1.30)
    for x in (-3.02, 3.02): h = sh(hexag(.20), 'hx', aco, .26, .02); h.rotation_euler = (0, math.pi / 2, 0); h.location = (x, .95, 1.30); t = torno('sen', arred([(0, 0), (.15, 0), (.15, .42), (.10, .46), (.10, .7), (0, .7)], [0, .02, .03, .02, .02, 0]), pt, 48); t.rotation_euler = (0, math.copysign(math.pi / 2, x), 0); t.location = (x + math.copysign(.12, x), .95, 1.30)
    for i in range(4):
        x = -2.25 + 1.5 * i; b = torno('bos', arred([(0, 0), (.15, 0), (.15, .26), (.115, .28), (.115, .5), (0, .5)], [0, .02, .02, .01, .01, 0]), fe, 48); b.location = (x, .95, 1.40); h = sh(hexag(.15, 15), 'pr', zin, .22, .014); h.location = (x, .95, 1.86)
        tubo('tb', [(x, .95, 1.94), (x, .95, 2.15), (x, .92, 2.42), (x, .62, 2.55), (x + .05, .25, 2.52), (x + .05, .02, 2.35), (x + .05, -.02, 2.02), (x + .05, -.02, 1.80)], .055, li)
        # injetor
        a2 = set(D.objects); torno('c1', arred([(0, -1.22), (.035, -1.22), (.05, -1.18), (.05, -.84), (.105, -.80), (.105, -.30), (.15, -.26), (.15, .10), (.185, .14), (.185, .46), (.16, .50), (.16, .60), (0, .60)], [0, .01, .01, .01, .02, .02, .02, .02, .02, .02, .02, .02, 0]), aco, 96); torno('cob', arred([(.05, -.86), (.10, -.86), (.10, -.80), (.05, -.80)], .008), zin, 64); toro(.152, .018, pt, (0, 0, -.06)); toro(.108, .012, pt, (0, 0, -.52)); torno('sol', arred([(.0, .56), (.21, .56), (.22, .60), (.22, .92), (.19, .97), (0, .97)], [0, .02, .02, .04, .03, 0]), pt, 96); toro(.205, .012, zin, (0, 0, .575)); caixa('con', 0, -.27, .80, .25, .30, .22, pt, .03); caixa('con2', 0, -.44, .80, .20, .06, .16, mat('cz', '#2A2D32', .5), .012)
        g = grupo(a2, 'inj', (x + .05, -.02, 1.02)); pr = sh(hexag(.13, 10), 'pi', zin, .20, .012); pr.location = (x + .05, -.02, 1.72); torno('gn', arred([(0, 0), (.085, 0), (.085, .12), (0, .12)], .004), li, 32).location = (x + .05, -.02, 1.98 - .06 - .32)
    # suporte usinado
    sup = SB(-3.3, -.42, 3.3, .42).buffer(.12, 12); fur = UU([PT(-2.20 + 1.5 * i, 0).buffer(.17, 24) for i in range(4)] + [PT(-2.95, 0).buffer(.07, 16), PT(3.0, 0).buffer(.07, 16)]); sh(sup.difference(fur), 'sup', ruido(mat('ano', '#0D0E10', .38, .6), 200, .06, .002), .16, .02, .52); [caixa('pe', x, 0, .26, .16, .7, .52, mat('ano2', '#0D0E10', .4, .6), .02) for x in (-3.05, 3.05)]
    grupo(ant, 'inj', (0, 0, 0), (0, 0, rad(4)))
    area((-5, 1.6, 4.6), (0, 0, 1.3), 1.0, 5, 340); area((5, 2.6, 3.4), (0, 0, 1.3), .8, 5, 290, (1, .9, .76)); area((0, 1.4, 6), (0, 0, 1.2), 5, 1, 230); area((-2, -6, 3.4), (0, 0, 1.3), 2.8, 1.2, 150); fundo_luz(6.4, 170, 1.6)
    camera((-5.6, -6.2, 3.1), (-.42, .20, 1.42), 72, 4, (-.7, 0, 1.7)); render(f'{OUT}/foto_injecao_diesel.jpg', 1920, 1280, 90, .1)
def pistao(al, pt, li, z0=0):
    ant = set(D.objects); R = .52; torno('ps', arred([(0, .73), (.09, .735), (.20, .66), (.29, .64), (.35, .68), (.36, .80), (.345, .86), (R - .02, .86), (R, .84), (R, .79)], [0, .02, .06, .05, .04, .03, .012, .012, .01, 0]), al, 160)
    for a, b in ((.79, .75), (.70, .665), (.615, .57)): torno('cn', [(R, a), (R - .045, a), (R - .045, b), (R, b)], pt, 128); torno('an', arred([(R - .04, a - .006), (R - .002, a - .006), (R - .002, b + .006), (R - .04, b + .006)], .003), li, 128)
    for a, b in ((.75, .70), (.665, .615)): torno('tr', [(R, a), (R, b)], al, 128)
    torno('sai', arred([(R, .57), (R, .10), (R - .02, 0), (R - .07, 0), (R - .07, .5)], [0, .01, .01, .01, 0]), al, 128); o = caixa('cx', 0, 0, .34, .62, .86, .40, al, .06); p = torno('pino', arred([(.085, -.47), (.15, -.47), (.165, -.45), (.165, .45), (.15, .47), (.085, .47), (.085, -.47)], .006), li, 64); p.rotation_euler = (math.pi / 2, 0, 0); p.location = (0, 0, .34); return ant
def biela(m, li, zin):
    ant = set(D.objects); L = 1.95; g = PT(0, 0).buffer(.42, 48); p = PT(0, L).buffer(.25, 48); h = SP([(-.21, .2), (.21, .2), (.135, L), (-.135, L)]); ore = UU([SB(-.52, -.20, .52, .12)]).buffer(.03); c = UU([g, p, h, ore]).buffer(.10, 12).buffer(-.10, 12).difference(PT(0, 0).buffer(.31, 48)).difference(PT(0, L).buffer(.165, 48)); sh(c, 'bi', m, .20, .02)
    v = SP([(-.12, .52), (.12, .52), (.075, L - .34), (-.075, L - .34)]).buffer(.03, 8); [sh(v, 'rb', mat('rb', '#4E5257', .55, 1), .004, 0, z) for z in (.199, -.003)]; torno('bz', arred([(.27, -.005), (.312, -.005), (.312, .205), (.27, .205), (.27, -.005)], .005), zin, 96); q = torno('bz2', arred([(.166, -.015), (.18, -.015), (.18, .215), (.166, .215)], .004), zin, 64); q.location = (0, L, 0); sh(SB(-.60, -.036, .60, -.030).intersection(c.buffer(.0015)), 'lin', mat('jn', '#0A0A0B', .8), .206, 0, -.003)
    for s in (-1, 1): q = paraf(0, 0, 0, .07, li); [setattr(o, 'rotation_euler', (math.pi / 2, 0, 0)) or setattr(o, 'location', (s * .45, -.235 - (0 if i else .012), .10)) for i, o in enumerate(q)]
    return ant
def engrenagem(n, mod, m, alt, furo, z=0):
    R = n * mod / 2; P = []
    for i in range(n):
        for a, r in ((-.37, R - 1.2 * mod), (-.315, R - .7 * mod), (-.25, R), (-.18, R + .6 * mod), (-.125, R + mod), (.125, R + mod), (.18, R + .6 * mod), (.25, R), (.315, R - .7 * mod), (.37, R - 1.2 * mod)): t = 2 * math.pi * (i + a) / n; P.append((r * math.cos(t), r * math.sin(t)))
    g = SP(P).difference(PT(0, 0).buffer(furo, 48)); al = [PT(R * .56 * math.cos(rad(60 * i)), R * .56 * math.sin(rad(60 * i))).buffer(R * .15, 24) for i in range(6)]; sh(g.difference(UU(al)), 'eng', m, alt, .012, z); sh(PT(0, 0).buffer(R * .32, 48).difference(PT(0, 0).buffer(furo, 48)), 'cb', m, alt + .10, .015, z - .05); aro = PT(0, 0).buffer(R - 1.7 * mod, 64).difference(PT(0, 0).buffer(R * .80, 64)); aro.area > .05 and sh(aro, 'ar', m, alt + .03, .012, z - .015)
def rolamento(R, m, esf, zin, alt=.24):
    ant = set(D.objects); torno('ext', arred([(R * .80, 0), (R, 0), (R, alt), (R * .80, alt), (R * .80, alt * .72), (R * .845, alt * .5), (R * .80, alt * .28), (R * .80, 0)], [0, .014, .014, .008, .008, .03, .008, 0]), m, 128); torno('int', arred([(R * .42, 0), (R * .60, 0), (R * .60, alt * .28), (R * .555, alt * .5), (R * .60, alt * .72), (R * .60, alt), (R * .42, alt), (R * .42, 0)], [0, .008, .008, .03, .008, .008, .012, 0]), m, 128); n = 11
    for i in range(n): a = 2 * math.pi * i / n; bpy.ops.mesh.primitive_uv_sphere_add(radius=R * .135, segments=48, ring_count=24, location=(R * .70 * math.cos(a), R * .70 * math.sin(a), alt / 2)); o = bpy.context.object; o.data.materials.append(esf); o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons))
    g = PT(0, 0).buffer(R * .755, 64).difference(PT(0, 0).buffer(R * .645, 64)).difference(UU([PT(R * .70 * math.cos(2 * math.pi * i / n), R * .70 * math.sin(2 * math.pi * i / n)).buffer(R * .13, 24) for i in range(n)])); sh(g, 'ga', zin, alt * .42, .004, alt * .29); return ant
def componentes():
    limpar(); bancada('#101114', .40); al, aco, li, zin, esc = usin('#CDD1D5', .24, (1, 1, 60)), fund('#8A8F95', .4), mat('li', '#DCDFE3', .13, 1), mat('zin', '#C6A66A', .26, 1), mat('esc', '#08090A', .6)
    grupo(pistao(al, esc, li), 'p1', (-.62, .45, 0), (0, 0, rad(28)), 1.35); a = pistao(al, esc, li); grupo(a, 'p2', (.98, 1.98, .72), (rad(90), 0, rad(-40)), 1.35)
    grupo(biela(aco, li, zin), 'b', (.10, -1.18, .02), (0, 0, rad(-74)), 1.0); grupo(rolamento(.52, li, li, zin), 'r1', (-1.62, -.46, 0)); grupo(rolamento(.36, li, li, zin, .18), 'r2', (-.86, -1.10, 0)); ant = set(D.objects); engrenagem(34, .058, usin('#B9BEC4', .28, (1, 1, 40)), .26, .22); grupo(ant, 'e', (2.30, .52, .06)); ant = set(D.objects); engrenagem(17, .058, usin('#B9BEC4', .28, (1, 1, 40)), .26, .14); grupo(ant, 'e2', (1.02, -.27, .06), (0, 0, rad(8.5)))
    area((-5, 1.6, 4.4), (0, 0, .5), 1.0, 5, 330); area((5, 2.0, 3.2), (0, 0, .5), .8, 5, 260, (1, .9, .76)); area((0, 1.4, 6), (0, 0, .3), 5, 1.1, 260); area((-1, -6, 3.4), (0, 0, .5), 3, 1.0, 80); fundo_luz(6.4, 150, 1.4)
    camera((-.75, -7.4, 3.7), (.34, .22, .46), 64, 5.6, (-.4, -.3, .9)); render(f'{OUT}/foto_componentes_do_motor.jpg', 1920, 1280, 90, .1)
def tela_mat(img, k=1.0):
    m = mat('tela', '#000000', .08, coat=1, coatr=.02); t = tex(m, img, None, ext='EXTEND'); lig(m, t.outputs[0], bsdf(m).inputs['Emission Color']); bsdf(m).inputs['Emission Strength'].default_value = k; return m
def diagnostico():
    from f_arquitetura import carro
    limpar(); ta = ruido(mat('ta', '#0E0F11', .34, .3, coat=.3), 1.4, .06, .01, 6, rough=(.24, .46)); caixa('mesa', 0, 0, -.1, 60, 14, .2, ta, .02); img = os.environ.get('MTC_TELA_DIAG', str(TMP / 'tela_diag.png')); cx = mat('cx', '#0C0D0F', .5); bo = ruido(mat('bo', '#131416', .75), 90, .2, .004); O = mat('o', '#C6A66A', .26, 1); ant = set(D.objects); W, Hh = 6.4, 4.0
    placa_arred('bor', W + .95, Hh + .95, .42, .38, bo, .10).location.z = .165; [placa_arred('can', .92, .92, .50, .28, bo, .10).location.__setitem__(slice(None), (sx * (W / 2 + .27), sy * (Hh / 2 + .27), .185)) for sx in (-1, 1) for sy in (-1, 1)]; placa_arred('vid', W + .22, Hh + .22, .02, .12, mat('vd', '#040405', .06, coat=1, coatr=.02), .004).location.z = .385; plano('tela', W, Hh, tela_mat(img, 1.15), (0, 0, .3975)); grupo(ant, 'tab', (-.75, .30, 1.74), (rad(52), 0, rad(-9)))
    # conector OBD-II (SAE J1962) com cabo
    ant = set(D.objects); tr = SP([(-1.05, -.40), (1.05, -.40), (.90, .40), (-.90, .40)]).buffer(.10, 12); sh(tr, 'ob', cx, 1.0, .03); sh(tr.buffer(-.10), 'ob2', mat('cz', '#26292E', .45), .10, .02, .96)
    for l in (-1, 1): [caixa('pn', -.70 + i * .2, l * .19, 1.063, .085, .16, .02, O) for i in range(8)]
    corpo = placa_arred('cp', 2.5, 1.35, 1.9, .30, cx, .14); corpo.location.z = -.90; torno('cl', arred([(.0, -2.5), (.17, -2.5), (.26, -1.8), (.30, -1.75)], .02), cx, 48); ob = grupo(ant, 'obd', (4.2, -2.6, .72), (rad(90), 0, rad(38)))
    e = Vector((4.2, -2.6, .72)) + Matrix.Rotation(rad(38), 3, 'Z') @ Vector((0, 2.5, 0)); d = Matrix.Rotation(rad(38), 3, 'Z') @ Vector((0, 1, 0)); tubo('cabo', [e - d * .4, e + d * .5, e + d * 1.2 + Vector((.5, .2, -.3)), e + d * 1.4 + Vector((1.9, .6, -.52)), e + d * 1.0 + Vector((4, -.6, -.52)), e + Vector((7.4, -1, -.52))], .15, cx)
    c = carro((3.4, 27, -2.2), rad(20), luz=True); c.scale = (4.4,) * 3
    area((-11, 20, 12), (-2, 25, 0), 1.0, 16, 2600); area((9, 24, 9), (-2, 26, 0), .8, 14, 2200, (1, .9, .78)); area((-2, 24, 14), (-2, 26, 0), 12, 1.2, 2200); area((-7, 1, 5.4), (0, 0, .6), 1, 6, 260); area((7.5, 2.4, 4), (2, -1, .6), .8, 5, 260, (1, .9, .76)); area((1, 4, 7), (0, 0, .3), 6, 1, 130)
    camera((1.2, -17.6, 7.4), (.72, .4, 1.30), 60, 4, (0, -.5, 1.4)); render(f'{OUT}/foto_diagnostico_eletronico.jpg', 1920, 1280, 90, .15)
def fone(img, loc, rot, k=1.0, gir=0):
    """Telefone generico, sem marca do fabricante. 1 unidade = 1 cm."""
    W, H, e = 7.15, 14.7, .82; ant = set(D.objects); ti = usin('#4A4D52', .32, (60, 60, 1)); vd = mat('vf', '#030304', .05, coat=1, coatr=.02)
    from arte import rret
    f = rret(-W / 2, -H / 2, W, H, 1.18); forma3d(f, 'corpo', ti, e, .13); forma3d(rret(-W / 2 + .10, -H / 2 + .10, W - .2, H - .2, 1.09), 'vidro', vd, .06, .02).location.z = e / 2; tw, th = W - .36, H - .36
    t = forma3d(rret(-tw / 2, -th / 2, tw, th, 1.0), 'tl', mat('x', '#000000'), .002, 0); bpy.context.view_layer.update(); me = D.meshes.new_from_object(t.evaluated_get(bpy.context.evaluated_depsgraph_get())); D.objects.remove(t); o = add(D.objects.new('tela', me)); me.materials.clear(); me.materials.append(tela_mat(img, k)); uv = me.uv_layers.active or me.uv_layers.new()
    for l in me.loops: v = me.vertices[l.vertex_index].co; uv.data[l.index].uv = (v.x / tw + .5, v.y / th + .5)
    o.location.z = e / 2 + .032; caixa('b1', W / 2 + .01, 2.2, 0, .06, 1.6, .26, ti, .02); [caixa('b2', -W / 2 - .01, y, 0, .06, .95, .26, ti, .02) for y in (3.4, 1.9)]; return grupo(ant, 'fone', loc, rot)
def aplicativo():
    limpar(); T = Path(os.environ.get('MTC_TELAS', str(TMP / 'telas'))); b = ruido(mat('banc', '#121317', .40), .16, .12, .3, 10, rough=(.28, .5)); fundo_infinito_ = __import__('a_marca').fundo_infinito; f = fundo_infinito_(b, 60, 80, 500, 24); f.scale = (10, 1, 1)
    fone(T / 'm_inicio.png', (-7.6, 3.2, 7.55), (rad(82), 0, rad(16))); fone(T / 'm_documento.png', (1.2, -.8, 7.55), (rad(82), 0, rad(-3))); fone(T / 'm_editor.png', (10.0, 3.6, 7.55), (rad(82), 0, rad(-20)))
    k = 100; area((-52, 8, 34), (0, 0, 8), 6, 50, 260 * k); area((54, 14, 28), (0, 0, 8), 5, 50, 200 * k, (1, .9, .78)); area((0, 14, 60), (0, 0, 4), 44, 8, 190 * k); spot((0, 24, 46), (0, 60, 14), 900 * k, 75, 1, 3)
    camera((1.5, -58, 13), (1.2, 0, 7.6), 82, 8, (1.2, -1.6, 8)); render('07_IDENTIDADE_DIGITAL/mockup_aplicativo_iphone.jpg', 1920, 1200, 90, .05)
def atendimento():
    """Entrega: telefone com o orcamento aprovado, chaveiro e cartao sobre o balcao da recepcao."""
    import b_brindes as B
    limpar(); T = Path(os.environ.get('MTC_TELAS', str(TMP / 'telas'))); g = ruido(mat('gr', '#0D0E10', .3, coat=.12, coatr=.2), .5, .02, .05, 8, rough=(.24, .40)); caixa('balcao', 0, 6, -1, 160, 46, 2, g, .15)
    fone(T / 'm_documento.png', (-4.2, .6, .45), (0, 0, rad(14)), 1.05); ant = set(D.objects); aco = escovado('aco', '#D2D5D9', .24, (90, 1, 1)); O = mat('o', '#C6A66A', .22, 1); cr = mat('cr', '#DADDE1', .12, 1); esm = mat('esm', '#08090B', .18, coat=.8, coatr=.05)
    forma3d(B.contorno_simbolo(), 'base', esm, .05, .006, 1 / 240 * .98).location = (-.49, .245, .025); marca3d('simbolo', .9, mprata(aco, O), .06, .008).location = (0, 0, .05); toro(.07, .012, cr, (.415, .30, .06), (math.pi / 2.4, 0, .6)); B.corrente((.47, .36, .035), (.80, .62, .035), 5, cr); toro(.24, .016, cr, (.97, .78, .026)); toro(.24, .016, cr, (.975, .785, .05), (.04, -.05, 0)); grupo(ant, 'chv', (7.4, -2.6, .02), (0, 0, rad(-12)), 4.6)
    ant = set(D.objects); lam = UU([SB(0, -.30, 4.4, .30)]).difference(UU([PT(x, .34).buffer(.13, 8) for x in (1.2, 1.9, 2.7, 3.5)])); pl = ruido(mat('pl', '#0B0C0E', .45), 80, .1, .01); sh(lam, 'lam', cr, .22, .03, .12); sh(LS([(-3.4, 0), (-.3, 0)]).buffer(1.35, 24), 'cab', pl, .75, .22); [sh(PT(-2.9 + i * 1.15, 0).buffer(.36, 24), 'bt', mat('bt', '#1E2125', .5), .08, .02, .72) for i in range(3)]; toro(.42, .07, cr, (-4.5, 0, .4), (0, 0, 0)); grupo(ant, 'chave', (10.7, 4.2, .02), (0, 0, rad(150)))
    k = 60; area((-30, 26, 26), (0, 2, 0), 4, 34, 200 * k); area((32, 22, 18), (2, 0, 0), 4, 30, 170 * k, (1, .9, .76)); area((0, 26, 34), (0, 2, 0), 34, 4, 170 * k, vis=False); area((9, 42, 27), (8, 0, 0), 30, 3, 95 * k); spot((-16, 70, 40), (-10, 90, 12), 60 * k, 60, 1, 3)
    # recepcao desfocada
    par = mat('par', '#15161A', .6); caixa('par', 0, 96, 20, 260, 2, 120, par); h = mat('hal', '#FFFFFF', .5, emis=('#FFE8C4', 7)); [caixa('led', x, 94, 24, .8, .4, 70, h) for x in (-52, 44)]; q = marca3d('simbolo', 30, lambda n: mat('lt', '#E8EAED', .4, emis=('#F4F6FA', 1.6)), .4, 0); q.rotation_euler = (math.pi / 2, 0, 0); q.location = (-2, 94, 27)
    camera((2.9, -31, 20.5), (2.3, .2, 1.0), 58, 3.2, (-1, -1.4, .8)); render(f'{OUT}/foto_atendimento_e_entrega.jpg', 1920, 1280, 90, .1)
def manutencao():
    """Veiculo no elevador visto de baixo, com luz de inspecao."""
    from f_arquitetura import carro, mats, interior, elevador, gaveteiro
    limpar(); m = mats(); interior(-5.4, 5.4, -3, 7, 4.2, m, nl=4, luz=1.1); elevador(.7, 2.6, m, .92, 3.1); carro((.7, 2.5, .80), rad(0), luz=True); gaveteiro(-2.35, .35, m, rad(24), .8); caixa('ln', -1.05, 2.4, .003, .06, 9, .004, m['ouro']); caixa('ln2', 2.5, 2.4, .003, .06, 9, .004, m['ouro'])
    from g_fotos import chave_comb
    cr = mat('cr', '#D5D8DC', .2, 1); [grupo(chave_comb(t, cr, L), 'c', (-2.62 + i * .012, .22 + i * .075, 1.09), (0, 0, rad(20)), .017) for i, (t, L) in enumerate(((19, 20.6), (17, 18.8), (14, 16.4), (13, 15.2)))]
    area((-3.6, -2.4, 3.4), (.4, 1.6, 1.0), 2.6, .5, 170); area((3.4, -2.2, 2.6), (.8, 1.4, 1.1), .4, 2.2, 90, (1, .92, .8))
    camera((-2.7, -2.75, 1.52), (.42, 2.2, 1.42), 25, shift=(0, .0)); render(f'{OUT}/foto_veiculo_em_manutencao.jpg', 1920, 1200, 90, .35)
if __name__ == '__main__': executar(dict(turbo=turbo, freio=freio, ferramentas=ferramentas, injecao=injecao, componentes=componentes, diagnostico=diagnostico, aplicativo=aplicativo, atendimento=atendimento, manutencao=manutencao))

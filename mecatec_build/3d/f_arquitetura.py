from cena import *
import random
import numpy as np
OUT = '05_FACHADA'
CARRO = '/home/user/khronosgroup/gltf-sample-assets/Models/CarConcept/glTF-Binary/CarConcept.glb'  # CC BY 4.0, ver CREDITOS
_car = {}
def carro(loc=(0, 0, 0), rz=0, cor='#1A1C20', luz=True):
    """Veiculo conceito sem marca. Materiais substituidos para remover qualquer logotipo do arquivo original."""
    if 'col' not in _car or not _car['col']:
        ant = set(D.objects); bpy.ops.import_scene.gltf(filepath=CARRO); new = [o for o in D.objects if o not in ant]; bpy.context.view_layer.update()
        T = dict(tinta1=mat('t1', cor, .32, .75, coat=1, coatr=.03), tinta2=mat('t2', '#08090B', .3, .2, coat=1, coatr=.05), plast=mat('pl', '#0B0C0D', .55), vidro=mat('vd', '#0A0B0C', .03, coat=1, trans=.35), aro=mat('ar', '#5A5E64', .25, 1), aro2=mat('ar2', '#17181A', .3, .8), pneu=ruido(mat('pn', '#0C0C0D', .8), 60, .1, .004), disco=escovado('dc', '#A9ADB2', .3, (1, 1, 1)), pinca=mat('pc', '#C6A66A', .35, .6, coat=.5), farol=mat('fl', '#FFFFFF', .2, emis=('#EAF1FF', 9 if luz else .3)), freio=mat('fr', '#5A0A0A', .2, emis=('#FF2A1A', 3 if luz else .1)), couro=mat('cr', '#141416', .6), metal=mat('mt', '#8D9197', .3, 1), placa=mat('plc', '#1A1B1E', .5))
        def esc(n):
            for k, v in {'Paint 1': 'tinta1', 'Paint 2': 'tinta2', 'Glass': 'vidro', 'Rim1': 'aro', 'Rim2': 'aro2', 'Tire': 'pneu', 'Disc': 'disco', 'Brakelight': 'freio', 'Signal': 'freio', 'Headlight': 'farol', 'Brake': 'pinca', 'Interior': 'couro', 'Hardware': 'metal', 'Mirror': 'metal', 'License': 'placa'}.items():
                if n.startswith(k): return T[v]
            return T['plast']
        ms = [o for o in new if o.type == 'MESH']; feito = set()
        for o in ms:
            if o.data.name in feito: continue
            feito.add(o.data.name)
            for i, m in enumerate(o.data.materials): o.data.materials[i] = esc(m.name if m else '')
        _car['col'] = [(o.data, o.matrix_world.copy(), o.name) for o in ms]
        for o in new: D.objects.remove(o)
    pai = add(D.objects.new('carro', None)); 
    for d, mw, n in _car['col']: o = add(D.objects.new(n, d)); o.matrix_world = mw; o.parent = pai
    pai.location = (loc[0], loc[1], loc[2] + .0); pai.rotation_euler[2] = rz; return pai
def mats():
    acm = ruido(mat('acm', '#0C0D0F', .34, .1, coat=.25, coatr=.2), .8, .03, .02, 2); return dict(acm=acm, graf=ruido(mat('graf', '#1E2024', .5, .2), 3, .04, .01), esc=escovado('esc', '#CDD1D5', .3, (1, 40, 40)), ouro=mat('ouro', '#C6A66A', .28, 1), vidro=mat('vid', '#DDE3E6', .02, trans=1, ior=1.45), caix=mat('caix', '#090A0B', .4, .6), letra=mat('letra', '#D6D9DD', .36, .45), letrao=mat('letrao', '#C6A66A', .36, .5), junta=mat('jt', '#020203', .9), led=mat('led', '#FFFFFF', .5, emis=('#FFF6EA', 16)), ledq=mat('ledq', '#FFFFFF', .5, emis=('#FFD59A', 7)), piso=ruido(mat('piso', '#2A2C30', .22, coat=.35, coatr=.1), 1.4, .02, .01, 8, rough=(.12, .3)), conc=ruido(mat('conc', '#3B3D41', .6), 2.2, .15, .02, 10, rough=(.45, .8)), parede=ruido(mat('par', '#2B2D31', .8), 5, .08, .01))
def vert(p, loc, rz=0): p.rotation_euler = (math.pi / 2, 0, rz); p.location = loc; return p
def letreiro(comp, larg, x, y, z, m, prof=.05, afasta=.045, halo=22, cor='#FFF4E2', rosto=0, so=None):
    """Letras caixa: corpo em metal escovado afastado do painel, com retroiluminacao."""
    f = mat('rosto', '#D4D7DB', .32, .9, emis=('#F4F6FA', rosto)) if rosto else m['letra']; og = mat('rouro', '#C6A66A', .3, .9, emis=('#C6A66A', rosto * .8)) if rosto else m['letrao']
    q = marca3d(comp, larg, mprata(f, og), prof, .003, so=so); vert(q, (x, y - afasta, z))
    if halo: h = mat('halo', '#FFFFFF', .5, emis=(cor, halo)); g = marca3d(comp, larg, lambda n: h, .006, 0, so=so); vert(g, (x, y - afasta + .016, z))
    return q
def acm(x0, x1, z0, z1, y, nx, nz, m, e=.05, junta=.012, lado='y'):
    """Paineis de ACM com junta seca."""
    w, h = (x1 - x0) / nx, (z1 - z0) / nz
    for i in range(nx):
        for j in range(nz): caixa('acm', x0 + w * (i + .5), y + e / 2, z0 + h * (j + .5), w - junta, e, h - junta, m['acm'], .003, 2)
    caixa('jt', (x0 + x1) / 2, y + e + .012, (z0 + z1) / 2, x1 - x0, .02, z1 - z0, m['junta'])
def planta(x, y, m, w=.5, h=.55, seed=1):
    caixa('vaso', x, y, h / 2, w, w, h, m['graf'], .01); random.seed(seed); g = mat('fol', '#24331F', .55, sss=.1); V, F = [], []
    for i in range(110):
        a = random.uniform(0, 6.28); r = random.uniform(0, w * .38); L = random.uniform(.55, 1.05); inc = random.uniform(.05, .5); bx, by = x + r * math.cos(a), y + r * math.sin(a); d = Vector((math.cos(a), math.sin(a), 0)); n = Vector((-d.y, d.x, 0)); k = len(V)
        for s in range(6): t = s / 5; c = Vector((bx, by, h - .02)) + d * (inc * L * t ** 2) + Vector((0, 0, L * (t - .28 * inc * t * t))); wv = .014 * (1 - t ** 2.2) + .001; V += [c + n * wv, c - n * wv]
        for s in range(5): F.append((k + 2 * s, k + 2 * s + 1, k + 2 * s + 3, k + 2 * s + 2))
    malha('planta', V, F, g, True)
def ceu(z=(.012, .016, .028), h=(.13, .11, .10), k=1):
    w = bpy.context.scene.world.node_tree; tc = w.nodes.new('ShaderNodeTexCoord'); sp = w.nodes.new('ShaderNodeSeparateXYZ'); r = w.nodes.new('ShaderNodeValToRGB'); w.links.new(tc.outputs['Generated'], sp.inputs[0]); w.links.new(sp.outputs['Z'], r.inputs[0]); r.color_ramp.elements[0].position = .0; r.color_ramp.elements[0].color = (*h, 1); r.color_ramp.elements[1].position = .42; r.color_ramp.elements[1].color = (*z, 1); e = r.color_ramp.elements.new(.12); e.color = tuple(a * .45 + b * .55 for a, b in zip(h, z)) + (1,); w.links.new(r.outputs[0], w.nodes['Background'].inputs[0]); w.nodes['Background'].inputs[1].default_value = k
def elevador(x, y, m, alt=1.7, larg=2.9):
    for s in (-1, 1):
        caixa('col', x + s * larg / 2, y, 1.75, .24, .32, 3.5, m['graf'], .015); caixa('fx', x + s * larg / 2 - s * .125, y, 1.75, .008, .12, 3.3, m['ouro']); caixa('base', x + s * larg / 2, y, .02, .55, .7, .04, m['graf'], .01); caixa('carro', x + s * (larg / 2 - .17), y, alt - .1, .16, .4, .5, m['caix'], .01)
        for d in (-.75, .75): o = caixa('braco', 0, 0, 0, .95, .10, .09, m['caix'], .01); o.location = (x + s * (larg / 2 - .52), y + d * .62, alt - .12); o.rotation_euler[2] = s * math.atan2(d, -.85) if s > 0 else -math.atan2(d, -.85)
    caixa('trav', x, y, 3.46, larg + .24, .22, .10, m['graf'], .01)
def gaveteiro(x, y, m, rz=0, w=.9, n=6, h=.98, topo=True):
    ant = set(D.objects); caixa('gav', 0, 0, h / 2 + .06, w, .5, h, m['caix'], .012); hh = (h - .06) / n
    for i in range(n): caixa('gf', 0, -.256, .11 + hh * (i + .5), w - .05, .02, hh - .015, m['graf'], .004); caixa('px', 0, -.272, .11 + hh * (i + .86), w - .12, .014, .014, m['esc'])
    if topo: caixa('tp', 0, 0, h + .075, w + .03, .54, .03, m['esc'], .004)
    p = add(D.objects.new('g', None))
    for o in D.objects:
        if o not in ant and o is not p: o.parent = p
    p.location = (x, y, 0); p.rotation_euler[2] = rz; return p
def interior(x0, x1, y0, y1, h, m, fundo=True, luz=1.0, gav=True, nl=2):
    """Box de servico: piso epoxi, paredes grafite, luminarias lineares e moveis tecnicos."""
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2; w, d = x1 - x0, y1 - y0; caixa('piso', cx, cy, -.03, w, d, .06, m['piso']); caixa('fund', cx, y1 + .05, h / 2, w, .1, h, m['parede']); caixa('teto', cx, cy, h + .05, w, d, .1, m['junta'])
    for x in (x0 - .05, x1 + .05): caixa('lat', x, cy, h / 2, .1, d, h, m['parede'])
    for i in range(nl):
        x = x0 + w * (i + .5) / nl; caixa('lum', x, cy, h - .10, .07, d * .86, .05, m['led']); area((x, cy, h - .16), (x, cy, 0), .25, d * .8, 95 * luz, (1, .97, .93))
    if gav:
        n = int(w // .95)
        for i in range(n): gaveteiro(x0 + w / 2 + (i - (n - 1) / 2) * .93, y1 - .32, m)
        caixa('pain', cx, y1 - .03, 1.72, n * .93, .03, 1.0, m['graf'], .004); random.seed(3)
        for i in range(int(n * 9)): L = .16 + .22 * ((i * 7) % 5) / 5; xx = cx - n * .93 / 2 + .12 + i * .1; caixa('fer', xx, y1 - .055, 1.98 - L / 2, .018 + .012 * (i % 3), .012, L, m['esc'], .003); 
def fachada_media():
    limpar(); m = mats(); ceu(k=1.25); H, T_ = 5.5, 3.45
    caixa('rua', 0, -16, -.10, 90, 26, .1, ruido(mat('asf', '#17181A', .5), 1.1, .08, .02, 12, rough=(.10, .62))); caixa('calc', 0, -1.9, -.05, 90, 3.2, .1, m['conc'])
    # portico: testeira em ACM + laterais
    acm(-6.6, 6.6, T_, H, -.9, 8, 2, m); caixa('capa', 0, -.42, H + .03, 13.24, 1.0, .06, m['graf']); caixa('forro', 0, -.42, T_ + .01, 13.2, .94, .05, m['graf']); 
    for x in (-6.45,): acm(x - .15, x + .35, 0, T_, -.9, 1, 1, m); caixa('lat', x - .13, -.4, T_ / 2, .04, .95, T_, m['acm'])
    acm(6.1, 6.6, 0, T_, -.9, 1, 1, m); caixa('lat', 6.58, -.4, T_ / 2, .04, .95, T_, m['acm'])
    caixa('volume', 0, 4.6, H / 2, 13.2, .1, H, m['parede']); caixa('laje', 0, 2.2, T_ + .2, 13.2, 5, .3, m['junta'])
    # perfis de LED no forro
    caixa('l1', 0, -.84, T_ - .018, 12.2, .025, .012, m['led']); 
    for x in range(-5, 6, 2): spot((x, -.45, T_ - .04), (x, -.5, 0), 65, 85, .8, .04, (1, .95, .88))
    # coluna inclinada 1:4 entre boxes e recepcao
    d = T_ / 4; q = malha('cunha', [(2.05, -.72, 0), (2.75, -.72, 0), (2.75 + d, -.72, T_), (2.05 + d, -.72, T_), (2.05, .1, 0), (2.75, .1, 0), (2.75 + d, .1, T_), (2.05 + d, .1, T_)], [(0, 1, 2, 3), (5, 4, 7, 6), (1, 5, 6, 2), (4, 0, 3, 7)], m['acm']); malha('fio', [(2.02, -.74, 0), (2.045, -.74, 0), (2.045 + d, -.74, T_), (2.02 + d, -.74, T_)], [(0, 1, 2, 3)], mat('fo', '#C6A66A', .3, 1, emis=('#E2B565', 2.6)))
    # boxes
    interior(-6.1, 2.05, 0, 7, T_, m, nl=4, luz=1.15); caixa('col', -2.05, -.35, T_ / 2, .42, .75, T_, m['acm'], .004); 
    elevador(-4.1, 3.0, m, 1.55); carro((-4.1, 2.9, 1.42), 0, luz=False); carro((.05, 1.9, .17), math.radians(4))
    # recepcao envidracada
    x0, x1 = 2.75, 6.1; caixa('pr', (x0 + x1) / 2 + .2, 2.2, -.03, 4.2, 4.6, .06, m['piso']); caixa('fr', 4.6, 4.3, 1.7, 3.6, .08, 3.5, m['acm']); caixa('div', 2.75, 2.4, 1.7, .08, 4, 3.5, m['parede']) if False else None; caixa('tr', 4.6, 2.2, T_ - .05, 3.8, 4.5, .06, m['graf'])
    letreiro('compacto', 1.0, 4.75, 4.25, 2.15, m, .03, .05, 26); caixa('desk', 4.75, 3.0, .55, 2.0, .6, 1.1, m['acm'], .01); caixa('dt', 4.75, 2.97, 1.12, 2.1, .7, .05, m['esc'], .004); caixa('dl', 4.75, 2.695, .03, 1.96, .012, .03, m['ledq']); area((4.7, 2.0, T_ - .12), (4.7, 2.2, 0), 2.6, 2.6, 130, (1, .93, .84))
    for x in (3.1, 4.05, 5.05, 6.05): caixa('cx', x if x > 3.2 else 3.62, -.02, T_ / 2, .05, .09, T_, m['caix'])
    caixa('cxs', 4.7, -.02, 2.5, 2.9, .07, .05, m['caix']); caixa('vd', 4.9, .0, T_ / 2, 2.5, .012, T_ - .05, m['vidro']); 
    for x in (4.5, 5.55): caixa('pux', x, -.09, 1.1, .03, .03, .9, m['ouro'], .008)
    # sinalizacao
    letreiro('horizontal_institucional', 6.4, -1.4, -.9, (T_ + H) / 2 + .0, m, .06, .06, 34)
    for i, t in enumerate(['LINHA LEVE', 'DIESEL LEVE']): placa_texto(t, 4.72 , -.93, 4.62 - i * .30, .115, m, 'm', .7)
    malha('fz', [(3.2, -.915, 4.12), (3.215, -.915, 4.12), (3.215 + .18, -.915, 4.84), (3.2 + .18, -.915, 4.84)], [(0, 1, 2, 3)], m['ouro'])
    totem_geo(-8.1, -3.0, m, math.radians(12)); planta(6.95, -1.3, m, seed=4); planta(-7.15, -1.2, m, seed=6)
    for x, w, h in ((-20, 24, 3.2), (19.5, 25, 3.0)): caixa('mur', x, 1, h / 2 - .1, w - .2, .3, h + .2, m['parede'])
    area((0, -10, 9), (0, 0, 3.6), 12, 2, 420, (.75, .84, 1)); 
    camera((-3.9, -16.0, 1.7), (-1.0, 0, 1.7), 30, shift=(0, .055)); render(f'{OUT}/mockup_fachada_media.jpg', 2100, 1200, 80, .45)
def placa_texto(t, x, y, z, cap, m, anc='e', emis=.0, fam='Sora-400', cor='#E8EAED', prof=.012, track=.16, rz=0):
    f = mtc.texto(t, fam, cap, track); b = f.caixa(); dx = {'e': -b[0], 'm': -(b[0] + b[2]) / 2, 'd': -b[2]}[anc]; mt = mat('tx', cor, .4, .1, emis=(cor, emis)) if emis else mat('tx', cor, .4); o = forma3d(f.mover(dx, -cap / 2), 'txt', mt, prof, 0); o.rotation_euler = (math.pi / 2, 0, rz); o.location = (x, y, z); return o
SERV = ['MECÂNICA GERAL', 'DIAGNÓSTICO AUTOMOTIVO', 'INJEÇÃO ELETRÔNICA', 'SISTEMAS ELÉTRICOS', 'SUSPENSÃO E FREIOS', 'TURBO DIESEL']
def totem_geo(x, y, m, rz=0, h=4.2, w=1.05, e=.26):
    ant = set(D.objects); d = .28; V = [(-w / 2, -e / 2, 0), (w / 2, -e / 2, 0), (w / 2, -e / 2, h), (-w / 2, -e / 2, h - d), (-w / 2, e / 2, 0), (w / 2, e / 2, 0), (w / 2, e / 2, h), (-w / 2, e / 2, h - d)]; malha('tot', V, [(0, 1, 2, 3), (5, 4, 7, 6), (1, 5, 6, 2), (4, 0, 3, 7), (3, 2, 6, 7)], m['acm']); caixa('tb', 0, 0, .04, w + .3, e + .3, .08, m['graf'], .01)
    letreiro('simbolo', .72, 0, -e / 2, h - .92, m, .03, .03, 30); letreiro('tipografico', .80, 0, -e / 2, h - 1.36, m, .02, .02, 20); placa_texto('OFICINA AUTOMOTIVA', 0, -e / 2 - .004, h - 1.56, .034, m, 'm', .9, track=.3); 
    for i, t in enumerate(SERV): placa_texto(t, -.38, -e / 2 - .004, 1.90 - i * .165, .036, m, 'e', 1.0, track=.05); caixa('ln', 0, -e / 2 - .002, 1.815 - i * .165, .76, .004, .003, m['graf'])
    malha('fo', [(w / 2 - .035, -e / 2 - .004, 0.1), (w / 2 - .02, -e / 2 - .004, .1), (w / 2 - .02, -e / 2 - .004, h - .06), (w / 2 - .035, -e / 2 - .004, h - .065)], [(0, 1, 2, 3)], mat('fo', '#C6A66A', .3, 1, emis=('#E2B565', 1.8)))
    p = add(D.objects.new('totem', None))
    for o in D.objects:
        if o not in ant and o is not p and o.parent is None: o.parent = p
    p.location = (x, y, 0); p.rotation_euler[2] = rz; return p
def fachada_pequena():
    limpar(); m = mats(); ceu(k=1.25); H, T_ = 4.6, 3.05; caixa('rua', 0, -14, -.10, 70, 22, .1, ruido(mat('asf', '#17181A', .5), 1.1, .08, .02, 12, rough=(.10, .62))); caixa('calc', 0, -1.8, -.05, 70, 3.0, .1, m['conc'])
    acm(-3.1, 3.1, T_, H, -.55, 4, 1, m); caixa('capa', 0, -.25, H + .025, 6.24, .66, .05, m['graf']); caixa('forro', 0, -.25, T_ + .01, 6.2, .6, .04, m['graf']); acm(-3.1, -2.75, 0, T_, -.55, 1, 1, m); acm(2.75, 3.1, 0, T_, -.55, 1, 1, m)
    for s in (-1, 1): caixa('lat', s * 3.08, -.2, H / 2, .04, .68, H, m['acm'])
    caixa('l1', 0, -.5, T_ - .016, 5.4, .022, .01, m['led']); [spot((x, -.3, T_ - .04), (x, -.4, 0), 45, 85, .8, .04, (1, .95, .88)) for x in (-1.9, 0, 1.9)]
    interior(-2.75, 1.05, 0, 6.5, T_, m, nl=2, luz=1.2); carro((-.85, 2.2, .17), math.radians(3))
    d = T_ / 4 * .6; malha('cunha', [(1.05, -.42, 0), (1.42, -.42, 0), (1.42 + d, -.42, T_), (1.05 + d, -.42, T_), (1.05, .1, 0), (1.42, .1, 0), (1.42 + d, .1, T_), (1.05 + d, .1, T_)], [(0, 1, 2, 3), (5, 4, 7, 6), (1, 5, 6, 2), (4, 0, 3, 7)], m['acm']); malha('fio', [(1.03, -.44, 0), (1.05, -.44, 0), (1.05 + d, -.44, T_), (1.03 + d, -.44, T_)], [(0, 1, 2, 3)], mat('fo', '#C6A66A', .3, 1, emis=('#E2B565', 2.6)))
    caixa('pr', 2.1, 1.5, -.03, 1.9, 3.2, .06, m['piso']); caixa('fr', 2.1, 2.9, 1.5, 2, .08, 3.05, m['acm']); letreiro('simbolo', .62, 2.2, 2.85, 1.9, m, .03, .05, 26); caixa('desk', 2.2, 2.1, .52, 1.0, .45, 1.04, m['graf'], .01); caixa('dt', 2.2, 2.1, 1.06, 1.06, .5, .04, m['esc'], .004); area((2.2, 1.4, T_ - .1), (2.2, 1.6, 0), 1, 2, 75, (1, .93, .84)); caixa('lt', 2.8, 1.4, 1.5, .05, 3, 3, m['parede'])
    caixa('vd', 2.1, .02, T_ / 2, 1.35, .012, T_ - .04, m['vidro']); [caixa('cx', x, .0, T_ / 2, .05, .08, T_, m['caix']) for x in (1.46 + .3, 2.72)]; caixa('pux', 1.92, -.07, 1.1, .03, .03, .8, m['ouro'], .008)
    letreiro('horizontal_institucional', 4.7, 0, -.55, (T_ + H) / 2, m, .05, .05, 34); planta(3.5, -1.0, m, .42, .5, 4)
    for x, w, h in ((-13, 19.6, 3.0), (13, 19.6, 3.4)): caixa('mur', x, .6, h / 2 - .1, w, .3, h + .2, m['parede'])
    area((0, -9, 8), (0, 0, 3), 9, 2, 240, (.75, .84, 1)); camera((2.4, -11.4, 1.65), (.15, 0, 1.65), 34, shift=(0, .05)); render(f'{OUT}/mockup_fachada_pequena.jpg', 1900, 1200, 80, .45)
def totem():
    limpar(); m = mats(); ceu(k=1.1); caixa('rua', 0, 0, -.05, 80, 80, .1, ruido(mat('asf', '#1B1C1F', .5), 1.1, .08, .02, 12, rough=(.10, .55))); totem_geo(0, 0, m, math.radians(16)); caixa('mur', 0, 6, 1.5, 60, .3, 3.0, m['parede']); planta(1.35, .5, m, seed=2); planta(-1.45, .9, m, seed=5); [spot((x, 5.2, .1), (x, 6, 3), 160, 60, .9, .05, (1, .93, .84)) for x in (-6, -3, 0, 3, 6)]; area((-4, -6, 6), (0, 0, 2), 3, 3, 620, (.85, .9, 1)); camera((-1.2, -8.0, 1.6), (0.05, 0, 1.6), 50, shift=(0, .07)); render(f'{OUT}/mockup_totem.jpg', 1200, 1500, 80, .55)
def poltrona(x, y, rz, m):
    ant = set(D.objects); c = ruido(mat('ct', '#141518', .5, spec=.35), 45, .35, .004, 4); a = m['ouro']; as_ = caixa('as', 0, 0, .40, .66, .66, .17, c, .05, 5); en = caixa('en', 0, .30, .68, .66, .15, .52, c, .055, 5); en.rotation_euler[0] = 0; [caixa('br', s * .36, .02, .50, .09, .66, .30, c, .035, 5) for s in (-1, 1)]
    for sx in (-.33, .33):
        for sy in (-.27, .30): caixa('pe', sx, sy, .15, .022, .022, .31, a, .003)
    p = add(D.objects.new('pol', None)); [setattr(o, 'parent', p) for o in D.objects if o not in ant and o is not p]; p.location = (x, y, 0); p.rotation_euler[2] = rz; return p
def sala(m):
    caixa('piso', 0, 0, -.03, 11, 9, .06, m['piso']); caixa('teto', 0, 0, 3.05, 11, 9, .1, m['junta']); caixa('fu', 0, 3.05, 1.5, 11, .1, 3.0, m['graf']); rip = ruido(mat('rip', '#15161A', .55), 8, .1, .006, 6, estica=(1, 1, .1))
    for i in range(74):
        x = -5.4 + i * .148
        if abs(x) < 1.72: continue
        caixa('rp', x, 2.96, 1.5, .07, .09, 3.0, rip, .004, 2)
    acm(-1.68, 1.68, 0, 3.0, 2.90, 2, 2, m); [caixa('lv', s * 1.72, 2.94, 1.5, .02, .02, 3.0, m['ledq']) for s in (-1, 1)]
    for x in (-2.6, 0, 2.6): caixa('lum', x, -.5, 2.985, .05, 6.0, .03, m['led']); area((x, -.4, 2.94), (x, -.4, 0), .3, 5.6, 105, (1, .95, .88))
    [spot((x, 1.7, 2.95), (x, 2.95, 1.2), 55, 55, .9, .03, (1, .92, .82)) for x in (-4.4, -3.1, 3.1, 4.4)]
def recepcao():
    limpar(); m = mats(); sala(m); letreiro('principal_institucional', 1.9, 0, 2.90, 2.02, m, .035, .045, 34)
    # balcao com faceta 1:4 e base iluminada
    w = 3.3; k = 1.08 / 4; V = [(-w / 2, .3, .06), (w / 2, .3, .06), (w / 2, .3 - k, 1.08), (-w / 2, .3 - k, 1.08), (-w / 2, 1.15, .06), (w / 2, 1.15, .06), (w / 2, 1.15, 1.08), (-w / 2, 1.15, 1.08)]; b = malha('balcao', V, [(0, 1, 2, 3), (5, 4, 7, 6), (1, 5, 6, 2), (4, 0, 3, 7), (0, 4, 5, 1)], m['acm']); caixa('tampo', 0, .60, 1.105, w + .06, 1.18, .05, ruido(mat('pedra', '#1B1C20', .22, coat=.4), 3, .03, .01, 10, rough=(.12, .32)), .006); caixa('fl', 0, .36, .035, w - .1, .012, .03, m['ledq'])
    q = Vector((0, -k, 1.02)).normalized(); 
    p = marca3d('tipografico', 1.35, mprata(m['esc'], m['ouro']), .012, .002); p.location = (0, .3 - k * .55 - .012, .06 + 1.02 * .55); p.rotation_euler = (math.pi / 2 + math.atan(k / 1.02), 0, 0)
    # monitor, vaso, cartoes
    caixa('mon', 1.28, .75, 1.38, .56, .02, .34, m['caix'], .004); caixa('mb', 1.28, .80, 1.17, .05, .05, .12, m['caix']); caixa('mb2', 1.28, .80, 1.135, .22, .16, .012, m['caix'], .003); caixa('cta', -.95, .38, 1.137, .12, .08, .012, m['ouro'], .002); caixa('cts', -.95, .38, 1.146, .09, .05, .012, m['caix'], .001)
    planta(-2.5, 2.2, m, .42, .5, 3); planta(2.5, 2.2, m, .42, .5, 9); poltrona(-3.6, .1, math.radians(68), m); poltrona(-3.45, -1.15, math.radians(98), m)
    area((0, -3.6, 2.7), (0, .4, .8), 5, .8, 150, (1, .96, .9)); camera((1.15, -4.3, 1.42), (-.10, 2, 1.42), 28); render(f'{OUT}/mockup_recepcao.jpg', 1900, 1200, 90, .7)
def espera():
    limpar(); m = mats(); sala(m); letreiro('simbolo', 1.25, 0, 2.90, 2.05, m, .035, .045, 34)
    for x, y, r in ((-1.15, 1.6, 0), (-.28, 1.6, 0), (1.15, 1.6, 0)): poltrona(x, y, math.radians(r), m)
    torno('mesa', arred([(0, .40), (.26, .40), (.26, .43), (0, .43)], [0, .004, .004, 0]), mat('mt', '#17181B', .25, coat=.5)).location = (.45, 1.4, 0); torno('pm', [(.012, 0), (.012, .4)], m['ouro']).location = (.45, 1.4, 0); torno('bm', arred([(0, 0), (.16, 0), (.16, .012), (0, .012)], [0, .002, .002, 0]), m['ouro']).location = (.45, 1.4, 0)
    import b_brindes as BB
    ant = set(D.objects); pt = mat('cer', '#0B0C0E', .5, coat=.15); BB.caneca((0, 0, 0), 0, pt, mat('i', '#B79A62', .3, .8), 'simbolo', 'prata', .4, math.radians(12), .5); g = add(D.objects.new('gg', None)); [setattr(o, 'parent', g) for o in D.objects if o not in ant and o is not g and o.parent is None]; g.scale = (.1, .1, .1); g.location = (.47, 1.36, .43)
    # estacao de cafe
    caixa('ap', 3.3, 2.55, .45, 1.7, .55, .90, m['acm'], .006); caixa('apt', 3.3, 2.55, .915, 1.74, .6, .03, m['esc'], .003); caixa('cof', 3.0, 2.6, 1.13, .28, .34, .40, m['caix'], .02); caixa('cof2', 3.0, 2.42, 1.27, .24, .05, .08, m['esc'], .006); caixa('fz', 3.3, 2.27, .03, 1.66, .01, .02, m['ledq']); planta(-2.45, 2.3, m, .42, .5, 3); planta(2.1, 2.45, m, .36, .5, 9)
    area((0, -3.4, 2.7), (0, 1.4, .5), 5, .8, 130, (1, .96, .9)); camera((-1.2, -2.9, 1.3), (.40, 2.2, 1.3), 27); render(f'{OUT}/mockup_area_de_espera.jpg', 1900, 1200, 90, .7)
def placa():
    limpar(); m = mats(); w_ = ruido(mat('mu', '#2A2C30', .8), 1.6, .35, .06, 12, rough=(.6, .9)); caixa('mu', 0, .1, 0, 14, .2, 9, w_); e = .05; W, Hh = 3.0, 1.5; caixa('pl', 0, -.055, 0, W, .03, Hh, m['acm'], .003); g = mat('bk', '#FFFFFF', .5, emis=('#FFE9CC', 9)); caixa('hl', 0, -.032, 0, W - .1, .006, Hh - .1, g)
    letreiro('horizontal_institucional', 2.35, 0, -.07, .26, m, .025, .018, 0); malha('fz', [(-1.175, -.0725, -.13), (1.175, -.0725, -.13), (1.175, -.0725, -.1335), (-1.175, -.0725, -.1335)], [(0, 1, 2, 3)][::-1], m['ouro'])
    for i, t in enumerate(['MECÂNICA GERAL', 'DIAGNÓSTICO', 'INJEÇÃO ELETRÔNICA', 'SISTEMAS ELÉTRICOS', 'SUSPENSÃO E FREIOS', 'DIESEL LEVE']): placa_texto(t, -1.175 + (i % 3) * .86, -.072, -.30 - (i // 3) * .16, .042, m, 'e', 0, prof=.004)
    for x in (-W / 2 + .07, W / 2 - .07):
        for z in (-Hh / 2 + .07, Hh / 2 - .07): o = torno('pf', arred([(0, 0), (.018, 0), (.018, .012), (0, .012)], [0, .001, .003, 0]), m['esc'], 40); o.rotation_euler = (math.pi / 2, 0, 0); o.location = (x, -.07, z)
    area((-3.5, -2.5, 3.2), (0, 0, 0), 1.2, 3, 210); area((3.6, -2.2, 1.6), (0, 0, 0), .8, 3, 80, (1, .93, .82)); area((0, -4, 4.4), (0, 0, 0), 4, .8, 150); camera((-1.15, -4.9, .1), (.02, 0, 0), 48, 5.6); render(f'{OUT}/mockup_placa_institucional.jpg', 1800, 1200, 80)
def oficina():
    limpar(); m = mats(); interior(-5.2, 5.2, -3, 7, 4.2, m, nl=5, luz=1.25); elevador(-2.2, 3.0, m, 1.62); carro((-2.2, 2.9, 1.48), math.radians(0), luz=False); carro((2.35, 2.2, .17), math.radians(-18), luz=True); letreiro('horizontal', 4.2, 1.95, 6.98, 3.15, m, .04, .05, 26); gaveteiro(.25, 1.2, m, math.radians(-90)); caixa('fx1', -.25, 2, .002, .06, 9, .004, m['ouro']); caixa('fx2', -4.4, 2, .002, .06, 9, .004, m['ouro']); caixa('fx3', 4.6, 2, .002, .06, 9, .004, m['ouro'])
    camera((-.45, -2.8, 1.5), (.05, 3, 1.5), 21, shift=(0, .04)); render('02_IDENTIDADE_VISUAL/DIRECAO_FOTOGRAFICA/foto_oficina_organizada.jpg', 2100, 1200, 80, .4)
def placa_arte(arte, larg, alt, x, y, z, m, e=.022, esp=.03, nome='pa'):
    """Placa com a arte-final vetorial aplicada como textura sobre chapa de ACM com espacador."""
    import cairosvg, os
    f = f'/tmp/claude-0/s/418496236375/scratchpad/render/{nome}_{os.getpid()}.png'; cairosvg.svg2png(arte.encode(), write_to=f, output_width=1400)
    mt = ruido(mat(nome, '#FFFFFF', .42, .05, coat=.12, coatr=.3), 300, .03, .0008); tex(mt, f, ext='EXTEND'); y0 = y - esp - e
    o = malha(nome, [(x - larg / 2, y0, z - alt / 2), (x + larg / 2, y0, z - alt / 2), (x + larg / 2, y0, z + alt / 2), (x - larg / 2, y0, z + alt / 2)], [(0, 1, 2, 3)], mt); uv = o.data.uv_layers.new()
    for l, c in zip(o.data.polygons[0].loop_indices, [(0, 0), (1, 0), (1, 1), (0, 1)]): uv.data[l].uv = c
    caixa(nome + 'c', x, y - esp - e / 2 + .0006, z, larg, e, alt, m['acm'], .001); return o
def sinalizacao():
    """Entrada de veiculos: placas direcionais, placas de servico e faixa dourada no piso."""
    from importlib import import_module; fc = import_module('05_fachada')
    limpar(); m = mats(); ceu(k=.9); par = ruido(mat('mur', '#26282C', .82), 1.4, .3, .05, 12, rough=(.62, .92)); caixa('mur', 0, .15, 1.9, 13, .3, 3.8, par); pis = ruido(mat('pis', '#1D1F22', .45), 1.2, .08, .02, 12, rough=(.16, .5)); caixa('pis', 0, -5, -.03, 26, 11, .06, pis); acm(-6.5, 6.5, 3.05, 3.8, -.10, 8, 1, m); caixa('ld', 0, -.07, 3.035, 12.8, .02, .012, m['led'])
    for i, (t, su, d) in enumerate([('Recepção', '', 'd'), ('Entrada de veículos', 'Siga até a faixa dourada', 'c'), ('Área técnica', 'Acesso somente com acompanhamento da equipe', None)]): placa_arte(fc.placa_sinal(t, su, d).svg(), 1.15, .414, -2.05, 0, 2.28 - i * .47, m, nome=f'ps{i}')
    for i, k in enumerate(['mecanica_geral', 'diagnostico', 'freios', 'suspensao_direcao', 'sistemas_eletricos', 'turbo']):
        n = dict(fc.SERV)[k]; a, ic = fc.placa_servico(k, n); placa_arte(a.svg().replace('</svg>', ic + '</svg>'), .96, .32, .10 + (i % 2) * 1.06, 0, 2.28 - (i // 2) * .47 + .047, m, nome=f'pv{i}')
    d = .22; malha('fx', [(-6, -1.62, .003), (2.6, -1.62, .003), (2.6, -1.52, .003), (-6, -1.52, .003)], [(0, 1, 2, 3)], mat('fxo', '#B9985B', .45)); malha('fx2', [(2.5, -6, .003), (2.6, -6, .003), (2.6, -1.52, .003), (2.5, -1.52, .003)], [(0, 1, 2, 3)], mat('fxo', '#B9985B', .45))
    planta(-3.35, -.42, m, .42, .5, 7); planta(2.55, -.42, m, .42, .5, 11)
    for x in (-3.0, -2.05, -.9, .2, 1.3, 2.4): spot((x, -.62, 3.0), (x, .05, 1.5), 105, 66, .9, .03, (1, .94, .86))
    area((-4, -5, 3.6), (-.4, 0, 1.4), 1.6, 3, 270, (.86, .92, 1)); camera((-2.1, -6.0, 1.45), (-.32, 0, 1.45), 32, shift=(0, -.035)); render(f'{OUT}/mockup_sinalizacao_entrada.jpg', 1900, 1200, 90, .55)
if __name__ == '__main__': executar(dict(media=fachada_media, pequena=fachada_pequena, totem=totem, recepcao=recepcao, espera=espera, placa=placa, oficina=oficina, sinalizacao=sinalizacao))

"""Desenhos planos das pecas de uniforme em centimetros (x=0 no centro, y para baixo).
Os mesmos contornos alimentam a ficha tecnica vetorial e a simulacao de tecido dos mockups."""
from mtc import *
C = COR
def bez(p0, c1, c2, p3, n=14): return [tuple((1-t)**3*p0[k]+3*(1-t)**2*t*c1[k]+3*(1-t)*t*t*c2[k]+t**3*p3[k] for k in (0, 1)) for t in [i/n for i in range(1, n+1)]]
def curva(*p, n=10):
    """Catmull-Rom suave pelos pontos."""
    out = [p[0]]; q = [p[0], *p, p[-1]]
    for i in range(1, len(q)-2):
        a, b, c, d = q[i-1:i+3]
        for j in range(1, n+1): t = j/n; out.append(tuple(.5*((2*b[k])+(-a[k]+c[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t*t+(-a[k]+3*b[k]-3*c[k]+d[k])*t**3) for k in (0, 1)))
    return out
esp = lambda ps: [(-x, y) for x, y in ps]
def pl(ps, fecha=False): return 'M' + ' L'.join(f'{x:.2f} {y:.2f}' for x, y in ps) + ('Z' if fecha else '')
def linha(ps, cor, w=.12, extra='', fecha=False): return f'<path d="{pl(ps, fecha)}" fill="none" stroke="{cor}" stroke-width="{w}" {extra}/>'
def area_(ps, cor): return f'<path d="{pl(ps, True)}" fill="{cor}"/>'
def dois(f, ps, *a, **k): return f(ps, *a, **k) + f(esp(ps), *a, **k)
PONTO = 'stroke-dasharray=".28 .16" stroke-linecap="butt"'
class Peca:
    """lados: dict lado -> dict(dir=[pontos do lado direito, do pescoco a barra], gola=[pescoco ao centro], base svg, relevo svg, logos)"""
    def __init__(s, nome, titulo): s.nome, s.titulo, s.faces, s.cor, s.extra = nome, titulo, {}, C['preto'], {}
    def contorno(s, face):
        f = s.faces[face]; d = f['dir']; g = f['gola']; return g[::-1] + d + esp(d)[::-1] + esp(g)[1:-1] if False else (esp(g)[::-1] if False else None) or _fecha(d, g)
def _fecha(d, g):
    # d: da ponta do pescoco (direita) ate o centro da barra (x=0). g: do centro do decote (x=0) ate a ponta do pescoco (direita)
    dir_ = g[:-1] + d; return dir_ + esp(dir_)[::-1][1:-1]
def costuras(ps, cor='#26282D', w=.07, off=None): return linha(ps, cor, w, PONTO)
def _logo(comp, esq, cx, y, w): 
    p = composicao(comp); b = limites(p); k = w / (b[2]-b[0]); f = cores(esq); return ''.join(f'<path fill="{f(n)}" fill-rule="evenodd" d="{g.map(lambda q: ((q[0]-(b[0]+b[2])/2)*k+cx, (q[1]-b[1])*k+y)).d()}"/>' for n, g in p)
# ------------------------------------------------ contornos base
def corpo_curto(l=0): return [(8.6, 0)] + [(23.4, 5.4)] + curva((23.4, 5.4), (30.5, 11), (40.5, 22.5))[1:] + [(33.2, 29.2)] + curva((33.2, 29.2), (28.6, 25.4), (26, 24.6), (25.6, 30), (24.8, 46), (26, 71 + l))[1:] + curva((26, 71 + l), (14, 72.4 + l), (0, 72.8 + l))[1:]
def corpo_longo(l=0, s=0): return [(8.6, 0)] + [(23.6 + s, 5.6)] + curva((23.6 + s, 5.6), (30 + s, 13), (37.5 + s, 36), (44.5 + s, 64))[1:] + [(35.6 + s, 66.6)] + curva((35.6 + s, 66.6), (29.6 + s, 42), (27 + s, 27), (26 + s, 26), (25.6 + s, 32), (25 + s, 48), (26 + s, 73 + l))[1:] + curva((26 + s, 73 + l), (14, 74.4 + l), (0, 74.8 + l))[1:]
DEC_F = lambda p: [(0, p)] + bez((0, p), (4.5, p), (8.2, p*.45), (8.6, 0))
DEC_T = [(0, 2.4)] + bez((0, 2.4), (4, 2.4), (7.4, 1.4), (8.6, 0))
CAVA = curva((23.4, 5.4), (22.2, 12), (22.8, 19), (26, 24.6)); CAVAL = curva((23.6, 5.6), (22.4, 12), (23, 20), (26, 26))
def base_curta(p, gola=8.2, painel=True, manga=C['preto'], cor=C['preto']):
    d = corpo_curto()
    for face in ('frente', 'costas'):
        b = f'<rect x="-50" y="-10" width="100" height="100" fill="{cor}"/>'; r = ''
        mg = CAVA + [(33.2, 29.2), (40.5, 22.5), (30.5, 11)]; b += dois(area_, mg, manga)
        if painel:  # painel lateral na razao 1:4
            q = [(26.2, 25.4), (28, 80), (16.5, 80), (16.5, 73), (24.6, 40.6), (25.7, 26)]; b += dois(area_, q, C['grafite'])
            v = [(16.5, 73.5), (24.6, 41.0), (25.7, 27)]; b += dois(linha, v, C['prata'], .28); r += dois(linha, v, '#fff', .34)
        for ps in (CAVA, [(8.6, 0), (23.4, 5.4)], [(38.6, 20.6), (31.4, 27.4)]): r += dois(linha, ps, '#000', .22); b += dois(linha, ps, '#030304', .12)
        for ps in ([(x - .55, y) for x, y in CAVA], [(39.4, 21.4), (32.2, 28.2)], [(38.9, 20.9), (31.7, 27.7)]): b += dois(costuras, ps, '#34373D'); r += dois(linha, ps, '#fff', .1, PONTO)
        hem = curva((26, 69), (14, 70.4), (0, 70.8)); b += dois(costuras, hem, '#34373D'); r += dois(linha, hem, '#fff', .1, PONTO); hm = [(x, y - .35) for x, y in hem]; b += dois(costuras, hm, '#34373D')
        p.faces[face] = dict(dir=d, gola=DEC_F(gola) if face == 'frente' else DEC_T, base=b, rel=r, logos=[])
    return p
def polo():
    p = base_curta(Peca('polo_executiva', 'Camisa polo executiva'), 8.0); f = p.faces['frente']
    f['base'] += area_([(-1.7, 6), (1.7, 6), (1.7, 23.4), (0, 24.6), (-1.7, 23.4)], '#0E0F12') + linha([(-1.7, 6), (-1.7, 23.4), (0, 24.6), (1.7, 23.4), (1.7, 6)], C['dourado'], .13) + costuras([(-1.25, 6), (-1.25, 23.2), (1.25, 23.2), (1.25, 6)], '#3A3D43')
    f['rel'] += f'<path d="M-1.7 6H1.7V23.4L0 24.6L-1.7 23.4Z" fill="#fff" fill-opacity=".45"/>'
    f['logos'] = [('compacto', 'prata', 12.6, 15.4, 7.4)]; p.faces['costas']['logos'] = [('tipografico_institucional', 'prata', 0, 15, 27)]
    p.faces['costas']['base'] += f'<path d="M0 8.2 L.95 10.1 L-.95 10.1Z" fill="{C["dourado"]}"/>'; p.extra = dict(gola='polo', botoes=[(0, 12.2), (0, 16.4), (0, 20.6)]); p.malha = 'piquet'; return p
def camiseta():
    p = base_curta(Peca('camiseta_tecnica', 'Camiseta técnica de oficina'), 9.6, True, C['preto'], C['grafite'])
    for f in p.faces.values():
        b = f['base'].replace(f'fill="{C["grafite"]}"/>', 'fill="#111215"/>') if False else f['base']
        f['base'] = b
    # recorte de ombro 1:4
    for face, f in p.faces.items():
        q = [(0, -3), (27, -3), (27, 6.2), (23.2, 11.4), (0, 17.2)]; f['base'] = f['base'].replace('</', '</') + ''
        f['base'] += dois(area_, [(8.6, -1), (23.4, 5.4), (22.4, 11.2), (0, 16.8), (0, -1)], C['preto']) + dois(linha, [(22.4, 11.2), (0, 16.8)], C['prata'], .22); f['rel'] += dois(linha, [(22.4, 11.2), (0, 16.8)], '#000', .3)
    p.faces['frente']['logos'] = [('horizontal', 'prata', 11.2, 19.6, 11.5)]; b = p.faces['costas']; b['logos'] = [('principal_institucional', 'prata', 0, 21, 25)]
    # laminas refletivas (assinatura dos farois)
    for y in (52,): b['base'] += dois(area_, [(20, y), (3, y + 4.25), (3, y + 6.25), (20, y + 2)], '#AEB3B8'); b['rel'] += dois(area_, [(20, y), (3, y + 4.25), (3, y + 6.25), (20, y + 2)], '#888')
    p.extra = dict(gola='careca'); p.malha = 'malha'; return p
def camisa_longa():
    p = Peca('camisa_manga_longa', 'Camisa de manga longa'); d = corpo_longo()
    for face in ('frente', 'costas'):
        b = f'<rect x="-60" y="-10" width="120" height="110" fill="{C["preto"]}"/>'; r = ''; yk = [(23.2, 12.4), (0, 18.2)] if face == 'costas' else [(23, 12), (0, 17.75)]
        b += dois(area_, [(0, -2), (8.6, -2), (23.6, 5.6), yk[0], yk[1]], C['grafite']) + dois(linha, yk, C['prata'], .2); r += dois(linha, yk, '#000', .3)
        cf = [(43.0, 58.2), (34.2, 61)]; b += dois(area_, [(43.0, 58.2), (34.2, 61), (35.6, 66.6), (44.5, 64)], C['grafite'])
        for ps in (CAVAL, cf, [(8.6, 0), (23.6, 5.6)]): b += dois(linha, ps, '#030304', .12); r += dois(linha, ps, '#000', .24)
        for ps in ([(x - .6, y) for x, y in CAVAL], [(43.2, 59), (34.4, 61.8)], [(44.2, 63.3), (35.4, 65.9)], curva((26, 71.6), (14, 73), (0, 73.4)), [(a, c + .6) for a, c in yk]): b += dois(costuras, ps, '#3A3D43'); r += dois(linha, ps, '#fff', .1, PONTO)
        if face == 'frente':
            b += area_([(-1.8, 6), (1.8, 6), (1.8, 76), (-1.8, 76)], '#0E0F12') + linha([(1.8, 6), (1.8, 76)], '#030304', .14) + costuras([(1.3, 6), (1.3, 76)], '#3A3D43') + costuras([(-1.3, 6), (-1.3, 76)], '#3A3D43'); r += '<path d="M-1.8 6H1.8V76H-1.8Z" fill="#fff" fill-opacity=".45"/>'
            for s in (-1, 1):
                P = [(s*6, 24), (s*18.4, 24), (s*18.4, 38), (s*16.6, 40), (s*7.8, 40), (s*6, 38)]; F = [(s*5.8, 22.6), (s*18.6, 22.6), (s*18.6, 26.4), (s*12.2, 28), (s*5.8, 26.4)]
                b += area_(P, '#0D0E11') + linha(P, '#030304', .12, '', True) + costuras([(x*.97 + s*.36, y - .4) for x, y in P[2:]] , '#3A3D43') + area_(F, C['grafite']) + linha(F, '#030304', .12, '', True) + costuras([(s*6.3, 26.05), (s*12.2, 27.5), (s*18.1, 26.05)], C['dourado'] if s > 0 else '#3A3D43'); r += f'<path d="{pl(P, True)}" fill="#fff" fill-opacity=".35"/><path d="{pl(F, True)}" fill="#fff" fill-opacity=".8"/>'
        p.faces[face] = dict(dir=d, gola=DEC_F(8) if face == 'frente' else DEC_T, base=b, rel=r, logos=[('horizontal_bordado', 'prata', 12.2, 19.0, 11)] if face == 'frente' else [('tipografico_institucional', 'prata', 0, 23, 28)])
    p.extra = dict(gola='polo', botoes=[(0, 14 + i*9) for i in range(7)] + [(12.2, 26.6), (-12.2, 26.6)]); p.malha = 'sarja'; return p
def jaqueta():
    p = Peca('jaqueta_trabalho', 'Jaqueta de trabalho'); d = corpo_longo(-3, 2)
    cv = [(x + 2, y) for x, y in CAVAL]
    for face in ('frente', 'costas'):
        b = f'<rect x="-60" y="-10" width="120" height="110" fill="#0B0C0E"/>'; r = ''; yk = [(24.6, 16), (0, 22.15)]
        b += dois(area_, [(0, -2), (8.6, -2), (25.6, 5.6), yk[0], yk[1]], C['grafite']); lat = [(27.4, 27.6), (29, 34), (30, 80), (15, 80), (15, 72), (23.2, 39.2), (24.8, 28)]; b += dois(area_, lat, C['grafite'])
        for ps, c_, w in ((yk, C['prata'], .3), ([(15, 72), (23.2, 39.2), (24.8, 28)], C['prata'], .3)): b += dois(linha, ps, c_, w); r += dois(linha, ps, '#fff', .4)
        cf = [(45.2, 58.6), (36.4, 61.4)]; b += dois(area_, [(45.2, 58.6), (36.4, 61.4), (37.6, 66.6), (46.5, 64)], C['grafite']); hb = curva((28, 66), (14, 67.4), (0, 67.8)); b += dois(area_, hb + [(0, 80), (30, 80)], '#121418')
        for ps in (cv, cf, hb): b += dois(linha, ps, '#030304', .14); r += dois(linha, ps, '#000', .3)
        for ps in ([(x - .7, y) for x, y in cv], [(45.5, 59.5), (36.7, 62.3)], [(x, y + .7) for x, y in hb], [(a, c + .7) for a, c in yk]): b += dois(costuras, ps, '#3A3D43'); r += dois(linha, ps, '#fff', .1, PONTO)
        ps = curva((25.6, 5.6), (31, 14), (38.5, 36), (44.8, 58.6)); b += dois(linha, [(x - 1.6, y + 1.2) for x, y in ps[2:]], C['prata'], .16)
        if face == 'frente':
            b += area_([(-1.1, 2), (1.1, 2), (1.1, 80), (-1.1, 80)], '#060708') + linha([(0, 2), (0, 80)], '#8F949B', .62, 'stroke-dasharray=".16 .12"') + costuras([(1.6, 2), (1.6, 80)], '#3A3D43') + costuras([(-1.6, 2), (-1.6, 80)], '#3A3D43'); r += '<path d="M-.45 2H.45V80H-.45Z" fill="#fff"/><path d="M-1.3 2H-1.1V80H-1.3ZM1.1 2H1.3V80H1.1Z" fill="#000"/>'
            z = [(20.6, 44), (12.4, 60)]; b += dois(linha, z, '#050506', .9) + dois(linha, z, C['dourado'], .16); r += dois(linha, z, '#000', .8)
        else:
            y = 52; b += dois(area_, [(20, y), (3, y + 4.25), (3, y + 6.25), (20, y + 2)], '#AEB3B8')
        p.faces[face] = dict(dir=d, gola=DEC_F(7) if face == 'frente' else DEC_T, base=b, rel=r, logos=[('compacto', 'prata', 13, 25, 8)] if face == 'frente' else [('principal_institucional', 'prata', 0, 26.5, 27)])
    p.extra = dict(gola='alta', puxador=True); p.malha = 'softshell'; return p
def calca():
    p = Peca('calca_profissional', 'Calça profissional'); d = [(20.5, 0)] + curva((20.5, 0), (24.5, 14), (26.6, 30), (27.6, 62), (29.4, 103))[1:] + [(10.6, 104)] + curva((10.6, 104), (7.4, 66), (2.6, 34), (0, 30.5))[1:]
    for face in ('frente', 'costas'):
        b = f'<rect x="-50" y="-10" width="100" height="125" fill="{C["grafite"]}"/>'; r = ''; b += dois(area_, [(0, -2), (22, -2), (22, 4.2), (0, 4.6)], '#101114'); jo = [(9.0, 54), (28.6, 49.2), (29.6, 72), (10.4, 76.6)]; 
        if face == 'frente': b += dois(area_, jo, '#0D0E11') + dois(linha, jo, '#030304', .14, '', True); r += dois(area_, jo, '#8a8a8a')
        L = [[(0, 4.6), (22, 4.2)], [(18.4, 3), (19.6, 104)] if face == 'costas' else [(0, 4.6), (0, 30)]]
        if face == 'frente':
            bs = curva((22.6, 9), (17.4, 9.6), (14.6, 4.4)); L.append(bs)
            for s in (1,): b += costuras([(3.2, 4.6), (3.2, 20), (0, 25)], C['dourado'])
        else:
            for s in (-1, 1):
                P = [(s*5.4, 11), (s*18, 10), (s*18.6, 24), (s*12.4, 27), (s*6.2, 25)]; b += area_(P, '#121417') + linha(P, '#030304', .14, '', True) + costuras([(s*5.9, 12.2), (s*17.7, 11.3)], C['dourado'] if s > 0 else '#3A3D43'); r += f'<path d="{pl(P, True)}" fill="#fff" fill-opacity=".4"/>'
        cg = [(20.2, 34.5), (27.4, 32.7), (27.9, 47.6), (20.6, 49.4)]; b += dois(area_, cg, '#121417') + dois(linha, cg, '#030304', .14, '', True) + dois(area_, [(20, 33.6), (27.5, 31.7), (27.7, 36.4), (20.2, 38.2)], '#0D0E11'); r += dois(area_, cg, '#666')
        for ps in L: b += dois(linha, ps, '#030304', .14); r += dois(linha, ps, '#000', .3)
        for ps in ([(0, 1), (21, .8)], [(0, 3.9), (21.6, 3.5)], [(10.4, 101.4), (29.3, 100.4)]): b += dois(costuras, ps, '#454950'); r += dois(linha, ps, '#fff', .1, PONTO)
        for x in (6, 15): b += dois(area_, [(x, -.4), (x + 1.3, -.4), (x + 1.3, 5.2), (x, 5.2)], '#0A0B0D'); r += dois(area_, [(x, -.4), (x + 1.3, -.4), (x + 1.3, 5.2), (x, 5.2)], '#ccc')
        p.faces[face] = dict(dir=d, gola=[(0, 1.2 if face == 'frente' else -.6), (20.5, 0)], base=b, rel=r, logos=[('simbolo', 'prata', 23.95, 41.2, 4.4)] if face == 'frente' else [('tipografico', 'prata', 11.9, 15.5, 8.6)], altura=104)
    p.extra = dict(botoes=[(0, 2.4)]); p.malha = 'ripstop'; return p
def avental():
    p = Peca('avental_tecnico', 'Avental técnico'); d = [(13.5, 0)] + curva((13.5, 0), (15, 12), (21, 24), (34, 30))[1:] + [(34.4, 86)] + [(17, 87), (0, 87.4)]
    b = f'<rect x="-50" y="-10" width="100" height="110" fill="#101114"/>' + area_([(-14, -2), (14, -2), (14, 3.2), (-14, 3.2)], C['grafite']); r = ''
    bo = [(-20, 47), (20, 47), (20, 69), (-20, 69)]; b += area_(bo, C['grafite']) + linha(bo, '#030304', .14, '', True) + costuras([(-19.4, 48.2), (19.4, 48.2)], C['dourado']) + costuras([(-19.4, 47.8), (-19.4, 68.4), (19.4, 68.4), (19.4, 47.8)], '#454950') + linha([(4, 47), (4, 69)], '#030304', .14) + costuras([(4.5, 47), (4.5, 69)], '#454950'); r += f'<path d="{pl(bo, True)}" fill="#fff" fill-opacity=".45"/>'
    cn = [(-6.5, 24), (6.5, 24)]; e = corpo = [(x * .965, y + .7 if y < 1 else y) for x, y in d]; b += dois(costuras, e, '#454950'); r += dois(linha, e, '#fff', .1, PONTO); b += linha([(-34, 80), (34, 80)], C['prata'], .25)
    p.faces['frente'] = dict(dir=d, gola=[(0, 0), (13.5, 0)], base=b, rel=r, logos=[('principal', 'prata', 0, 9.5, 17)])
    b2 = f'<rect x="-50" y="-10" width="100" height="110" fill="#0C0D0F"/>' + dois(costuras, e, '#3A3D43'); p.faces['costas'] = dict(dir=d, gola=[(0, 0), (13.5, 0)], base=b2, rel=dois(linha, e, '#fff', .1, PONTO), logos=[])
    p.extra = dict(tiras=True, botoes=[(-13, 1.6), (13, 1.6), (-33, 31.4), (33, 31.4)], camada_unica=True); p.malha = 'lona'; return p
PECAS = dict(polo=polo, camiseta=camiseta, camisa=camisa_longa, jaqueta=jaqueta, calca=calca, avental=avental)
def cont(p, face): f = p.faces[face]; return _fecha(f['dir'], f['gola'])
def desenho(p, face, recorte=True, margem=0):
    """SVG plano da face, recortado pelo contorno."""
    c = cont(p, face); lg = ''.join(_logo(*l) for l in p.faces[face]['logos']); i = f'{p.nome}{face}'
    return f'<clipPath id="{i}"><path d="{pl(c, True)}"/></clipPath><g clip-path="url(#{i})">{p.faces[face]["base"]}{lg}</g>' + linha(c, '#3A3E45', .16, 'stroke-linejoin="round"', True)

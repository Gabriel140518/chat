"""MECATEC: biblioteca vetorial da marca.
Todas as formas sao contornos fechados com segmentos de reta ('L') e curvas Bezier cubicas ('C').
Nenhuma imagem e incorporada nos arquivos vetoriais gerados aqui."""
import json, math, os
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen

AQUI = Path(__file__).resolve().parent
RAIZ = AQUI.parent / 'MECATEC_PREMIUM'
FONTES = AQUI / 'fontes'
DADOS = json.loads((AQUI / 'dados_empresa.json').read_text())
K = 0.5522847498

COR = dict(preto='#08090B', grafite='#17191D', prata='#C7CBD0', prata_claro='#E8EAED',
           dourado='#C6A66A', dourado_escuro='#927343', branco='#F7F7F5')
# Receitas CMYK de referencia (validar em prova de cor com a grafica)
CMYK = {'#08090B': (.60, .50, .50, 1), '#17191D': (.75, .65, .60, .80), '#C7CBD0': (.22, .15, .13, 0),
        '#E8EAED': (.08, .05, .04, 0), '#C6A66A': (.23, .32, .67, 0), '#927343': (.35, .48, .82, .18),
        '#F7F7F5': (.02, .01, .03, 0), '#9DA2A9': (.40, .30, .27, .04), '#000000': (0, 0, 0, 1), '#FFFFFF': (0, 0, 0, 0)}


class Forma:
    """Lista de contornos. Contorno = [(x,y), seg, seg...], seg = ('L',p) ou ('C',c1,c2,p)."""
    def __init__(s, cont=None): s.cont = cont or []
    def map(s, f):
        return Forma([[f(c[0])] + [(g[0], *[f(p) for p in g[1:]]) for g in c[1:]] for c in s.cont])
    def mover(s, dx=0, dy=0): return s.map(lambda p: (p[0] + dx, p[1] + dy))
    def escalar(s, k, ky=None): return s.map(lambda p: (p[0] * k, p[1] * (k if ky is None else ky)))
    def espelhar(s, cx): return s.map(lambda p: (2 * cx - p[0], p[1]))
    def __add__(s, o): return Forma(s.cont + o.cont)
    def pontos(s, n=16):
        out = []
        for c in s.cont:
            pts = [c[0]]
            for g in c[1:]:
                if g[0] == 'L': pts.append(g[1])
                else:
                    p0 = pts[-1]
                    for i in range(1, n + 1):
                        t = i / n; u = 1 - t
                        pts.append(tuple(u**3*p0[k] + 3*u*u*t*g[1][k] + 3*u*t*t*g[2][k] + t**3*g[3][k] for k in (0, 1)))
            out.append(pts)
        return out
    def caixa(s):
        P = [p for c in s.pontos() for p in c]
        xs = [p[0] for p in P]; ys = [p[1] for p in P]
        return min(xs), min(ys), max(xs), max(ys)
    def d(s, n=3):
        f = lambda v: (f'{v:.{n}f}'.rstrip('0').rstrip('.') or '0').replace('-0', '0') if abs(v) < 10**-n else f'{v:.{n}f}'.rstrip('0').rstrip('.')
        o = []
        for c in s.cont:
            o.append(f'M{f(c[0][0])} {f(c[0][1])}')
            for g in c[1:]:
                o.append(g[0] + ' '.join(f'{f(p[0])} {f(p[1])}' for p in g[1:]))
            o.append('Z')
        return ''.join(o)


def poli(*pts): return Forma([[pts[0]] + [('L', p) for p in pts[1:]]])
def ret(x0, y0, x1, y1): return poli((x0, y0), (x1, y0), (x1, y1), (x0, y1))
def circ(cx, cy, r):
    k = r * K
    return Forma([[(cx + r, cy), ('C', (cx + r, cy + k), (cx + k, cy + r), (cx, cy + r)), ('C', (cx - k, cy + r), (cx - r, cy + k), (cx - r, cy)),
                   ('C', (cx - r, cy - k), (cx - k, cy - r), (cx, cy - r)), ('C', (cx + k, cy - r), (cx + r, cy - k), (cx + r, cy))]])
def inverter(f):
    out = []
    for c in f.cont:
        pts = [c[0]] + [g[-1] for g in c[1:]]; novo = [pts[-1]]
        for i in range(len(c) - 1, 0, -1):
            g = c[i]; a = pts[i - 1]
            novo.append(('L', a) if g[0] == 'L' else ('C', g[2], g[1], a))
        out.append(novo)
    return Forma(out)

def unir(f):
    """Uniao booleana: elimina contornos sobrepostos (obrigatorio para corte, bordado e plotter)."""
    import pathops
    pt = pathops.Path(fillType=pathops.FillType.WINDING); pen = pt.getPen()
    for c in f.cont:
        pen.moveTo(c[0])
        for g in c[1:]: pen.lineTo(g[1]) if g[0] == 'L' else pen.curveTo(*g[1:])
        pen.closePath()
    pt.simplify(fix_winding=True, keep_starting_points=False)
    out, cur = [], None
    for op, a in pt.segments:
        if op == 'moveTo': cur = [tuple(a[0])]
        elif op == 'lineTo': cur.append(('L', tuple(a[0])))
        elif op == 'curveTo': cur.append(('C', *map(tuple, a)))
        elif op == 'qCurveTo':
            pts = [tuple(q) for q in a if q is not None]
            if a[-1] is None:   # contorno fechado so com pontos de controle (circulos em curvas quadraticas, como o pingo do i)
                m = tuple((pts[0][n] + pts[-1][n]) / 2 for n in (0, 1)); cur = [m]; pts.append(m)
            ul = cur[-1][-1] if len(cur) > 1 else cur[0]
            for j in range(len(pts) - 1):
                q = pts[j]; e = pts[j + 1] if j == len(pts) - 2 else tuple((pts[j][n] + pts[j + 1][n]) / 2 for n in (0, 1))
                cur.append(('C', tuple(ul[n] + 2 / 3 * (q[n] - ul[n]) for n in (0, 1)), tuple(e[n] + 2 / 3 * (q[n] - e[n]) for n in (0, 1)), e)); ul = e
        elif op in ('closePath', 'endPath'): out.append(cur)
    return Forma(out)

# ---------------------------------------------------------------- SIMBOLO
# Malha 24 x 12 modulos (240 x 120). Angulos: 1:4 (14,04 graus), 1:1 (45 graus).
SIM_W, SIM_H = 240, 120
def simbolo():
    k, top, vt, leg, sy, gap = 30, 44, 44, 36, 45, 12
    c = SIM_W / 2; V = c - k - top                         # vale do V a 45 graus
    ext = lambda y: k - y / 4                               # aresta externa 1:4
    xo = ext(sy); up = lambda x: sy + (x - xo) / 4          # corte do farol, perpendicular a perna
    x = (V + vt - c - sy + xo / 4) / (1 / 4 - 1); p = (x, up(x))
    d = gap * math.sqrt(17) / 4
    braco = poli((k, 0), (k + top, 0), (c, V), (c, V + vt), p, (xo, sy))
    def inter(a, off):   # intersecao da reta x=a-y/4 com a linha do corte deslocada
        y = (sy + off + (a - xo) / 4) / (1 + 1 / 16); return (a - y / 4, y)
    perna = poli(inter(k, d), inter(k + leg, d), (k + leg - SIM_H / 4, SIM_H), (0, SIM_H))
    folga = .29
    a, b = d * folga, d * (1 - folga); fim = p[0] + p[1] / 4 - 3
    farol = poli(inter(k, a), inter(fim, a), inter(fim, b), inter(k, b))
    r = {'braco_e': braco, 'perna_e': perna, 'farol_e': farol}
    for n in list(r): r[n[:-1] + 'd'] = r[n].espelhar(c)
    return r

# ---------------------------------------------------------------- LETTERING
H, T = 100, 17
def _M(w=132, sh=26, vt=36):
    k, c, leg = H / 4, w / 2, T * 1.2; vy = (c - k - sh) * 2
    y = (vy + vt - 2 * c + 2 * (k + leg)) / 1.5; x = k + leg - y / 4
    e = [(k, 0), (k + sh, 0), (c, vy)]; m = lambda p: (w - p[0], p[1])
    return poli(*e, m(e[1]), m(e[0]), (w, H), (w - leg, H), m((x, y)), (c, vy + vt), (x, y), (leg, H), (0, H)), w
def _E(w=90):
    h = T * 1.12; m = w * .88; a, b = H / 2 - T / 2, H / 2 + T / 2
    return poli((0, 0), (w, 0), (w, T), (h, T), (h, a), (m, a), (m, b), (h, b), (h, H - T), (w, H - T), (w, H), (0, H)), w
def _C(w=106, r=36):
    h = T * 1.12; ri = r - T; k, q = r * (1 - K), ri * (1 - K)
    return Forma([[(r, 0), ('L', (w, 0)), ('L', (w, T)), ('L', (h + ri, T)), ('C', (h + q, T), (h, T + q), (h, T + ri)),
                   ('L', (h, H - T - ri)), ('C', (h, H - T - q), (h + q, H - T), (h + ri, H - T)), ('L', (w, H - T)), ('L', (w, H)),
                   ('L', (r, H)), ('C', (k, H), (0, H - k), (0, H - r)), ('L', (0, r)), ('C', (0, k), (k, 0), (r, 0))]]), w
def _T(w=124):
    s = T * .57; c = w / 2
    return poli((0, 0), (w, 0), (w, T), (c + s, T), (c + s, H), (c - s, H), (c - s, T), (0, T)), w
def _A(ap=26):
    w = H + ap; c = w / 2; lw = T * 1.32; hy = H - (c - lw) * 2; h = c - lw - T * .72
    return poli((0, H), (H / 2, 0), (H / 2 + ap, 0), (w, H), (w - lw, H), (c, hy), (lw, H)), w, poli((c - h, H), (c, H - 2 * h), (c + h, H))
ESPACO = (26, 30, 16, 16, 34, 30)
def lettering():
    """Devolve (letras, triangulo, largura, eixo_do_A). O eixo do A coincide com o centro da palavra."""
    x, letras, tri, eixo = 0, [], None, 0
    for i, ch in enumerate('MECATEC'):
        if ch == 'A': g, w, t = _A(); tri = t.mover(x); eixo = x + w / 2
        else: g, w = dict(M=_M, E=_E, C=_C, T=_T)[ch]()
        letras.append(g.mover(x)); x += w + (ESPACO[i] if i < 6 else 0)
    return letras, tri, x, eixo

# ---------------------------------------------------------------- TEXTO EM CURVAS
_cache = {}
def fonte(n):
    if n not in _cache: _cache[n] = TTFont(FONTES / f'{n}.ttf')
    return _cache[n]
def _kern(f, a, b): return 0
def texto(t, fam='Sora-400', cap=10, track=0.0):
    """Converte texto em contornos. cap = altura das maiusculas; track = espacamento em fracao da altura."""
    f = fonte(fam); gs = f.getGlyphSet(); cm = f.getBestCmap(); ch = f['OS/2'].sCapHeight; k = cap / ch
    x, out = 0, Forma()
    for i, c in enumerate(t):
        g = gs[cm[ord(c)]]; pen = DecomposingRecordingPen(gs); g.draw(pen); cur = None
        for op, a in pen.value:
            if op == 'moveTo': cur = [a[0]]; ult = a[0]
            elif op == 'lineTo': cur.append(('L', a[0])); ult = a[0]
            elif op == 'qCurveTo':
                pts = list(a)
                if pts[-1] is None:
                    pts = pts[:-1]; ini = ((pts[0][0] + pts[-1][0]) / 2, (pts[0][1] + pts[-1][1]) / 2); cur = [ini]; ult = ini; pts.append(ini)
                for j in range(len(pts) - 1):
                    q = pts[j]; e = pts[j + 1] if j == len(pts) - 2 else ((pts[j][0] + pts[j + 1][0]) / 2, (pts[j][1] + pts[j + 1][1]) / 2)
                    c1 = tuple(ult[n] + 2 / 3 * (q[n] - ult[n]) for n in (0, 1)); c2 = tuple(e[n] + 2 / 3 * (q[n] - e[n]) for n in (0, 1))
                    cur.append(('C', c1, c2, e)); ult = e
            elif op == 'curveTo': cur.append(('C', *a)); ult = a[-1]
            elif op in ('closePath', 'endPath'): out.cont.append(cur) if cur and len(cur) > 2 else None
        n = len(out.cont)
        out._fim = n
        # aplica posicao
        ini = getattr(out, '_ini', 0)
        for j in range(ini, n):
            cc = out.cont[j]; mv = lambda p, x=x: ((p[0] * k + x), -p[1] * k + cap)
            out.cont[j] = [mv(cc[0])] + [(s[0], *[mv(p) for p in s[1:]]) for s in cc[1:]]
        out._ini = n
        x += g.width * k + (track * cap if i < len(t) - 1 else 0)
    esc = 1000 / cap; r = unir(Forma(out.cont).escalar(esc)).escalar(1 / esc); r.largura = x
    return r
def texto_em(t, largura, cap, fam='Sora-400'):
    """Ajusta o espacamento para a linha ocupar exatamente a largura pedida (alinhamento optico pelas bordas)."""
    a = texto(t, fam, cap, 0); b0 = a.caixa(); tr = (largura - (b0[2] - b0[0])) / (len(t) - 1) / cap
    f = texto(t, fam, cap, tr); b = f.caixa(); g = f.mover(-b[0]); g.track = tr
    return g

# ---------------------------------------------------------------- EMBLEMA FRONTAL (edicao de grande formato)
def traco(p0, c1, c2, p3, w0, w1, w2=None):
    """Traco Bezier com espessura variavel, expandido em contorno fechado de apenas 4 nos."""
    w2 = w0 if w2 is None else w2
    def nrm(a, b):
        dx, dy = b[0] - a[0], b[1] - a[1]; l = math.hypot(dx, dy) or 1; return (-dy / l, dx / l)
    n0, n3 = nrm(p0, c1), nrm(c2, p3); nm = nrm(c1, c2)
    def desl(p, n, w): return (p[0] + n[0] * w / 2, p[1] + n[1] * w / 2)
    a0, a3 = desl(p0, n0, w0), desl(p3, n3, w2); b0, b3 = desl(p0, n0, -w0), desl(p3, n3, -w2)
    n1 = tuple((n0[i] + nm[i]) / 2 for i in (0, 1)); n2 = tuple((n3[i] + nm[i]) / 2 for i in (0, 1)); wm = (4 * w1 - (w0 + w2) / 2) / 3
    return Forma([[a0, ('C', desl(c1, n1, wm), desl(c2, n2, wm), a3), ('L', b3), ('C', desl(c2, n2, -wm), desl(c1, n1, -wm), b0)]])
def emblema():
    """Frente do veiculo em linhas minimas. Eixo x=0, base y=0 (y para baixo)."""
    e = {}
    L = lambda a, b, w0, w1, w2=None: traco(a, tuple(a[i] + (b[i] - a[i]) / 3 for i in (0, 1)), tuple(a[i] + (b[i] - a[i]) * 2 / 3 for i in (0, 1)), b, w0, w1, w2)
    teto = traco((-192, -196), (-120, -209), (120, -209), (192, -196), 5, 9)
    col = traco((-192, -196), (-228, -168), (-262, -132), (-300, -100), 5, 7, 2)
    capo = traco((-262, -104), (-150, -116), (150, -116), (262, -104), 1.5, 5)
    para = traco((-452, 0), (-458, -62), (-430, -82), (-300, -100), 2, 8, 2)
    vinco = traco((-300, -100), (-232, -98), (-196, -76), (-168, -48), 2, 6, 1.5)
    retro = Forma([[(-312, -110), ('L', (-330, -132)), ('C', (-334, -138), (-340, -140), (-348, -140)), ('L', (-392, -138)), ('C', (-410, -137), (-414, -122), (-398, -120)), ('L', (-344, -116)), ('C', (-332, -116), (-322, -112), (-312, -110))],])
    e['linha'] = None
    farol = poli((-410, -62), (-402, -46), (-236, -14), (-250, -26), (-398, -58))
    junta = poli((-192.6, -198.5), (-194.0, -197.6), (-191.2, -193.2), (-189.6, -193.6))
    e['linha'] = teto + capo + junta + inverter(junta.espelhar(0))
    for f in (col, para, vinco, retro): e['linha'] = e['linha'] + f + f.espelhar(0)
    e['linha'] = unir(Forma(e['linha'].cont).escalar(50)).escalar(1 / 50)
    e['luz'] = farol + farol.espelhar(0)
    e['arco'] = traco((-330, -190), (-190, -330), (190, -330), (330, -190), 1, 6.5)
    g = L((-160, -46), (-66, -46), 1.2, 3, 3.2); e['fio'] = g + g.espelhar(0)
    return e

# ---------------------------------------------------------------- COMPOSICOES
def _peca(papel, forma): return (papel, forma)
def _simb(x, y, k, farol=True):
    s = simbolo(); r = []
    for n, f in s.items():
        if n.startswith('farol') and not farol: continue
        r.append((n, f.escalar(k).mover(x, y)))
    return r
def _letr(x, y, k):
    l, t, W, _ = lettering()
    return [('letra', f.escalar(k).mover(x, y)) for f in l] + [('triangulo', t.escalar(k).mover(x, y))]
LW = lettering()[2]
def _centro(f, cx, y): b = f.caixa(); return f.mover(cx - (b[0] + b[2]) / 2, y)
def _assin(cx, y, largura, cap, t=None, frac=.60, fios=True):
    t = t or DADOS['assinatura']; f = texto_em(t, largura * frac, cap, 'Sora-400')
    r = [('assinatura', _centro(f, cx, y))]
    if fios:
        m = largura * (1 - frac) / 2 - cap * 1.5; e = cap * .11
        for s in (-1, 1):
            x0 = cx + s * largura / 2; x1 = x0 - s * m; yy = y + cap / 2
            r.append(('fio', poli((x0, yy), (x1, yy - e / 2 * 1.2), (x1, yy + e / 2 * 1.2)) if s < 0 else poli((x0, yy), (x1, yy + e / 2 * 1.2), (x1, yy - e / 2 * 1.2))))
    return r
def composicao(nome):
    k = 1.42
    if nome == 'simbolo': return _simb(0, 0, 1)
    if nome == 'simbolo_reduzido': return _simb(0, 0, 1, farol=False)
    if nome == 'tipografico': return _letr(0, 0, 1)
    if nome == 'tipografico_institucional':
        return _letr(0, 0, 1) + [('descritor', texto_em(DADOS['descritor'], LW, 23, 'Sora-400').mover(0, 142))]
    if nome.startswith('principal'):
        w = SIM_W * k; p = _simb((LW - w) / 2, 0, k) + _letr(0, SIM_H * k + 58, 1); y = SIM_H * k + 158
        if nome == 'principal_assinatura': p += _assin(LW / 2, y + 42, LW, 27)
        if nome == 'principal_institucional': p += [('descritor', texto_em(DADOS['descritor'], LW, 23, 'Sora-400').mover(0, y + 42))]
        if nome == 'principal_completo':
            p += _assin(LW / 2, y + 42, LW, 27); p += [('descritor', _centro(texto_em(DADOS['descritor'], LW * .80, 16.5, 'Sora-400'), LW / 2, y + 100))]
        if nome == 'principal_automotive_premium': p += [('descritor', texto_em('AUTOMOTIVE PREMIUM', LW, 25, 'Sora-400').mover(0, y + 42))]
        if nome == 'principal_centro_automotivo': p += [('descritor', texto_em('CENTRO AUTOMOTIVO PREMIUM', LW, 23, 'Sora-400').mover(0, y + 42))]
        return p
    if nome.startswith('horizontal'):
        x = SIM_W * 1.0 + 52 + 40
        if nome == 'horizontal':
            s = 1.0; return _simb(0, 0, s) + [('fio', ret(SIM_W * s + 44, 0, SIM_W * s + 46, 120))] + _letr(SIM_W * s + 90, 10, 1)
        s = 1.32; h = SIM_H * s; x = SIM_W * s + 104
        b = _simb(0, 0, s) + [('fio', ret(SIM_W * s + 51, 0, SIM_W * s + 53, h))] + _letr(x, 0, 1)
        if nome == 'horizontal_institucional': b += [('descritor', texto_em(DADOS['descritor'], LW, 23, 'Sora-400').mover(x, h - 23))]
        if nome == 'horizontal_assinatura': b += _assin(x + LW / 2, h - 25, LW, 25)
        return b
    if nome == 'horizontal_bordado':
        # variante de producao para bordado abaixo de 250 mm: sem as laminas (ficariam com menos de 1 mm) e com filete em ponto cheio
        return _simb(0, 0, 1, farol=False) + [('fio', ret(281, 0, 293, 120))] + _letr(334, 10, 1)
    if nome == 'compacto':
        k = 1.0; e = SIM_W * 1.0 / LW * 1.0
        return _simb(0, 0, 1) + _letr(0, 120 + 26, SIM_W / LW)
    if nome == 'emblema_frontal':
        e = emblema(); cx = LW / 2; f = LW / 960; y0 = 330 * f
        p = [(n, g.escalar(f).mover(cx, y0)) for n, g in (('arco', e['arco']), ('linha', e['linha']), ('luz', e['luz']), ('fio', e['fio']))]
        s = .46; p += _simb(cx - SIM_W * s / 2, y0 - 60, s, farol=False); p += _letr(0, y0 + 38, 1); y = y0 + 138
        p += _assin(cx, y + 42, LW, 27); p += [('descritor', _centro(texto_em(DADOS['descritor'], LW * .80, 16.5, 'Sora-400'), cx, y + 100))]
        return p
    raise KeyError(nome)
COMPOSICOES = ['principal', 'principal_institucional', 'principal_assinatura', 'principal_completo', 'principal_automotive_premium', 'principal_centro_automotivo',
               'horizontal', 'horizontal_institucional', 'horizontal_assinatura', 'compacto', 'tipografico', 'tipografico_institucional', 'simbolo', 'simbolo_reduzido', 'emblema_frontal']
_OURO = ('farol_e', 'farol_d', 'triangulo', 'fio', 'arco')
def cores(esquema):
    c = COR
    if esquema == 'prata': b, o, s = c['prata'], c['dourado'], c['prata']
    elif esquema == 'grafite': b, o, s = c['grafite'], c['dourado_escuro'], c['grafite']
    elif esquema == 'mono_preto': b = o = s = '#000000'
    elif esquema == 'mono_branco': b = o = s = '#FFFFFF'
    elif esquema == 'mono_prata': b = o = s = c['prata']
    elif esquema == 'mono_dourado': b = o = s = c['dourado']
    elif esquema == 'metalico': b, o, s = 'm', 'o', c['prata']
    def f(papel):
        if papel in _OURO: return 'url(#ouro)' if esquema == 'metalico' else o
        if papel in ('assinatura', 'descritor'): return s
        if papel == 'luz': return b if esquema != 'metalico' else COR['branco']
        if esquema == 'metalico': return {'braco_e': 'url(#pr1)', 'braco_d': 'url(#pr2)', 'perna_e': 'url(#pr2)', 'perna_d': 'url(#pr3)'}.get(papel, 'url(#pr1l)')
        return b
    return f
ESQUEMAS = ['metalico', 'prata', 'grafite', 'mono_preto', 'mono_branco']
def limites(pecas):
    B = [f.caixa() for _, f in pecas]; return min(b[0] for b in B), min(b[1] for b in B), max(b[2] for b in B), max(b[3] for b in B)
def _grad(id, y0, y1, paradas, x0=0, x1=0):
    return f'<linearGradient id="{id}" gradientUnits="userSpaceOnUse" x1="{x0:.1f}" y1="{y0:.1f}" x2="{x1:.1f}" y2="{y1:.1f}">' + ''.join(f'<stop offset="{o}" stop-color="{c}"/>' for o, c in paradas) + '</linearGradient>'
def defs(pecas, pref=''):
    d = dict()
    def cx(ps): B = [f.caixa() for n, f in pecas if n in ps]; return (min(b[1] for b in B), max(b[3] for b in B)) if B else (0, 1)
    a = cx(('braco_e', 'perna_e')); l = cx(('letra', 'linha')) if any(n == 'letra' for n, _ in pecas) else a
    if any(n == 'letra' for n, _ in pecas): l = cx(('letra',))
    o = cx(_OURO)
    s = _grad('pr1', a[0], a[1], [(0, '#FFFFFF'), (.38, '#D9DCE0'), (.75, '#AEB3BA')]) + _grad('pr2', a[0], a[1], [(0, '#C9CDD2'), (.5, '#9CA1A8'), (1, '#7F858D')]) + _grad('pr3', a[0], a[1], [(0, '#A7ACB3'), (1, '#6B7078')])
    s += _grad('pr1l', l[0], l[1], [(0, '#F4F5F7'), (.46, '#C7CBD0'), (.54, '#AEB3BA'), (1, '#DDE0E4')]) + _grad('ouro', o[0], o[1], [(0, '#E3CB97'), (.5, '#C6A66A'), (1, '#A17F47')])
    return '<defs>' + s + '</defs>'
def svg_pecas(pecas, esquema):
    f = cores(esquema); return ''.join(f'<path id="{n}{i}" fill="{f(n)}" d="{g.d()}"/>' for i, (n, g) in enumerate(pecas))
def svg(nome, esquema, margem=0, fundo=None, px=None, dentro=False):
    p = composicao(nome); x0, y0, x1, y1 = limites(p); m = margem
    vb = (x0 - m, y0 - m, x1 - x0 + 2 * m, y1 - y0 + 2 * m)
    s = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb[0]:.2f} {vb[1]:.2f} {vb[2]:.2f} {vb[3]:.2f}"' + (f' width="{px}"' if px else '') + f' role="img" aria-label="MECATEC"><title>MECATEC {nome} ({esquema})</title>'
    if esquema == 'metalico': s += defs(p)
    if fundo: s += f'<rect x="{vb[0]:.2f}" y="{vb[1]:.2f}" width="{vb[2]:.2f}" height="{vb[3]:.2f}" fill="{fundo}"/>'
    return s + f'<g fill-rule="evenodd">{svg_pecas(p, esquema)}</g></svg>'
_uid = [0]
def inline(nome, esquema, estilo='', cls=''):
    """SVG para HTML, com ids de gradiente unicos."""
    _uid[0] += 1; u = f'u{_uid[0]}'; s = svg(nome, esquema)
    import re
    s = re.sub(r'<title>.*?</title>', '', s); s = re.sub(r' id="(?!pr|ouro)[^"]*"', '', s)
    for g in ('pr1l', 'pr1', 'pr2', 'pr3', 'ouro'): s = s.replace(f'id="{g}"', f'id="{u}{g}"').replace(f'url(#{g})', f'url(#{u}{g})')
    return s.replace('<svg ', f'<svg class="{cls}" style="overflow:visible;{estilo}" ', 1)

# ---------------------------------------------------------------- PDF CMYK (reportlab)
def rl_path(cv, forma, ox, oy, k, alt):
    p = cv.beginPath(); t = lambda q: (ox + q[0] * k, alt - (oy + q[1] * k))
    for c in forma.cont:
        p.moveTo(*t(c[0]))
        for g in c[1:]:
            if g[0] == 'L': p.lineTo(*t(g[1]))
            else: p.curveTo(*t(g[1]), *t(g[2]), *t(g[3]))
        p.close()
    return p
def rl_cor(h):
    from reportlab.lib.colors import CMYKColor
    return CMYKColor(*CMYK[h.upper()])
def rl_logo(cv, nome, esquema, x, y, largura, alt):
    """Desenha a composicao em CMYK. x,y = canto superior esquerdo (pt), alt = altura da pagina."""
    p = composicao(nome); b = limites(p); k = largura / (b[2] - b[0]); f = cores(esquema)
    for n, g in p:
        cv.setFillColor(rl_cor(f(n))); cv.drawPath(rl_path(cv, g, x - b[0] * k, y - b[1] * k, k, alt), stroke=0, fill=1, fillMode=0)
    return (b[3] - b[1]) * k
def proporcao(nome): b = limites(composicao(nome)); return (b[2] - b[0]) / (b[3] - b[1])

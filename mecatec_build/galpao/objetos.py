"""Objetos de oficina do galpão: bancadas, painéis de ferramentas, estantes, carrinhos, compressor, guincho, motores, pneus, tambores. Tudo modelado aqui."""
from carros import *; import carros as K_
RO = np.random.default_rng(31); esc = lambda *v: v[RO.integers(len(v))]
class em:
    """Contexto de posição: x, y, giro em graus, altura."""
    def __init__(s, x, y, a=0, z=0, m=None): s.m = Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.radians(a), 4, 'Z') if m is None else m
    def __enter__(s): s.a = G.MTX; G.MTX = s.m if s.a is None else s.a @ s.m
    def __exit__(s, *_): G.MTX = s.a
par = lambda lado, y: em(lado * 9.99, y, 90 * lado)                    # x ao longo da parede, y saindo dela
VERT = Matrix.Rotation(-math.pi / 2, 4, 'Y')
def torno_v(m, x, y, z, perfil, seg=32): torno_p(m, perfil, Matrix.Translation((x, y, z)) @ VERT, seg)
def pneu(x, y, z, R=.30, larg=.19, M=None):
    M = M or Matrix.Translation((x, y, z + larg / 2)) @ VERT; h, ra = larg / 2, .61 * R; q = [(-h * .6, ra), (-h * .98, ra + .018), (-h, R * .82), (-h * .93, R * .95), (-h * .78, R * .99)]
    for k in range(4): a = -h * .72 + k * h * .38; q += [(a, R), (a + h * .27, R), (a + h * .28, R - .009), (a + h * .37, R - .009)]
    torno_p('borracha', q[:-2] + [(h * .78, R * .99), (h * .93, R * .95), (h, R * .82), (h * .98, ra + .018), (h * .6, ra)], M, 44); torno_p('fundo', [(h * .6, ra), (0, ra + .07), (-h * .6, ra)], M, 44)
def pilha(x, y, n, R=.30, larg=.19):
    for k in range(n): pneu(x + RO.normal(0, .012), y + RO.normal(0, .012), k * larg * 1.0, R, larg)
def motor(tampa='grafite'):
    bloco('fundo', (-.13, -.22, 0), (.13, .20, .10), .08); bloco('aco', (-.17, -.25, .10), (.17, .25, .36), .08); [bloco('aco', (-.185, y, .12), (.185, y + .02, .34), .1) for y in (-.18, -.06, .06, .18)]; bloco('aco', (-.15, -.25, .36), (.15, .25, .46), .08); bloco(tampa, (-.105, -.235, .46), (.105, .235, .53), .08); bloco('fundo', (-.155, -.255, .355), (.155, .255, .362), .1); cil('ouro_t', (0, .12, .53), (0, .12, .556), .03, seg=16); [cil('preto', (-.045, y, .53), (-.045, y, .56), .012, seg=10) for y in (-.18, -.06, .06, .18)]
    for y in (-.19, -.065, .065, .19): cil('aco', (.15, y, .41), (.27, y, .45), .025, seg=12); cil('estrutura', (-.15, y, .41), (-.235, y, .33), .023, seg=12)
    cil('aco', (.275, -.23, .455), (.275, .23, .455), .042, seg=16); cil('estrutura', (-.24, -.21, .325), (-.24, .24, .30), .036, seg=16); cil('preto', (0, -.25, .20), (0, -.295, .20), .088, seg=26); cil('aco', (0, -.295, .20), (0, -.30, .20), .055, seg=20); cil('preto', (.12, -.25, .39), (.12, -.29, .39), .05, seg=20); cil('aco', (-.16, -.24, .28), (-.16, -.10, .28), .066, seg=20); cil('fundo', (-.16, -.285, .28), (-.16, -.25, .28), .04, seg=16); cil('aco', (0, .25, .24), (0, .30, .24), .165, seg=34); cil('fundo', (0, .30, .24), (0, .304, .24), .06, seg=20); cil('branco', (.17, .05, .20), (.26, .05, .20), .042, seg=16)
def girafa(x, y, a, cor='vermelho'):
    with em(x, y, a):
        for s in (-1, 1): barra(cor, (s * .30, 0, .09), (s * .46, 1.55, .09), .07, .07); [cil('preto', (s * (.30 + .16 * v / 1.55) - .03, v, .045), (s * (.30 + .16 * v / 1.55) + .03, v, .045), .045, seg=16) for v in (.0, 1.5)]
        barra(cor, (-.46, .02, .09), (.46, .02, .09), .08, .08); barra(cor, (0, .02, .09), (0, .06, 1.55), .09, .09); [barra(cor, (s * .28, .45, .12), (0, .05, .95), .04, .04) for s in (-1, 1)]; barra(cor, (0, .0, 1.58), (0, 1.28, 1.93), .08, .09); cil('preto', (0, .13, .62), (0, .36, 1.22), .042, seg=18); cil('prata', (0, .36, 1.22), (0, .53, 1.68), .022, seg=14); cil('aco', (0, 1.22, 1.88), (0, 1.22, 1.55), .012, seg=8); [barra('aco', (0, 1.22, 1.56), (sx * .12, 1.22 + sy * .18, 1.36), .014, .014) for sx in (-1, 1) for sy in (-1, 1)]; cil('preto', (.05, .02, .75), (.05, -.35, 1.0), .014, seg=8)
        with em(0, 1.22, 8, .83): motor('ouro_t')
def motor_cav(x, y, a, tampa='grafite', cor='grafite'):
    with em(x, y, a):
        for s in (-1, 1): barra(cor, (s * .36, -.45, .07), (s * .36, .45, .07), .06, .06); [cil('preto', (s * .36 - .025, v, .035), (s * .36 + .025, v, .035), .035, seg=14) for v in (-.42, .42)]
        barra(cor, (-.36, .40, .07), (.36, .40, .07), .07, .07); barra(cor, (0, .40, .07), (0, .40, .92), .08, .08); cil('estrutura', (0, .44, .78), (0, .26, .78), .055, seg=18); cil('estrutura', (0, .26, .78), (0, .24, .78), .15, seg=24); bloco('estrutura', (-.24, -.35, .10), (.24, .30, .13), .2)
        with em(0, -.10, 0, .52): motor(tampa)
def compressor(x, y, a, cor='vermelho'):
    with em(x, y, a):
        torno_p(cor, [(-.80, .001), (-.785, .11), (-.74, .19), (-.66, .245), (-.55, .26), (.55, .26), (.66, .245), (.74, .19), (.785, .11), (.80, .001)], Matrix.Translation((0, 0, .44)), 36); [bloco('preto', (s * .5 - .03, -.18, 0), (s * .5 + .03, .18, .22), .3) for s in (-1, 1)]; bloco('preto', (-.55, -.16, .69), (.55, .16, .72), .2); cil('estrutura', (-.42, 0, .86), (-.12, 0, .86), .12, seg=26); cil('fundo', (-.45, 0, .86), (-.42, 0, .86), .09, seg=20)
        for s in (-1, 1): [cil('aco', (.27, s * (.05 + k * .032), .86 + k * .034), (.27, s * (.065 + k * .032), .876 + k * .034), .082, seg=20) for k in range(6)]
        bloco('estrutura', (.17, -.10, .72), (.37, .10, .90), .2); cil('preto', (-.27, .20, .88), (-.27, .235, .88), .07, seg=20); cil('preto', (.27, .20, .88), (.27, .235, .88), .21, seg=36); [barra('preto', (-.27, .218, .88 + s * .07), (.27, .218, .88 + s * .21), .02, .006) for s in (-1, 1)]; cil('aco', (.27, .10, 1.05), (.60, 0, .70), .012, seg=8); cil('branco', (.45, -.17, .80), (.45, -.19, .80), .035, seg=18); cil('aco', (.45, -.10, .70), (.45, -.17, .80), .01, seg=8)
def tambor(x, y, cor='grafite', z=0): torno_v(cor, x, y, z, [(0, .001), (0, .285), (.02, .292), (.28, .288), (.295, .302), (.31, .288), (.57, .288), (.585, .302), (.60, .288), (.86, .292), (.88, .285), (.868, .272), (.866, .001)], 36); cil('estrutura', (x + .17, y, z + .866), (x + .17, y, z + .89), .03, seg=14); bloco('ouro_t', (x - .10, y - .2945, z + .36), (x + .10, y - .285, z + .52), .3) if cor == 'grafite' else None
def tralha(L, d, z, n, hmax=.30, y0=.05):
    """Caixas, latas e frascos em fila sobre uma superfície."""
    x = -L / 2 + .06
    while x < L / 2 - .12:
        t = RO.random(); w = RO.uniform(.12, .38)
        if t < .52: h = RO.uniform(.10, hmax); m = esc('papelao', 'papelao', 'branco', 'grafite', 'papelao', 'preto', 'vermelho'); w = min(w, L / 2 - x - .02); y1 = y0 + RO.uniform(.6, .92) * (d - y0); bloco(m, (x, y0, z), (x + w, y1, z + h), .2); bloco('ouro_t', (x + .02, y1, z + h * .55), (x + w - .02, y1 + .002, z + h * .64), 9) if m in ('grafite', 'preto') else bloco('branco', (x + w * .2, y1, z + h * .3), (x + w * .7, y1 + .002, z + h * .7), 9) if m == 'papelao' else None; x += w + RO.uniform(.0, .05)
        elif t < .86:
            m = esc('ouro_t', 'preto', 'grafite', 'branco', 'vermelho', 'ouro_t'); r = RO.uniform(.045, .06); h = min(RO.uniform(.16, .26), hmax)
            for k in range(RO.integers(2, 6)):
                if x + 2 * r > L / 2: break
                cil(m, (x + r, d * .62, z), (x + r, d * .62, z + h * .8), r, seg=16); cil(m, (x + r, d * .62, z + h * .8), (x + r, d * .62, z + h * .9), r, .02, seg=16, tampa=False); cil('preto', (x + r, d * .62, z + h * .88), (x + r, d * .62, z + h), .022, seg=12); bloco('branco', (x + r - .03, d * .62 + r - .004, z + .05), (x + r + .03, d * .62 + r + .001, z + h * .55), 9); x += 2 * r + .012
        else: x += RO.uniform(.08, .25)
def bancada(L=2.2, d=.65, h=.90):
    [barra('grafite', (s * (L / 2 - .05), y, 0), (s * (L / 2 - .05), y, h - .05), .05, .05) for s in (-1, 1) for y in (.05, d - .05)]; bloco('madeira', (-L / 2, 0, h - .05), (L / 2, d, h), .12); bloco('grafite', (-L / 2, d - .06, h - .13), (L / 2, d - .02, h - .05), .3); bloco('estrutura', (-L / 2 + .03, .03, .22), (L / 2 - .03, d - .06, .25), .15); bloco('ouro_t', (-L / 2, d - .021, h - .085), (L / 2, d - .017, h - .075), .4); bloco('grafite', (L / 2 - .62, .05, h - .42), (L / 2 - .10, d - .03, h - .14), .15); [bloco('prata', (L / 2 - .46, d - .03, h - .22 - k * .13), (L / 2 - .26, d - .012, h - .205 - k * .13), .3) for k in (0, 1)]
    with em(-L / 2 + .28, d - .20, 0, h): bloco('estrutura', (-.07, -.10, 0), (.07, .10, .05), .1); bloco('grafite', (-.05, -.12, .05), (.05, .02, .16), .1); bloco('grafite', (-.05, .06, .06), (.05, .13, .16), .1); bloco('aco', (-.07, .02, .12), (.07, .028, .165), .1); bloco('aco', (-.07, .052, .12), (.07, .06, .165), .1); cil('aco', (0, .13, .10), (0, .21, .10), .013, seg=10); cil('aco', (-.10, .20, .10), (.10, .20, .10), .007, seg=8)
    tralha(L - .8, .34, h, 5, .26); tralha(L - .3, d - .1, .25, 5, .30)
    bloco('aco', (.05, .38, h), (.42, .56, h + .09), .08); [cil('fundo', (.10 + k * .09, .47, h + .085), (.10 + k * .09, .47, h + .092), .033, seg=16) for k in range(4)]; bloco('vermelho', (-.35, .40, h + .001), (-.12, .58, h + .018), .1)
def chave(x, z, t, y=.03):
    barra('prata', (x, y, z - t * .42), (x, y, z + t * .42), .016 + t * .03, .007, 9, (0, 1, 0)); cil('prata', (x, y - .005, z - t * .45), (x, y + .006, z - t * .45), .012 + t * .055, seg=14); cil('prata', (x, y - .005, z + t * .45), (x, y + .006, z + t * .45), .013 + t * .06, seg=14); cil('grafite', (x, y + .006, z - t * .45), (x, y + .0065, z - t * .45), .006 + t * .03, seg=12)
def painel(L=2.2, h=1.05, z=1.15):
    bloco('grafite', (-L / 2, 0, z), (L / 2, .025, z + h), .15); [bloco('ouro_t', a, b, .3) for a, b in (((-L / 2, .0, z - .012), (L / 2, .032, z)), ((-L / 2, 0, z + h), (L / 2, .032, z + h + .012)))]
    n = 14; [chave(-L / 2 + .10 + k * .072, z + h - .10 - (.36 - k * .016) / 2, .36 - k * .016) for k in range(n)]
    for k in range(8): x = -L / 2 + .12 + k * .085; c = esc('vermelho', 'ouro_t', 'ouro_t'); cil(c, (x, .045, z + .43), (x, .045, z + .32), .016, seg=12); cil('prata', (x, .045, z + .32), (x, .045, z + .13), .005, seg=8)
    for k in range(4): x = .15 + k * .17; [barra('prata', (x - s * .012, .04, z + h - .10), (x + s * .012, .04, z + h - .20), .018, .012) for s in (-1, 1)]; [barra('vermelho' if k % 2 else 'preto', (x + s * .012, .04, z + h - .20), (x + s * .045, .04, z + h - .36), .018, .018) for s in (-1, 1)]
    for k in range(3): x = .12 + k * .16; barra('madeira', (x, .05, z + .10), (x, .05, z + .42), .028, .028); bloco('aco', (x - .065, .03, z + .40), (x + .055, .07, z + .45), .1)
    for k in range(9): r = .013 + k * .0022; cil('prata', (.62 + k * .052, .03, z + .16), (.62 + k * .052, .075, z + .16), r, seg=14); cil('prata', (.62 + k * .052, .03, z + .26), (.62 + k * .052, .09, z + .26), r * .8, seg=14)
    barra('prata', (.62, .05, z + .40), (1.0, .05, z + .36), .02, .014)
def estante(L=1.8, h=2.1, d=.45):
    [barra('grafite', (s * L / 2, y, 0), (s * L / 2, y, h), .04, .04) for s in (-1, 1) for y in (.03, d - .02)]
    for k, z in enumerate(np.linspace(.12, h - .05, 5)): bloco('estrutura', (-L / 2, .01, z - .03), (L / 2, d, z), .15); bloco('ouro_t', (-L / 2, d, z - .028), (L / 2, d + .003, z - .012), .4); tralha(L - .06, d, z, 6, .36 if k < 4 else .24)
def carrinho(x, y, a, aberta=2):
    with em(x, y, a):
        bloco('grafite', (-.35, -.23, .13), (.35, .23, .92), .12); bloco('borracha', (-.33, -.21, .92), (.33, .21, .925), .1); [bloco('grafite', p, q, .3) for p, q in (((-.36, -.24, .92), (.36, -.225, .955)), ((-.36, .225, .92), (.36, .24, .955)), ((-.36, -.24, .92), (-.345, .24, .955)), ((.345, -.24, .92), (.36, .24, .955)))]; z = .88
        for k, hg in enumerate((.075, .075, .10, .10, .16, .16)): z -= hg; o = .20 if k == aberta else .008; bloco('grafite', (-.33, -.23 - o, z + .006), (.33, -.22 if k != aberta else -.2, z + hg - .004), .12, 'xXyzZ' if k != aberta else 'xXyz'); bloco('prata', (-.30, -.245 - o, z + hg - .022), (.30, -.23 - o, z + hg - .010), .4)
        bloco('ouro_t', (-.352, -.232, .108), (.352, .232, .13), .3); [cil('preto', (sx * .29 - .015, sy * .18, .05), (sx * .29 + .015, sy * .18, .05), .05, seg=18) for sx in (-1, 1) for sy in (-1, 1)]; cil('prata', (.40, -.17, .84), (.40, .17, .84), .014, seg=10); [cil('prata', (.35, s * .17, .84), (.40, s * .17, .84), .010, seg=8) for s in (-1, 1)]
        for k in range(6): t = RO.uniform(.12, .22); an = RO.uniform(-.6, .6); cx, cy = RO.uniform(-.22, .22), RO.uniform(-.12, .12); barra('prata', (cx - t / 2 * math.cos(an), cy - t / 2 * math.sin(an), .932), (cx + t / 2 * math.cos(an), cy + t / 2 * math.sin(an), .932), .018, .008)
        [cil('prata', (-.27 + k * .04, .15, .925), (-.27 + k * .04, .15, .955), .013 + k * .001, seg=12) for k in range(8)]; cil(esc('ouro_t', 'preto'), (.24, .10, .925), (.24, .10, 1.10), .035, seg=16)
def jacare(x, y, a):
    with em(x, y, a): [bloco('vermelho', (min(s * .13, s * .15), -.32, .05), (max(s * .13, s * .15), .32, .14), .2) for s in (-1, 1)]; bloco('vermelho', (-.13, .10, .06), (.13, .32, .15), .2); barra('vermelho', (0, .15, .12), (0, -.24, .20), .08, .05); cil('estrutura', (0, -.24, .20), (0, -.24, .24), .055, seg=20); [cil('preto', (s * .11, v, .045), (s * .17, v, .045), .045, seg=16) for s in (-1, 1) for v in (-.28, .28)]; cil('grafite', (0, .28, .14), (0, 1.15, .72), .017, seg=10); cil('borracha', (0, 1.02, .635), (0, 1.17, .735), .022, seg=10)
def cavalete(x, y, a=0, h=.36, cor='amarelo'):
    with em(x, y, a): [barra(cor, (sx * .12, sy * .12, 0), (sx * .025, sy * .025, h * .72), .03, .03) for sx in (-1, 1) for sy in (-1, 1)]; [barra(cor, p, q, .02, .02) for p, q in (((-.10, -.10, .06), (.10, -.10, .06)), ((-.10, .10, .06), (.10, .10, .06)), ((-.10, -.10, .06), (-.10, .10, .06)), ((.10, -.10, .06), (.10, .10, .06)))]; barra('estrutura', (0, 0, h * .4), (0, 0, h - .02), .032, .032); bloco('estrutura', (-.06, -.025, h - .02), (.06, .025, h), .1)
def extintor():
    bloco('vermelho', (-.14, 0, 1.75), (.14, .006, 2.05), .2); bloco('branco', (-.10, .006, 1.79), (.10, .008, 2.01), .2); torno_v('vermelho', 0, .10, .95, [(0, .001), (0, .075), (.01, .08), (.42, .08), (.48, .055), (.51, .025), (.52, .001)], 24); cil('preto', (0, .10, 1.46), (0, .10, 1.52), .02, seg=10); barra('preto', (0, .06, 1.52), (0, .20, 1.54), .02, .02); cil('preto', (.03, .10, 1.49), (.10, .12, 1.10), .012, seg=8); bloco('branco', (-.05, .178, 1.08), (.05, .182, 1.25), .1); bloco('vermelho', (-.35, .45, .002), (.35, 1.05, .004), .1) if 0 else None
def anel(m, c, R, r, M=None, seg=40, n=12):
    a = np.linspace(0, 2 * np.pi, n + 1); torno_p(m, [(r * math.sin(t), R + r * math.cos(t)) for t in a], Matrix.Translation(c) @ (M or Matrix.Rotation(math.pi / 2, 4, 'Z')), seg)
def mangueira(cor='preto'): [anel(cor, (0, .05 + (k % 3) * .028, 1.55), .20 + .004 * (k * 7 % 5), .013) for k in range(8)]; cil('grafite', (0, 0, 1.55), (0, .17, 1.55), .07, seg=20); cil('grafite', (0, .15, 1.55), (0, .16, 1.55), .15, seg=26); cil(cor, (.20, .06, 1.55), (.22, .06, .75), .013, seg=8); cil('aco', (.22, .06, .75), (.22, .06, .66), .016, seg=10)
def escada(x, y, a):
    with em(x, y, a): [barra('prata', (s * .24, 0, 0), (s * .17, .42, 1.95), .06, .025) for s in (-1, 1)]; [barra('prata', (s * .24, .95, 0), (s * .17, .50, 1.93), .04, .025) for s in (-1, 1)]; [bloco('prata', (-.24 + .07 * k / 7, .42 * k / 7 - .04, 1.95 * k / 7 - .015), (.24 - .07 * k / 7, .42 * k / 7 + .05, 1.95 * k / 7 + .01), .3) for k in range(1, 7)]; bloco('vermelho', (-.20, .36, 1.94), (.20, .56, 1.98), .2)
def esteira(x, y, a):
    with em(x, y, a): bloco('preto', (-.22, -.50, .06), (.22, .50, .085), .15); bloco('vermelho', (-.18, -.48, .085), (.18, -.28, .12), .1); [bloco('ouro_t', (min(s * .22, s * .235), -.50, .055), (max(s * .22, s * .235), .50, .09), .3) for s in (-1, 1)]; [cil('preto', (sx * .17 - .012, sy * .42, .03), (sx * .17 + .012, sy * .42, .03), .03, seg=12) for sx in (-1, 1) for sy in (-1, 1)]
def cone(x, y): bloco('laranja', (x - .17, y - .17, 0), (x + .17, y + .17, .03), .2); [cil(m, (x, y, a), (x, y, b), .13 - .105 * (a - .03) / .5, .13 - .105 * (b - .03) / .5, 24, tampa=False) for m, a, b in (('laranja', .03, .20), ('branco', .20, .30), ('laranja', .30, .37), ('branco', .37, .44), ('laranja', .44, .53))]
def balde(x, y, cor='preto'): torno_v(cor, x, y, 0, [(0, .001), (0, .12), (.28, .15), (.285, .155), (.27, .145), (.02, .115), (.02, .001)], 28); anel('aco', (x, y, .27), .15, .004, VERT, 24, 6)
def bandeja(x, y, a=0): torno_v('preto', x, y, 0, [(0, .001), (0, .20), (.09, .24), (.10, .25), (.09, .23), (.015, .19), (.015, .001)], 32); cil('fundo', (x, y, .03), (x, y, .032), .195, seg=32)
def quadro(): bloco('estrutura', (-.28, 0, 1.25), (.28, .18, 2.05), .2); bloco('grafite', (-.26, .18, 1.27), (.26, .186, 2.03), .2); cil('preto', (.18, .186, 1.65), (.18, .20, 1.65), .02, seg=12); bloco('amarelo', (-.05, .186, 1.75), (.05, .188, 1.84), .1); [cil('estrutura', (x, .06, 2.05), (x, .06, 6.9), .016, seg=8) for x in (-.15, 0, .15)]
def relogio(z=3.4): cil('preto', (0, 0, z), (0, .05, z), .24, seg=44); cil('branco', (0, .05, z), (0, .052, z), .215, seg=44); [barra('preto', (.17 * math.sin(k * math.pi / 6), .054, z + .17 * math.cos(k * math.pi / 6)), (.20 * math.sin(k * math.pi / 6), .054, z + .20 * math.cos(k * math.pi / 6)), .012, .002) for k in range(12)]; barra('preto', (0, .056, z), (-.09, .056, z + .07), .016, .002); barra('preto', (0, .057, z), (.05, .057, z + .16), .010, .002)
def tubos():
    """Rede de ar comprimido e eletrodutos nas paredes laterais."""
    for s in (-1, 1):
        x = s * 9.93; cil('azul', (x, .6, 3.05), (x, 35.4, 3.05), .024, seg=10, nl=70); cil('estrutura', (x, .6, 3.28), (x, 35.4, 3.28), .014, seg=8, nl=60); [cil('estrutura', (x - s * .012, y, 3.0), (x - s * .012, y + .03, 3.0), .035, seg=10) for y in np.arange(1.5, 35, 2.4)]
        for y in (3.4, 10.5, 17.4, 24.6, 31.): cil('azul', (x, y, 3.05), (x, y, 1.35), .016, seg=10, nl=6); cil('aco', (x - s * .05, y, 1.35), (x - s * .05, y, 1.18), .026, seg=12); bloco('branco', (min(x, x - s * .05), y + .25, 1.28), (max(x, x - s * .05), y + .37, 1.40), .2); cil('estrutura', (x, y + .31, 1.4), (x, y + .31, 3.28), .012, seg=8)
def lampada(x, y, z): cil('ouro_t', (x, y, z), (x, y, z + .10), .02, seg=12); cil('lamp', (x, y, z - .10), (x, y, z), .028, seg=14); cil('preto', (x, y, z + .10), (x + .10, y + .1, z + .6), .005, seg=6)
def ventilador(z=3.9):
    anel('preto', (0, .36, z), .36, .012, None, 44, 8); anel('preto', (0, .28, z), .30, .008, None, 44, 6); [barra('preto', (0, .37, z), (.36 * math.cos(a), .36, z + .36 * math.sin(a)), .006, .006) for a in np.arange(0, 6.28, .35)]; cil('grafite', (0, 0, z), (0, .34, z), .06, seg=18)
    for k in range(4): a = k * math.pi / 2 + .3; poe('prata', [(.05 * math.cos(a), .30, z + .05 * math.sin(a)), (.31 * math.cos(a - .25), .28, z + .31 * math.sin(a - .25)), (.31 * math.cos(a + .30), .33, z + .31 * math.sin(a + .30)), (.06 * math.cos(a + .6), .33, z + .06 * math.sin(a + .6))], [[0, 1, 2, 3]])
def bateria(x, y, a, z=0):
    with em(x, y, a, z): bloco('preto', (-.12, -.09, 0), (.12, .09, .17), .1); bloco('ouro_t', (-.121, -.091, .06), (.121, .091, .11), .2); [cil(m, (s * .08, .05, .17), (s * .08, .05, .19), .011, seg=10) for s, m in ((-1, 'vermelho'), (1, 'aco'))]
def lixeira(x, y, a):
    with em(x, y, a): bloco('grafite', (-.28, -.34, .10), (.28, .30, .92), .15); bloco('grafite', (-.31, -.37, .92), (.31, .34, .99), .15); [cil('preto', (s * .30, .26, .10), (s * .24, .26, .10), .10, seg=20) for s in (-1, 1)]; bloco('ouro_t', (-.16, -.345, .52), (.16, -.34, .60), .2)

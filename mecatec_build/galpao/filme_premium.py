"""Montagem premium do galpão: abertura da marca, closes em estúdio, voo de drone e cenas reais de mãos, com cortes no compasso (24 quadros por segundo, 104 bpm).
uso: filme_premium.py h|v <pasta de trabalho> folha <saida.jpg> t1 t2 ... | filme <saida.mkv> [t inicial t final] | capa <saida.jpg> <t> | faltam
A pasta de trabalho tem video/ (passes da abertura e ronco.json), galpao/h (voo), galpao/det/q (closes) e galpao/maos (cenas reais, ver maos.sh). Close que ainda não foi renderizado é interpolado dos vizinhos."""
import sys, os, subprocess, functools; from pathlib import Path
A_ = sys.argv[1:]; S = Path(A_[1]); AQ = Path(__file__).resolve(); sys.path[:0] = [str(AQ.parent), str(AQ.parents[1] / 'video')]; sys.argv = ['x', A_[0], str(S / 'video')]
import numpy as np, cv2, filme as F_; from filme import W, H, V, XX, YY, B, bar, TT, lim, sua, sai, linha, poe, glifo, le, revela, corte, sombra, PRETO, PRATA, PRATA_C, OURO, BRANCO, LV, SB, MN, IN, MX, YL, YT
import voo, tempo, maos; from PIL import Image
FPS = 24; F_.TL, F_.FIM = bar(16), bar(18); FIM = bar(18); NT = round(FIM * FPS); Q = S / ('galpao/det/qv' if V else 'galpao/det/q'); f_ = 1 / FPS
R = voo.rota(V); VO = tempo.Tempo(str(S / ('galpao/v' if V else 'galpao/h')), R, W, H); maos.PASTA = S / 'galpao/maos'; maos.FUNDO = lambda: VO.limpo(226)[0]
RG = np.random.default_rng(1); GR = [cv2.GaussianBlur(RG.normal(0, 1, (H, W)).astype(np.float32), (0, 0), .75) for _ in range(6)]; GR = [g / g.std() for g in GR]; RQ = np.hypot((XX - W / 2) / (W * .60), (YY - H / 2) / (H * .60))
# ------------------------------------------------ roteiro: (início, fim, tipo, dados)
P_FAROL, P_TRAS = 9 * f_, 10 * f_                                         # quadros no escuro antes de a lâmpada acender no tempo forte
b_ = lambda n, k=0: bar(n) + k * B
PLANOS = [(0, TT - P_FAROL, 'abertura', None), (TT - P_FAROL, b_(2, 2), 'close', 'farol'), (b_(2, 2), b_(2, 3), 'close', 'grade'), (b_(2, 3), b_(3), 'close', 'roda'),
    (b_(3), b_(6), 'voo', [(0, 2), (4, 74), (7, 122), (9, 158), (10, 180), (11, 203), (12, 222)]),
    (b_(6), b_(6, 1), 'close', 'soquetes'), (b_(6, 1), b_(6, 2), 'close', 'engrenagens'), (b_(6, 2), b_(6, 3), 'close', 'freio'), (b_(6, 3), b_(7), 'close', 'chaves'),
    (b_(7), b_(10), 'voo', [(0, 226), (3, 262), (6, 300), (8, 334), (9, 356), (12, 418)]),
    (b_(10), b_(10, 3) - P_TRAS, 'close', 'perfil'), (b_(10, 3) - P_TRAS, b_(11), 'close', 'tras'), (b_(11), b_(11, 2), 'close', 'frente'), (b_(11, 2), b_(12), 'close', 'capo'), (b_(12), b_(12, 2), 'close', 'turbo'), (b_(12, 2), b_(13), 'close', 'injecao'),
    (b_(13), b_(13, 3), 'maos', 'graxa'), (b_(13, 3), b_(14, 2), 'maos', 'pano'), (b_(14, 2), b_(15, 1), 'maos', 'aperto'), (b_(15, 1), b_(16), 'maos', 'firme'), (b_(16), FIM, 'assinatura', None)]      # as palmas se encontram no compasso 15; um tempo depois, close das mãos firmes
# acabamento de cada close: exposição, ganho nas lâmpadas, aproximação inicial e final, ponto de interesse
CL = dict(farol=(.45, 1.0, 1.00, 1.05, (.36, .45)), grade=(.35, 0, 1.03, 1.00, (.5, .5)), roda=(.35, 0, 1.00, 1.04, (.5, .55)), capo=(.25, 0, 1.00, 1.03, (.4, .5)), tras=(.35, .35, 1.00, 1.04, (.5, .45)), perfil=(.55, 0, 1.00, 1.04, (.5, .55)), frente=(.60, 1.4, 1.00, 1.03, (.5, .5)),
    soquetes=(.25, 0, 1, 1.03, (.5, .5)), engrenagens=(.30, 0, 1, 1.03, (.5, .5)), freio=(.35, 0, 1, 1.03, (.6, .5)), chaves=(.25, 0, 1, 1.03, (.5, .5)), turbo=(.30, 0, 1, 1.03, (.5, .5)), injecao=(.35, 0, 1, 1.03, (.5, .5)))
if V: CL.update(perfil=(.70, 0, 1.00, 1.05, (.5, .5)), frente=(.75, 1.2, 1.00, 1.04, (.5, .5)), farol=(.50, .8, 1.00, 1.05, (.42, .48)), grade=(.60, 0, 1.03, 1.00, (.4, .5)), capo=(.50, 0, 1.00, 1.03, (.5, .5)), tras=(.45, .35, 1.00, 1.04, (.5, .48)), freio=(.35, 0, 1, 1.03, (.6, .4)))      # em pé, com enquadramentos próprios
VEL = {}     # planos em câmera lenta: nome e velocidade
# ------------------------------------------------ leitura dos closes
@functools.lru_cache(24)
def exr(nome, k): return le(Q / nome / f'{k:04d}.exr')
@functools.lru_cache(32)
def prontos(nome): return sorted(int(p.stem) for p in (Q / nome).glob('????.exr') if (nome, p.stem) != ('freio', '0000'))     # o primeiro quadro do freio sai sem borrão de giro
def fluxo(a, b):
    g = lambda m: (np.clip(cv2.resize(m, (m.shape[1] // 2, m.shape[0] // 2), interpolation=cv2.INTER_AREA).mean(-1) * 2.5, 0, None) ** .45 * 200).clip(0, 255).astype(np.uint8); d = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); d.setFinestScale(1); q = d.calc(g(a), g(b), None); return cv2.resize(q, (a.shape[1], a.shape[0]), interpolation=cv2.INTER_LINEAR) * 2
@functools.lru_cache(8)
def par(nome, a, b):
    """Movimento nos dois sentidos e o quanto cada ponto é confiável (ida e volta têm de se anular)."""
    A, C = exr(nome, a), exr(nome, b); f, g = fluxo(A, C), fluxo(C, A); h, l = A.shape[:2]; x, y = np.meshgrid(np.arange(l, dtype=np.float32), np.arange(h, dtype=np.float32))
    def firme(p, q): v = p + cv2.remap(q, x + p[..., 0], y + p[..., 1], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE); e = np.hypot(v[..., 0], v[..., 1]) / (1. + .06 * np.hypot(p[..., 0], p[..., 1])); return cv2.GaussianBlur(np.exp(-e * e), (0, 0), 2.5)
    return f, g, firme(f, g), firme(g, f)
def pega(nome, k):
    """Quadro k (fracionário) do close: o próprio render ou, na falta dele, interpolação por movimento entre os vizinhos."""
    n = prontos(nome); k = min(max(k, n[0]), n[-1]); a = max(x for x in n if x <= k + 1e-6); b = min(x for x in n if x >= k - 1e-6)
    if a == b or k - a < .02: return exr(nome, a)
    if b - k < .02: return exr(nome, b)
    w = np.float32((k - a) / (b - a)); A, C = exr(nome, a), exr(nome, b); f, g, ca, cc = par(nome, a, b); h, l = A.shape[:2]; x, y = np.meshgrid(np.arange(l, dtype=np.float32), np.arange(h, dtype=np.float32)); L = cv2.INTER_LINEAR
    xa, ya, xc, yc = x - f[..., 0] * w, y - f[..., 1] * w, x - g[..., 0] * (1 - w), y - g[..., 1] * (1 - w); leva = lambda m, u, v, i=cv2.INTER_CUBIC: cv2.remap(m, u, v, i, borderMode=cv2.BORDER_REFLECT_101)
    pa, pc = (1 - w) * (leva(ca, xa, ya, L) + .02), w * (leva(cc, xc, yc, L) + .02); M = (leva(A, xa, ya) * pa[..., None] + leva(C, xc, yc) * pc[..., None]) / (pa + pc)[..., None]; r = np.clip((pa / (1 - w) + pc / w) - .04, 0, 1)[..., None]
    return np.maximum(M * r + (A * (1 - w) + C * w) * (1 - r), 0)      # onde o movimento não é confiável, fusão simples em vez de contorno torto
# ------------------------------------------------ cor
def brilho(m, corta=1., fino=.08, largo=.07, risco=.10, centro=False):
    q = cv2.resize(m, (W // 4, H // 4), interpolation=cv2.INTER_AREA); hi = np.clip(q - corta, 0, 14); g = fino * cv2.GaussianBlur(hi, (0, 0), 5) + largo * cv2.GaussianBlur(hi, (0, 0), 24)
    if risco and centro:      # rastro de lente anamórfica: nasce só da linha central de cada lâmpada, com queda suave para cima e para baixo
        v = cv2.GaussianBlur(hi.max(-1), (0, 0), sigmaX=1.5, sigmaY=4); w = (v / (cv2.dilate(v, np.ones((71, 1), np.uint8)) + 1e-4)) ** 9; s = hi * w[..., None].astype(np.float32)
        for sx, sy, k in ((95, 1.0, 1.5), (40, 4.5, 1.7)): g += risco * np.float32(k) * cv2.GaussianBlur(s, (0, 0), sigmaX=sx, sigmaY=sy) * np.float32([1, .78, .50])
    elif risco: g += risco * cv2.GaussianBlur(hi, (0, 0), sigmaX=64, sigmaY=.9) * np.float32([1, .78, .50])
    return m + cv2.resize(g, (W, H), interpolation=cv2.INTER_LINEAR)
def filme_cor(F, i, contraste=.055, sat=1.06, vin=.34, nit=.35, grao=.010):
    """Curva, tom frio discreto na sombra e quente na luz, vinheta, nitidez e grão."""
    b = cv2.GaussianBlur(F, (0, 0), 1.3); F = np.clip(F + nit * (F - b), 0, 1); l = F.mean(-1, keepdims=True); F = np.clip(l + (F - l) * sat, 0, 1); F = np.clip(F - contraste * np.sin(F * 2 * np.pi), 0, 1); l = F.mean(-1, keepdims=True); q = np.clip((F[..., :1] - F[..., 2:]) * 6, 0, 1); F = F * ((np.float32([.99, .995, 1.01]) * (1 - q) + np.float32([1.03, .985, .97]) * q) * (1 - l) + np.float32([1.035, 1.0, .945]) * l)     # o que já é dourado não esfria
    F = F * (1 - vin * np.clip(RQ - .42, 0, 1) ** 1.5)[..., None]; return np.clip(F + (GR[i % 6] * grao)[..., None] * (.35 + .65 * (1 - np.abs(2 * l - 1))), 0, 1).astype(np.float32)
def zoom(F, z, b, c=(.5, .5)):
    """Aproximação com borrão radial, usada nas passagens."""
    if z < 1.0005 and b < .0005: return F
    n = 1 if b < .003 else int(np.clip(b * 160, 5, 18)); cx, cy = W * c[0], H * c[1]; o = np.zeros_like(F)
    for k in range(n): zz = z * (1 + b * k / n); o += cv2.warpAffine(F, np.float32([[zz, 0, cx * (1 - zz)], [0, zz, cy * (1 - zz)]]), (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT_101) / n
    return o
def alisa(F, forca=1.):
    """Tira o serrilhado dos brilhos: média curta ao longo da borda (nunca através dela), só onde a borda é forte e reta."""
    l = cv2.GaussianBlur(F.mean(-1), (0, 0), .9); gx, gy = cv2.Sobel(l, cv2.CV_32F, 1, 0, ksize=3), cv2.Sobel(l, cv2.CV_32F, 0, 1, ksize=3); a, b, c = (cv2.GaussianBlur(q, (0, 0), 2.2) for q in (gx * gx, gx * gy, gy * gy)); th = .5 * np.arctan2(2 * b, a - c)
    k = np.clip((np.sqrt(a + c) - .05) / .25, 0, 1) * (np.sqrt((a - c) ** 2 + 4 * b * b) / (a + c + 1e-6)) ** 3 * (1.5 * forca); dx, dy = (-np.sin(th) * k).astype(np.float32), (np.cos(th) * k).astype(np.float32); o = F * np.float32(.22)
    for i, w in ((1, .18), (2, .13), (3, .08)):
        for s in (-i, i): o += cv2.remap(F, XX.astype(np.float32) + dx * s, YY.astype(np.float32) + dy * s, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE) * np.float32(w)
    return o
# ------------------------------------------------ planos
SALTA = dict(freio=1, engrenagens=1, turbo=1, perfil=8, frente=29)      # o primeiro quadro das peças que giram sai sem borrão de giro; o perfil entra perto da passagem de luz e a frente no quadro em que os faróis acendem
def q0(t0): return int(np.ceil(t0 * FPS - 1e-6))
def indice(nome, t0, i): return i - q0(t0) + SALTA.get(nome, 0)      # sempre inteiro: cada quadro do filme usa um render puro, sem mistura de vizinhos
def close(nome, t, t0, t1, i):
    ex, gl, z0, z1, c = CL[nome]; m = pega(nome, indice(nome, t0, int(round(t * FPS)))).copy(); h, w = m.shape[:2]; z = (z0 + (z1 - z0) * (t - t0) / (t1 - t0)) * W / w; x, y = c[0] * w, c[1] * h; m = np.maximum(cv2.warpAffine(m, np.float32([[z, 0, c[0] * W - x * z], [0, z, c[1] * H - y * z]]), (W, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT_101), 0)
    if gl: l = cv2.GaussianBlur(m.max(-1), (0, 0), 2.); m = m * (1 + gl * sua(np.clip((l - .22) / .5, 0, 1)))[..., None].astype(np.float32)
    if nome == 'frente' and V: y = YY / H; m = m * (1 - .92 * sua(np.clip((y - .553) / .040, 0, 1)) * (1 - sua(np.clip((y - .655) / .06, 0, 1))))[..., None].astype(np.float32); q = sua(np.clip((y - .62) / .05, 0, 1))[..., None].astype(np.float32); l = m.max(-1, keepdims=True); m = m * (1 - q) + q * m * np.float32(.36) * (l / 12 + 1e-5) ** np.float32(.80) / (l + 1e-4)      # a saia some na sombra; o reflexo dos faróis no piso fica contido, sem gerar brilho de lente
    elif nome == 'frente': m = m * (1 - .92 * sua(np.clip((YY / H - .690) / .095, 0, 1)) * (1 - .75 * sua(np.clip((np.abs(XX / W - .5) - .29) / .21, 0, 1))))[..., None].astype(np.float32)      # a saia some na sombra, abaixo do para-choque
    F = alisa(revela(brilho(m * np.float32(2 ** ex), centro=True).astype(np.float32))); return filme_cor(F, i, vin=.30)
@functools.lru_cache(8)
def curva_voo(t0): from scipy.interpolate import PchipInterpolator as P; q = next(p[3] for p in PLANOS if p[0] == t0); return P([t0 + a * B for a, _ in q], [b for _, b in q])
def drone(t, t0, t1, i): c = curva_voo(t0); return voo_em(float(c(t)), float(c(t, 1)) / FPS, i)
def voo_em(fi, vel, i):
    """Imagem do voo no quadro pedido (fracionário): reprojeção pela profundidade, com borrão proporcional à velocidade."""
    j = int(np.clip(round(fi), 0, len(R) - 1))
    if VO.le(j) is None: j = min((k for k in range(max(j - 3, 0), j + 4) if VO.le(k) is not None), key=lambda k: abs(k - fi))      # na vertical só parte dos ímpares foi renderizada: usa o vizinho mais próximo
    C, z = VO.limpo(j); h, w = z.shape; x0, y0 = np.meshgrid(np.arange(w, dtype=np.float32), np.arange(h, dtype=np.float32)); d = tempo.OBT * vel / 2
    xa, ya, _ = VO.leva(R[j], VO.pose(fi + d), z); xb, yb, _ = VO.leva(R[j], VO.pose(fi - d), z); g = lambda q: cv2.GaussianBlur(q, (0, 0), 1.5); mx, my, cx, cy = g(xa - xb), g(ya - yb), g((xa + xb) / 2 - x0), g((ya + yb) / 2 - y0); n = int(np.clip(np.ceil(np.percentile(np.hypot(mx, my), 99) / 1.3), 1, 24)); m = np.zeros_like(C)
    for u in (np.arange(n) + .5) / n - .5: m += cv2.remap(C, x0 - cx - mx * np.float32(u), y0 - cy - my * np.float32(u), cv2.INTER_CUBIC if n < 3 else cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    ex = float(np.interp(fi, np.arange(len(R)), R[:, 6])); m = np.clip(m / n, 0, 60); m = m if m.shape[0] == H else cv2.resize(m, (W, H), interpolation=cv2.INTER_CUBIC); nv = (1 - np.exp(-np.minimum(cv2.resize(z, (W, H), interpolation=cv2.INTER_NEAREST), 400) / 95.))[..., None] * .10; m = farois(m, fi); m = m * np.float32(2 ** (ex - .18)); m = m * (1 - nv) + nv * np.float32([.62, .60, .57])
    return filme_cor(revela(brilho(m, 1.15, .06, .06, .05).astype(np.float32)), i, contraste=.075, sat=1.10, vin=.46, nit=.40)
def farois(m, fi):
    """Halo dos faróis do Opala no galpão, proporcional ao quanto apontam para a lente."""
    f = np.interp(fi / FPS - voo.LIGA, [0, .4, 9], [9., 7.5, 7.5], left=0) / 7.5
    if f <= 0: return m
    a = math_a; Rm, t = tempo.cam(VO.pose(fi)); fo = VO.pose(fi)[5] / 36 * max(W, H); ex = VO.pose(fi)[6]
    for s in (-.60, .60):
        p = np.array([-.95 + s * np.cos(a) + .05 * np.sin(a), 28.05 + s * np.sin(a) - .05 * np.cos(a), .70]); d = t - p; di = np.linalg.norm(d); c = max(0., float(d @ np.array([np.sin(a), -np.cos(a), 0])) / di) ** 3; q = Rm.T @ (p - t)
        if q[2] > -.2 or c < .02: continue
        x, y = q[0] / -q[2] * fo + W / 2, H / 2 - q[1] / -q[2] * fo; r = np.hypot(XX - x, YY - y); s_ = .085 / di * fo; g = f * c * 2 ** -ex
        m = m + (g * (.80 * np.exp(-(r / (1.5 * s_)) ** 2) + .34 / (1 + (r / (2.4 * s_)) ** 2.0) + .26 * np.exp(-np.abs(YY - y) / (.13 * s_)) * np.exp(-np.abs(XX - x) / (17 * s_))))[..., None] * np.float32([1., .88, .68])
    return m.astype(np.float32)
math_a = np.radians(-22)
def assinatura(t):
    F = F_.peca('fim').assina(t); TL = F_.TL; k = 1 - sua(lim(t, FIM - .75, FIM - .08)); cx = W / 2; y = 960 if V else 690
    if V: linha(F, t, (('Precisão e excelência', LV),), 52, cx, y, TL + .55, centro=True); linha(F, t, (('automotiva', SB),), 52, cx, y + 66, TL + .66, centro=True); linha(F, t, (('Linha leve e diesel leve', IN),), 30, cx, y + 158, TL + .95, cor=PRATA, centro=True)
    else: linha(F, t, (('Precisão e excelência ', LV), ('automotiva', SB)), 50, cx, y, TL + .55, centro=True); linha(F, t, (('Linha leve e diesel leve', IN),), 25, cx, y + 80, TL + .85, cor=PRATA, centro=True)
    for i, c in enumerate(('Imagens ilustrativas: simulação 3D e cenas de banco de vídeo.', 'Trilha: The Complex, Kevin MacLeod, incompetech.com, CC BY 4.0.')): A = glifo(((c, IN),), 19 if V else 17); poe(F, A, PRATA, cx - A.shape[1] / 2, (1500 if V else 988) + i * 27, .62 * sua(lim(t, TL + 1.1, TL + 1.6)))
    return F * np.float32(k)
# ------------------------------------------------ textos
OURO_C = OURO * np.float32(.55) + BRANCO * np.float32(.45)     # dourado mais claro: legível no celular
@functools.lru_cache(8)
def mancha(n): m = np.zeros((H, W), np.float32); cv2.rectangle(m, (MX - 10, YL - 36), (MX + int(n * 22.2) + 10, YL + 2), 1., -1); return cv2.GaussianBlur(m, (0, 0), 26)[..., None]
def etiqueta(F, t, t0, t1, txt):
    k = sua(lim(t, t0, t0 + .3)) * (1 - sua(lim(t, t1 - .3, t1))) if t1 - t0 > 2 else 0.      # sombra só sobre o drone, onde o fundo é claro
    if k > 0: F = F * (1 - np.float32(.55 * k) * mancha(len(txt)))
    return linha(F, t, ((txt, MN),), 30, MX, YL - 8, t0 + .02, t1, OURO_C, .14)
def titulo(F, t, t0, t1, linhas, px=78, x=MX):
    for i, p in enumerate(linhas): linha(F, t, (p,), px, x, YT + i * px * 1.22, t0 + i * .11, t1)
    return F
TX = [(b_(3, 2.5), b_(5, 1.5), (('Por dentro', LV), ('da MECATEC', SB))), (b_(6) + .04, b_(7), (('Precisão em', LV), ('cada detalhe', SB))), (b_(7, 1), b_(8, 3), (('Do carro popular', LV), ('à picape diesel', SB))), (b_(9, 1), b_(10) - .1, (('Espaço amplo,', LV), ('trabalho à vista', SB)))]
TM = (b_(13) + .10, b_(14, 2), (('Cuidado em', LV), ('cada peça', SB)))      # frase das duas cenas com graxa: à direita, onde o quadro é escuro
TF = (b_(15, 1) + .10, b_(16) - .14, (('Compromisso ', LV), ('com você', SB)))      # frase do aperto de mãos, centralizada como na assinatura
ET = [(b_(6), b_(6, 1), 'SOQUETES'), (b_(6, 1), b_(6, 2), 'ENGRENAGENS'), (b_(6, 2), b_(6, 3), 'FREIOS'), (b_(6, 3), b_(7), 'CHAVES'), (b_(7, 1), b_(8, 3), 'GASOLINA E DIESEL LEVE'), (b_(11), b_(12), 'OPALA SS'), (b_(12), b_(12, 2), 'TURBO DIESEL'), (b_(12, 2), b_(13), 'INJEÇÃO ELETRÔNICA')]
def cena(t, i):
    t0, t1, tipo, d = next(p for p in PLANOS if p[0] <= t < p[1] - 1e-9) if t < FIM - 1e-9 else PLANOS[-1]
    if tipo == 'abertura': F = F_.cena(t); return F * np.float32(1 - sua(lim(t, t1 - .22, t1 - .02))) if t > t1 - .22 else F
    if tipo == 'assinatura': return assinatura(t)
    dt = t - t0; so = max([sua(lim(t, a, a + .4)) * (1 - sua(lim(t, b - .3, b))) for a, b, _ in TX + ET] + [0.])
    if tipo == 'close':
        F = close(d, t, t0, t1, i)
        if d not in ('farol', 'tras', 'perfil', 'frente'): F = corte(F, dt, .45)
        if d == 'perfil': F *= np.float32(sua(lim(dt, 0, .4)))
    elif tipo == 'maos':
        n, u = i - q0(t0), (t - t0) / (t1 - t0); ac = d in ('aperto', 'firme'); F = maos.aperto(maos.PEGA + i - q0(b_(15)), u, t - b_(15)) if d == 'aperto' else maos.aperto(maos.FIRME + n, u, perto=True) if d == 'firme' else maos.real(d, n, u); F = corte(filme_cor(F, i, vin=.38, nit=.25), dt, .45); k = 0. if ac else sua(lim(t, TM[0], TM[0] + .4)) * (1 - sua(lim(t, TM[1] - .3, TM[1])))
        if k > 0: F = titulo(F * (1 - (1 - (sombra('canto') if V else sombra('canto')[:, ::-1])) * np.float32(k * (.30 if V else .72))), t, *TM, x=MX if V else W - MX - 468)
        if d == 'aperto' and t >= b_(15): F = corte(F, t - b_(15), .20)
        if d == 'firme':
            k = sua(lim(t, TF[0], TF[0] + .4)) * (1 - sua(lim(t, TF[1] - .2, TF[1]))); F = F * (1 - np.float32(.72 * k) * sua(np.clip((YY / H - (.58 if V else .74)) / .20, 0, 1))[..., None].astype(np.float32)); F = linha(F, t, TF[2], 66, W / 2, H * (.715 if V else .872), TF[0], TF[1], centro=True)
            if t > b_(16) - .34: q = lim(t, b_(16) - .34, b_(16)); F = zoom(F, 1 + .10 * q ** 2, .05 * q, (.53, .47)) * np.float32(1 - sua(lim(q, .30, .95)))
    else:
        F = drone(t, t0, t1, i); u = 1 - lim(dt, 0, .36)
        if t0 > 0 and u > 0: F = zoom(F, 1 + .16 * u ** 2.2, .10 * u ** 1.6)
        F = corte(F, dt, .5)
    if so > 0: F = F * (1 - (1 - sombra('canto')) * np.float32(so * (.80 if tipo == 'voo' else .62)))
    for a, b, l in TX: F = titulo(F, t, a, b, l)
    for a, b, l in ET: F = etiqueta(F, t, a, b, l)
    return F
RU = np.random.default_rng(7).normal(0, 1, (H + 97, W + 97, 1)).astype(np.float32)
def quadro(i): F = cena(i / FPS, i); a, b = (i * 37) % 97, (i * 61) % 97; return (np.clip(F * 255 + RU[a:a + H, b:b + W] * .9, 0, 255) + .5).astype(np.uint8)
def trecho(a):
    ini, fim, arq = a; p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv', '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '6', '-pix_fmt', 'yuv444p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-f', 'matroska', arq + '.tmp'], stdin=subprocess.PIPE)
    for i in range(ini, fim): p.stdin.write(quadro(i).tobytes())
    p.stdin.close(); assert p.wait() == 0; os.replace(arq + '.tmp', arq); return arq
if __name__ == '__main__':
    cmd = A_[2]
    if cmd == 'faltam':
        for t0, t1, tp, d in PLANOS:
            if tp == 'close': a, n = SALTA.get(d, 0), q0(t1) - q0(t0); tem = [k for k in prontos(d) if a <= k < n + a]; print(f'{d:12s} {t0:6.2f} a {t1:6.2f}  usa {n:2d}  prontos {len(tem):2d}', 'completo' if len(tem) >= n else '')
    elif cmd == 'folha':
        ts = [float(x) for x in A_[4:]]; c = 4 if not V else 7; w = 480 if not V else 270; h = w * H // W; o = Image.new('RGB', (c * w, (len(ts) + c - 1) // c * h))
        for k, t in enumerate(ts): o.paste(Image.fromarray(quadro(round(t * FPS))).resize((w, h), Image.LANCZOS), (k % c * w, k // c * h))
        o.save(A_[3], quality=90)
    elif cmd == 'capa': Image.fromarray(quadro(round(float(A_[4]) * FPS))).save(A_[3], quality=94, subsampling=0)
    else:
        # partes de 1 s guardadas em <saida>.partes e reaproveitadas; apague a parte quando um quadro dela mudar
        from multiprocessing import Pool; saida = A_[3]; P = saida + '.partes'; os.makedirs(P, exist_ok=True); a0, a1 = (round(float(A_[4]) * FPS) // FPS * FPS, min(round(float(A_[5]) * FPS), NT)) if len(A_) > 5 else (0, NT); ps = [(a, min(a + FPS, NT), f'{P}/{a:04d}.mkv') for a in range(a0, a1, FPS)]
        with Pool(int(os.environ.get('MTC_PROC', 4))) as p: p.map(trecho, [x for x in ps if not os.path.exists(x[2])], 1)
        Path(P + '.txt').write_text(''.join(f"file '{x[2]}'\n" for x in ps)); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', P + '.txt', '-c', 'copy', saida], check=True); os.remove(P + '.txt'); print('quadros', ps[0][0], 'a', ps[-1][1], 'de', NT, 'duração total', round(NT / FPS, 2))

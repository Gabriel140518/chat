"""Cenas reais do final: mãos com graxa, pano limpando a peça e aperto de mãos. Só mãos, sem rosto.
Os quadros vêm de bancos de vídeo gratuitos (ver maos.sh) e não ficam no repositório. Aqui só há enquadramento, correção de cor e troca do fundo verde pelo galpão desfocado: nada é pintado sobre as mãos."""
import functools, numpy as np, cv2
from filme import W, H, V, XX, YY, lim, sua, sai, revela
PASTA = None      # definida por filme_premium: <pasta de trabalho>/galpao/maos
VERDE = np.float32([101.2, 220.4, 9.3]) / 255; OURO = np.float32([0xC0, 0xA9, 0x80]) / 255; LUM = np.float32([.2126, .7152, .0722]); X_, Y_ = (XX / W).astype(np.float32), (YY / H).astype(np.float32)
# janela no quadro original (x, y, largura) no começo e no fim do plano, primeiro quadro do clipe, exposição, centro e raio da luz
JAN = dict(graxa=((300, 6, 2130), (372, 40, 1990), 2, 1.80, (.50, .42), .60), pano=((760, 262, 1880), (846, 300, 1770), 32, .92, (.45, .52), .58)); PEGA, FIRME = 28, 57      # quadro do clipe em que as palmas se encontram (cai no tempo forte) e quadro em que começa o close das mãos firmes
TOPO = [391, 468, 524, 557, 570, 566, 550, 526, 500, 478, 461, 451, 446, 449, 458, 470, 483, 496, 508, 516, 520, 522, 522, 519, 514, 508, 501, 495, 488, 482, 476, 472, 469, 466, 464, 463, 463, 461, 461, 460, 458, 455, 452]      # altura das mãos no clipe a partir de FIRME, medida e suavizada: a câmera acompanha o balanço. Entre os quadros 43 e 53 o próprio clipe corta as mãos: esse trecho não é usado
if V: JAN = dict(graxa=((640, 60, 1010), (540, 70, 960), 2, 1.80, (.50, .36), .52), pano=((1035, 130, 1010), (1060, 160, 960), 32, .92, (.48, .40), .50))      # em pé: recorte fechado; o clipe acaba antes do pé do quadro e some no escuro, onde entra a frase
@functools.lru_cache(6)
def cru(nome, k): im = cv2.imread(f'{PASTA}/{nome}/{k:04d}.png', cv2.IMREAD_UNCHANGED); assert im is not None, f'falta {nome} {k}'; return np.ascontiguousarray(im[..., ::-1]).astype(np.float32) / 65535
def janela(m, x, y, w, borda=cv2.BORDER_REFLECT_101):
    z = w / W; s = .42 * max(z * z - 1, 0) ** .5; m = cv2.GaussianBlur(m, (0, 0), s) if s > .25 else m; return cv2.warpAffine(m, np.float32([[z, 0, x + (z - 1) / 2], [0, z, y + (z - 1) / 2]]), (W, H), flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP, borderMode=borda)
def tinta(x, frio=.90, ouro=.94, fundo=.55):
    """Paleta da marca: verde e azul viram grafite, amarelo forte vira dourado champanhe mais escuro; a pele fica como está."""
    z = cv2.GaussianBlur(x, (0, 0), 1.8); r, g, b = z[..., 0], z[..., 1], z[..., 2]; mx, mn = z.max(-1), z.min(-1); d = mx - mn + 1e-4; s = d / (mx + .02); l = (x @ LUM)[..., None]; q = lambda v: cv2.GaussianBlur(v.astype(np.float32), (0, 0), 1.6)[..., None]
    a = q(sua(np.clip((np.maximum(g, b) - r) / (mx + .03) * 7, 0, 1))); y = q(sua(np.clip(((g - b) / d - .22) / .14, 0, 1)) * sua(np.clip((s - .16) / .16, 0, 1)) * (r >= g))
    x = x * (1 - a * frio) + l * np.float32([.985, 1., 1.03]) * a * frio; p = q(sua(np.clip((r - np.maximum(g, b)) / (mx + .03) * 6, 0, 1))) * (1 - y); x = x * (1 - .16 * p) + l * .16 * p; return x * (1 - y * ouro) + l * (OURO / (OURO @ LUM)) * y * ouro * fundo
def curva(L):
    """Exposição para a tela com ombro suave nos claros e pé firme nos pretos."""
    y = np.clip(1 - np.exp(-np.maximum(L, 0) * 1.55), 0, 1) ** (1 / 2.2); return np.clip(y - .030 * (1 - y) ** 6, 0, 1).astype(np.float32)
def real(nome, n, u):
    """Cena real n quadros depois do corte; u vai de 0 a 1 no plano."""
    a, b, k0, ex, (cx, cy), raio = JAN[nome]; j = [p + (q - p) * u for p, q in zip(a, b)]; x = tinta(np.clip(janela(cru(nome, k0 + n), *j), 0, 1)); L = x ** 2.2
    d = np.hypot((X_ - cx) * 1.25, Y_ - cy) / raio; luz = .22 + .78 * np.exp(-(d ** 2.4)); L = L * (ex * luz)[..., None] * np.float32([1.02, .985, .92])
    if V: h = cru(nome, k0 + n).shape[0]; yi = j[1] + YY * (j[2] / W); L = L * (sua(np.clip((h - 8 - yi) / 330, 0, 1)) * sua(np.clip((yi - 6) / 90 + (j[1] > 0), 0, 1)))[..., None].astype(np.float32)
    return curva(L)
def limpa_verde(C):
    """Cor da frente e recorte: resolve a mistura com o verde conhecido do fundo, com a cor da pele vizinha como referência."""
    d = C[..., 1] - np.maximum(C[..., 0], C[..., 2]); s = cv2.erode((d < -.015).astype(np.uint8), np.ones((5, 5), np.uint8)).astype(np.float32)
    Cs = np.dstack([C * s[..., None], s]); q = cv2.GaussianBlur(Cs, (0, 0), 3); h, w_ = s.shape; m = cv2.resize(Cs, (w_ // 6, h // 6), interpolation=cv2.INTER_AREA)
    for g, w in ((1.5, .05), (5, .002)): q += cv2.resize(cv2.GaussianBlur(m, (0, 0), g), (w_, h), interpolation=cv2.INTER_LINEAR) * np.float32(w)      # vizinhança mais larga, em baixa, para dedos finos
    F, p = q[..., :3], q[..., 3]
    F = F / (p + 1e-6)[..., None]; q = F - VERDE; a = np.clip(((C - VERDE) * q).sum(-1) / ((q * q).sum(-1) + 1e-6), 0, 1); a = np.where(s > 0, 1, a); fora = 1 - np.clip(d / (VERDE[1] - VERDE[0]), 0, 1); a = np.minimum(a, np.where(d > 0, np.clip(fora * 1.15, 0, 1), 1)); a = np.clip((a - .16) / .81, 0, 1).astype(np.float32)
    U = np.clip((C - (1 - a)[..., None] * VERDE) / np.maximum(a, .25)[..., None], 0, 1); w = sua(np.clip((a - .55) / .40, 0, 1))[..., None]; X = U * w + np.clip(F, 0, 1) * (1 - w); lg = .5 * (X[..., 0] + X[..., 2]) * 1.04; X[..., 1] = np.minimum(X[..., 1], lg)
    pv = cv2.resize(cv2.GaussianBlur(cv2.resize(1 - a, (w_ // 8, h // 8), interpolation=cv2.INTER_AREA), (0, 0), 3.2), (w_, h), interpolation=cv2.INTER_LINEAR); pv = np.clip(pv * 4.5, 0, 1); X[..., 1] = X[..., 1] * (1 - pv) + np.minimum(X[..., 1], np.maximum(X[..., 2] * 1.03, X[..., 0] * (.57 + .19 * np.clip((X[..., 0] - .34) / .30, 0, 1)))) * pv      # reflexo do verde na pele perto da borda
    return X.astype(np.float32), a
def disco(m, r): y, x = np.mgrid[-r:r + 1, -r:r + 1]; k = np.clip(r + .5 - np.hypot(x, y), 0, 1).astype(np.float32); return cv2.filter2D(m, cv2.CV_32F, k / k.sum(), borderType=cv2.BORDER_REFLECT_101)
@functools.lru_cache(2)
def galpao(chave): m = cv2.resize(FUNDO(), (W // 2, H // 2), interpolation=cv2.INTER_AREA); m = m * np.float32(.26) + np.clip(m - 1.2, 0, 12) * np.float32([1.0, .74, .42]) * .50; return disco(np.clip(m, 0, 14).astype(np.float32), 30 if chave else 21)
FUNDO = None      # função que devolve o quadro linear do galpão (definida por filme_premium)
def aperto(k, u, dp=0., perto=False):
    """Aperto de mãos sobre o galpão desfocado. k: quadro do clipe; u: 0 a 1 no plano; dp: segundos depois do encontro das palmas (negativo antes); perto: close das mãos firmes."""
    X, a = limpa_verde(cru('aperto', k)); h, w = a.shape
    if V:      # em pé: só a região das mãos na largura, galpão desfocado acima e abaixo
        lar = 1340 - 90 * u if perto else 1640 - 60 * sai(u, 2); vis = lar * H / W; x0 = (1500 if perto else 1490) - lar / 2; y0 = (TOPO[k - FIRME] * .8 + 470 * .2 + 340 if perto else 900 - 300 * sua(np.clip((k - 31) / 11, 0, 1))) - vis * .43
    elif perto: lar = 2080 - 150 * u; x0 = 1590 - lar / 2; y0 = 360 + .8 * (TOPO[k - FIRME] - 470) + (2080 - lar) * H / W * .42
    else: lar = w * (1 - .030 * sai(u, 2)); x0 = (w - lar) * .52; y0 = 40 - 170 * sua(np.clip((k - 31) / 11, 0, 1)) + (w - lar) * H / W * .45      # a câmera sobe com as mãos
    if V: yb = np.arange(h, dtype=np.float32)[:, None]; a = a * sua(np.clip((h - 3 - yb) / 46, 0, 1)) * sua(np.clip((yb - 2) / 30, 0, 1))      # em pé aparece o limite de cima e de baixo do clipe: a ponta do dedo que passa por ali some suave
    P = janela(np.dstack([X * a[..., None], a]), x0, y0, lar, cv2.BORDER_CONSTANT if V else cv2.BORDER_REPLICATE); a = np.clip(P[..., 3], 0, 1); X = np.clip(P[..., :3] / np.maximum(a, 1e-3)[..., None], 0, 1)
    z = (1.50 if perto else 1.10) + .035 * u; cx = W * ((.44 if perto else .5) + .010 * (u - .5)); G = cv2.warpAffine(galpao(int(perto)), np.float32([[2 * z, 0, cx - z * W / 2], [0, 2 * z, H * .47 - z * H * (.40 if perto else .47)]]), (W, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT_101); G = np.clip(revela(np.maximum(G, 0)), 0, 1) ** 2.2; G = G * (1 - .16 * sua(np.clip((G.mean(-1, keepdims=True) - .18) / .4, 0, 1)) * np.float32([0, .45, 1.5]))
    d = np.hypot((X_ - .50) * .80, (Y_ - .43) * 1.25) if V else np.hypot((X_ - .54) * 1.35, Y_ - .47); luz = (.20 + .80 * np.exp(-(d / .44) ** 2.2)) * (1.12 - .42 * sua(np.clip((Y_ - .38) / .40, 0, 1))); X = X * .68 + (X @ LUM)[..., None] * np.float32([.33, .32, .31]); L = X ** 2.35 * (luz * (.62 + .10 * np.exp(-max(dp, 0) / .30) * (dp >= 0) * (not perto)))[..., None] * np.float32([1.0, .995, .93])
    if V: yc = (h - y0) / vis; e = (1 - sua(np.clip((k - 29) / 8, 0, 1))) * (not perto); s = (1 - e * sua(np.clip((Y_ - (yc - .135)) / .125, 0, 1)))[..., None].astype(np.float32); L = L * s; G = G * (.12 + .88 * s)      # a mão que chega passa do limite de baixo do clipe por alguns quadros: ali a luz cai até o escuro e o limite não aparece
    borda = cv2.GaussianBlur(1 - a, (0, 0), 7) * a; L = L + (cv2.GaussianBlur(G, (0, 0), 22) * (borda * .55)[..., None]); A = a[..., None]; O = L * A + G * (1 - A); return curva(O)

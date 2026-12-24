"""Texturas do galpão geradas aqui (nenhuma foto de terceiros): piso de concreto com marcas de uso, parede de bloco pintada, telha, asfalto, terra, madeira.
uso: python texturas.py <pasta>"""
import numpy as np, cv2, sys
from pathlib import Path
D = Path(sys.argv[1]); D.mkdir(parents=True, exist_ok=True); R = np.random.default_rng(41)
def ruido(h, w, cel, oit=5, g=.5):
    """fBm por grades aleatórias ampliadas; cel = tamanho da maior célula em pixels."""
    o = np.zeros((h, w), np.float32); a = 1.; t = 0.
    for _ in range(oit):
        n = R.normal(size=(int(h / cel) + 4, int(w / cel) + 4)).astype(np.float32); k = cv2.resize(n, (int((n.shape[1]) * cel) + 1, int(n.shape[0] * cel) + 1), interpolation=cv2.INTER_CUBIC); o += a * k[:h, :w]; t += a * a; a *= g; cel = max(cel / 2, 1.)
    return o / np.sqrt(t)
def lin(c): c = np.float32([int(c[i:i + 2], 16) for i in (1, 3, 5)]) / 255; return c
def grava(n, im, q=93): cv2.imwrite(str(D / n), (np.clip(im, 0, 1) * 255 + .5).astype(np.uint8)[..., ::-1] if im.ndim == 3 else (np.clip(im, 0, 1) * 255 + .5).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, q])
suave = lambda x, a, b: np.clip((x - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b - a), 0, 1))
# ------------------------------------------------ piso: 20 x 36 m, 6 mm por pixel; x cresce para a direita, y (fundo) para baixo na imagem
P = .006; W, H = round(20 / P), round(36 / P); X, Y = np.meshgrid((np.arange(W) + .5) * P - 10, (np.arange(H) + .5) * P); X, Y = X.astype(np.float32), Y.astype(np.float32)
c = np.float32([.585, .572, .548]) * (1 + .055 * ruido(H, W, 700, 4) + .04 * ruido(H, W, 90, 5) + .022 * ruido(H, W, 5, 2))[..., None]; rug = .46 + .05 * ruido(H, W, 260, 5); rel = .012 * ruido(H, W, 40, 5)
for _ in range(150):                                             # arcos da desempenadeira
    x0, y0, r = R.uniform(-11, 11), R.uniform(-1, 37), R.uniform(.5, 1.5); a = np.random.default_rng(int(r * 1e6)).uniform(0, 360); m = np.zeros((H // 4, W // 4), np.uint8); cv2.ellipse(m, (int((x0 + 10) / P / 4), int(y0 / P / 4)), (int(r / P / 4),) * 2, 0, a, a + 150, 255, int(R.uniform(3, 18)), cv2.LINE_AA); m = cv2.resize(cv2.GaussianBlur(m, (0, 0), 3), (W, H)).astype(np.float32) / 255; c *= (1 + m * R.uniform(-.035, .03))[..., None]; rug += m * R.uniform(-.05, .03)
uso = np.exp(-(X / 3.4) ** 4) * (.7 + .3 * ruido(H, W, 400, 3)); c *= (1 - .10 * np.clip(uso, 0, 1.2))[..., None]; rug -= .07 * np.clip(uso, 0, 1)
def faixa(pts, larg, forca, borda=.35):
    m = np.zeros((H // 3, W // 3), np.uint8); cv2.polylines(m, [np.int32([[(x + 10) / P / 3 * 16, y / P / 3 * 16] for x, y in pts])], False, 255, max(1, round(larg / P / 3)), cv2.LINE_AA, 4); return cv2.resize(cv2.GaussianBlur(m, (0, 0), max(.8, larg / P / 3 * borda * .4)), (W, H)).astype(np.float32) / 255 * forca
bez = lambda a, b, d, n=60: [((1 - t) ** 2 * a[0] + 2 * t * (1 - t) * b[0] + t * t * d[0], (1 - t) ** 2 * a[1] + 2 * t * (1 - t) * b[1] + t * t * d[1]) for t in np.linspace(0, 1, n)]
pneu = np.zeros((H, W), np.float32)
for lado in (-1, 1):                                             # rastros de pneu do corredor para as vagas
    for y in np.arange(5.2, 26, 3.5):
        for k in range(2): b = R.uniform(-.25, .25); [np.maximum(pneu, faixa(bez((R.uniform(-1.2, 1.2) + s, y - 6.5), (lado * .6 + s, y + b), (lado * 8.2, y + b + s)), .17, R.uniform(.25, .8)), pneu) for s in (-.72, .72)]
c *= (1 - .17 * np.clip(pneu * (.65 + .35 * ruido(H, W, 30, 4)), 0, 1))[..., None]; rug -= .05 * pneu
for _ in range(95):                                              # manchas de óleo e de água
    x0, y0, r = R.choice([-1, 1]) * R.uniform(3.2, 9.2), R.uniform(1.5, 27), R.uniform(.05, .42) ** 1.2; f = R.uniform(.15, .75); x1, x2, y1, y2 = [int(np.clip(v, 0, m)) for v, m in ((((x0 - 3 * r + 10) / P), W), (((x0 + 3 * r + 10) / P), W), ((y0 - 3 * r) / P, H), ((y0 + 3 * r) / P, H))]
    if x2 - x1 < 8 or y2 - y1 < 8: continue
    q = np.hypot(X[y1:y2, x1:x2] - x0, Y[y1:y2, x1:x2] - y0) / r + .42 * ruido(y2 - y1, x2 - x1, max(r / P * .8, 8), 4); m = 1 - suave(q, .72, 1.12); c[y1:y2, x1:x2] *= (1 - f * .8 * m)[..., None] * (1 - m[..., None] * np.float32([0, .015, .05]) * f); rug[y1:y2, x1:x2] -= .22 * m * f
j = np.minimum(np.abs((X + 10 + 2) % 4 - 2), np.abs((Y + 2.0) % 4 - 2)); c *= (1 - .55 * np.exp(-(j / .0045) ** 2) - .10 * np.exp(-(j / .05) ** 2))[..., None]; rel -= .5 * np.exp(-(j / .005) ** 2)          # juntas serradas
for _ in range(9):                                               # trincas
    p = np.array([R.uniform(-9.5, 9.5), R.uniform(1, 34)]); a = R.uniform(0, 6.28); L = [tuple(p)]
    for _ in range(int(R.uniform(40, 130))): a += R.normal(0, .28); p = p + .05 * np.array([np.cos(a), np.sin(a)]); L.append(tuple(p))
    m = faixa(L, .006, 1., .2); c *= (1 - .5 * m)[..., None]; rel -= .3 * m
ouro, claro, graf = lin('#C6A66A'), lin('#DADCDD'), lin('#1D2024'); gasto = suave(ruido(H, W, 60, 6, .62) + .25 * ruido(H, W, 6, 2), .55, 1.15)
def pinta(m, cor, r_, falha=1.):
    global c, rug
    a = np.clip(m * (1 - gasto * falha), 0, 1); c = c * (1 - a[..., None]) + cor * (.93 + .05 * ruido(H, W, 120, 3))[..., None] * a[..., None]; rug = rug * (1 - a) + r_ * a
bx = lambda x0, x1, y0, y1, s=.004: np.clip((X - x0) / s, 0, 1) * np.clip((x1 - X) / s, 0, 1) * np.clip((Y - y0) / s, 0, 1) * np.clip((y1 - Y) / s, 0, 1)
for lado in (-1, 1):                                             # vagas
    for y in np.arange(3.4, 25, 3.5): a, b = sorted((lado * 4.1, lado * 9.0)); pinta(bx(a, b, y - .045, y + .045), claro, .5, .95)
    pinta(bx(*sorted((lado * 4.02, lado * 4.10)), 3.4, 24.4), claro, .5, 1.)
pinta(bx(-3.7, 3.7, 27.2, 33.4), graf, .13, .10); q = np.clip(bx(-3.7, 3.7, 27.2, 33.4) - bx(-3.60, 3.60, 27.3, 33.3), 0, 1); pinta(q, ouro, .30, .12)          # vaga de destaque: resina grafite com filete champanhe
k = suave(np.abs(X), 9.2, 10) * .35 + suave(Y, 35.2, 36) * .3; c *= (1 - k * (.7 + .3 * ruido(H, W, 80, 4)))[..., None]                                       # sujeira nos cantos
grava('piso_cor.jpg', c); grava('piso_rug.jpg', rug); grava('piso_rel.png', .5 + rel)
# ------------------------------------------------ paredes de bloco pintado: 36 x 7 m, 7 mm por pixel; faixa grafite até 1,5 m e filete champanhe
P = .007; W, H = round(36 / P), round(7 / P); X, Z = np.meshgrid((np.arange(W) + .5) * P, 7 - (np.arange(H) + .5) * P); X, Z = X.astype(np.float32), Z.astype(np.float32); fi = np.floor(Z / .2); jz = np.abs((Z + .1) % .2 - .1); jx = np.abs((X + .2 * (fi % 2) + .2) % .4 - .2); j = np.maximum(np.exp(-(jz / .006) ** 2), np.exp(-(jx / .006) ** 2)); tom = np.random.default_rng(3).normal(0, 1, (40, 200)).astype(np.float32)[np.clip(fi, 0, 39).astype(int), np.clip((X + .2 * (fi % 2)) / .4, 0, 199).astype(int)]
c = np.float32([.80, .795, .775]) * (1 + .012 * tom + .025 * ruido(H, W, 500, 4) + .02 * ruido(H, W, 60, 5) + .012 * ruido(H, W, 4, 2) - .13 * j)[..., None]; esc = np.clip(ruido(3, W, 26, 5)[1], 0, 3); c *= (1 - np.clip(.055 * esc[None] * suave(Z, 3.2, 7) * (.7 + .3 * ruido(H, W, 60, 3)), 0, .3))[..., None] * np.float32([1, .985, .95]) ** (suave(Z, 3, 7) * .8)[..., None]
b = 1 - suave(Z, 1.4985, 1.5015); g = suave(Z, 1.5185, 1.5215) * (1 - suave(Z, 1.5785, 1.5815)); de = np.clip(suave(ruido(H, W, 70, 6, .62), 1.35, 1.9) * suave(1.3 - Z, 0, 1.3), 0, 1) * .8
c = c * (1 - b[..., None]) + (lin('#24272C') * (1 + .05 * ruido(H, W, 90, 5) - .22 * j)[..., None] * (1 - de[..., None]) + np.float32([.52, .51, .49]) * de[..., None]) * b[..., None]; c = c * (1 - g[..., None]) + ouro * (1 + .04 * ruido(H, W, 60, 4) - .10 * j)[..., None] * g[..., None]; p = suave(.5 - Z, 0, .5) * (.6 + .4 * ruido(H, W, 50, 5)); c = c * (1 - .45 * np.clip(p, 0, 1))[..., None] + np.float32([.33, .30, .26]) * (.28 * np.clip(p, 0, 1))[..., None]
grava('parede_cor.jpg', c); grava('parede_rel.png', .75 - .45 * j + .03 * ruido(H, W, 12, 3))
# ------------------------------------------------ genéricas, repetíveis por espelhamento
n = 1536; grava('aco.jpg', np.float32([.5, .5, .5]) * (1 + .10 * ruido(n, n, 300, 5) + .05 * ruido(n, n, 12, 3))[..., None])
q = ruido(n, n, 220, 6, .6); f = suave(q, .5, 1.7); grava('telha.jpg', np.float32([.60, .615, .62]) * (1 + .05 * ruido(n, n, 90, 5))[..., None] * (1 - .42 * f[..., None]) + np.float32([.36, .22, .13]) * (.40 * f)[..., None])
g = np.clip(.5 + .5 * ruido(n, n, 3, 2) * .55, 0, 1); grava('asfalto.jpg', np.float32([.235, .233, .23]) * (.72 + .56 * g + .07 * ruido(n, n, 380, 5))[..., None])
v = suave(ruido(n, n, 170, 6, .6), -.5, .7)[..., None]; grava('terra.jpg', np.float32([.47, .33, .22]) * (1 + .14 * ruido(n, n, 60, 5))[..., None] * (1 - v) + np.float32([.25, .30, .13]) * (1 + .26 * ruido(n, n, 5, 3))[..., None] * v)
fx = cv2.resize(ruido(n // 32, n, 9, 4), (n, n), interpolation=cv2.INTER_CUBIC); grava('madeira.jpg', np.float32([.50, .36, .23]) * (1 + .15 * fx.T + .06 * ruido(n, n, 200, 4))[..., None])
print('texturas', sorted(p.name for p in D.iterdir()))

# ------------------------------------------------ pátio: 26 x 14 m, concreto claro com sujeira, pneus e umidade nas bordas; y (fundo) para cima
W, H = 2600, 1400; c = np.float32([.60, .575, .53]) * (1 + .06 * ruido(H, W, 420, 5) + .045 * ruido(H, W, 60, 4) + .05 * ruido(H, W, 3, 2))[..., None]; X, Y = np.meshgrid(np.arange(W) / 100 - 13, 14 - np.arange(H) / 100)
for s in (-1, 1):
    for k in range(5): b = R.uniform(-1.6, 1.6); q = np.exp(-(((X - s * .74 - b * (1 - Y / 16)) / .15) ** 2)) * R.uniform(.05, .13) * (.6 + .4 * ruido(H, W, 30, 3)); c *= (1 - np.clip(q, 0, 1))[..., None]
b = np.minimum(np.minimum(X + 13, 13 - X), np.minimum(14 - Y, Y) * 1.6); c *= (1 - .30 * np.exp(-b / .5) * (.7 + .4 * ruido(H, W, 90, 4)))[..., None]; m = suave(ruido(H, W, 260, 5), 1.0, 1.9); c *= (1 - .22 * m)[..., None]; t = suave(ruido(H, W, 180, 6), .9, 1.7); c = c * (1 - .16 * t[..., None]) + np.float32([.50, .43, .35]) * .16 * t[..., None]; grava('patio.jpg', c)

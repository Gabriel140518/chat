"""Texturas da vista externa: reboco com escorrido, tijolo aparente, telha cerâmica envelhecida, fibrocimento, folhagem e terreno.
uso: python texturas_ext.py <pasta>"""
import numpy as np, cv2, sys; from pathlib import Path
D = Path(sys.argv[1]); R = np.random.default_rng(77)
def ruido(h, w, cel, oit=5, g=.5):
    o, a, s = np.zeros((h, w), np.float32), 1., 0.
    for k in range(oit):
        c = max(cel / 2 ** k, 1.5); n = R.random((int(h / c) + 3, int(w / c) + 3)).astype(np.float32); o += a * cv2.resize(n, (w, h), interpolation=cv2.INTER_CUBIC); s += a; a *= g
    o /= s; return (o - o.mean()) / (o.std() + 1e-6)
rgb = lambda c: np.float32([int(c[i:i + 2], 16) for i in (1, 3, 5)]) / 255
def grava(n, im): cv2.imwrite(str(D / n), (np.clip(im, 0, 1) * 255 + .5).astype(np.uint8)[..., ::-1], [cv2.IMWRITE_JPEG_QUALITY, 94])
mx = lambda a, b, k: a * (1 - k[..., None]) + b * k[..., None]
# reboco claro: u = 8 m ao longo da parede, v = 0 (chão) a 1 (topo); linha 0 da imagem é o topo
h, w = 768, 2048; y = np.linspace(1, 0, h, dtype=np.float32)[:, None] * np.ones((1, w), np.float32); b = np.ones((h, w, 3), np.float32) * rgb('#DAD7CF'); b *= (1 + .018 * ruido(h, w, 260, 4) + .010 * ruido(h, w, 6, 2))[..., None]
col = cv2.GaussianBlur(R.random((1, w)).astype(np.float32) ** 5, (0, 0), 1.6); col = col / col.max(); comp = cv2.GaussianBlur(R.random((1, w)).astype(np.float32), (0, 0), 7); comp = (comp - comp.min()) / np.ptp(comp); esc = col * np.clip((y - (1 - .15 - .75 * comp)) / .5, 0, 1) ** .8; esc = cv2.GaussianBlur(esc, (0, 0), 1.2) * (1 + .3 * ruido(h, w, 20, 3)); b = mx(b, rgb('#5E5B53') * np.ones_like(b), np.clip(esc * .50, 0, .45))
topo = np.clip((y - .93 - .012 * ruido(h, w, 40, 4)) / .05, 0, 1); b = mx(b, rgb('#77736A') * np.ones_like(b), topo * .42); pe = np.clip((.16 + .035 * ruido(h, w, 90, 5) - y) / .14, 0, 1); b = mx(b, rgb('#8A6A50') * np.ones_like(b), pe * .50); grava('reboco.jpg', b)
# tijolo aparente: 8 m x 3 m, blocos de 29 x 19 cm com massa
h, w = 1024, 2048; pm = w / 8; yy, xx = np.mgrid[0:h, 0:w].astype(np.float32); fv, fh = .20 * pm * (h / (3 * pm)), .30 * pm; l = np.floor(yy / fv); xs = xx + (l % 2) * fh / 2; c = np.floor(xs / fh); id_ = (l * 131 + c * 17).astype(int) % 997; t = R.normal(0, 1, 997).astype(np.float32)[id_]; t2 = R.random(997).astype(np.float32)[id_]; b = rgb('#A5633F') * (1 + .10 * t[..., None]); b = mx(b, rgb('#8B4A30') * np.ones_like(b), t2 * .5); b *= (1 + .05 * ruido(h, w, 12, 3))[..., None]
j = ((yy % fv) < fv * .10) | ((xs % fh) < fh * .055); b = mx(b, rgb('#A39C90') * (1 + .05 * ruido(h, w, 9, 3))[..., None], cv2.GaussianBlur(j.astype(np.float32), (0, 0), .8) * .9); yn = 1 - yy / h; pe = np.clip((.13 + .03 * ruido(h, w, 90, 5) - yn) / .12, 0, 1); b = mx(b, rgb('#6E5744') * np.ones_like(b), pe * .5); grava('tijolo.jpg', b)
# telha cerâmica: 6 x 6 m; u da imagem = descida da água, v = ao longo da cumeeira
n = 1440; pm = n / 6; yy, xx = np.mgrid[0:n, 0:n].astype(np.float32); fx, fy = .40 * pm, .21 * pm; a, c = np.floor(xx / fx).astype(int), np.floor(yy / fy).astype(int); id_ = (a * 263 + c * 71) % 1999; t = R.normal(0, 1, 1999).astype(np.float32)[id_]; t2 = R.random(1999).astype(np.float32)[id_]; b = rgb('#9C5F45') * (1 + .13 * t[..., None]); b = mx(b, rgb('#7A4A3A') * np.ones_like(b), np.clip(t2 * 1.6 - .8, 0, 1)); b = mx(b, rgb('#B98363') * np.ones_like(b), np.clip(.35 - t2, 0, 1)); b *= (1 + .05 * ruido(n, n, 8, 3))[..., None]
fr = (xx % fx) / fx; b *= (1 - .50 * np.exp(-((fr - .02) / .045) ** 2) - .22 * np.exp(-((fr - .98) / .05) ** 2))[..., None]; q = (yy % fy) / fy; b *= (.80 + .28 * np.sin(q * np.pi) ** .7)[..., None]; li = np.clip(ruido(n, n, 330, 6) * .55 + .10 * ruido(n, n, 14, 3) + .02, 0, 1); b = mx(b, rgb('#3F3A35') * np.ones_like(b), li * .62); b = (b * .70 + b.mean(-1, keepdims=True) * np.float32([1.03, .99, .95]) * .30) * .86; grava('ceramica.jpg', b)
# fibrocimento: cinza com fuligem
b = rgb('#8D8B86') * (1 + .06 * ruido(n, n, 300, 6))[..., None]; st = cv2.GaussianBlur(R.random((n, 1)).astype(np.float32) * np.ones((1, n), np.float32), (0, 0), 2); st = (st - st.mean()) / st.std(); b *= (1 + .035 * st)[..., None]; b = mx(b, rgb('#45443F') * np.ones_like(b), np.clip(ruido(n, n, 200, 6) * .5 - .05, 0, 1) * .55); grava('fibro.jpg', b)
# folhagem: cada folha amostra um ponto deste mapa (u: variação da folha; v: base a ponta)
n = 512; u = np.linspace(0, 1, n, dtype=np.float32)[None, :] * np.ones((n, 1), np.float32); cores = [(0, '#26361A'), (.30, '#31461F'), (.60, '#3F5626'), (.84, '#52672E'), (.95, '#6C7636'), (1., '#7B6A3A')]; b = np.stack([np.interp(u, [k for k, _ in cores], [rgb(c)[j] for _, c in cores]) for j in range(3)], -1).astype(np.float32); b = b * .86 + b.mean(-1, keepdims=True) * .14; b *= (1 + .10 * ruido(n, n, 5, 2))[..., None]; b *= (.86 + .22 * np.linspace(1, 0, n, dtype=np.float32)[:, None])[..., None]; grava('folhas.jpg', np.clip(b, 0, 1) ** .74)
# terreno: 18 x 18 m, terra batida com capim ralo
n = 1800; t = ruido(n, n, 500, 7); g = np.clip(ruido(n, n, 260, 7, .6) * .8 + .15, 0, 1); fi = ruido(n, n, 5, 3); b = rgb('#8B6F55') * (1 + .06 * t + .05 * fi)[..., None]; b = mx(b, rgb('#A48A6B') * (1 + .05 * fi)[..., None], np.clip(ruido(n, n, 380, 6) * .5, 0, 1)); ca = mx(rgb('#5D6338') * (1 + .16 * fi)[..., None], rgb('#807A48') * (1 + .14 * fi)[..., None], np.clip(.5 + .5 * ruido(n, n, 160, 5), 0, 1)); b = mx(b, ca, np.clip(g * 1.5, 0, 1) * np.clip(.75 + .25 * ruido(n, n, 9, 3), 0, 1)); grava('terreno.jpg', b)
im = np.vstack([np.hstack([cv2.resize(cv2.imread(str(D / f)), (640, 400), interpolation=cv2.INTER_AREA) for f in l]) for l in (('reboco.jpg', 'tijolo.jpg', 'ceramica.jpg'), ('fibro.jpg', 'folhas.jpg', 'terreno.jpg'))]); cv2.imwrite(str(D.parent / 'prev' / 'tex_ext.jpg'), im)

"""Letra caligráfica em metal: chanfro com crista (como o M da marca), reflexo de estúdio calculado por pixel e escrita por um ponto de luz.
Fonte: Great Vibes, de TypeSETit, licença SIL OFL 1.1 (fonts.google.com/specimen/Great+Vibes). Floreios desenhados aqui."""
import numpy as np, cv2
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage as nd
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra
Q, K = 4, 2                                                      # máscara em 4x, cálculo em 2x
FONTE = Path.home() / '.fonts/GreatVibes-400.ttf'
LIN = dict(prata=np.float32([.90, .92, .96]), ouro=np.float32([1.04, .68, .27])); QUENTE = np.float32([1., .62, .22])
RAD = np.pi / 180
def caixa(el, az, e0, a0, he, ha, s=6.): return 1 / (1 + np.exp((np.abs(el - e0) - he) / s)) / (1 + np.exp((np.abs((az - a0 + 180) % 360 - 180) - ha) / s))
class Metal:
    """Camada de metal a partir de uma máscara em 4x e de um mapa de tempo (segundos) em 2x."""
    def __init__(s, A4, T, x0, y0, cor, th=(16, 56)):
        h, w = A4.shape[0] // 2, A4.shape[1] // 2; A = cv2.resize(A4, (w, h), interpolation=cv2.INTER_AREA).astype(np.float32) / 255
        d = cv2.resize(cv2.distanceTransform((A4 > 110).astype(np.uint8), cv2.DIST_L2, 5), (w, h), interpolation=cv2.INTER_AREA); cr = (d >= cv2.dilate(d, np.ones((3, 3))) - .25) & (d > .7)
        i = nd.distance_transform_edt(~cr, return_distances=False, return_indices=True); R = cv2.GaussianBlur(d[i[0], i[1]], (0, 0), 2.5); q = np.clip(d / np.maximum(R, .6), 0, 1); b = cv2.GaussianBlur(d, (0, 0), 1.1); gx, gy = cv2.Sobel(b, cv2.CV_32F, 1, 0, ksize=3, scale=1 / 16), cv2.Sobel(b, cv2.CV_32F, 0, 1, ksize=3, scale=1 / 16)
        g = np.hypot(gx, gy); k = np.minimum(1, g / .8) / np.maximum(g, 1e-4); th_ = (th[0] + (th[1] - th[0]) * (1 - q) ** 1.15) * RAD; sel = A > .004; yy, xx = np.nonzero(sel); sn = np.sin(th_)[sel]; s.n = (-(gx * k)[sel] * sn, (gy * k)[sel] * sn, np.cos(th_)[sel])
        s.A, s.sel, s.T, s.h, s.w, s.x0, s.y0, s.cor = A[sel], (yy, xx), T[sel].astype(np.float32), h, w, x0, y0, LIN[cor]; s.px, s.py = (x0 + xx / K).astype(np.float32), (y0 + yy / K).astype(np.float32); s.fim = float(T[sel].max())
    def pinta(s, F, revela, t, t0, some=1., faixa=0., brilho=1.):
        """t0: início da escrita; some: 1 visível, 0 apagado; faixa: posição da luz que passeia (graus)."""
        u = t - t0
        if u <= 0 or some <= .003: return F
        H, W = F.shape[:2]; dt = u - s.T; a = s.A * np.clip(dt / .05, 0, 1)
        if not (a > 0).any(): return F
        nx, ny, nz = s.n; rx, ry, rz = 2 * nz * nx + (s.px - W / 2) / 1500, 2 * nz * ny - (s.py - H / 2) / 2600, 2 * nz * nz - 1; m = np.sqrt(rx * rx + ry * ry + rz * rz); el, az = np.arcsin(np.clip(ry / m, -1, 1)) / RAD, np.arctan2(rx, rz) / RAD
        E = .10 + .16 * np.clip(ry / m, 0, 1) + 2.6 * caixa(el, az, 46, 0, 17, 85) + 2.1 * caixa(el, az, 10, -72, 50, 17) + 1.5 * caixa(el, az, 10, 76, 50, 15) + 4.6 * caixa(el, az, 8, faixa, 62, 6, 4.) + .5 * caixa(el, az, 4, 0, 9, 46)
        qf = .55 * caixa(el, az, -34, 0, 13, 85); L = (E * brilho)[:, None] * s.cor + qf[:, None] * QUENTE * .8 + (np.exp(-np.clip(dt, 0, 9) / .16) * 5.5 + np.exp(-np.clip(dt, 0, 9) / .55) * .55)[:, None] * QUENTE
        C = np.zeros((s.h, s.w, 4), np.float32); C[s.sel[0], s.sel[1], :3] = L * a[:, None]; C[s.sel[0], s.sel[1], 3] = a
        x0, y0 = int(np.floor(s.x0)), int(np.floor(s.y0)); C = cv2.warpAffine(C, np.float32([[1 / K, 0, s.x0 - x0 + .5 / K - .5 + .25], [0, 1 / K, s.y0 - y0 + .5 / K - .5 + .25]]), (s.w // K + 2, s.h // K + 2), flags=cv2.INTER_AREA) if K == 1 else cv2.resize(C, (s.w // K, s.h // K), interpolation=cv2.INTER_AREA)
        P = 60; G = np.zeros((C.shape[0] + 2 * P, C.shape[1] + 2 * P, 4), np.float32); G[P:-P, P:-P] = C; ax, ay = x0 - P, y0 - P; X0, Y0, X1, Y1 = max(ax, 0), max(ay, 0), min(ax + G.shape[1], W), min(ay + G.shape[0], H); G = G[Y0 - ay:Y1 - ay, X0 - ax:X1 - ax] * np.float32(some)
        al = G[..., 3:]; cor = revela(np.ascontiguousarray(G[..., :3] / np.maximum(al, 1e-3))); q = cv2.resize(G, (G.shape[1] // 2, G.shape[0] // 2), interpolation=cv2.INTER_AREA); hi = np.clip(q[..., :3] - .95 * q[..., 3:], 0, 6); gl = cv2.resize(.20 * cv2.GaussianBlur(hi, (0, 0), 3) + .30 * cv2.GaussianBlur(hi, (0, 0), 13), (G.shape[1], G.shape[0])); sb = cv2.resize(cv2.GaussianBlur(q[..., 3], (0, 0), 6), (G.shape[1], G.shape[0]))[..., None]
        v = F[Y0:Y1, X0:X1]; v *= 1 - .62 * np.clip(sb * 1.5, 0, 1); v[:] = v * (1 - al) + cor * al + gl; return F
def _tempo(A4, dur):
    """Ordem da escrita: distância percorrida por dentro do traço, letra a letra, da esquerda para a direita."""
    h, w = A4.shape[0] // 2, A4.shape[1] // 2; M = cv2.resize(A4, (w // 2, h // 2), interpolation=cv2.INTER_AREA) > 22; lab, n = nd.label(M, np.ones((3, 3))); T = np.full(M.shape, np.nan, np.float32); xs = np.nonzero(M.any(0))[0]; a, b = xs[0], xs[-1] + 1; no = np.full(M.shape, -1); no[M] = np.arange(M.sum()); I, J, C = [], [], []
    for dy, dx in ((0, 1), (1, 0), (1, 1), (1, -1)):
        p = no[max(0, -dy):M.shape[0] - dy, max(0, -dx):M.shape[1] - max(dx, 0)]; q = no[dy:, max(dx, 0):M.shape[1] + min(dx, 0)]; ok = (p >= 0) & (q >= 0); I.append(p[ok]); J.append(q[ok]); C.append(np.full(ok.sum(), np.hypot(dx, dy)))
    G = coo_matrix((np.concatenate(C), (np.concatenate(I), np.concatenate(J))), (M.sum(),) * 2).tocsr()
    for c, sl in enumerate(nd.find_objects(lab), 1):
        m = lab[sl] == c; xx = np.nonzero(m); k = int(np.argmin(xx[1])); d = dijkstra(G, directed=False, indices=no[sl][xx[0][k], xx[1][k]])[no[sl][m]]; x0, x1 = sl[1].start, sl[1].stop; T[sl][m] = (x0 - a) / (b - a) + d / max(d.max(), 1) * (x1 - x0) / (b - a)
    i = nd.distance_transform_edt(np.isnan(T), return_distances=False, return_indices=True); return cv2.GaussianBlur(cv2.resize(T[i[0], i[1]], (w, h), interpolation=cv2.INTER_LINEAR), (0, 0), 1.2) * dur
def texto(tx, larg, cx, base, cor, dur, th=(16, 56)):
    """Texto com a largura pedida em pixels, centrado em cx, apoiado na linha de base."""
    b = ImageFont.truetype(str(FONTE), 400).getbbox(tx, anchor='ls'); px = round(400 * larg * Q / (b[2] - b[0])); f = ImageFont.truetype(str(FONTE), px); b = f.getbbox(tx, anchor='ls'); m = 8 * Q; w, h = [(v + 2 * m + 7) // 8 * 8 for v in (b[2] - b[0], b[3] - b[1])]
    im = Image.new('L', (w, h)); ImageDraw.Draw(im).text((m - b[0], m - b[1]), tx, font=f, fill=255, anchor='ls'); A = np.asarray(im); return Metal(A, _tempo(A, dur), round(cx - (b[2] - b[0]) / 2 / Q - m / Q), round(base + b[1] / Q - m / Q), cor, th)
def curva(P, n=1400):
    """Catmull-Rom centrípeta pelos pontos."""
    P = np.array(P, float); P = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); o = []
    for a, b, c, d in zip(P[:-3], P[1:-2], P[2:-1], P[3:]):
        t = [0]; [t.append(t[-1] + max(np.hypot(*(q - p)), 1e-6) ** .5) for p, q in ((a, b), (b, c), (c, d))]; u = np.linspace(t[1], t[2], 160, endpoint=False)[:, None]
        A1, A2, A3 = [((t[i + 1] - u) * p + (u - t[i]) * q) / (t[i + 1] - t[i]) for i, (p, q) in enumerate(((a, b), (b, c), (c, d)))]; B1 = ((t[2] - u) * A1 + (u - t[0]) * A2) / (t[2] - t[0]); B2 = ((t[3] - u) * A2 + (u - t[1]) * A3) / (t[3] - t[1]); o.append(((t[2] - u) * B1 + (u - t[1]) * B2) / (t[2] - t[1]))
    C = np.vstack(o + [P[-2:-1]]); s = np.r_[0, np.cumsum(np.hypot(*np.diff(C, axis=0).T))]; q = np.linspace(0, s[-1], n); return np.stack([np.interp(q, s, C[:, i]) for i in (0, 1)], 1)
def floreio(tracos, cor, dur, pena=38, g=(2.2, 9.5), th=(16, 56)):
    """Traços de pena larga: cada um é uma lista de pontos na tela; a espessura segue o ângulo da pena e afina nas pontas."""
    L = [curva(p) for p in tracos]; T_ = np.vstack(L); x0, y0 = np.floor(T_.min(0) - 16); w, h = [int(np.ceil(v / 2) * 2) for v in np.ceil(T_.max(0) + 16) - (x0, y0)]; A = np.zeros((h * Q, w * Q), np.uint8); T = np.zeros((h * K, w * K), np.float32); tot = sum(len(l) for l in L); k = 0
    for l in L:
        d = np.gradient(l, axis=0); an = np.arctan2(-d[:, 1], d[:, 0]); u = np.linspace(0, 1, len(l)); e = (g[0] + (g[1] - g[0]) * np.abs(np.sin(an - pena * RAD)) ** 1.6) * np.clip(np.minimum(u, 1 - u) / .10, .16, 1); e = nd.gaussian_filter1d(e, 14)
        for (x, y), r in zip(l, e): cv2.circle(A, (round((x - x0) * Q * 16), round((y - y0) * Q * 16)), round(r / 2 * Q * 16), 255, -1, cv2.LINE_AA, 4); cv2.circle(T, (round((x - x0) * K), round((y - y0) * K)), int(r / 2 * K) + 3, float(k / tot * dur), -1); k += 1
    return Metal(A, T, x0, y0, cor, th)
def laminas(cx, y, vao, comp, esp, cor, dur=.4):
    """Par de lâminas do símbolo (inclinação 1:4) dos dois lados de um vão."""
    w, h = int(2 * (vao + comp) + 24) // 2 * 2, int(comp / 4 + esp + 24) // 2 * 2; A = np.zeros((h * Q, w * Q), np.uint8); X = np.abs(np.arange(w * K) / K - w / 2)
    for s in (-1, 1): cv2.fillConvexPoly(A, np.int32([[round((w / 2 + s * a) * Q * 16), round((b + 12) * Q * 16)] for a, b in ((vao, 0), (vao + comp, comp / 4), (vao + comp - esp * .3, comp / 4 + esp), (vao - esp * .3, esp))]), 255, cv2.LINE_AA, 4)
    return Metal(A, np.broadcast_to(np.clip((X - vao) / comp, 0, 1)[None] * dur, (h * K, w * K)).copy(), round(cx - w / 2), round(y - h / 2), cor, (14, 40))

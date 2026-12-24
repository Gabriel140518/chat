"""Reprojeção exata entre quadros: a cena é parada e só o drone se move, então a profundidade diz onde cada ponto estava em qualquer instante.
Média de 5 quadros alinhados (tira ruído e tremulação) e borrão de movimento de obturador (180 graus na prática .42)."""
import numpy as np, cv2, math, functools, os, voo
OBT = .42
def cam(v):
    """Rotação (colunas = eixos da câmera no mundo) e posição a partir de uma linha da rota, igual a voo.matriz."""
    g, i, r = math.radians(v[3]), math.radians(90 + v[4]), math.radians(v[7]); Z = lambda a: np.array([[math.cos(a), -math.sin(a), 0], [math.sin(a), math.cos(a), 0], [0, 0, 1.]]); X = np.array([[1, 0, 0], [0, math.cos(i), -math.sin(i)], [0, math.sin(i), math.cos(i)]]); return Z(g) @ X @ Z(r), np.array(v[:3], float)
class Tempo:
    def __init__(s, pasta, R, W, H): s.p, s.R, s.W, s.H = pasta, R, W, H; s.c = {}; s.base = None
    def le(s, i):
        if i in s.c: return s.c[i]
        f = f'{s.p}/{i:04d}.exr'
        if not (0 <= i < len(s.R)) or not os.path.exists(f): return None
        import OpenEXR
        with OpenEXR.File(f) as e:
            ch = {k: v for j in range(len(e.parts)) for k, v in e.channels(j).items()}; k = next(q for q in ch if 'Combined' in q); z = next(q for q in ch if 'Depth' in q); cor = np.nan_to_num(np.asarray(ch[k].pixels)[..., :3].astype(np.float32)).clip(0, 40); d = np.asarray(ch[z].pixels).astype(np.float32); d = d[..., 0] if d.ndim == 3 else d
        d = np.where(np.isfinite(d) & (d > .01), d, 6e4).clip(.05, 6e4); s.c[i] = (np.ascontiguousarray(cor), np.ascontiguousarray(d))
        for q in [q for q in s.c if abs(q - i) > 5]: del s.c[q]
        return s.c[i]
    def foco(s, v, w): return v[5] / 36 * (s.W if s.W > s.H else s.H) * w / s.W
    def raios(s, h, w):
        if s.base is None or s.base[0].shape != (h, w): x, y = np.meshgrid(np.arange(w, dtype=np.float32) + .5 - w / 2, h / 2 - np.arange(h, dtype=np.float32) - .5); s.base = (x, y)
        return s.base
    def leva(s, vi, vj, z):
        """Onde os pontos vistos na pose vi (profundidade z) aparecem na pose vj: x, y em pixels e profundidade."""
        h, w = z.shape; x, y = s.raios(h, w); Ri, ti = cam(vi); Rj, tj = cam(vj); A = (Rj.T @ Ri).astype(np.float32); b = (Rj.T @ (ti - tj)).astype(np.float32); fi, fj = np.float32(s.foco(vi, w)), np.float32(s.foco(vj, w)); X, Y = x / fi, y / fi
        q = [A[k, 0] * X + A[k, 1] * Y - A[k, 2] + b[k] / z for k in range(3)]; d = np.minimum(q[2], -1e-4); return (-q[0] / d * fj + w / 2 - .5).astype(np.float32), (h / 2 - .5 + q[1] / d * fj).astype(np.float32), -d * z
    def limpo(s, i, viz=(-2, -1, 1, 2)):
        a = s.le(i)
        if a is None: raise FileNotFoundError(f'{s.p}/{i:04d}.exr')
        C, z = a; la = np.log(C.mean(-1) + .02); som, pes = C.copy(), np.ones_like(z); lb = cv2.GaussianBlur(la, (0, 0), 1.2)
        for k in viz:
            b = s.le(i + k)
            if b is None: continue
            x, y, ze = s.leva(s.R[i], s.R[i + k], z); w_ = cv2.remap(b[0], x, y, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE); zb = cv2.remap(b[1], x, y, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE); den = (x >= 1.5) & (x <= z.shape[1] - 2.5) & (y >= 1.5) & (y <= z.shape[0] - 2.5); d = cv2.GaussianBlur(np.log(np.maximum(w_.mean(-1), 0) + .02), (0, 0), 1.2) - lb
            p = np.exp(-(d / .16) ** 2 / 2) * (np.abs(zb - ze) < .03 * ze + .02) * den; som += np.maximum(w_, 0) * p[..., None]; pes += p
        return som / pes[..., None], z
    def pose(s, t): i = int(np.clip(math.floor(t), 0, len(s.R) - 2)); return s.R[i] + (s.R[i + 1] - s.R[i]) * (t - i)
    def borrado(s, i, n=None):
        C, z = s.limpo(i); h, w = z.shape; x0, y0 = np.meshgrid(np.arange(w, dtype=np.float32), np.arange(h, dtype=np.float32)); xa, ya, _ = s.leva(s.R[i], s.pose(i + OBT / 2), z); xb, yb, _ = s.leva(s.R[i], s.pose(i - OBT / 2), z); mx, my = cv2.GaussianBlur(xa - xb, (0, 0), 1.5), cv2.GaussianBlur(ya - yb, (0, 0), 1.5); L = float(np.percentile(np.hypot(mx, my), 99)); n = n or int(np.clip(math.ceil(L), 1, 15))
        if n < 2: return C
        o = np.zeros_like(C)
        for u in (np.arange(n) + .5) / n - .5: o += cv2.remap(C, x0 - mx * np.float32(u), y0 - my * np.float32(u), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        return o / n

"""Acabamento do voo: revelação de cor, brilho, grão, legendas e assinatura.
uso: python filme_galpao.py h|v <pasta de quadros exr> folha <saida.jpg> n1 n2 ... | filme <saida.mkv> [até o quadro] | capa <saida.jpg> <n>"""
import sys, os, subprocess; from pathlib import Path
A_ = sys.argv[1:]; sys.path[:0] = [str(Path(__file__).resolve().parent), str(Path(__file__).resolve().parents[1] / 'video')]; sys.argv = ['x', A_[0], A_[1]]
import numpy as np, cv2, filme as F_; from filme import le, revela, linha, poe, glifo, lim, sua, sai, PRATA, PRATA_C, OURO, BRANCO, PRETO, LV, SB, MN, W, H, V, RAIZ, XX, YY; import voo, tempo
from PIL import Image
FPS = voo.FPS; R = voo.rota(V); NV = len(R); CARTAO = 5.2; NT = NV + round((CARTAO - .9) * FPS); DUR = NT / FPS; T1 = NV / FPS - .9     # o cartão entra .9 s antes do fim do voo
VIN = (1 - .20 * np.clip(np.hypot((XX - W / 2) / (W * .60), (YY - H / 2) / (H * .60)) - .55, 0, 1) ** 1.5)[..., None].astype(np.float32); RG = np.random.default_rng(1); GR = [cv2.GaussianBlur(RG.normal(0, 1, (H, W)).astype(np.float32), (0, 0), .75) for _ in range(6)]; GR = [g / g.std() for g in GR]
def logo():
    from cairosvg import svg2png; import io
    p = next(q for q in sorted(RAIZ.rglob('*.svg')) if q.name == NOMELOGO); im = Image.open(io.BytesIO(svg2png(url=str(p), output_width=round(W * (.50 if not V else .80))))).convert('RGBA'); a = np.asarray(im, np.float32) / 255; return a
NOMELOGO = os.environ.get('LOGO', ''); LG = None
def cartao(t):
    """Assinatura final sobre preto da marca."""
    global LG
    if LG is None: LG = logo()
    k = sua(lim(t, T1, T1 + .9)); base = np.empty((H, W, 3), np.float32); base[:] = PRETO; g = np.exp(-(((XX - W / 2) / (W * .45)) ** 2 + ((YY - H * .46) / (H * .42)) ** 2)); base += (g * .035)[..., None] * np.float32([1, .97, .92]); h, w = LG.shape[:2]; y0 = int(H * .46 - h / 2); x0 = (W - w) // 2; a = LG[..., 3:] * sua(lim(t, T1 + .55, T1 + 1.25)); base[y0:y0 + h, x0:x0 + w] = base[y0:y0 + h, x0:x0 + w] * (1 - a) + LG[..., :3] * a
    px = 38 if not V else 44; base = linha(base, t, (('Precisão e excelência automotiva', LV),), px, W / 2, y0 + h + (70 if not V else 90), T1 + 1.25, cor=PRATA_C, centro=True); base = linha(base, t, (('Imagens em simulação 3D', 'Inter-400'),), 21 if not V else 26, W / 2, H * (.890 if not V else .885), T1 + 1.7, cor=PRATA, centro=True, a=.80); base = linha(base, t, (('Trilha: The Complex, Kevin MacLeod (incompetech.com), CC BY 4.0', 'Inter-400'),), 17 if not V else 22, W / 2, H * (.918 if not V else .905), T1 + 1.8, cor=PRATA, centro=True, a=.62); return base, k
def legenda(F, t, t0, t1, forte, fino=None, x=None, y=None, px=62):
    """Título com filete dourado; degradê escuro atrás garante a leitura."""
    if not t0 <= t < t1: return F
    a = sua(lim(t, t0, t0 + .5)) * (1 - sua(lim(t, t1 - .4, t1))); x = (W * .062 if not V else W * .08) if x is None else x; y = H * (.80 if not V else .76) if y is None else y; px = round(px * (1 if not V else 1.02)); d = np.exp(-(((XX - x - W * .16) / (W * .34)) ** 4 + ((YY - y - px * 1.0) / (H * .15)) ** 4)); F *= 1 - (d * .50 * a)[..., None]
    lg = int((W * .055) * sai(lim(t, t0 + .1, t0 + .8), 3) * (1 - sua(lim(t, t1 - .4, t1)))); yl = int(y - 14)
    if lg > 1: F[yl:yl + 3, int(x):int(x) + lg] = F[yl:yl + 3, int(x):int(x) + lg] * .05 + OURO * .95
    F = linha(F, t, ((forte, LV),), px, x, y, t0 + .12, t1 - .25, cor=BRANCO)
    if fino: F = linha(F, t, ((fino, 'Inter-400'),), round(px * .46), x, y + px * 1.42, t0 + .30, t1 - .25, cor=PRATA_C)
    return F
TP = {}
def tp(pasta): return TP.setdefault(pasta, tempo.Tempo(pasta, R, W, H))
LE = [np.array([-.95 + x * np.cos(np.radians(-22)) + .05 * np.sin(np.radians(-22)), 28.05 + x * np.sin(np.radians(-22)) - .05 * np.cos(np.radians(-22)), .70]) for x in (-.60, .60)]; NOR = np.array([-np.sin(np.radians(-22)) * -1, -np.cos(np.radians(-22)), 0.])
KF = [(0, 0), (-.75, 0), (-.70, 2.2), (-.55, 1.2), (-.40, 2.4), (-.25, 1.3), (-.08, 2.5), (0, 9.), (.4, 7.5), (9, 7.5)]
def clarao(m, i):
    """Halo óptico dos faróis, proporcional ao quanto apontam para a lente."""
    f = np.interp(i / FPS - voo.LIGA, [a for a, _ in KF[1:]], [b for _, b in KF[1:]]) / 7.5
    if f <= 0: return m
    Rm, t = tempo.cam(R[i]); fo = R[i, 5] / 36 * max(W, H)
    for p in LE:
        d = t - p; di = np.linalg.norm(d); c = max(0., float(d @ NOR) / di) ** 3; q = Rm.T @ (p - t)
        if q[2] > -.2 or c < .02: continue
        x, y = q[0] / -q[2] * fo + W / 2, H / 2 - q[1] / -q[2] * fo; r = np.hypot(XX - x, YY - y); s = .085 / di * fo; a = f * c * 2 ** -R[i, 6]
        m = m + (a * (.55 * np.exp(-(r / (1.5 * s)) ** 2) + .16 / (1 + (r / (2.2 * s)) ** 2.2) + .035 * np.exp(-np.abs(YY - y) / (.16 * s)) * np.exp(-np.abs(XX - x) / (9 * s))))[..., None] * np.float32([1., .88, .68])
    return m.astype(np.float32)
def quadro(i, pasta):
    t = i / FPS
    if i < NV:
        m = np.clip(tp(pasta).borrado(i), 0, 60); m = m if m.shape[0] == H else cv2.resize(m, (W, H), interpolation=cv2.INTER_CUBIC); m = clarao(m, i); q = cv2.resize(m, (W // 4, H // 4), interpolation=cv2.INTER_AREA); ex = R[i, 6]; hi = np.clip(q * 2 ** ex - 1.15, 0, 10); gl = .060 * cv2.GaussianBlur(hi, (0, 0), 3) + .055 * cv2.GaussianBlur(hi, (0, 0), 12) + .040 * cv2.GaussianBlur(hi, (0, 0), 38) * np.float32([1, .93, .82]); m = m + cv2.resize(gl, (W, H), interpolation=cv2.INTER_LINEAR) / 2 ** ex
        F = revela((m * np.float32([1.015, 1., .985])).astype(np.float32), ex); b = cv2.GaussianBlur(F, (0, 0), 1.3); F = np.clip(F + .38 * (F - b), 0, 1); l = F.mean(-1, keepdims=True); F = np.clip(l + (F - l) * 1.10, 0, 1); F = np.clip((F - .012) / .988, 0, 1); F = np.clip(F + .040 * np.sin((F - .52) * 2 * np.pi), 0, 1) * VIN; F = np.clip(F + (GR[i % 6] * .0095)[..., None] * (.35 + .65 * (1 - np.abs(2 * l - 1))), 0, 1).astype(np.float32); F *= np.float32(sua(lim(t, 0, .55)))
        F = legenda(F, t, 1.1, 5.0, 'Por dentro da MECATEC'); F = legenda(F, t, 9.9, 13.7, 'Gasolina e diesel leve', 'Do carro popular à picape'); F = legenda(F, t, 15.5, 18.7, 'Espaço amplo', 'Trabalho à vista'); F = legenda(F, t, 21.7, 24.9, 'Opala SS')
    else: F = np.zeros((H, W, 3), np.float32)
    if t >= T1: C, k = cartao(t); F = F * (1 - k) + C * k
    if i > NT - 14: F = F * lim(NT - 1 - i, 0, 12)
    return (np.clip(F, 0, 1) * 255 + .5).astype(np.uint8)
def trecho(a): ini, fim, pasta, arq = a; p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv', '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '6', '-pix_fmt', 'yuv444p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-f', 'matroska', arq + '.tmp'], stdin=subprocess.PIPE); [p.stdin.write(quadro(i, pasta).tobytes()) for i in range(ini, fim)]; p.stdin.close(); assert p.wait() == 0; os.replace(arq + '.tmp', arq); return arq
if __name__ == '__main__':
    pasta, cmd, saida = A_[1], A_[2], A_[3]
    if cmd == 'folha':
        n = [int(x) for x in A_[4:]]; c = 4 if not V else 7; w = 640 if not V else 300; h = w * H // W; o = Image.new('RGB', (c * w, (len(n) + c - 1) // c * h)); [o.paste(Image.fromarray(quadro(i, pasta)).resize((w, h), Image.LANCZOS), (k % c * w, k // c * h)) for k, i in enumerate(n)]; o.save(saida, quality=88)
    elif cmd == 'capa': Image.fromarray(quadro(int(A_[4]), pasta)).save(saida, quality=93, subsampling=0)
    else:
        # partes de 1 s guardadas em <saida>.partes: as que já existem são reaproveitadas; com um número no fim, monta só até esse quadro (prévia)
        from multiprocessing import Pool; import shutil; P = saida + '.partes'; os.makedirs(P, exist_ok=True); ate = int(A_[4]) if len(A_) > 4 else NT; ps = [(a, min(a + FPS, NT), pasta, f'{P}/{a:04d}.mkv') for a in range(0, NT, FPS) if min(a + FPS, NT) <= ate]
        with Pool(4) as p: p.map(trecho, [x for x in ps if not os.path.exists(x[3])], 1)
        Path(P + '.txt').write_text(''.join(f"file '{x[3]}'\n" for x in ps)); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', P + '.txt', '-c', 'copy', saida], check=True); os.remove(P + '.txt'); print('quadros', ps[-1][1], 'de', NT, 'duração', round(ps[-1][1] / FPS, 2)); ate == NT and shutil.rmtree(P)

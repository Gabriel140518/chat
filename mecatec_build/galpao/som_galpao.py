"""Som do voo: trilha, vento externo, passagem pelo portão e ronco simulado do Opala. uso: som_galpao.py <ronco_opala.wav> <The_Complex.mp3> <saida.wav>"""
import sys, re, subprocess, numpy as np; from pathlib import Path; from scipy.signal import butter, sosfilt, fftconvolve
sys.path.insert(0, str(Path(__file__).resolve().parent)); import voo
SR = 48000; R = voo.rota(); NV = len(R); T1 = NV / voo.FPS - .9; DUR = (NV + round((5.2 - .9) * voo.FPS)) / voo.FPS; N = int(DUR * SR); T = np.arange(N) / SR; RNG = np.random.default_rng(3); M = np.zeros((N, 2)); TP = float(np.interp(0, R[:300, 1], np.arange(300) / voo.FPS)); LIGA = voo.LIGA
def le(a, ini=0., dur=None, ar=SR): c = ['ffmpeg', '-v', 'error', '-ss', str(ini)] + (['-t', str(dur)] if dur else []) + ['-i', a, '-ac', '2', '-ar', str(ar), '-f', 'f32le', '-']; return np.frombuffer(subprocess.run(c, capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).astype(np.float64)
def poe(x, t0, g=1.):
    i = int(round(t0 * SR)); j = max(0, -i); n = min(len(x) - j, N - i - j)
    if n > 0: M[i + j:i + j + n] += x[j:j + n] * g
curva = lambda x, a, b: .5 - .5 * np.cos(np.pi * np.clip((x - a) / (b - a), 0, 1)); filt = lambda x, f, tipo: sosfilt(butter(2, f, tipo, fs=SR, output='sos'), x, axis=0)
def sala(dur, corte=3500): n = int(dur * SR); t = np.arange(n) / SR; r = RNG.normal(size=(n, 2)) * np.exp(-t * 6.9 / dur)[:, None]; r = filt(r, corte, 'low'); return r / np.sqrt((r ** 2).sum(0))
def impacto():
    t = np.arange(int(2.6 * SR)) / SR; fr = 36 + 90 * np.exp(-t / .055); s = np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-t / .62) * (1 - np.exp(-t / .002)); b = filt(RNG.normal(size=(len(t), 2)), 1800, 'low') * np.exp(-t / .045)[:, None]; return np.stack([s, s], 1) * .62 + b * .55
# trilha: a volta do ritmo (161,56 s da música) cai na passagem pelo portão
mus = le(sys.argv[2], 161.56 - TP, DUR + .2); tm = np.arange(len(mus)) / SR; g = curva(tm, 0, 1.2) * (1 - curva(tm, DUR - 2.4, DUR - .05)) * (1.9 - .9 * curva(tm, TP - 2.4, TP)); g *= 1 - .60 * (curva(tm, LIGA - .9, LIGA - .3) - curva(tm, LIGA + 4.9, LIGA + 5.9)); poe(mus * g[:, None] * .62, 0)
# vento e passagem pelo portão
v = filt(RNG.normal(size=(N, 2)), [120, 700], 'band'); lf = filt(RNG.normal(size=N), .5, 'low'); lf = lf / lf.std(); poe(v * ((.7 + .3 * np.tanh(lf)) * curva(T, 0, 1.5) * (1 - .92 * curva(T, TP - .5, TP + .5)))[:, None], 0, .035)
n = int(2.6 * SR); s = np.arange(n) / SR - 1.7; w = RNG.normal(size=(n, 2)); w = filt(w, [250, 1500], 'band') * np.exp(-(np.where(s < 0, s / .55, s / .26)) ** 2)[:, None] + .5 * filt(w, [1500, 5200], 'band') * np.exp(-(np.where(s < 0, s / .30, s / .16)) ** 2)[:, None]; poe(w, TP - 1.7, .16); poe(impacto(), TP, .34)
# Opala: partida, marcha lenta e duas aceleradas; 15% mais lento que a simulação, giro de seis cilindros grande
r = le(sys.argv[1], 0, 5.75); i = np.arange(0, len(r) - 1, .85); r = np.stack([np.interp(i, np.arange(len(r)), r[:, k]) for k in (0, 1)], 1); tr = np.arange(len(r)) / SR; r *= (1 - curva(tr, 5.95, 6.6))[:, None]; r = np.vstack([r, np.zeros((int(1.8 * SR), 2))]); r = r + .42 * fftconvolve(r, sala(1.7, 3000), axes=0)[:len(r)]; td = np.arange(len(r)) / SR + LIGA - 1.36; d = np.interp(td, np.arange(NV) / voo.FPS, np.linalg.norm(R[:, :3] - [-.1, 29.6, .7], axis=1)); poe(r * np.clip(6.6 / d, .4, 1.05)[:, None], LIGA - 1.36, .60)
poe(impacto(), T1 + .62, .42)
M = np.where(np.abs(M) > .8, np.sign(M) * (.8 + .2 * np.tanh((np.abs(M) - .8) / .2)), M); M *= (curva(T, 0, .03) * (1 - curva(T, DUR - .06, DUR)))[:, None]
def lufs(arq): r = subprocess.run(['ffmpeg', '-nostats', '-i', arq, '-af', 'ebur128=peak=true:framelog=quiet', '-f', 'null', '-'], capture_output=True, text=True).stderr; return [float(re.findall(p, r)[-1]) for p in (r'I:\s+(-?[\d.]+) LUFS', r'LRA:\s+([\d.]+) LU', r'Peak:\s+(-?[\d.]+) dBFS')]
def grava(x, arq, af=None): subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-'] + (['-af', af] if af else []) + ['-c:a', 'pcm_s24le', arq], input=x.astype(np.float32).tobytes(), check=True)
sd = sys.argv[3]; grava(M * .7, sd); ga = .7 * 10 ** ((-13.6 - lufs(sd)[0]) / 20); grava(M, sd, f'volume={ga:.5f},aresample=192000,alimiter=limit=0.82:attack=2:release=60:level=false,aresample={SR}'); print('portão', round(TP, 2), 'cartão', round(T1, 2), 'fim', round(DUR, 2), '| LUFS, LRA, pico:', lufs(sd))
for q in ((0, TP - .5), (TP, 13), (13, LIGA - 1), (LIGA - .75, LIGA), (LIGA + .3, LIGA + 2.2), (LIGA + 2.3, LIGA + 4.8), (T1, DUR - 1)): x = M[int(q[0] * SR):int(q[1] * SR)] * ga; print([round(v, 1) for v in q], 'rms', round(20 * np.log10(np.sqrt((x ** 2).mean())), 1), 'pico', round(20 * np.log10(np.abs(x).max()), 1))

"""Transforma a saida do simulador (motor.cpp) no som da abertura do video.
Fisica: pressao no duto de escape de cada cilindro. Tratamento: comprimento dos coletores, empinamento da onda em carga alta,
ruido de turbulencia, ressonancia dos tubos, resposta do silencioso, admissao, comando de valvulas, arranque, estalos na
desaceleracao, reflexoes do ambiente e afastamento do veiculo.
Uso: python ronco.py entrada.f32 saida.wav pasta_respostas [instante_afastamento]"""
import sys, json, wave, numpy as np
from pathlib import Path
from scipy import signal as sg
from scipy.fft import next_fast_len
FS = 48000; rng = np.random.default_rng(2026)
def conv(x, h): return sg.fftconvolve(x, h)[:len(x)]
def bi(tipo, f, q=.707, g=0, fs=FS):
    """Filtro biquadratico (sino, prateleiras, passa altas e baixas)."""
    w = 2 * np.pi * f / fs; al = np.sin(w) / 2 / q; c = np.cos(w); A = 10 ** (g / 40)
    if tipo == 'pb': b, a = [(1 - c) / 2, 1 - c, (1 - c) / 2], [1 + al, -2 * c, 1 - al]
    elif tipo == 'pa': b, a = [(1 + c) / 2, -(1 + c), (1 + c) / 2], [1 + al, -2 * c, 1 - al]
    elif tipo == 'sino': b, a = [1 + al * A, -2 * c, 1 - al * A], [1 + al / A, -2 * c, 1 - al / A]
    else:
        r = 2 * np.sqrt(A) * al; s = 1 if tipo == 'graves' else -1
        b = [A * ((A + 1) - s * (A - 1) * c + r), s * 2 * A * ((A - 1) - s * (A + 1) * c), A * ((A + 1) - s * (A - 1) * c - r)]; a = [(A + 1) + s * (A - 1) * c + r, -s * 2 * ((A - 1) + s * (A + 1) * c), (A + 1) + s * (A - 1) * c - r]
    return np.array(b) / a[0], np.array(a) / a[0]
def eq(x, *f):
    for k in f: x = sg.lfilter(*bi(*k), x)
    return x
def suave(x, ms, fs=FS): a = np.exp(-1 / (ms * 1e-3 * fs)); return sg.lfilter([1 - a], [1, -a], x)
def rms(x): return np.sqrt(np.mean(x * x) + 1e-20)
def tubo(x, L, r, corte, c=530, fs=FS):
    """Tubo com extremidade aberta: reflexao invertida e amortecida em cada ida e volta."""
    D = int(round(2 * L / c * fs)); p = np.exp(-2 * np.pi * corte / fs); a = np.zeros(D + 2); a[0] = 1; a[1] -= p; a[D] += r * (1 - p); return sg.lfilter([1, -p], a, x)
def resposta(arq):
    w = wave.open(str(arq)); h = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(float) / 32768; h = sg.resample_poly(h, 160, 147); return h / np.sqrt(np.sum(h * h))
def ler(arq): return np.fromfile(arq, np.float32).reshape(-1, 13).astype(float)
def empina(s, passos, k):
    """Propagacao nao linear em passos curtos (equacao de Burgers): a crista anda mais rapido que o vale e a frente vira choque."""
    t = np.arange(len(s))
    for _ in range(passos): s = np.interp(t + k * s, t, s); s = .5 * s + .25 * (np.roll(s, 1) + np.roll(s, -1)) if _ % 3 == 2 else s
    return s
def escape(p, i0, carga, irs, larg):
    """Um banco de cilindros: onda empinada no coletor, soma com atrasos, ruido de turbulencia, tubos e silencioso."""
    n = len(p); t = np.arange(n); s = np.zeros(n); atr = [.17, .11, .08, .05, .16, .15, .12, .02]; gan = [1, .93, 1.05, .9, .97, 1.04, .92, 1.0]
    for k in range(4): x = empina(p[:, k] / 22e3, 5, 1.25); s += gan[i0 + k] * np.interp(t - (.55 + atr[i0 + k]) / 560 * FS, t, x)
    s = empina(s, 4, 1.2); s = eq(s, ('pa', 22, .7)); amp = suave(np.abs(s), 45); s = s * (.014 + amp) ** -.62 * .55       # aproxima a marcha lenta do pico
    s = empina(s / (rms(s) + 1e-9) * .5, 9, .6 + 15 * (1 - carga) ** 2)      # em giro baixo a frente do pulso tambem chega ingreme a ponteira
    dv = np.diff(s, prepend=0) * 5.5; x = .60 * s + .95 * dv
    env = suave(np.abs(s) ** 1.3, .30); tur = eq(rng.standard_normal(n) * env, ('pa', 380, .6), ('pb', 2600, .5), ('pb', 6500, .7)); m = x * 0 + (.08 + .11 * carga)
    x = x + tur * m * suave(np.abs(x), 25) / (suave(np.abs(tur), 25) + 1e-6)      # chiado sempre proporcional ao tom, nunca por cima dele
    x = tubo(x, 1.62 * larg, .42, 3000); x = tubo(x, .74 * larg, .30, 4800); x = tubo(x, .41, .20, 7000)
    y = .62 * x; seco = rms(x)
    for h, g in irs: c = conv(x, h); y += g * c * seco / rms(c)
    return y
def estalos(rpm, ac, n):
    """Combustao no escape logo apos soltar o acelerador em giro alto."""
    y = np.zeros(n); q = np.where((ac[:-1] > .6) & (ac[1:] <= .6))[0]
    for i in q:
        if rpm[i] < 4200: continue
        t = i + int(.10 * FS); fim = min(n - FS // 4, i + int(1.05 * FS))
        while t < fim:
            f = (t - i) / FS; d = int(.05 * FS); e = np.exp(-np.arange(d) / (.0042 * FS)); b = rng.standard_normal(d) * e; g = np.sin(2 * np.pi * 95 * np.arange(d) / FS) * np.exp(-np.arange(d) / (.012 * FS))
            a = rng.uniform(.25, 1) ** 1.6 * np.exp(-f * 1.3); y[t:t + d] += a * (.9 * b + 1.1 * g)
            t += int(FS * rng.choice([.028, .041, .055, .083, .12], p=[.25, .25, .2, .2, .1]) * rng.uniform(.85, 1.2))
    return y
def ambiente(l, r, t60=1.15, pre=.011):
    """Galpao de concreto: primeiras reflexoes por imagem e cauda difusa, canais independentes."""
    N = int(1.8 * FS); saida = []
    for c in range(2):
        h = np.zeros(N)
        for d, g in ((.0062, .42), (.0098, .36), (.0147, .33), (.0203, .28), (.0269, .24), (.0338, .20), (.0431, .17), (.0552, .14)): h[int((d * (1 + (.13 if c else -.07)) + pre * .3) * FS)] += g * (1 if rng.random() > .3 else -1)
        t = np.arange(N) / FS; z = rng.standard_normal(N) * np.exp(-6.9 * t / t60); z = .55 * z + .45 * sg.lfilter([.12], [1, -.88], z) * 3; z[:int((pre + .018) * FS)] = 0; h += z * .020
        saida.append(eq(h, ('pb', 6200, .6), ('pa', 90, .7)))
    m = [conv(.72 * l + .28 * r, saida[0]), conv(.72 * r + .28 * l, saida[1])]; return m[0], m[1]
def limitador(x, teto=.89, olhar=.0025, sol=.09):
    p = np.abs(x).max(0); k = int(olhar * FS); from_max = sg.oaconvolve  # noqa
    from scipy.ndimage import maximum_filter1d, uniform_filter1d
    g = np.minimum(1, teto / np.maximum(1e-9, maximum_filter1d(p, 2 * k + 1))); o = np.empty_like(g); a = np.exp(-1 / (sol * FS)); v = 1.0
    b = 64; gm = np.minimum.reduceat(g, np.arange(0, len(g), b)); ab = a ** b; q = np.empty_like(gm)
    for i, z in enumerate(gm): v = min(z, 1 - (1 - v) * ab); q[i] = v
    o = np.interp(np.arange(len(g)), np.arange(len(gm)) * b + b / 2, q); o = np.minimum(uniform_filter1d(o, 2 * k + 1), 1); y = x * o; return np.clip(y, -teto, teto)
BANDAS = np.array([31.5, 63, 125, 250, 500, 1000, 2000, 4000, 8000, 14000])
ALVO = np.array([-19, -7.5, -2.5, 0, 0, -4.0, -8.5, -14.5, -23, -33])
def espectro(x):
    f, p = sg.welch(x, FS, nperseg=8192); return np.array([10 * np.log10(p[(f >= c / 2 ** .5) & (f < c * 2 ** .5)].sum() + 1e-20) for c in BANDAS])
def casa(m, trecho, forca=.85, lim=9):
    """Leva o equilibrio de frequencias em carga total para a curva alvo, com um filtro de fase linear."""
    e = espectro(m[:, trecho].mean(0) + 1e-9); e -= e[3:5].mean(); g = np.clip((ALVO - e) * forca, -lim, lim); fr = np.geomspace(20, FS / 2, 400); gd = np.interp(np.log(fr), np.log(BANDAS), g); gd = np.convolve(np.pad(gd, 25, 'edge'), np.hanning(51) / np.hanning(51).sum(), 'valid')
    h = sg.firwin2(2047, np.r_[0, fr / (FS / 2)], 10 ** (np.r_[gd[0], gd] / 20)); return np.stack([sg.fftconvolve(x, h)[1023:1023 + len(x)] for x in m])
def main():
    d = ler(sys.argv[1]); irp = Path(sys.argv[3]); fuga = float(sys.argv[4]) if len(sys.argv) > 4 else None
    n = len(d); t = np.arange(n) / FS; adm = d[:, 8]; pc = d[:, 9]; rpm = suave(d[:, 10], 6); ac = d[:, 11]; carga = suave(np.clip((ac - .15) / .6, 0, 1), 18) * np.clip(rpm / 5200, .25, 1)
    ir = {k: resposta(irp / f) for k, f in dict(aberto='new/minimal_muffling_02.wav', medio='new/mild_exhaust.wav', cheio='smooth/smooth_39.wav').items()}
    irs = [(ir['aberto'], .52), (ir['medio'], .40), (ir['cheio'], .34)]
    A = escape(d[:, 0:4], 0, carga, irs, 1.0); B = escape(d[:, 4:8], 4, carga, irs, 1.055)
    # admissao: depressao do coletor e pulsos, com ressonancia da caixa de ar
    a = np.diff(adm, prepend=adm[0]); a = a / (rms(a[(ac > .8)]) + 1e-9); a = eq(a, ('pa', 60, .7), ('sino', 165, 2.2, 9), ('sino', 330, 2.5, 8), ('sino', 720, 2.0, 5), ('pb', 2600, .7)) * (.04 + .96 * carga)
    # comando de valvulas e injecao: tique discreto na marcha lenta
    fase = np.cumsum(rpm / 60 / FS); ev = np.where(np.diff(np.floor(fase * 8)) > 0)[0]; tq = np.zeros(n); tq[ev] = rng.uniform(.4, 1, len(ev)); tq = eq(tq, ('pa', 2300, .7), ('sino', 3600, 3, 8), ('pb', 7800, .7)); tq = tq / (np.abs(tq).max() + 1e-9)
    # motor de partida: engrenamento da cremalheira, segue a rotacao medida no arranque
    g = d[:, 10]; pega = int(np.argmax(g > 520)); ini = int(np.argmax(g > 8)); gate = np.zeros(n); gate[ini:pega] = 1; gate = suave(gate, 9); fz = 2 * np.pi * np.cumsum(g / 60 * 138 / FS); fm = 2 * np.pi * np.cumsum(g / 60 * 138 / 11 * 5 / FS)
    arr = (np.sin(fz) + .55 * np.sin(2 * fz + .4) + .38 * np.sin(3 * fz + 1) + .22 * np.sin(5 * fz) + .5 * np.sin(fm)) * (.7 + .3 * np.sin(2 * np.pi * np.cumsum(g / 60 * 4 / FS))) + .5 * eq(rng.standard_normal(n), ('pa', 900, .7), ('pb', 4200, .7)); arr = eq(np.tanh(arr * 1.3), ('pa', 260, .7), ('sino', 1150, 1.2, 5), ('pb', 5200, .7)) * gate
    eng = np.zeros(n); k = max(0, ini - int(.012 * FS)); m = int(.09 * FS); eng[k:k + m] = (rng.standard_normal(m) * np.exp(-np.arange(m) / (.006 * FS)) + 1.4 * np.sin(2 * np.pi * 140 * np.arange(m) / FS) * np.exp(-np.arange(m) / (.02 * FS)))  # encaixe do pinhao
    po = estalos(d[:, 10], d[:, 11], n); po = .5 * tubo(po, 1.62, .4, 2600) + .9 * conv(po, ir['aberto'])
    ref = rms(np.r_[A[ac > .9], B[ac > .9]]); A /= ref; B /= ref
    corpo = eq(A + .55 * B, ('pb', 150, .8)) * .60
    L = A + .34 * B + .30 * a + corpo; R = .92 * B + .30 * A + .27 * a + corpo
    mec = .055 * tq * (1 - .8 * carga); L += mec + .20 * arr + .30 * eng; R += .8 * mec + .26 * arr + .26 * eng
    L += .85 * po + 0; R += .85 * np.roll(po, 17)
    L, R = [eq(x, ('pa', 26, .7), ('graves', 95, .8, 4.0), ('sino', 240, 1.1, -1.5), ('sino', 520, 1.0, 1.0), ('sino', 2600, .9, 1.0), ('agudos', 7500, .8, -1.0)) for x in (L, R)]
    al, ar = ambiente(L, R); al *= rms(L) / rms(al); ar *= rms(R) / rms(ar); esp = np.full(n, .20); esp += .16 * (1 - carga)
    if fuga is not None:   # o carro vai embora: menos agudos, mais ambiente, queda de tom
        z = np.clip((t - fuga) / 1.7, 0, 1); z = z * z * (3 - 2 * z); tm = np.arange(n) - np.cumsum(.055 * z); L, R, al, ar = [np.interp(tm, np.arange(n), x) for x in (L, R, al, ar)]
        def longe(x): return x * (1 - z) + eq(x, ('pb', 900, .6)) * z
        L, R = [longe(x) * 10 ** (-20 * z / 20) for x in (L, R)]; al, ar = [longe(x) * 10 ** (-12 * z / 20) for x in (al, ar)]; esp = esp + .25 * z
    m = np.stack([L + esp * al, R + esp * ar]); m = casa(m, (ac > .9) & (t > 6.6) & (t < (fuga or 9e9))); m = m / rms(m[:, (ac > .9)]); m = np.tanh(m * .30) / .30
    env = suave(np.maximum(*np.abs(m)), 60); g = np.where(env > .30, (env / .30) ** (-.22), 1); m = m * suave(g, 12)
    m = m / np.percentile(np.abs(m), 99.7) * .80; m = limitador(m); ini_f = np.clip(t / .02, 0, 1); fim_f = np.clip((t[-1] - t) / .35, 0, 1); m = m * ini_f * fim_f
    w = wave.open(sys.argv[2], 'wb'); w.setnchannels(2); w.setsampwidth(3); w.setframerate(FS); q = (np.clip(m.T, -1, 1) * 8388607).astype(np.int32).reshape(-1); w.writeframes(q.astype('<i4').tobytes() if False else np.frombuffer(q.astype('<i4').tobytes(), np.uint8).reshape(-1, 4)[:, :3].tobytes()); w.close()
    json.dump(dict(fps=60, rpm=[round(float(v), 1) for v in rpm[::FS // 60]], acel=[round(float(v), 3) for v in ac[::FS // 60]], marcha=[int(v) for v in d[::FS // 60, 12]]), open(Path(sys.argv[2]).with_suffix('.json'), 'w'))
if __name__ == '__main__': main()

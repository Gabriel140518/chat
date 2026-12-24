"""Seis cilindros em linha (Opala 4.1) a partir da simulação do motor: reposiciona os pulsos de escape no ângulo do virabrequim.
Ordem de ignição 1-5-3-6-2-4, um pulso a cada 120 graus. Entrada: saída bruta de motor.cpp (V8). uso: seis.py <entrada.f32> <saida.f32>"""
import sys, numpy as np
FS = 48000; d = np.fromfile(sys.argv[1], np.float32).reshape(-1, 13).astype(float); ang = np.cumsum(d[:, 10]) * 6 / FS; ang += np.arange(len(ang)) * 1e-9
V8 = np.array([0, 7, 5, 2, 3, 6, 4, 1]) * 90.; I6 = {0: 0., 4: 120., 2: 240., 5: 360., 1: 480., 3: 600.}; s = d.copy(); s[:, :8] = 0
for cil, fi in I6.items():
    k = int(np.argmin(np.abs(V8 - fi))); s[:, cil if cil < 3 else cil + 1] = np.interp(ang - (fi - V8[k]), ang, d[:, k])      # frente (1 a 3) num coletor, trás (4 a 6) no outro
s.astype(np.float32).tofile(sys.argv[2]); f = lambda x: x.sum(1) - x.sum(1).mean(); q = slice(int(2.0 * FS), int(3.0 * FS)); w = np.hanning(FS); F = np.abs(np.fft.rfft(f(s[q][:, :8]) * w)); G = np.abs(np.fft.rfft(f(d[q][:, :8]) * w)); r = d[q, 10].mean(); print('lenta', round(r), 'rpm; pico seis', np.argmax(F[10:200]) + 10, 'Hz (esperado', round(r / 20, 1), '); pico V8', np.argmax(G[10:200]) + 10, 'Hz (', round(r / 15, 1), ')')

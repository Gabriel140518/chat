"""Suaviza só as normais das carrocerias, para o reflexo correr contínuo no capô e no para-brisa (a malha e a luz assada não mudam).
uso: python reflexo.py <cena.blend> [outra.blend ...]      altera cada arquivo no lugar"""
import bpy, sys, numpy as np
PRE = ('opala_', 'gol_', 'uno_', 'seda_', 'picape_', 'kombi_')
def suaviza(o, voltas=40, passo=.6, abre=9.):
    me = o.data; nf, nl, nv = len(me.polygons), len(me.loops), len(me.vertices); mi = np.zeros(nf, np.int32); me.polygons.foreach_get('material_index', mi); ls, lt = np.zeros(nf, np.int32), np.zeros(nf, np.int32); me.polygons.foreach_get('loop_start', ls); me.polygons.foreach_get('loop_total', lt); lv = np.zeros(nl, np.int32); me.loops.foreach_get('vertex_index', lv); V = np.zeros(nv * 3, np.float32); me.vertices.foreach_get('co', V); V = V.reshape(-1, 3).astype(np.float64)
    sel = np.array([bool(m) and m.name.startswith(PRE) for m in me.materials])[mi]; fc = np.repeat(np.arange(nf), lt); assert (np.diff(ls) >= 0).all(); L = np.nonzero(sel[fc])[0]                       # cantos das faces de carroceria
    _, w = np.unique(np.round(V[lv[L]] * 1e4).astype(np.int64), axis=0, return_inverse=True); w = w.ravel(); n = w.max() + 1; pos = np.zeros((n, 3)); pos[w] = V[lv[L]]                          # solda vértices coincidentes
    prox = L + 1; fim = ls[fc[L]] + lt[fc[L]]; prox = np.where(prox == fim, ls[fc[L]], prox); idx = np.full(nl, -1); idx[L] = w; b = idx[prox]; ant = np.where(L == ls[fc[L]], fim - 1, L - 1); c = idx[ant]
    e1, e2 = pos[b] - pos[w], pos[c] - pos[w]; g = np.cross(e1, e2); N = np.zeros((n, 3)); [np.add.at(N[:, k], w, g[:, k]) for k in range(3)]; N /= np.maximum(np.linalg.norm(N, axis=1), 1e-12)[:, None]
    A = np.unique(np.sort(np.stack([w, b], 1)[w != b], 1), axis=0); i, j = np.r_[A[:, 0], A[:, 1]], np.r_[A[:, 1], A[:, 0]]; N0 = N.copy(); s2 = np.radians(abre) ** 2
    for _ in range(voltas):
        p = np.exp(-np.arccos(np.clip((N[i] * N[j]).sum(1), -1, 1)) ** 2 / s2); d = np.bincount(i, p, n); M = np.stack([np.bincount(i, p * N[j, k], n) for k in range(3)], 1); q = np.minimum(d, 1.)[:, None]; N = N * (1 - passo * q) + passo * q * M / np.maximum(d, 1e-9)[:, None]; N /= np.linalg.norm(N, axis=1)[:, None]
    dif = np.degrees(np.arccos(np.clip((N * N0).sum(1), -1, 1))); C = np.zeros((nl, 3), np.float32); C[L] = N[w]; me.normals_split_custom_set(C.tolist()); me.update(); r = np.zeros(nl * 3, np.float32); me.corner_normals.foreach_get('vector', r); r = r.reshape(-1, 3)[L]; err = np.degrees(np.arccos(np.clip((r * N[w]).sum(1), -1, 1)))
    print(f'{o.name}: {n} vértices de carroceria, mudança média {dif.mean():.2f} e p99 {np.percentile(dif, 99):.1f} graus; erro ao gravar p99 {np.percentile(err, 99):.3f} graus', flush=True)
if __name__ == '__main__':
    for f in sys.argv[1:]: bpy.ops.wm.open_mainfile(filepath=f); [suaviza(o) for o in bpy.data.objects if o.type == 'MESH' and any(m and m.name.startswith(PRE) for m in o.data.materials)]; bpy.ops.wm.save_as_mainfile(filepath=f)

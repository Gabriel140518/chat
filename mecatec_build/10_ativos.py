"""Ativos da apresentação: logotipos como formas nativas (JSON de curvas) e imagens recortadas na proporção de cada quadro."""
import json, sys
from pathlib import Path
import numpy as np
from PIL import Image
import mtc
P = mtc.RAIZ; D = Path(sys.argv[1] if len(sys.argv) > 1 else '/tmp/mecatec_deck'); D.mkdir(parents=True, exist_ok=True)
PV = Path(sys.argv[2]) if len(sys.argv) > 2 else None   # pasta de previas, usada so enquanto o render final nao existe
# ---- logotipos: um caminho por cor, em unidades da malha
L = {}
for c in ('principal', 'principal_institucional', 'horizontal', 'horizontal_institucional', 'compacto', 'simbolo', 'simbolo_reduzido', 'tipografico'):
    pc = mtc.composicao(c); x0, y0, x1, y1 = mtc.limites(pc); g = {'base': [], 'ouro': []}
    for n, f in pc: g['ouro' if n in mtc._OURO else 'base'] += f.mover(-x0, -y0).cont
    L[c] = dict(w=x1 - x0, h=y1 - y0, **g)
L['_letras'] = [list(f.caixa()) for f in mtc.lettering()[0]]
(D / 'logos.json').write_text(json.dumps(L))
# ---- imagens
FT, UN, BR, FA, PA, DG = '02_IDENTIDADE_VISUAL/DIRECAO_FOTOGRAFICA/', '03_UNIFORMES/', '04_BRINDES/', '05_FACHADA/', '06_PAPELARIA/', '07_IDENTIDADE_DIGITAL/'
def esq(a, b, m=.0): return lambda X, Y: np.clip((X - a) / (b - a), 0, 1) * (1 - m) + m     # escurece a esquerda
def topo(a, b, m=.1): return lambda X, Y: np.clip((Y - a) / (b - a), 0, 1) * (1 - m) + m
def topo_base(t0, t1, b0, b1, m=.12): return lambda X, Y: np.minimum(np.clip((Y - t0) / (t1 - t0), 0, 1), np.clip((b1 - Y) / (b1 - b0), 0, 1)) * (1 - m) + m
def capa(X, Y): return np.clip(1.0 - np.clip((Y - .42) / .42, 0, 1) * .93, 0, 1) * np.clip(.38 + (Y / .16), 0, 1)
I = {  # nome: (arquivo, largura, altura em polegadas, foco x, foco y, zoom, mascara)
    'capa': ('02_IDENTIDADE_VISUAL/ELEMENTOS_GRAFICOS/simbolo_metal_escovado.jpg', 13.333, 7.5, .5, .35, 1, capa), 'oficina': (FT + 'foto_oficina_organizada.jpg', 7.733, 7.5, .80, .5, 1, esq(-.02, .34)),
    'polo': (UN + 'mockup_polo_executiva.jpg', 5.98, 3.80, .5, .47, 1, None), 'jaqueta': (UN + 'mockup_jaqueta_trabalho.jpg', 5.98, 3.80, .5, .47, 1, None),
    'camiseta': (UN + 'mockup_camiseta_tecnica.jpg', 3.93, 2.2, .5, .42, 1.06, None), 'camisa': (UN + 'mockup_camisa_manga_longa.jpg', 3.93, 2.2, .5, .48, 1, None), 'calca': (UN + 'mockup_calca_profissional.jpg', 3.93, 2.2, .5, .5, 1, None),
    'avental': (UN + 'mockup_avental_tecnico.jpg', 3.93, 2.2, .5, .5, 1, None), 'bone': (UN + 'mockup_bone.jpg', 3.93, 2.2, .5, .5, 1, None), 'bordado': (UN + 'mockup_detalhe_bordado.jpg', 3.93, 2.2, .5, .5, 1, None),
    'chav_metal': (BR + 'mockup_chaveiro_metalico.jpg', 7.75, 5.1, .5, .5, 1, None), 'chav_pvc': (BR + 'mockup_chaveiro_emborrachado.jpg', 4.83, 3.0, .5, .5, 1, None), 'canecas': (BR + 'mockup_canecas_ceramica.jpg', 8.433, 5.2, .5, .45, 1, None),
    'termicos': (BR + 'mockup_termicos.jpg', 2.9, 1.98, .5, .5, 1, None), 'caderno': (BR + 'mockup_caderno_caneta.jpg', 2.9, 1.98, .5, .5, 1, None), 'sacolas': (BR + 'mockup_sacolas.jpg', 2.9, 1.98, .5, .5, 1, None), 'kit': (BR + 'mockup_kit_entrega.jpg', 2.9, 1.98, .5, .62, 1, None),
    'papelaria': (PA + 'mockup_papelaria_conjunto.jpg', 8.3, 5.14, .5, .5, 1, None), 'cartao': (PA + 'mockup_cartao_visita.jpg', 8.433, 5.2, .5, .55, 1, None), 'app': (DG + 'mockup_aplicativo_iphone.jpg', 8.3, 5.19, .5, .5, 1, None),
    'fachada': (FA + 'mockup_fachada_media.jpg', 13.333, 7.5, .5, .5, 1, topo_base(.02, .24, .715, .79, .03)), 'pequena': (FA + 'mockup_fachada_pequena.jpg', 5.4, 3.41, .5, .5, 1, None), 'placa': (FA + 'mockup_placa_institucional.jpg', 4.3, 3.41, .5, .5, 1, None), 'totem': (FA + 'mockup_totem.jpg', 2.09, 3.41, .5, .5, 1, None),
    'recepcao': (FA + 'mockup_recepcao.jpg', 7.6, 4.8, .5, .5, 1, None), 'espera': (FA + 'mockup_area_de_espera.jpg', 5.563, 2.32, .5, .52, 1, None), 'sinalizacao': (FA + 'mockup_sinalizacao_entrada.jpg', 5.563, 2.32, .35, .30, 1.12, None),
    'whatsapp': (DG + 'WHATSAPP_BUSINESS/capa_whatsapp_1920x1080.png', 4.533, 2.55, .5, .5, 1, None), 'perfil': (DG + 'INSTAGRAM/perfil_instagram_1080x1080.png', 1.2, 1.2, .5, .5, 1, None),
}
for i, n in enumerate(('01_marca', '02_turbo_diesel', '03_sinais_do_freio', '04_diagnostico', '05_orcamento_claro', '06_injecao_diesel'), 1): I[f'post{i}'] = (DG + f'INSTAGRAM/PUBLICACOES/post_{n}.png', 1.92, 2.4, .5, .5, 1, None)
for i, n in enumerate(('01_bom_dia_oficina', '02_etapa_do_servico', '03_orcamento_pronto', '04_enquete_revisao'), 1): I[f'story{i}'] = (DG + f'INSTAGRAM/STORIES/story_{n}.png', 1.434, 2.55, .5, .5, 1, None)
falta = []
for n, (a, w, h, fx, fy, z, m) in I.items():
    q = P / a
    if not q.exists() and PV and (PV / q.name).exists(): q = PV / q.name; falta.append(q.name)
    im = Image.open(q).convert('RGB'); W, H = im.size; r = w / h; cw, ch = (W, W / r) if W / H < r else (H * r, H); cw, ch = cw / z, ch / z; x, y = (W - cw) * fx, (H - ch) * fy
    pw = min(1920, max(360, round(w * 175))); im = im.resize((pw, round(pw / r)), Image.LANCZOS, box=(x, y, x + cw, y + ch))
    if m:
        A = np.asarray(im, float); Y, X = np.mgrid[0:A.shape[0], 0:A.shape[1]].astype(float); k = m(X / A.shape[1], Y / A.shape[0]); k = (k * k * (3 - 2 * k))[..., None]; A = A * k + np.array([8, 9, 11.]) * (1 - k); im = Image.fromarray(np.clip(A + np.random.default_rng(1).normal(0, .7, A.shape), 0, 255).astype('uint8'))
    im.save(D / f'{n}.jpg', quality=90, subsampling=0)
print(len(I), 'imagens;', 'provisorias:', falta)

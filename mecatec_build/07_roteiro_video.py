"""Roteiro para filmar a oficina real: storyboard do voo e preparo do galpão (PDF).
uso: python 07_roteiro_video.py quadros <pasta de quadros exr>   grava os sete quadros limpos (sem legenda)
     python 07_roteiro_video.py                                  monta o PDF"""
import sys, os
from doc import *
R = mtc.RAIZ / '07_IDENTIDADE_DIGITAL' / 'VIDEO'; Q = R / 'QUADROS_GALPAO'
T = [
 ('chegada', 40, 'Chegada pelo alto', '12 s', 'Da rua, na diagonal, entre 10 e 15 m de altura. Desça devagar na direção do portão.', 'Do outro lado da rua, com o celular em um bastão, andando em linha reta.'),
 ('fachada', 146, 'Fachada e portão', '10 s', 'Avance de frente. O letreiro fica inteiro no quadro até a câmera passar por baixo dele.', 'Mesma linha, a pé, com passos curtos e joelhos levemente dobrados.'),
 ('entrada', 230, 'Entrada no galpão', '10 s', 'Passe pelo centro do portão sem parar. É a tomada que mostra o tamanho do espaço.', 'Celular na altura dos olhos, sem virar para os lados.'),
 ('servico', 300, 'Carros em serviço', '12 s', 'A 2 ou 3 m do piso, um pouco de lado, acompanhando a fila de capôs abertos.', 'Celular na altura do ombro, no mesmo trajeto.'),
 ('de_cima', 412, 'Vista de cima', '10 s', 'Suba no centro do galpão e aponte a câmera para o piso.', 'Bastão longo, com a gravação iniciada antes de subir. Não suba em telha nem em tesoura do telhado.'),
 ('destaque', 612, 'Carro em destaque', '15 s', 'Meia volta em torno do carro, a 1 m do piso, com os faróis acesos.', 'Mesmo arco, a pé, mantendo a distância do carro.'),
]
P = [
 ('Galpão', ['Varra o piso e recolha estopa, papelão e embalagem.', 'Alinhe os carros nas vagas e deixe dois ou três capôs abertos.', 'Acenda todas as lâmpadas e troque as queimadas.', 'Tire do quadro cartaz e calendário de outras marcas.']),
 ('Celular', ['Grave na horizontal, em 4K a 30 quadros por segundo.', 'Use a lente principal, limpa e sem zoom.', 'Toque na tela e segure para travar foco e luz.', 'Comece e termine parado por dois segundos. Repita cada tomada três vezes.']),
 ('Horário', ['Início da manhã ou fim da tarde. Perto do meio-dia a rua estoura e o interior escurece.']),
 ('Pessoas e placas', ['Quem aparecer reconhecível autoriza o uso da imagem por escrito, inclusive funcionário.', 'Para o carro do cliente, use a marcação de divulgação do termo de autorização, em 06_PAPELARIA.', 'Cubra ou desfoque a placa. Documento e tela com dados ficam fora do quadro.']),
 ('Drone', ['As regras mudaram em 2026: RBAC 100, da ANAC, e nova edição da ICA 100-40, do DECEA. Antes do voo externo, confirme nos sites oficiais cadastro, área liberada e distância de pessoas, ou contrate operador habilitado.', 'Dentro do galpão, use protetor de hélice, sem ninguém embaixo e longe de fio, ventilador e telhado.']),
 ('Envio', ['Mande o arquivo original por Google Drive ou, no WhatsApp, como documento. O envio comum comprime o vídeo.']),
]
CS = """.pg{padding:0 52px}.cab{height:86px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #D5D8DC}.cab .l{width:150px}.cab p{font:400 10.5px Sora;color:#5B616A}.rod{position:absolute;left:52px;right:52px;bottom:26px;display:flex;justify-content:space-between;font-size:10px;color:#5B616A}
h2.t{font:600 27px/1.15 Sora;letter-spacing:-.022em;margin:24px 0 4px}.sb{color:#3D4249;font-size:12.5px;max-width:660px}.tm{display:grid;grid-template-columns:218px 1fr;gap:22px;padding:9px 0;border-bottom:1px solid #D5D8DC;align-items:center}.tm:last-of-type{border:0}.tm img{display:block;width:218px;height:123px;object-fit:cover}
.tm h3{font:600 16px Sora;letter-spacing:-.01em;display:flex;align-items:baseline;gap:10px}.tm h3 i{font:500 12px 'JetBrains Mono';color:#7A5F36;font-style:normal}.tm h3 span{margin-left:auto;font:500 11px 'JetBrains Mono';color:#5B616A}.tm p{font-size:12px;line-height:1.48;margin-top:6px;color:#24282D}.tm p b{font-weight:600}
.bl{columns:2;column-gap:36px;margin-top:20px}.bl div{break-inside:avoid;padding:15px 0 18px;border-top:2px solid #17191D}.bl h3{font:600 18px Sora;letter-spacing:-.012em;margin-bottom:10px}.bl li{list-style:none;font-size:14px;line-height:1.5;margin-bottom:9px;padding-left:20px;position:relative;color:#24282D}.bl li:before{content:'';position:absolute;left:0;top:9px;width:11px;height:3px;background:#C6A66A;clip-path:polygon(0 0,100% 55%,96% 100%,4% 45%)}
.fx{position:absolute;left:52px;right:52px;bottom:66px;background:#17191D;color:#F7F7F5;padding:24px 28px;display:grid;grid-template-columns:200px 1fr;gap:26px;align-items:center}.fx h3{font:600 18px/1.25 Sora;letter-spacing:-.015em}.fx p{font-size:12.4px;line-height:1.55;color:#C7CBD0}"""
def img(k): return f'file://{Q / f"galpao_{k}.jpg"}'
def pag(c, n): return f'<section class="pg"><div class="cab"><div class="l">{L("horizontal", "mono_preto")}</div><p>Roteiro para filmar a oficina real</p></div>{c}<div class="rod"><span>As imagens deste roteiro são simulação 3D. Servem de referência de enquadramento.</span><span class="m">{n} de 3</span></div></section>'
def capa(): return f'<section class="pg k" style="padding:0"><img class="a" src="{img("vista_da_rua")}" style="left:0;top:0;width:794px;height:640px;object-fit:cover;object-position:50% 40%"><div class="a" style="left:0;top:0;width:794px;height:190px;background:linear-gradient(#08090BCC,#08090B00)"></div><div class="a" style="left:0;top:330px;width:794px;height:311px;background:linear-gradient(#08090B00,#08090B)"></div><svg class="a" style="inset:0" width="794" height="1123" viewBox="0 0 794 1123"><path d="M794 640L620 1123" stroke="#C6A66A" stroke-width="1"/></svg><div class="a" style="left:52px;top:46px;width:200px">{L("horizontal", "metalico")}</div><div class="a" style="left:52px;top:668px"><h1 style="font:300 60px/1.05 Sora;letter-spacing:-.035em">Filme a<br><b>oficina real</b></h1><p style="font-size:15px;color:#C7CBD0;max-width:440px;margin-top:22px;line-height:1.55">Seis tomadas, com drone ou celular, para trocar a simulação por imagem verdadeira. Cabe em uma manhã de gravação.</p></div><p class="a" style="left:52px;bottom:48px;font-size:11px;color:#9BA1A9">Imagem em simulação 3D. O galpão, as medidas e a vizinhança são arbitrados.</p></section>'
def tomadas(): return '<h2 class="t">Seis tomadas</h2><p class="sb">A ordem é a mesma do vídeo. Mova a câmera devagar: metade da velocidade que parece natural.</p><div style="margin-top:10px">' + ''.join(f'<div class="tm"><img src="{img(k)}"><div><h3><i>{n + 1}</i>{t}<span>{s}</span></h3><p><b>Com drone.</b> {d}</p><p><b>Sem drone.</b> {c}</p></div></div>' for n, (k, _, t, s, d, c) in enumerate(T)) + '</div>'
def preparo(): return '<h2 class="t">Antes de gravar</h2><p class="sb">Meia hora de preparo vale mais do que qualquer filtro depois.</p><div class="bl">' + ''.join(f'<div><h3>{t}</h3><ul>' + ''.join(f'<li>{x}</li>' for x in l) + '</ul></div>' for t, l in P) + '</div><div class="fx"><h3>Depois das seis tomadas</h3><p>O filme é remontado com imagem real, na mesma trilha, com as mesmas legendas e a mesma assinatura. O aviso de simulação 3D sai da tela final.</p></div>'
if __name__ == '__main__':
    if sys.argv[1:2] == ['quadros']:
        pasta = sys.argv[2]; sys.argv = ['x', 'h', pasta]; sys.path[:0] = [str(A / 'galpao'), str(A / 'video')]; import filme_galpao as G; from PIL import Image
        G.legenda = lambda F, *a, **k: F; Q.mkdir(parents=True, exist_ok=True)
        for k, n, *_ in T + [('vista_da_rua', 72)]:      # o último é a capa
            if os.path.exists(f'{pasta}/{n:04d}.exr'): Image.fromarray(G.quadro(n, pasta)).save(Q / f'galpao_{k}.jpg', quality=90, subsampling=0); print(k, n)
            else: print('falta', k, n)
    else: pdf('roteiro_video', [capa(), pag(tomadas(), 2), pag(preparo(), 3)], 794, 1123, R / 'roteiro_para_filmar_a_oficina_real.pdf', CS, 'MECATEC: roteiro para filmar a oficina real')

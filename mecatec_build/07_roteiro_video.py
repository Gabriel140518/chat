"""Roteiro para filmar a oficina real: storyboard do voo e preparo do galpão (PDF).
uso: python 07_roteiro_video.py quadros <pasta de quadros exr>   grava os quadros limpos (sem legenda)
     python 07_roteiro_video.py                                  monta o PDF
<pasta de quadros exr> é a pasta de trabalho da montagem (a que contém galpao/h e galpao/det/q)"""
import sys, os
from doc import *
R = mtc.RAIZ / '07_IDENTIDADE_DIGITAL' / 'VIDEO'; Q = R / 'QUADROS_GALPAO'
T = [
 ('chegada', 40, 'Chegada pelo alto', '12 s', 'Da rua, na diagonal, entre 10 e 15 m de altura. Desça devagar na direção do portão.', 'Do outro lado da rua, com o celular em um bastão, andando em linha reta.'),
 ('fachada', 146, 'Fachada e portão', '10 s', 'Avance de frente. O letreiro fica inteiro no quadro até a câmera passar por baixo dele.', 'Mesma linha, a pé, com passos curtos e joelhos levemente dobrados.'),
 ('entrada', 230, 'Entrada no galpão', '10 s', 'Passe pelo centro do portão sem parar. É a tomada que mostra o tamanho do espaço.', 'Celular na altura dos olhos, sem virar para os lados.'),
 ('servico', 300, 'Carros em serviço', '12 s', 'A 2 ou 3 m do piso, um pouco de lado, acompanhando a fila de capôs abertos.', 'Celular na altura do ombro, no mesmo trajeto.'),
 ('de_cima', 412, 'Vista de cima', '10 s', 'Suba no centro do galpão e aponte a câmera para o piso.', 'Bastão longo, com a gravação iniciada antes de subir. Não suba em telha nem em tesoura do telhado.'),
 ('maos', None, 'Mãos, sem rosto', '20 s', 'Mão com graxa limpando uma peça com pano branco, sobre bancada escura. Bem perto, do punho para baixo.', 'Duas mãos firmando um acordo, com o galpão desfocado atrás. Segure o aperto por dois segundos.'),
]
DR = ('Com drone.', 'Sem drone.'); ROT = {'maos': ('Graxa e pano.', 'O acordo.')}      # as outras tomadas são de drone
C = [      # closes: arquivo, plano, quadro, título, como filmar
 ('close_farol', 'farol', 24, 'Farol acendendo', 'A 1 m, um pouco de lado. Comece com tudo apagado e acenda no meio da gravação.'),
 ('close_grade', 'grade', 8, 'Grade e emblema', 'Passe uma barra de LED de um lado para o outro, fora do quadro. O brilho corre pelo cromado.'),
 ('close_roda', 'roda', 8, 'Roda', 'Celular na altura do cubo, com o aro limpo. Aproxime devagar.'),
 ('close_capo', 'capo', 24, 'Linha de luz no capô', 'De lado, na altura do capô, com a barra de LED do outro lado do carro. O reflexo vira uma linha.'),
 ('close_turbina', 'turbo', 20, 'Turbina', 'Peça limpa sobre a bancada, fundo escuro. Gire o rotor com a mão, nunca com o motor ligado.'),
 ('close_injecao', 'injecao', 16, 'Injeção', 'Bem perto, deslizando de lado. Peça limpa e fora do carro.'),
 ('close_freio', 'freio', 12, 'Disco e pinça', 'Carro no cavalete, roda fora. Gire o disco com a mão.'),
 ('close_ferramentas', 'soquetes', 8, 'Ferramentas', 'Alinhe por tamanho e filme quase na altura da bancada.'),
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
.cl{display:grid;grid-template-columns:1fr 1fr;gap:15px 26px;margin-top:16px}.cl img{display:block;width:100%;height:134px;object-fit:cover}.cl h3{font:600 15px Sora;letter-spacing:-.01em;margin-top:9px}.cl p{font-size:12px;line-height:1.45;margin-top:3px;color:#24282D}
.fx{position:absolute;left:52px;right:52px;bottom:66px;background:#17191D;color:#F7F7F5;padding:24px 28px;display:grid;grid-template-columns:200px 1fr;gap:26px;align-items:center}.fx h3{font:600 18px/1.25 Sora;letter-spacing:-.015em}.fx p{font-size:12.4px;line-height:1.55;color:#C7CBD0}"""
def img(k): return f'file://{Q / f"galpao_{k}.jpg"}'
def pag(c, n): return f'<section class="pg"><div class="cab"><div class="l">{L("horizontal", "mono_preto")}</div><p>Roteiro para filmar a oficina real</p></div>{c}<div class="rod"><span>As imagens deste roteiro são simulação 3D e cena de banco de vídeo. Servem de referência de enquadramento.</span><span class="m">{n} de 4</span></div></section>'
def capa(): return f'<section class="pg k" style="padding:0"><img class="a" src="{img("vista_da_rua")}" style="left:0;top:0;width:794px;height:640px;object-fit:cover;object-position:50% 40%"><div class="a" style="left:0;top:0;width:794px;height:190px;background:linear-gradient(#08090BCC,#08090B00)"></div><div class="a" style="left:0;top:330px;width:794px;height:311px;background:linear-gradient(#08090B00,#08090B)"></div><svg class="a" style="inset:0" width="794" height="1123" viewBox="0 0 794 1123"><path d="M794 640L620 1123" stroke="#C6A66A" stroke-width="1"/></svg><div class="a" style="left:52px;top:46px;width:200px">{L("horizontal", "metalico")}</div><div class="a" style="left:52px;top:668px"><h1 style="font:300 60px/1.05 Sora;letter-spacing:-.035em">Filme a<br><b>oficina real</b></h1><p style="font-size:15px;color:#C7CBD0;max-width:440px;margin-top:22px;line-height:1.55">Seis tomadas de drone ou celular e oito closes, para trocar a simulação por imagem verdadeira. Cabe em uma manhã de gravação.</p></div><p class="a" style="left:52px;bottom:48px;font-size:11px;color:#9BA1A9">Imagem em simulação 3D. O galpão, as medidas e a vizinhança são arbitrados.</p></section>'
def tomadas(): return '<h2 class="t">Seis tomadas</h2><p class="sb">A ordem é a mesma do vídeo. Mova a câmera devagar: metade da velocidade que parece natural.</p><div style="margin-top:10px">' + ''.join(f'<div class="tm"><img src="{img(k)}"><div><h3><i>{n + 1}</i>{t}<span>{s}</span></h3><p><b>{ROT.get(k, DR)[0]}</b> {d}</p><p><b>{ROT.get(k, DR)[1]}</b> {c}</p></div></div>' for n, (k, _, t, s, d, c) in enumerate(T)) + '</div>'
def closes(): return '<h2 class="t">Oito closes</h2><p class="sb">Luz do teto apagada, portão fechado e só uma barra de LED: o fundo some e o metal aparece.</p><div class="cl">' + ''.join(f'<div><img src="{img(k)}" style="object-position:50% {14 if k == "close_grade" else 50}%"><h3>{t}</h3><p>{d}</p></div>' for k, _, _, t, d in C) + '</div>'
def preparo(): return '<h2 class="t">Antes de gravar</h2><p class="sb">Meia hora de preparo vale mais do que qualquer filtro depois.</p><div class="bl">' + ''.join(f'<div><h3>{t}</h3><ul>' + ''.join(f'<li>{x}</li>' for x in l) + '</ul></div>' for t, l in P) + '</div><div class="fx"><h3>Depois de gravar</h3><p>O filme é remontado com imagem real, na mesma trilha, com as mesmas legendas e a mesma assinatura. O aviso de imagens ilustrativas sai da tela final.</p></div>'
if __name__ == '__main__':
    if sys.argv[1:2] == ['quadros']:
        S = sys.argv[2]; sys.path[:0] = [str(A / 'galpao'), str(A / 'video')]; sys.argv = ['x', 'h', S, 'nada']; import filme_premium as G; from PIL import Image; Q.mkdir(parents=True, exist_ok=True)
        salva = lambda F, k: (Image.fromarray((F.clip(0, 1) * 255 + .5).astype('uint8')).save(Q / f'galpao_{k}.jpg', quality=90, subsampling=0), print(k))
        for k, n, *_ in T[:-1] + [('destaque', 612), ('vista_da_rua', 72)]: salva(G.voo_em(n, 1., 0), k)      # o último é a capa; o destaque é só quadro avulso
        salva(G.filme_cor(G.maos.aperto(80, .6, perto=True), 0, vin=.38, nit=.25), 'maos')
        for k, plano, n, *_ in C:
            if n in G.prontos(plano): salva(G.close(plano, n / G.FPS, 0, 2.4, 0), k)
            else: print('falta', plano, n)
    else: pdf('roteiro_video', [capa(), pag(tomadas(), 2), pag(closes(), 3), pag(preparo(), 4)], 794, 1123, R / 'roteiro_para_filmar_a_oficina_real.pdf', CS, 'MECATEC: roteiro para filmar a oficina real')

# Estado do trabalho (para a retomada automática)

## Em andamento: vídeo do galpão em vertical (pedido de 24/12, 16:09 UTC)

Pedido: "faz a versão vertical com esse mesmo final" (9:16, para Status e Reels). S = pasta de rascunho da sessão.
* Voo com enquadramento próprio (`voo.py`, trajetória `CHV`, já conferida até o quadro 400): `$S/galpao/voo_v.sh` grava em `$S/galpao/v`, quadros prontos são pulados, termina com `FIM_VOO_V` em `voo_v.log`. Quadros pares no geral; todos entre 150 e 240.
* Closes em pé: `detalhe.py` e `pecas.py` trocam de câmera sozinhos quando a altura é maior que a largura (dicionários `PV`, conferidos por prévia). `$S/galpao/det_v.sh` (log `det_v2.log`) grava em `$S/galpao/det/qv`, primeiro os pares, depois os ímpares; termina com `FIM_DET_V`. Prontos são pulados.
* Montagem: `filme_premium.py v $S ...` já adaptado (mãos em pé em `maos.py`, reflexo do piso na frente do Opala). `$S/galpao/partes_v.sh` monta o que não depende de render: abertura, primeiro voo, mãos e assinatura, em `$S/galpao/premium_v.mkv.partes` (partes de 24 quadros).
* `$S/galpao/fecha_v.sh` (log `fecha_v.log`) espera `FIM_DET_V` e `FIM_VOO_V`, monta o filme (`filme_premium.py v $S filme $S/galpao/premium_v.mkv`) e grava as versões de entrega (`finaliza_premium.sh v $S $S/venv/bin/python`); termina com `FIM_FECHA_V`. Parte montada antes de o quadro definitivo existir deve ser apagada antes. O som é o mesmo da horizontal (`$S/galpao/som_premium.wav`).
* No fim: conferir, enviar com SendUserFile, rodar `$S/galpao/docs_v.py` (créditos e corpo do PR 1), commit, push e desativar o agendamento "Continuar vídeos MECATEC".

## Vídeo "como usar o aplicativo" (pedido de 24/12, 16:10 UTC): refeito sobre o aplicativo publicado, entregue em 24/12, 17:59 UTC

A primeira versão (16:58 UTC) mostrava o protótipo do pacote. O aplicativo que se usa é o do ramo principal (pasta `mecatec/`, no ar em https://gabriel140518.github.io/chat/), feito em outra sessão: não alterar nada dele. O vídeo foi refeito com ele e substitui o anterior em `MECATEC_PREMIUM/08_ORCAMENTOS/VIDEO_COMO_USAR`. Vertical, 121,5 s, 9 passos, narração com voz sintética. Tudo em `mecatec_build/tutorial`:
1. Compilar o aplicativo: extrair `mecatec/` do ramo principal para fora do repositório, `npm ci`, `npm run build`. A pasta `dist` gerada entra na variável `APP`.
2. `falas.py <modelo Kokoro> <pasta> <parte> <de>` gera a narração e `falas.py junta <pasta>` grava as durações (sherpa-onnx 1.13.8; a versão 2 não faz a fonética do português).
3. `APP=<dist> captura.js <pasta das falas> ensaio <eventos.json>` roda o roteiro (`roteiro.js`) sobre o aplicativo real e anota os sons; `folha` e `quadros` servem de prévia; `trecho <a> <b> <arquivo>` grava. São 3.251 quadros exatos: se o roteiro passar disso, o ensaio acusa.
   * O relógio, os temporizadores e as animações seguem o número do quadro. Antes de fotografar, a cena espera o aplicativo gravar no banco, redesenhar e carregar as imagens (`quieto` em `cena.js`).
   * O contorno de foco do teclado fica oculto (com o dedo ele não aparece) e a frase do rodapé troca o travessão por dois-pontos (`fraseSemTravessao`).
4. `abertura.py <pasta do vídeo da marca> abre|fim <a> <b> <arquivo>` grava abertura (252 quadros) e assinatura (142).
5. `som.py` faz a mixagem: a assinatura cai no compasso 49, onde entra o final da música.
6. `finaliza.sh <pasta>` junta tudo e grava 1080x1920 e a versão de WhatsApp.

## Vídeo do galpão v3 (pedido de 24/12, 13:14 UTC): entregue em 24/12, 14:14 UTC

Pedido: a v2 ficou boa, mas o final não deve focar no Opala. No fim, mostrar uma mão suja de graxa limpando uma peça com um pano e depois duas mãos firmando um acordo. Só mãos, nenhum rosto.

Montagem nova (mesma duração, 50,94 s; compassos 0 a 9 iguais à v2; a música esvazia em 10 e 11, cresce em 12 e volta cheia em 13):
* 10: perfil do Opala no escuro e lanterna no quarto tempo. 11: partida e faróis (meio compasso) e capô (meio). 12: turbina (meio) e injeção (meio).
* 13: mãos com graxa segurando a peça, três tempos (Pexels 7568443). Depois, três tempos de pano limpando o comando de válvulas (Pexels 7568441).
* 14,5: aperto de mãos (Mixkit 28309, fundo verde trocado pelo galpão desfocado, quadro 226 do voo). As palmas se encontram no compasso 15 (44,015 s, quadro 28 da pasta aperto); um tempo depois, close das mãos firmes (do quadro 57 em diante). Os quadros 43 a 53 do clipe cortam o topo das mãos: não usar. 16 e 17: assinatura.

Para refazer: 1) `galpao/maos.sh <pasta S>` extrai os quadros dos clipes para `$S/galpao/maos` (clipes em `$S/maos/clip`, fora do repositório porque a licença não permite redistribuir o arquivo bruto). 2) `galpao/maos.py` faz recorte e cor. 3) apagar em `$S/galpao/premium_h.mkv.partes` só as partes alteradas (cada uma tem 24 quadros, numerada pelo primeiro) e montar com `filme_premium.py h $S filme $S/galpao/premium_h.mkv`. 4) `som_premium.py` e `finaliza_premium.sh`. 5) conferir cortes, batidas, volume e folha de quadros antes de enviar.

## Situação anterior

Situação em 24/12, 13:04 UTC: os pedidos de vídeo foram entregues (Natal v2 e galpão com a abertura da marca, closes e drone). O texto abaixo fica como roteiro para refazer ou alterar.

Pendências do projeto: versão vertical da nova montagem do galpão (faltam voo e closes verticais), fotos das páginas 1, 5 e 25 do manual em 300 dpi, e respostas do cliente sobre telefone (12 dígitos), CNPJ e o uso de "Oficina Automotiva Premium" na fachada.

## Montagem do vídeo do galpão (a de voo único foi descartada)

Do compasso 10 em diante vale a montagem v3, descrita no topo. A 24 quadros por segundo e 104 bpm (compasso de 2,308 s, compasso 0 em 9,40 s), cerca de 51 s:
* 0 a 14 s: abertura e formação do logotipo iguais às do vídeo da marca (`video/filme.py`).
* Compasso 2: farol do Opala acende, grade SS, roda. 3 a 5: drone do alto até o portão. 6: soquetes, engrenagens, freio, chaves. 7 e 8: interior. 9: vista de cima. 10: turbina e injeção. 11: perfil do Opala no escuro. 12 e 13: lanterna, frente com faróis acendendo, capô. 14 e 15: drone desce até o Opala. 16 e 17: assinatura.

Passos:
A. Os 686 quadros do voo já estão prontos em `$S/galpao/h`.
B. `$S/galpao/det3.sh` (closes do Opala, `galpao/detalhe.py`; ordem nova, com capô e lanterna refeitos) e `$S/galpao/pec.sh` (peças, `galpao/pecas.py`) gravam EXR em `$S/galpao/det/q/<plano>`. Os prontos são pulados: se pararem, basta rodar de novo. Depois de `ETAPA2` em `det3.log` já dá para montar.
C. `$S/galpao/vigia.py` (log `vigia.log`) monta sozinho cada parte de 1 s em `$S/galpao/premium_h.mkv.partes` assim que os closes dela ficam prontos e termina com `TODAS AS PARTES`. Só perfil e frente aceitam vão de 2 quadros; os outros closes precisam de todos os quadros (lista GIRA). Depois de `FIM_PECAS`, `$S/galpao/extra3.sh` renderiza os quadros ímpares do Opala. No fim: `galpao/filme_premium.py h $S filme $S/galpao/premium_h.mkv` monta o resto e junta tudo. `galpao/filme_premium.py h $S faltam` mostra quantos quadros de cada close estão prontos. Se um close ganhar quadros novos, apague as partes dele antes de montar de novo.
   * Precisam de todos os quadros todos os closes, menos perfil e frente (planos lentos).
   * Nos outros, um quadro sim, um não já basta: o do meio sai por interpolação de movimento.
D. Som: `galpao/som_premium.py $S/motor/ronco_final.wav $S/audio/ronco_opala.wav $S/audio/The_Complex.mp3 $S/galpao/som_premium.wav` (já gravado).
E. `galpao/finaliza_premium.sh h $S $S/venv/bin/python` gera capa, 1080p e WhatsApp em `07_IDENTIDADE_DIGITAL/VIDEO/`.
   * `$S/galpao/fecha.sh` (log `fecha.log`) faz C e E sozinho quando o vigia termina e imprime `FIM_FECHA`. Se tiver parado, rode `vigia.py` e `fecha.sh` de novo.
F. Conferir folha de quadros, volume, duração (50,94 s) e tamanho (WhatsApp menor que 16 MB). Refazer quadros e roteiro (passo 8 abaixo), commit, push, envio com SendUserFile, texto do PR 1 e apagar o agendamento "Continuar vídeos MECATEC".

## Como o voo foi feito

Ordem dos passos (S = pasta de rascunho da sessão):

1. `galpao/texturas.py $S/galpao/tex` e `galpao/texturas_ext.py $S/galpao/tex` geram as texturas.
2. `galpao/assa.py $S/galpao/cena/galpao.blend 1` monta tudo e assa a luz (cerca de 11 min). Grava também `galpao_bruto.blend`, com materiais e luzes originais.
3. `galpao/externo.py $S/galpao/cena/galpao_bruto.blend $S/galpao/cena/galpao_ext.blend` troca a parte externa pela vizinhança detalhada e assa só ela.
   Depois dos passos 2 e 3, `galpao/reflexo.py <galpao.blend> <galpao_ext.blend>` suaviza as normais das carrocerias (13 s); sem isso o reflexo no capô sai quebrado.
4. Quadros em `$S/galpao/h` (EXR com profundidade; os que já existem são pulados, basta repetir o comando para retomar):
   * interior: `galpao/voo.py $S/galpao/cena/galpao.blend $S/galpao/h horizontal 206 686 1`
   * exterior: `galpao/voo.py $S/galpao/cena/galpao_ext.blend $S/galpao/h horizontal 0 206 1`
5. `galpao/som_galpao.py $S/audio/ronco_opala.wav $S/audio/The_Complex.mp3 $S/galpao/som.wav` (ronco: `video/seis.py` seguido de `video/ronco.py`).
6. `galpao/finaliza_galpao.sh h $S/galpao/h $S/galpao/som.wav $S/venv/bin/python $S/galpao` faz acabamento, capa, vídeo final e versão de WhatsApp. O acabamento guarda partes de 1 s em `$S/galpao/galpao_h.mkv.partes` e reaproveita as que já existem; se algum quadro for refeito, apague a parte correspondente. Para uma prévia, `filme_galpao.py h <pasta> filme <saida.mkv> <até o quadro>`.
7. Versão vertical: os mesmos comandos do passo 4 com `vertical` e a pasta `$S/galpao/v`, e o passo 6 com `v`. Em `$S/galpao` há duas filas prontas, `tudo.sh` (horizontal) e `tudo_v.sh` (vertical, começa quando a primeira termina); basta rodar de novo para retomar.
8. `07_roteiro_video.py quadros $S` e `07_roteiro_video.py` refazem os quadros avulsos (voo e closes) e o roteiro de filmagem.
9. Conferir folha de quadros e volume, atualizar `CREDITOS_E_USO.md`, enviar com SendUserFile, commit e push.
10. Apagar o agendamento "Continuar vídeos MECATEC" e avisar o usuário.

Avisos da entrega: imagens em simulação 3D, medidas e vizinhança arbitradas, sem elevador e sem recepção (premissa), carros modelados por código sem emblemas, som do motor simulado, trilha The Complex (Kevin MacLeod, CC BY 4.0).

## Refazer o som do motor
1. Baixe as duas fontes (licença MIT) nos commits indicados em `video/compila_motor.sh`.
2. `video/compila_motor.sh <engine-sim> <simple-2d-constraint-solver> <pasta nova>` compila em segundos. Testado: a saída é idêntica à usada nos vídeos.
3. `<pasta nova>/motor video/roteiro_motor.txt bruto.f32 cruzado 24000`, depois `video/ronco.py` (V8 do vídeo da marca) ou `video/seis.py` e `galpao/som_galpao.py` (seis cilindros do galpão).

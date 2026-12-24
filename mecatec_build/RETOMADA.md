# Estado do trabalho (para a retomada automática)

Pedido em andamento (24/12, 11:02 UTC, depois da prévia do voo único): "queria a abertura igual o outro e os cortes em detalhes de forma premium, aí então muito simples". O voo de drone por dentro e do alto continua, com carros populares a gasolina e diesel, Opala SS e identidade mantida.

## Nova montagem (é esta que vale; a de voo único foi descartada)

A 24 quadros por segundo e 104 bpm (compasso de 2,308 s, compasso 0 em 9,40 s), cerca de 51 s:
* 0 a 14 s: abertura e formação do logotipo iguais às do vídeo da marca (`video/filme.py`).
* Compasso 2: farol do Opala acende, grade SS, roda. 3 a 5: drone do alto até o portão. 6: soquetes, engrenagens, freio, chaves. 7 e 8: interior. 9: vista de cima. 10: turbina e injeção. 11: perfil do Opala no escuro. 12 e 13: lanterna, frente com faróis acendendo, capô. 14 e 15: drone desce até o Opala. 16 e 17: assinatura.

Passos:
A. Os 686 quadros do voo já estão prontos em `$S/galpao/h`.
B. `$S/galpao/det.sh` (closes do Opala, `galpao/detalhe.py`) e `$S/galpao/pec.sh` (peças, `galpao/pecas.py`) gravam EXR em `$S/galpao/det/q/<plano>`. Os prontos são pulados: se pararem, basta rodar de novo.
C. `galpao/filme_premium.py` monta (quadro que faltar é interpolado dos vizinhos) e `galpao/som_premium.py` mixa.
D. Conferir folha de quadros, volume e duração; gerar 1080p e WhatsApp (menor que 16 MB) em `07_IDENTIDADE_DIGITAL/VIDEO/`; atualizar `CREDITOS_E_USO.md`; refazer os quadros do roteiro (passo 8 abaixo); commit, push e envio com SendUserFile; atualizar o texto do PR 1; apagar o agendamento "Continuar vídeos MECATEC".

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
8. `07_roteiro_video.py quadros $S/galpao/h` e `07_roteiro_video.py` refazem os quadros avulsos e o roteiro de filmagem.
9. Conferir folha de quadros e volume, atualizar `CREDITOS_E_USO.md`, enviar com SendUserFile, commit e push.
10. Apagar o agendamento "Continuar vídeos MECATEC" e avisar o usuário.

Avisos da entrega: imagens em simulação 3D, medidas e vizinhança arbitradas, sem elevador e sem recepção (premissa), carros modelados por código sem emblemas, som do motor simulado, trilha The Complex (Kevin MacLeod, CC BY 4.0).

## Refazer o som do motor
1. Baixe as duas fontes (licença MIT) nos commits indicados em `video/compila_motor.sh`.
2. `video/compila_motor.sh <engine-sim> <simple-2d-constraint-solver> <pasta nova>` compila em segundos. Testado: a saída é idêntica à usada nos vídeos.
3. `<pasta nova>/motor video/roteiro_motor.txt bruto.f32 cruzado 24000`, depois `video/ronco.py` (V8 do vídeo da marca) ou `video/seis.py` e `galpao/som_galpao.py` (seis cilindros do galpão).

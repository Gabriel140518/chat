# Estado do trabalho (para a retomada automática)

Pedido em andamento: vídeo realista do galpão, plano de drone por dentro e do alto, carros populares a gasolina e diesel, Opala SS, identidade mantida.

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

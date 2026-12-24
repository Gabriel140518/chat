# Estado do trabalho (para a retomada automática)

Pedido em andamento: vídeo realista do galpão, plano de drone por dentro e do alto, carros populares a gasolina e diesel, Opala SS, identidade mantida.

Ordem dos passos (S = pasta de rascunho da sessão):

1. `galpao/texturas.py $S/galpao/tex` gera as texturas.
2. `galpao/assa.py $S/galpao/cena/galpao.blend 1` monta tudo (cenario, carros, modelos, objetos, montagem) e assa a luz nos vértices (cerca de 8 min).
3. `galpao/voo.py $S/galpao/cena/galpao.blend $S/galpao/h horizontal` renderiza os quadros em EXR; pula os que já existem, portanto basta repetir o comando para retomar.
4. `galpao/som_galpao.py $S/audio/ronco_opala.wav $S/audio/The_Complex.mp3 $S/galpao/som.wav` (ronco: `video/seis.py` seguido de `video/ronco.py`).
5. `LOGO=mecatec_horizontal_institucional_prata.svg galpao/filme_galpao.py h $S/galpao/h filme $S/galpao/h.mkv`, depois juntar o som com ffmpeg e gerar a versão de WhatsApp.
6. Conferir folha de quadros, atualizar `CREDITOS_E_USO.md`, enviar com SendUserFile, commit e push.
7. Apagar o agendamento "Continuar vídeos MECATEC" e avisar o usuário.

Avisos da entrega: imagens em simulação 3D, medidas arbitradas, sem elevador e sem recepção (premissa), carros modelados por código sem emblemas, som do motor simulado, trilha The Complex (Kevin MacLeod, CC BY 4.0).

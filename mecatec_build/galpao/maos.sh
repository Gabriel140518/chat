#!/bin/bash
# maos.sh <pasta de trabalho> : extrai os trechos usados das cenas reais (só mãos) em quadros de 16 bits
# clipes em <pasta>/maos/clip, baixados de: pexels.com/video/7568443, pexels.com/video/7568441 (cottonbro studio) e mixkit.co (28309). A licença não permite redistribuir o arquivo bruto: ficam fora do repositório.
set -e; C=$1/maos/clip; M=$1/galpao/maos; mkdir -p $M/graxa $M/pano $M/aperto; Q="in_range=tv:in_color_matrix=bt709:out_range=pc:flags=lanczos+accurate_rnd+full_chroma_int+full_chroma_inp"
ffmpeg -v error -y -ss 12.0 -i $C/7568443.mp4 -frames:v 76 -vf "scale=2700:1424:$Q,format=rgb48be" -start_number 0 $M/graxa/%04d.png &
ffmpeg -v error -y -ss 34.8 -i $C/7568441.mp4 -frames:v 80 -vf "scale=2732:1440:$Q,format=rgb48be" -start_number 0 $M/pano/%04d.png &
wait; ffmpeg -v error -y -ss 1.5 -i $C/28309.mp4 -frames:v 116 -vf "scale=2880:1620:$Q,format=rgb48be" -start_number 0 $M/aperto/%04d.png

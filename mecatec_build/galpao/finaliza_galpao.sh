#!/bin/bash
# finaliza_galpao.sh <h|v> <pasta de quadros exr> <som.wav> <python> <pasta de rascunho> : acabamento, som e versões de entrega
set -e; F=$1; Q=$2; SOM=$3; PY=$4; T=$5; A=$(cd "$(dirname "$0")" && pwd); D=$A/../../MECATEC_PREMIUM/07_IDENTIDADE_DIGITAL/VIDEO
[ $F = h ] && { N=MECATEC_galpao_horizontal; R=1920x1080; E=1280:720; export LOGO=mecatec_horizontal_institucional_prata.svg; C=612; } || { N=MECATEC_galpao_vertical; R=1080x1920; E=720:1280; export LOGO=mecatec_principal_institucional_prata.svg; C=612; }
$PY $A/filme_galpao.py $F $Q filme $T/galpao_$F.mkv; $PY $A/filme_galpao.py $F $Q capa $D/capa_galpao_${N##*_}.jpg $C
META=(-metadata title="MECATEC: por dentro do galpão" -metadata comment="Imagens em simulação 3D. Trilha: The Complex, Kevin MacLeod (incompetech.com), CC BY 4.0. Som do motor simulado.")
COR=(-color_primaries bt709 -color_trc bt709 -colorspace bt709 -color_range tv)
ffmpeg -v error -y -i $T/galpao_$F.mkv -i $SOM -map 0:v -map 1:a -vf format=yuv420p -c:v libx264 -profile:v high -preset slow -crf 17 -x264-params aq-mode=3:aq-strength=0.9:deblock=-1,-1 "${COR[@]}" -c:a aac -b:a 256k -movflags +faststart "${META[@]}" -shortest $D/${N}_$R.mp4
for p in 1 2; do ffmpeg -v error -y -i $D/${N}_$R.mp4 -vf scale=$E:flags=lanczos -c:v libx264 -preset slow -b:v 3300k -pass $p -passlogfile $T/pg$F $([ $p = 1 ] && echo "-an -f null /dev/null" || echo "-c:a aac -b:a 160k -movflags +faststart $D/${N}_whatsapp.mp4"); done
ls -la $D | awk '{print $5, $9}' | grep galpao; ffmpeg -nostats -i $D/${N}_$R.mp4 -af ebur128=peak=true:framelog=quiet -f null - 2>&1 | grep -E "Duration|I:|Peak:|Video:" | head -5

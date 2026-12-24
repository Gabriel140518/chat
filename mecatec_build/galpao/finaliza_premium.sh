#!/bin/bash
# finaliza_premium.sh <h|v> <pasta de trabalho> <python> : junta imagem e som da montagem premium e grava as versões de entrega
# antes: filme_premium.py <h|v> <pasta> filme <pasta>/galpao/premium_<h|v>.mkv   e   som_premium.py ... <pasta>/galpao/som_premium.wav
set -e; F=$1; T=$2; PY=$3; A=$(cd "$(dirname "$0")" && pwd); D=$A/../../MECATEC_PREMIUM/07_IDENTIDADE_DIGITAL/VIDEO; V=$T/galpao/premium_$F.mkv; SOM=$T/galpao/som_premium.wav
[ $F = h ] && { N=MECATEC_galpao_horizontal; R=1920x1080; E=1280:720; } || { N=MECATEC_galpao_vertical; R=1080x1920; E=720:1280; }
$PY $A/filme_premium.py $F $T capa $D/capa_galpao_${N##*_}.jpg ${CAPA:-45.5}
META=(-metadata title="MECATEC: por dentro do galpão" -metadata comment="Imagens ilustrativas: simulação 3D e cenas de banco de vídeo (Pexels, cottonbro studio; Mixkit). Trilha: The Complex, Kevin MacLeod (incompetech.com), CC BY 4.0. Sons de motor simulados.")
COR=(-color_primaries bt709 -color_trc bt709 -colorspace bt709 -color_range tv)
ffmpeg -v error -y -i $V -i $SOM -map 0:v -map 1:a -vf format=yuv420p -c:v libx264 -profile:v high -preset slow -crf 18 -maxrate 7200k -bufsize 14400k -x264-params aq-mode=3:aq-strength=0.9:deblock=-1,-1 "${COR[@]}" -c:a aac -b:a 256k -movflags +faststart "${META[@]}" -shortest $D/${N}_$R.mp4
for p in 1 2; do ffmpeg -v error -y -i $V -i $SOM -map 0:v -map 1:a -vf "hqdn3d=1.2:1.2:3:3,scale=$E:flags=lanczos,format=yuv420p" -c:v libx264 -preset slow -b:v 2250k -pass $p -passlogfile $T/galpao/pgp$F "${COR[@]}" $([ $p = 1 ] && echo "-an -f null /dev/null" || echo "-c:a aac -b:a 128k -movflags +faststart -shortest $D/${N}_whatsapp.mp4"); done
ls -la $D | awk '{print $5, $9}' | grep galpao; ffmpeg -nostats -i $D/${N}_$R.mp4 -af ebur128=peak=true:framelog=quiet -f null - 2>&1 | grep -E "Duration|I:|Peak:|Video:" | head -5

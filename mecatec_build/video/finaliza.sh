#!/bin/bash
# finaliza.sh <h|v> <pasta de trabalho> <python> : gera o vídeo, junta o som e exporta as versões de entrega
set -e; F=$1; TR=$2; PY=$3; A=$(cd "$(dirname "$0")" && pwd); D=$A/../../MECATEC_PREMIUM/07_IDENTIDADE_DIGITAL/VIDEO; mkdir -p "$D"; [ $F = h ] && N=MECATEC_video_horizontal_1920x1080 || N=MECATEC_video_vertical_1080x1920
$PY $A/filme.py $F $TR filme $TR/$F.mkv
[ $F = h ] && $PY $A/filme.py $F $TR capa $D/capa_horizontal.jpg || $PY $A/filme.py $F $TR capa $D/capa_vertical.jpg
META=(-metadata title="MECATEC: Precisão e excelência automotiva" -metadata comment="Imagens em simulação 3D. Trilha: The Complex, Kevin MacLeod (incompetech.com), CC BY 4.0. Veículo: Car Concept, Eric Chadwick, CC BY 4.0.")
COR=(-color_primaries bt709 -color_trc bt709 -colorspace bt709 -color_range tv)
ffmpeg -v error -y -i $TR/$F.mkv -i $TR/mix.wav -map 0:v -map 1:a -vf format=yuv420p -c:v libx264 -profile:v high -preset slow -crf 17 -x264-params aq-mode=3:aq-strength=0.9:deblock=-1,-1 "${COR[@]}" -c:a aac -b:a 256k -movflags +faststart "${META[@]}" -shortest $D/$N.mp4
[ $F = h ] && E=1280:720 || E=720:1280
# versão leve para WhatsApp (abaixo de 16 MB), em duas passagens
ffmpeg -v error -y -i $D/$N.mp4 -vf scale=$E:flags=lanczos -c:v libx264 -preset slow -b:v 2150k -pass 1 -passlogfile $TR/p$F -an -f null /dev/null
ffmpeg -v error -y -i $D/$N.mp4 -vf scale=$E:flags=lanczos -c:v libx264 -preset slow -b:v 2150k -pass 2 -passlogfile $TR/p$F "${COR[@]}" -c:a aac -b:a 160k -movflags +faststart "${META[@]}" $D/${N%_*}_whatsapp.mp4
ls -la $D | awk '{print $5, $9}' | grep mp4; ffmpeg -nostats -i $D/$N.mp4 -af ebur128=peak=true:framelog=quiet -f null - 2>&1 | grep -E "Duration|I:|Peak:|Video:" | head -5

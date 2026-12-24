#!/bin/bash
# finaliza.sh <pasta de trabalho> : junta abertura, telas gravadas, assinatura e som, e grava as versões de entrega do tutorial
# antes: captura.js trecho (tr/t_*.mkv), abertura.py abre e fim (ab/*.mkv), som.py (som.wav), captura.js ensaio (eventos.json)
set -e; W=$1; A=$(cd "$(dirname "$0")" && pwd); D=$A/../../MECATEC_PREMIUM/08_ORCAMENTOS/VIDEO_COMO_USAR; mkdir -p $D; NT=3251
printf "file '%s'\n" $W/ab/a?.mkv > $W/l1.txt; printf "file '%s'\n" $W/tr/t_*.mkv > $W/l2.txt; printf "file '%s'\n" $W/ab/f?.mkv > $W/l3.txt
python3 - $W <<'P'
import json, sys; W = sys.argv[1]; e = json.load(open(W + '/eventos.json')); ini = [0] + [round(8400 + p['t']) for p in e['passos']] + [8400 + round(3251 / 30 * 1000)]; nomes = ['Abertura'] + [f"{p['n']}. {p['titulo']}" for p in e['passos']] + ['Assinatura']; fim = ini[1:] + [121500]
open(W + '/cap.txt', 'w').write(';FFMETADATA1\ntitle=MECATEC: como usar o aplicativo de orçamentos\ncomment=Telas reais do aplicativo publicado, com cliente, veículo e preços de exemplo. Narração com voz sintética (Kokoro 82M, Apache 2.0). Trilha: The Complex, Kevin MacLeod (incompetech.com), CC BY 4.0.\n' + ''.join(f'[CHAPTER]\nTIMEBASE=1/1000\nSTART={a}\nEND={b}\ntitle={n}\n' for a, b, n in zip(ini, fim, nomes)))
P
ENT=(-f concat -safe 0 -i $W/l1.txt -f concat -safe 0 -i $W/l2.txt -f concat -safe 0 -i $W/l3.txt -i $W/som.wav -i $W/cap.txt); COR=(-color_primaries bt709 -color_trc bt709 -colorspace bt709 -color_range tv)
JUNTA="[1:v]trim=end_frame=$NT,setpts=PTS-STARTPTS,fade=t=out:start_frame=$((NT-11)):nb_frames=11[m];[0:v][m][2:v]concat=n=3:v=1:a=0"
alta() { ffmpeg -v error -y "${ENT[@]}" -filter_complex "$JUNTA,format=yuv420p[v]" -map "[v]" -map 3:a -map_metadata 4 -map_chapters 4 -r 30 -c:v libx264 -profile:v high -preset slow -crf 17 -maxrate 6500k -bufsize 13000k -x264-params aq-mode=3:deblock=-1,-1 "${COR[@]}" -c:a aac -b:a 224k -movflags +faststart -shortest $D/MECATEC_como_usar_o_aplicativo_1080x1920.mp4; }
leve() { for p in 1 2; do ffmpeg -v error -y "${ENT[@]}" -filter_complex "$JUNTA,scale=720:1280:flags=lanczos,format=yuv420p[v]" -map "[v]" $([ $p = 1 ] && echo "-an" || echo "-map 3:a -map_metadata 4 -map_chapters -1") -r 30 -c:v libx264 -preset slow -b:v 880k -maxrate 2600k -bufsize 5200k -pass $p -passlogfile $W/pt "${COR[@]}" $([ $p = 1 ] && echo "-f null /dev/null" || echo "-c:a aac -b:a 96k -movflags +faststart -shortest $D/MECATEC_como_usar_o_aplicativo_whatsapp.mp4"); done; }
alta & x=$!; leve & y=$!; wait $x; wait $y; ls -la $D | awk '{print $5, $9}'; echo FIM_TUTORIAL

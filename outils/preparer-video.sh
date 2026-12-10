#!/bin/sh
# Prépare une vidéo verticale pour la vitrine, au même format que celles de Coach-Mass :
# 720x1280 (9:16), H.264 + AAC, lecture rapide sur le web (faststart), vignette 540x960.
# Usage : sh outils/preparer-video.sh SOURCE.mp4 video/mode-emploi/NOM [SECONDE_DE_LA_VIGNETTE]
set -e
src="$1"; dest="$2"; t="${3:-1}"
[ -n "$src" ] && [ -n "$dest" ] || { echo "Usage : $0 SOURCE.mp4 video/mode-emploi/NOM [seconde]"; exit 1; }
ffmpeg -v error -y -i "$src" \
  -vf "scale=720:1280:force_original_aspect_ratio=decrease,pad=720:1280:(ow-iw)/2:(oh-ih)/2:color=black,fps=30" \
  -c:v libx264 -preset slow -crf 27 -maxrate 900k -bufsize 1800k -profile:v high -pix_fmt yuv420p \
  -c:a aac -b:a 96k -ac 2 -movflags +faststart -map_metadata -1 "$dest.mp4"
ffmpeg -v error -y -ss "$t" -i "$src" -frames:v 1 \
  -vf "scale=540:960:force_original_aspect_ratio=decrease,pad=540:960:(ow-iw)/2:(oh-ih)/2:color=black" \
  -q:v 4 "$dest.jpg"
ls -l "$dest.mp4" "$dest.jpg"

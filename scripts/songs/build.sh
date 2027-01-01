#!/usr/bin/env bash
# Makes the suggested songs (src/lib/songs.ts) from the recordings on their author's site, incompetech.com: no silence before the music,
# 90 s at most, a fade at each end for the loop, the same loudness for all, MP3 at 96 kbps (about 1 MB).
#   scripts/songs/build.sh [id...]     needs curl and ffmpeg; a file already in public/songs is kept
set -euo pipefail
cd "$(dirname "$0")/../.."
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
make() { # id, file name on incompetech.com
  local out="public/songs/$1.mp3"
  [ -e "$out" ] && return
  curl -fsSL -A "babna-songs/1.0" -o "$tmp/$1" "https://incompetech.com/music/royalty-free/mp3-royaltyfree/$2"
  ffmpeg -nostdin -v error -i "$tmp/$1" -af "silenceremove=start_periods=1:start_threshold=-50dB,atrim=0:90,loudnorm=I=-17:TP=-1.5:LRA=11,aresample=44100" "$tmp/$1.wav"
  local long
  long=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$tmp/$1.wav")
  ffmpeg -nostdin -v error -i "$tmp/$1.wav" -af "afade=t=in:d=0.25,afade=t=out:d=3:st=$(awk "BEGIN{print $long-3}")" \
    -map_metadata -1 -ac 2 -b:a 96k "$out"
  echo "$1 ${long}s $(stat -c %s "$out") bytes"
}
while read -r id path; do
  [ $# -eq 0 ] || [[ " $* " == *" $id "* ]] && make "$id" "$path"
done < scripts/songs/sources.txt

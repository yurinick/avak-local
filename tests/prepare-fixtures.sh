#!/usr/bin/env bash
set -euo pipefail
D=${1:-../engine-test}; mkdir -p "$D"
BASE=https://raw.githubusercontent.com/dkaraush/tinyasr/39021c5372df3d311c9968583c60331e03ab097b
for f in web/tinyasr.wasm models/silero_vad.onnx.gz models/en-ru-uk.tzf.gz models/lt-lv.tzf.gz models/tinylid.bin.gz; do
  [ -s "$D/${f##*/}" ] || curl -fL "$BASE/$f" -o "$D/${f##*/}"
done
# Public voice examples from the repositories' documented sample files, not user data.
curl -fL 'https://raw.githubusercontent.com/VSSA-AtvirasKodas-LT/LT_AI_Medical/f8b6987a6b8db8f5b597ddcc49bf932c02fa7f9b/sample.wav' -o "$D/lt-real.wav"
curl -fL 'https://raw.githubusercontent.com/pikabol88/VOSK-recognize-system/c96ff687cf75963b465ca275c6e23f39c75ed78b/mp3/without_theme.mp3' -o "$D/ru-real.mp3"
ffmpeg -v error -i "$D/lt-real.wav" -t 9 -ar 16000 -ac 1 -f f32le -y "$D/lt-real.pcm"
ffmpeg -v error -i "$D/ru-real.mp3" -t 9 -ar 16000 -ac 1 -f f32le -y "$D/ru-real.pcm"
ffmpeg -v error -f lavfi -i "flite=text='Hello this is a test of offline voice recognition. I would like to write a note in English.':voice=slt" -ar 16000 -ac 1 -f f32le -y "$D/en.pcm"

#!/usr/bin/env bash
set -euo pipefail
# The Playwright-bundled FFmpeg supports VP9/WebM, but not H.264/MP4.
FFMPEG_BIN="${FFMPEG_BIN:-/Users/mdv/Library/Caches/ms-playwright/ffmpeg-1013/ffmpeg-mac}"
"$FFMPEG_BIN" -y -i .swarm/report/videos/desktop-walkthrough.webm \
  -c:v libvpx-vp9 -b:v 1000k -crf 40 -deadline realtime -cpu-used 8 \
  .swarm/report/videos/desktop-compressed.webm
mv .swarm/report/videos/desktop-compressed.webm .swarm/report/videos/desktop-walkthrough.webm

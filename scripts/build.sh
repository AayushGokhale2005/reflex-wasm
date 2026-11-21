#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
command -v em++ >/dev/null || { echo 'Emscripten is required. Activate the emsdk environment first.' >&2; exit 1; }
mkdir -p web/wasm
em++ src/reflex.cpp src/projectiles.cpp src/brain.cpp src/world.cpp src/wasm_api.cpp -std=c++17 -O2 -Wall -Wextra --no-entry \
  -s MODULARIZE=1 -s EXPORT_ES6=1 -s EXPORT_NAME=createReflex \
  -s EXPORTED_RUNTIME_METHODS=HEAPF32 -s ENVIRONMENT=web,worker,node -s FILESYSTEM=0 -s ALLOW_MEMORY_GROWTH=0 \
  -s INITIAL_MEMORY=16777216 -o web/wasm/reflex.mjs
printf 'Built web/wasm/reflex.mjs and reflex.wasm\n'

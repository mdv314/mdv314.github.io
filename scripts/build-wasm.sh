#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

if [ -d "/opt/homebrew/opt/rustup/bin" ]; then
  export PATH="/opt/homebrew/opt/rustup/bin:$PATH"
fi

cd "$ROOT_DIR/engine"
RUSTFLAGS="-C target-feature=+simd128" cargo build --release --target wasm32-unknown-unknown

mkdir -p "$ROOT_DIR/src/engine"
cp "$ROOT_DIR/engine/target/wasm32-unknown-unknown/release/engine.wasm" "$ROOT_DIR/src/engine/engine.wasm"

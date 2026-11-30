#!/usr/bin/env bash
# Packages macOS dmg for arm64 and x64 in two separate electron-builder passes.
#
# trtc-electron-sdk ships one native binary per architecture:
#   build/Release/arm64/trtc_electron_sdk.node
#   build/Release/x64/trtc_electron_sdk.node
# while build/Release/trtc_electron_sdk.node matches the machine that ran npm install
# (that copy is what `npm run dev` loads).
#
# electron-builder packages every requested arch from the same source tree, so a single
# "--arm64 --x64" run would embed the same binary into both apps and the wrong one crashes
# with "mach-o file, but is an incompatible architecture". Each pass therefore swaps in the
# matching binary first; the dev binary is restored when the script exits.
set -euo pipefail

DEMO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SDK_DIR="$DEMO_DIR/node_modules/trtc-electron-sdk/build/Release"
TARGET="$SDK_DIR/trtc_electron_sdk.node"
BACKUP="$SDK_DIR/trtc_electron_sdk.node.pack-backup"
FRAMEWORK_DIR="$DEMO_DIR/node_modules/trtc-electron-sdk/build/mac-framework"
# Staging directory consumed by electron-builder (mac.extraFiles -> Contents/Frameworks).
STAGE="$FRAMEWORK_DIR/current"
BUILDER="$DEMO_DIR/node_modules/.bin/electron-builder"

cleanup() {
  if [ -f "$BACKUP" ]; then
    mv -f "$BACKUP" "$TARGET"
    echo "[pack-mac] restored the dev binary"
  fi
  rm -rf "$STAGE"
}
trap cleanup EXIT

if [ ! -f "$TARGET" ]; then
  echo "[pack-mac][ERROR] native binary not found: $TARGET" >&2
  exit 1
fi
if [ ! -x "$BUILDER" ]; then
  echo "[pack-mac][ERROR] electron-builder not installed: $BUILDER" >&2
  exit 1
fi

cp -f "$TARGET" "$BACKUP"

for arch in arm64 x64; do
  node_src="$SDK_DIR/$arch/trtc_electron_sdk.node"
  framework_src="$FRAMEWORK_DIR/$arch"
  if [ ! -f "$node_src" ]; then
    echo "[pack-mac][ERROR] missing $arch binary: $node_src" >&2
    exit 1
  fi
  if [ ! -d "$framework_src" ]; then
    echo "[pack-mac][ERROR] missing $arch frameworks: $framework_src" >&2
    exit 1
  fi

  echo "[pack-mac] ---- packaging $arch ----"
  echo "[pack-mac] node      : $node_src"
  cp -f "$node_src" "$TARGET"

  # trtc_electron_sdk.node loads @rpath/TXLiteAVSDK_TRTC_Mac.framework, resolved from
  # Contents/Frameworks; stage only the frameworks of the arch being packaged.
  rm -rf "$STAGE"
  mkdir -p "$STAGE"
  cp -a "$framework_src"/. "$STAGE"/
  echo "[pack-mac] frameworks: $framework_src -> Contents/Frameworks"

  "$BUILDER" --mac dmg --"$arch"
done

cleanup
trap - EXIT

echo "[pack-mac] done:"
ls -lh "$DEMO_DIR/release"/*.dmg 2>/dev/null || true

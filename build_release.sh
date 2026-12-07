#!/usr/bin/env bash
# Build versioned PS5 LiteJB installer ELF, standalone PC host, SHA-256 checksums,
# and full source/binary snapshot backup.
set -euo pipefail
cd "$(dirname "$0")"
if [ "$#" -ne 0 ]; then
    echo "Usage: BUILD_TYPE=stable|dev|pre-release CUSTOM_VERSION=<suffix> ./build_release.sh" >&2
    exit 1
fi

SCRIPT_DIR="$(pwd)"
ROOT_ENV="$(cd "$SCRIPT_DIR/../../ps5-env" && pwd)/env.sh"
if [ -f "$ROOT_ENV" ]; then
    # shellcheck disable=SC1090
    source "$ROOT_ENV"
fi

export BUILD_TYPE="${BUILD_TYPE:-stable}"
BUILD_VERSION="$(python3 tools/gen_version.py --print)"
if [ -z "$BUILD_VERSION" ]; then
    echo "Error: Could not compute version" >&2
    exit 1
fi
export BUILD_VERSION

mkdir -p releases "backups/v${BUILD_VERSION}"
OUTPUT_ELF="releases/PS5_LiteJB_v${BUILD_VERSION}.elf"
HOST_PY="releases/ps5-litejb-host_v${BUILD_VERSION}.py"

make clean all
mv installer.elf "$OUTPUT_ELF"
make host HOST_PAYLOAD="$OUTPUT_ELF"
mv ps5-litejb-host.py "$HOST_PY"

python3 tools/verify_ps5_elf.py "$OUTPUT_ELF"

(
  cd releases
  shasum -a 256 "PS5_LiteJB_v${BUILD_VERSION}.elf" "ps5-litejb-host_v${BUILD_VERSION}.py" > SHA256SUMS.txt
)

# Snapshot source, config, assets, and binaries for rollback safety
cp VERSION Makefile "$OUTPUT_ELF" "$HOST_PY" releases/SHA256SUMS.txt "backups/v${BUILD_VERSION}/"
cp -R include src frontend assets payloads tools "backups/v${BUILD_VERSION}/"

echo "Built $OUTPUT_ELF and $HOST_PY"
cat releases/SHA256SUMS.txt
echo "Backed up snapshot to backups/v${BUILD_VERSION}/"

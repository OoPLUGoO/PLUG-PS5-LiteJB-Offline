#!/usr/bin/env bash
# Fetch elfldr and latest Payload Manager (pldmgr) release assets, then build
# ps5-unified-autoloader with the newest Payload Manager embedded.
# Assets and verified digest sidecars are cached under build/deps/.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DEPS_DIR="$ROOT/build/deps"
mkdir -p "$DEPS_DIR"

ELFLDR_REPO="itsPLK/ps5-elfldr"
ELFLDR_DEST="$DEPS_DIR/elfldr.elf"
ELFLDR_SUBMODULE="$ROOT/third_party/ps5-elfldr"

PLDMGR_REPO="itsPLK/ps5-payload-manager"
PLDMGR_DEST="$DEPS_DIR/pldmgr.elf"
AUTOLOAD_SUBMODULE="$ROOT/third_party/ps5-unified-autoloader"
AUTOLOAD_DEST="$DEPS_DIR/autoload.elf"

download_release() {
    local repo="$1" tag="$2" dest="$3"
    python3 - "$repo" "$tag" "$dest" <<'PY'
import hashlib
import json
import os
import sys
import time
import urllib.request

repo, tag, dest = sys.argv[1], sys.argv[2], sys.argv[3]
sidecar = dest + ".sha256"

def sha256_of(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()

if os.path.isfile(dest) and os.path.isfile(sidecar):
    with open(sidecar) as f:
        try:
            st_tag, st_hash = f.read().split()
        except ValueError:
            st_tag, st_hash = "", ""
    if (tag == "latest" or st_tag == tag) and sha256_of(dest) == st_hash:
        print(f"{os.path.basename(dest)} already present and verified ({st_tag}).")
        sys.exit(0)

def fetch(url, attempts=5):
    import gzip
    last = None
    for i in range(attempts):
        req = urllib.request.Request(url, headers={
            "User-Agent": "ps5-litejb-build",
            "Accept-Encoding": "gzip",
        })
        try:
            with urllib.request.urlopen(req, timeout=60) as resp:
                data = resp.read()
                if resp.headers.get("Content-Encoding", "").lower() == "gzip":
                    data = gzip.decompress(data)
                return data
        except Exception as exc:
            last = exc
            time.sleep(1 + i)
    raise last

api_url = (
    f"https://api.github.com/repos/{repo}/releases/latest"
    if tag == "latest"
    else f"https://api.github.com/repos/{repo}/releases/tags/{tag}"
)

try:
    release = json.loads(fetch(api_url))
except Exception as exc:
    if os.path.isfile(dest):
        print(f"Warning: offline or rate-limited ({exc}); keeping cached {os.path.basename(dest)}.")
        sys.exit(0)
    print(f"Error: could not fetch release {tag} for {repo} ({exc}).", file=sys.stderr)
    sys.exit(1)

resolved_tag = release.get("tag_name") or tag
ext = os.path.splitext(dest)[1]
asset = next((a for a in release.get("assets", []) if a.get("name", "").endswith(ext)), None)
if asset is None:
    print(f"Error: {repo} release {resolved_tag} has no {ext} asset.", file=sys.stderr)
    sys.exit(1)

digest = asset.get("digest", "")
digest = digest.split(":", 1)[-1] if ":" in digest else digest

if os.path.isfile(dest) and digest and sha256_of(dest) == digest:
    with open(sidecar, "w") as f:
        f.write(f"{resolved_tag} {digest}\n")
    print(f"{os.path.basename(dest)} already present and verified ({resolved_tag}).")
    sys.exit(0)

url = asset["browser_download_url"]
print(f"Downloading {repo}@{resolved_tag} ({asset.get('name')})...")
tmp = dest + ".tmp"
data = fetch(url)
with open(tmp, "wb") as f:
    f.write(data)

if digest:
    actual = hashlib.sha256(data).hexdigest()
    if actual != digest:
        os.remove(tmp)
        print(f"Error: sha256 mismatch (got {actual}, expected {digest}).", file=sys.stderr)
        sys.exit(1)
else:
    actual = hashlib.sha256(data).hexdigest()

os.replace(tmp, dest)
with open(sidecar, "w") as f:
    f.write(f"{resolved_tag} {actual}\n")
print(f"{os.path.basename(dest)} ready ({resolved_tag}): {dest}")
PY
}

ELFLDR_TAG="${ELFLDR_TAG:-$(git -C "$ELFLDR_SUBMODULE" describe --tags --always 2>/dev/null || echo latest)}"
# If tag is a bare commit hash (no release), fall back to latest
if [[ "$ELFLDR_TAG" =~ ^[0-9a-f]{7,40}$ ]]; then
    ELFLDR_TAG="latest"
fi
download_release "$ELFLDR_REPO" "$ELFLDR_TAG" "$ELFLDR_DEST"

if [ "${PLDMGR_FORCE_FETCH:-0}" = "1" ] || [ ! -f "$PLDMGR_DEST" ]; then
    download_release "$PLDMGR_REPO" "${PLDMGR_TAG:-latest}" "$PLDMGR_DEST"
else
    # Keep verified local cache unless user requests refresh
    download_release "$PLDMGR_REPO" "${PLDMGR_TAG:-latest}" "$PLDMGR_DEST"
fi

# Rebuild autoload.elf whenever pldmgr.elf is newer or autoload.elf is missing
if [ ! -f "$AUTOLOAD_DEST" ] || [ "$PLDMGR_DEST" -nt "$AUTOLOAD_DEST" ]; then
    echo "Building unified autoloader with embedded Payload Manager..."
    cp "$PLDMGR_DEST" "$AUTOLOAD_SUBMODULE/pldmgr.elf"
    make -C "$AUTOLOAD_SUBMODULE" clean all
    cp "$AUTOLOAD_SUBMODULE/autoloader.elf" "$AUTOLOAD_DEST"
fi

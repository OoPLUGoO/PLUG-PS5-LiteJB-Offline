<p align="center">
  <img src="./assets/icon.svg" width="128" alt="PS5-LiteJB" />
</p>
<h1 align="center">PS5-LiteJB</h1>
<p align="center">
  Automatically runs the offline WebKit exploit and your minimal ELF payload chain.<br>
  Supports firmwares <b>3.00&ndash;13.60</b> &bull; Created by <b>Edigax</b>.
</p>

<p align="center">
  <b>Boot Process Preview</b><br>
  <img src="./.github/media/preview.gif" width="760" alt="PS5-LiteJB Boot Process Preview" />
</p>

## Why PS5-LiteJB?

WebKit exploits are usually loaded by pointing your PS5's DNS at some server hosted on the internet. That means you rely on an external server staying online — and if it goes down, changes, or stalls, your setup breaks.

**PS5-LiteJB** keeps everything simple, minimal, and rock-solid:

- **Fully offline, no third-party DNS.** After a quick one-time install, everything runs straight from your PS5's local cache with zero internet dependency.
- **One-time setup, then a homescreen shortcut.** Once installed, just open **PS5 LiteJB** from your homescreen and you're done.
- **Updated Wobkot engine.** Powered by the latest **Wobkot** (`Relapse` with the offline stability fix) and automatic `Poops` fallback on offline `7.00–12.00`.
- **Minimal & bloat-free.** Built as a clean baseline — launches your essential `autoload.txt` payloads (like `kstuff-ng` or `ShadowMount+`) or **Payload Manager v0.6.6** automatically.

---

## Setup Instructions

There are two ways to set up PS5-LiteJB, depending on whether you're already jailbroken.

### Already jailbroken? Just load the installer ELF

1. Download `PS5_LiteJB_v1.0.elf` from [Releases](https://github.com/Edigax/PS5-LiteJB/releases).
2. Send it to your PS5 with `elfldr`, or launch it from Payload Manager.
3. The installer opens the browser to cache the offline page, creates the **PS5 LiteJB** app on the homescreen, and exits.
4. **Reboot once**, then launch **PS5 LiteJB** from the homescreen.

### Not jailbroken yet

1. Download `ps5-litejb-host_v1.0.py` from [Releases](https://github.com/Edigax/PS5-LiteJB/releases) and run it on a PC/Mac on your network.
2. On your PS5, set your network's DNS server to your PC/Mac IP address.
3. Open **Settings &rarr; User's Guide** to run the installer, which adds the **PS5 LiteJB** app to your homescreen.
4. **Reboot once**, then launch **PS5 LiteJB** from the homescreen.

---

## How to Use

### 🟢 Option 1: Payload Manager

If no `autoload.txt` config is found, PS5-LiteJB automatically launches **[Payload Manager](https://github.com/itsPLK/ps5-payload-manager)** (`v0.6.6`) — giving you a web UI to configure and send payloads directly from your browser without transferring files ahead of time.

---

### ⚙️ Option 2: Manual Config (`autoload.txt`)

For a minimal, automated startup chain:

- Create a directory named `ps5_autoloader`.
- Inside this directory, place your essential `.elf` / `.bin` payloads and an `autoload.txt` file:
  - List the files you want to load, one filename per line.
  - Filenames are case-sensitive.
  - You can add lines like `!1000` to wait 1000 ms before sending the next payload.
- Put `ps5_autoloader` in either location (highest priority first):
  - Root of a USB drive (`/mnt/usb0/ps5_autoloader`)
  - Internal storage: `/data/ps5_autoloader`

> **Note:** When `autoload.txt` is found, Payload Manager is **not** launched automatically.

---

## Screenshots

| **Offline Installer** *(AppCache & Homescreen App Setup)* | **Homescreen App Launcher** *(WebKit &rarr; Kernel R/W &rarr; Root &rarr; elfldr)* |
| :---: | :---: |
| <img src="./.github/media/installer.png" alt="PS5-LiteJB Offline Installer Screen" /> | <img src="./.github/media/launcher.png" alt="PS5-LiteJB Homescreen App Launcher UI" /> |

<p align="center">
  <b>Animated Boot Flow:</b> <a href="./.github/media/preview.gif">PS5-LiteJB Boot Process GIF</a> (shown at the top of this README)
</p>

---

## Additional Info

<Details>
<Summary><i>How to update PS5-LiteJB?</i></Summary>

The content is cached locally on your console, so updating is the same as the initial setup: run the latest installer `.elf` or setup host script. It refreshes your browser cache and updates the **PS5 LiteJB** homescreen app while leaving your payloads and `autoload.txt` on USB or `/data` untouched.
</Details>

<Details>
<Summary><i>How to use a custom ELF Loader?</i></Summary>

PS5-LiteJB uses a localhost-only **elfldr** by default for security so external devices on your network cannot push payloads unexpectedly. If you want network access on port `9021`, either load a custom `elfldr.elf` via Payload Manager or place it at the top of `autoload.txt` followed by `!4000`.
</Details>

---

## For developers

Requires `ps5-payload-sdk` (`PS5_PAYLOAD_SDK` exported, e.g. `source ps5-env/env.sh`), static `libmicrohttpd`, Python 3, Make, and `xxd`:

```bash
./tools/download_deps.sh
./build_release.sh
python3 tools/test_modular_build.py
```

---

## Credits

- **Edigax** &mdash; **PS5-LiteJB** creator (design, minimal curation &amp; release)
- **[ufm42](https://github.com/ufm42)** &mdash; [Wobkot](https://github.com/ufm42/wobkot) (userland, ROP &amp; Relapse)
- **[itsPLK](https://github.com/itsPLK)** &mdash; [ps5-webkit-autoloader](https://github.com/itsPLK/ps5-webkit-autoloader), [ps5-webkit-remote-loader](https://github.com/itsPLK/ps5-webkit-remote-loader), [ps5-unified-autoloader](https://github.com/itsPLK/ps5-unified-autoloader), [ps5-payload-manager](https://github.com/itsPLK/ps5-payload-manager) &amp; [ps5-elfldr](https://github.com/itsPLK/ps5-elfldr)
- **[john-tornblom](https://github.com/john-tornblom)** &mdash; [ps5-payload-sdk](https://github.com/ps5-payload-dev/sdk) &amp; [elfldr](https://github.com/ps5-payload-dev/elfldr)
- **[jordyidk](https://github.com/jordyidk)** &amp; contributors &mdash; [slopkit (Poops)](https://github.com/jordyidk/slopkit)
- **[soniciso1](https://github.com/soniciso1)** &amp; **[ntfargo](https://github.com/ntfargo)** &mdash; [Relapse](https://github.com/soniciso1/relapse) &amp; CSSFontFace research

---

## Disclaimer

This tool is provided as-is for research and educational use only. Use at your own risk. The developers are not responsible for any damage, data loss, or consequences resulting from the use of this software.

## License

Licensed under the **GNU General Public License v3.0** &mdash; see [LICENSE](./LICENSE).

# PC setup host

The setup host is built via `third_party/ps5-webkit-remote-loader/tools/build_host.py`.
The generated `ps5-litejb-host_v<version>.py` embeds the Wobkot-based modular page
carrying the installer ELF and a TLS certificate. The selection orchestrator automatically
chooses Wobkot Relapse or Poops based on firmware and network status using only Python's
standard library.

Run the generated script, set the PS5's DNS to your PC/Mac's IP, then open
Settings → User's Guide. Once caching completes and installs, reboot once.
On systems requiring elevated privileges for ports 53/443, run with `sudo`.

For a local HTTP check without DNS or HTTPS:

```sh
python3 ps5-litejb-host_v1.0.py --no-dns --no-https --http-port 8123
```

Use `--help` for upstream host options or `--extract <directory>` to extract the
embedded page. Build both versioned artifacts with `./build_release.sh`, or build
only the host from an existing installer ELF with:

```sh
make host HOST_PAYLOAD=releases/PS5_LiteJB_v1.0.elf
```

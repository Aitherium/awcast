# AitherStream Host

**AitherStream Host** (`Aitherium/aither-stream-host`) is AitherOS's maintained GPLv3 fork of [Sunshine](https://github.com/LizardByte/Sunshine), engineered for low-latency remote desktop and media streaming over **AitherMesh** (`100.64.0.0/10` / `10.77.0.0/16` WireGuard) alongside resident local AI inference workloads (`awzeal-d`, `vLLM`, `llama.cpp`).

## License & Provenance

- **License:** GNU General Public License v3.0 (GPL-3.0) — strictly preserved from upstream Sunshine (`LICENSE`).
- **Upstream:** Forked from `LizardByte/Sunshine` / `SunshineStream/Sunshine`.
- **Architecture Boundary:** Distributed exclusively as an independent GPLv3 binary and container/package; AitherOS control-plane orchestration (`adk mesh stream`, `awnix-control-center`, `awnix-palette`) talks to AitherStream Host strictly over its HTTPS REST/RTSP/UDP network protocol boundary.

## Phase 1 Changes (AitherMesh + DarkGlass Baseline)

1. **WireGuard / Tailscale 1280-MTU Safe Transport (`src/config.cpp`):**
   - `packetsize = 1024` (prevents Windows Wintun `WSASendMsg() 10022 WSAEINVAL` fragmentation failures).
   - `ping_timeout = 30s` (survives transient Wi-Fi / DERP / NAT roaming without tearing down active sessions).
   - `fec_percentage = 10` (cuts FEC overhead on 1280-MTU encrypted tunnels).
   - `wan_encryption_mode = ENCRYPTION_MODE_NEVER` (avoids redundant double-encryption inside AitherMesh WireGuard).
2. **AI-GPU-Friendly Encoding Defaults (`src/config.cpp`, `src/nvenc/nvenc_config.h`):**
   - `nvenc_two_pass = disabled` (removes CUDA preliminary pass contention with resident LLM inference on RTX 5090 / workstation GPUs).
   - `qp = 20`, `min_threads = 6`, `sw_preset = superfast`, `sw_tune = zerolatency` (crisp desktop text + fast AVX512 CPU fallback when GPU compute is saturated).
3. **AitherOS DarkGlass Web Console (`src_assets/common/assets/web/`):**
   - Branded **AitherStream Host** with DarkGlass `#0A0E14` / `#00E5FF` / `#10B981` theme as default.
   - Removed third-party `Featured Apps` navigation clutter from the top bar.

## Roadmap (Phase 2–3)

- **Phase 2 (AI-GPU Contention Guard):** Dynamic NVML / CUDA utilization monitor that automatically switches between NVENC and AVX512 `libx264` when local inference (`awzeal-d`) exceeds 85% GPU compute or 90% VRAM.
- **Phase 3 (Zero-PIN AitherMesh Pairing):** Mutual-trust pairing via Tailscale / AitherMesh node identity (`whois` / Ed25519 `awseal` attestation) so authorized fleet devices pair without manual PIN entry.

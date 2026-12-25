# awcast

**awcast** (`Aitherium/awcast`) is the Aither World GPL-3.0 remote display host brick (forked from [Sunshine](https://github.com/SunshineStream/Sunshine)), engineered for low-latency desktop & media streaming over **AitherMesh** (`100.64.0.0/10` / `10.77.0.0/16` WireGuard), AI-GPU coexistence (`awzeal` / `vLLM`), and zero-trust View-Only + TTL guest access.

## License & Provenance

- **License:** GNU General Public License v3.0 (GPL-3.0) — preserved verbatim from upstream Sunshine (`LICENSE`).
- **Moat-Guard Boundary:** Ships strictly as an independent GPL-3.0 binary/service. External desktop launchers (`awnix-remote`, `awnix-control-center`, `awbeam`) interact with `awcast` exclusively over its HTTPS REST/RTSP/UDP protocol boundary.

## Shipped Features

1. **WireGuard / Tailscale 1280-MTU Transport (`src/config.cpp`):**
   - `packetsize = 1024`, `ping_timeout = 30s`, `fec_percentage = 10`, `wan_encryption_mode = 0`.
2. **AI-GPU-Safe Defaults & Auto Resolution (`src/config.cpp`, `src/nvenc/nvenc_config.h`):**
   - `nvenc_two_pass = disabled`, `qp = 20`, `min_threads = 6`, `sw_preset = superfast`, `sw_tune = zerolatency`, automatic client resolution matching & revert-on-disconnect enabled by default.
3. **Host-Enforced View-Only Packet Gating & Guest TTL (`src/nvhttp.cpp`, `src/input.cpp`, `src/stream.cpp`, `src/confighttp.cpp`):**
   - `POST /api/pin` accepts optional `input_allowed` and `ttl_seconds` / `expires_at` so guest certificates are born View-Only and time-bounded from packet #1.
   - `POST /api/clients/permissions` toggles View-Only ↔ Full Control live without re-pairing, resetting active virtual input (`input::reset_session`) on demotion so keys never stick.
   - `is_client_enabled()` fails closed immediately once `now >= expires_at`, even if every external controller is offline.
4. **Sovereign Host Quick-Connect & Live Access Control Web Console (`src_assets/common/assets/web/`):**
   - `GET /api/awcast/status` + Home Quick-Connect card with 1-click copy for AitherMesh (`100.64.x.x`) & LAN IPs.
   - `/pin` Pair & Access Control UI for approving PINs with Role/TTL and managing every paired client live.
   - DarkGlass `#0A0E14` / `#00E5FF` / `#10B981` default theme, `Featured Apps` clutter removed.

## Pairs With
`awbeam` · `awnix-remote` · `awnix-control-center` · `aitheros-ui` · `awdk` · `awnix`

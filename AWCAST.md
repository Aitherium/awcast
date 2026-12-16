# awcast

**awcast** (`Aitherium/awcast`) is the Aither World GPL-3.0 remote display host brick (forked from [Sunshine](https://github.com/LizardByte/Sunshine)), engineered for low-latency desktop & media streaming over **AitherMesh** (`100.64.0.0/10` / `10.77.0.0/16` WireGuard), AI-GPU coexistence (`awzeal-d` / `vLLM`), and zero-trust guest access via `awnboard` + `awiam` + `awbac` + `awshare` + `awseal` + `awdit`.

## License & Provenance

- **License:** GNU General Public License v3.0 (GPL-3.0) — preserved verbatim from upstream Sunshine (`LICENSE`).
- **Moat-Guard Boundary:** Ships strictly as an independent GPL-3.0 binary/service. AitherOS control-plane primitives (`adk mesh stream`, `awnboard`, `awiam`, `awbac`, `awshare`, `awdit`) interact with `awcast` exclusively over its HTTPS REST/RTSP/UDP protocol boundary.

## Phase 1–2 Features

1. **WireGuard / Tailscale 1280-MTU Transport (`src/config.cpp`):**
   - `packetsize = 1024`, `ping_timeout = 30s`, `fec_percentage = 10`, `wan_encryption_mode = 0`.
2. **AI-GPU-Safe Defaults (`src/config.cpp`, `src/nvenc/nvenc_config.h`):**
   - `nvenc_two_pass = disabled`, `qp = 20`, `min_threads = 6`, `sw_preset = superfast`, `sw_tune = zerolatency`.
3. **Host-Enforced Guest TTL & Role Metadata (`src/nvhttp.cpp`):**
   - `named_cert_t` persists optional `expires_at` (UNIX epoch seconds) and `input_allowed` (`view` vs `control`).
   - `is_client_enabled()` fails closed immediately once `now >= expires_at`, even if the external controller is offline.
4. **AitherOS DarkGlass Web Console (`src_assets/common/assets/web/`):**
   - Branded **awcast**, DarkGlass `#0A0E14` / `#00E5FF` / `#10B981` default theme, `Featured Apps` nav clutter removed.

## Pairs With
`awbeam` · `awnboard` · `awiam` · `awbac` · `awdit` · `awshare` · `awseal` · `awdecide` · `awwall` · `awnet` · `awdk` · `awnix`

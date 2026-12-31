# awcast

**Sovereign, zero-subscription remote desktop and screen sharing host (GPL-3.0, forked from [Sunshine](https://github.com/SunshineStream/Sunshine)).**

Stream any Windows, Linux, or macOS desktop at 60–120 FPS to **awbeam** or any **Moonlight** client over LAN, Tailscale, WireGuard, or AitherMesh — without cloud middlemen, commercial seat limits, or TeamViewer/AnyDesk popups.

---

## Why awcast Exists

Upstream Sunshine is an extraordinary open-source GameStream host, but running it as an everyday remote desktop and screen-sharing server for regular people hits four sharp edges:

1. **All-or-nothing access.** Every paired client gets permanent, full keyboard + mouse control forever. You cannot hand a friend or support helper a 15-minute view-only screen share.
2. **VPN / WireGuard fragmentation.** Default LAN packet sizes fragment across 1280-MTU WireGuard / Tailscale tunnels, causing stutter off-LAN.
3. **AI-GPU contention.** Two-pass NVENC lookahead contends with local LLM / CUDA inference on workstation GPUs.
4. **Hidden pairing & client management.** Connect addresses are nowhere on the Home screen, and paired-device controls are buried under Troubleshooting.

**awcast** fixes all four in C++ and ships them in a clean DarkGlass Web Console:

| Capability | How awcast enforces it |
|---|---|
| **View-Only vs. Full Control (live, zero-reconnect)** | Lock-free atomic `input_allowed` gate in `src/nvhttp.cpp`, `src/stream.cpp`, and `src/input.cpp` drops remote keyboard, mouse, gamepad, and touch packets at the host boundary. Switching a live session from Full Control to View-Only calls `input::reset_session()` so held keys never stick. |
| **Auto-expiring Guest Passes (cryptographic TTL)** | `POST /api/pin` accepts `input_allowed` and `ttl_seconds` / `expires_at` right on pairing, so guest certs are born View-Only with a hard UNIX epoch expiry from packet #1. `is_client_enabled()` fails closed immediately when `now >= expires_at`, even if every external controller is offline. |
| **Live Pair & Access Control UI (`/pin`)** | Approve pending PINs as **Full Control** or **View-Only** with `15m / 1h / 4h / 24h / Permanent` passes, then toggle View-Only ↔ Full Control, extend timers, pause, or revoke any paired client live on the same screen. |
| **Sovereign Host Quick-Connect Dashboard (`/`)** | `GET /api/awcast/status` surfaces your AitherMesh (`100.64.x.x`) and LAN IPv4 addresses with 1-click copy, active client counts, and live transport/GPU safety indicators. |
| **WireGuard / Tailscale 1280-MTU Defaults** | Ships out of the box with `packetsize = 1024`, `fec_percentage = 10`, `ping_timeout = 30s`, `wan_encryption_mode = 0` (WireGuard already encrypts the tunnel). |
| **AI-GPU NVENC Safety & Auto Resolution** | `nvenc_two_pass = disabled`, `qp = 20`, `min_threads = 6`, plus automatic client resolution matching and revert-on-disconnect enabled by default. |

---

## REST API Extensions (Authenticated + CSRF-Protected)

- `POST /api/pin` — Approve a pending Moonlight/awbeam pairing request with optional role & TTL:
  ```json
  {
    "pairing_id": "0123456789abcdef0123456789abcdef",
    "pin": "4321",
    "name": "Support Guest",
    "input_allowed": false,
    "ttl_seconds": 900
  }
  ```
- `GET /api/clients/list` — Lists paired clients with `uuid`, `name`, `enabled`, `input_allowed`, `expires_at`, `expired`, and `remaining_seconds`.
- `POST /api/clients/permissions` — Live View-Only ↔ Full Control toggle and TTL update (`{"uuid": "...", "input_allowed": false, "ttl_seconds": 900}` or `"expires_at": 1798200000`). Immediately drops active sessions if expired and resets virtual input state when demoted to View-Only.
- `GET /api/awcast/status` — Returns host name, AitherMesh (`100.64.0.0/10`) & LAN IPs, stream/Web UI ports, paired/active client counts, and active WireGuard/AI-GPU profile flags.

---

## Building & Testing

### Web Console (DarkGlass Vue 3 + Vite)
```bash
npm ci --ignore-scripts
npm test
npm run build
```

### Native Host Binary (Linux)
```bash
./scripts/linux_build.sh --skip-cuda --skip-package
```

---

## License & Provenance

- **License:** GNU General Public License v3.0 (`LICENSE`) — preserved verbatim from upstream [Sunshine](https://github.com/SunshineStream/Sunshine).
- **Attribution:** Built on the shoulders of the Sunshine and Moonlight open-source communities (`NOTICE`).
- **Pairs with:** [`Aitherium/awbeam`](https://github.com/Aitherium/awbeam) (DarkGlass Moonlight client) and [`Aitherium/aitheros-ui`](https://github.com/Aitherium/aitheros-ui) (Linux Control Center + `awnix-remote`).

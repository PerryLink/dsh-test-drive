# dsh-test-drive

**Install, boot, assert, uninstall, and clean up inside a throwaway profile—turning "let's see if it installs" into a reproducible pipeline.**

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

[![License](https://img.shields.io/badge/license-Apache--2.0-3366CC?style=flat-square&labelColor=2B3245)](LICENSE) [![npm](https://img.shields.io/npm/v/dsh-test-drive?style=flat-square&labelColor=2B3245&color=CB3837)](https://www.npmjs.com/package/dsh-test-drive) [![CI](https://img.shields.io/github/actions/workflow/status/PerryLink/dsh-test-drive/ci.yml?branch=main&label=CI&style=flat-square&labelColor=2B3245)](https://github.com/PerryLink/dsh-test-drive/actions/workflows/ci.yml) [![dshfind](https://dshfind.com/api/badge/PerryLink/dsh-test-drive?metric=downloads)](https://dshfind.com/plugins/PerryLink/dsh-test-drive?ref=badge) [![Gitee](https://img.shields.io/badge/Gitee-mirror-C71D23?style=flat-square&labelColor=2B3245&logo=gitee)](https://gitee.com/perrylink/dsh-test-drive)

![dsh-test-drive real tool-result card in DeepSeek Harness Web UI](docs/assets/dsh-test-drive-tool-card-2026-12-13.png)

*Real screenshot (2026-12-13, DSH `dsh-v0.3.0-rc.1`): `test_drive` tool card rendering a six-stage pipeline report (`install` / `config` / `smoke` / `capability` / `uninstall` / `cleanup`, verdict `pass`).*

## Overview

`dsh-test-drive` runs isolated install-and-smoke test drives for DeepSeek Harness plugins. Every target executes inside a fresh `mkdtemp` root (throwaway `DSH_HOME`, throwaway workspace, redirected pnpm store) without touching your real `~/.dsh`, emitting a structured `schema: "dsh-test-drive/v1"` record for downstream tooling.

## Quick Start

1. Install `dsh-test-drive` into your DeepSeek Harness profile:

```sh
dsh plugin --profile web add dsh-test-drive
```

2. Reload the profile and verify the plugin mounted:

```sh
# macOS / Linux
dsh --profile web --dump-config | grep -A3 'id: test-drive'
# Windows PowerShell
dsh --profile web --dump-config | Select-String -Pattern 'id: test-drive' -Context 0,3
```

3. Run an isolated test drive against an npm package, GitHub repo, or local directory (try in chat: `Run test_drive on dsh-click in an isolated profile and summarize the 6-stage result`):

```text
test_drive({ target: "dsh-click" })
```

## Core Capabilities

- **Six-stage deterministic pipeline**: Runs `install` (`dsh plugin add`) → `config` (`--dump-config` patch verification) → `smoke` (headless boot + loader failure scan) → `capability` (optional tool/command assertion) → `uninstall` (`dsh plugin remove`) → `cleanup` (dry-run → quarantine rename → delete).
- **Single-target & batch matrix**: Use `test_drive` for single runs (supports `background: true`), `/testdrive <targets...>` for batch matrices (`tdm_...`), and `drive_report` to inspect stored results.
- **Machine-readable contract**: Produces `dsh-test-drive/v1` records with per-stage status, exit codes, durations, redacted output tails, and verdicts (`pass` / `fail` / `partial` / `unknown`) consumable by `dsh-score`.

## How It Works

![dsh-test-drive isolated sandbox and six-stage pipeline diagram](docs/assets/dsh-test-drive-flow-v5-light.svg)

Each run allocates an owned `dsh-test-drive-` temporary root tracked in an active ownership registry. Subprocesses receive a credential-stripped environment (forwarding only variable *names* listed in `forwardEnv`), and the `finally` handler quarantines and deletes owned temp directories on pass, fail, timeout, or abort.

## Commands, Tools & UI

| Entry | Kind | Description |
| :--- | :--- | :--- |
| `test_drive` | Model tool | Run the six-stage isolated pipeline on one target; returns a `dsh-test-drive/v1` record or background `jobId` |
| `/testdrive <targets...>` | Slash command | Batch-drive multiple targets and return a matrix ID (`tdm_...`) |
| `drive_report` | Model tool | Retrieve a stored run (`tdr_...`), matrix (`tdm_...`), or the latest matrix |

## Configuration

See [docs/configuration.md](docs/configuration.md) for all 19 configuration keys and stage timeouts.

| Key | Default | Description |
| :--- | :--- | :--- |
| `profileName` | `headless` | Profile template initialized inside each throwaway `DSH_HOME` |
| `dshBin` | `""` | Explicit path to the `dsh` executable (auto-detected from `PATH` when empty) |
| `headlessTask` | `"Reply with exactly: ok"` | Prompt executed during headless boot smoke (empty skips) |
| `forwardEnv` | `[]` | Environment variable *names* forwarded to child processes (values never logged) |
| `allowBuilds` | `true` | Allow blocked git `prepare` builds inside the throwaway profile and retry once |
| `capability.enabled` | `false` | Enable the optional tool/command capability assertion stage |
| `capability.expect` | `""` | Case-insensitive literal expected in observed capability output |
| `keepTempDirs` | `false` | Retain temp directories on failure for forensics (user cleans up) |

## Security Boundaries, Permissions & Known Limitations

- **Zero host profile mutation**: Your real `~/.dsh` is never read or written (`isolation.hostHomeTouched` is always `false`); cleanup only touches directories registered under `dsh-test-drive-`.
- **Credential stripping & redaction**: Child processes inherit stripped environments; reports redact tokens, URL credentials, and temp root paths.
- **Desktop launcher note**: DSH Desktop's `dsh.CMD` blocks spawning a second headless host; point `dshBin` to an npm/pnpm-installed `dsh` CLI.
- **Declared permissions**: `fs:read`, `fs:write`, `subprocess:spawn`, `storage:read`, `storage:write`, `network:inherit`, `native-code:none`.

## Compatibility

<!-- automd:compat -->
DSH `>=0.4.0-rc.1 <0.5.0-0` · Node `>=24.9.0 <25 || >=26.13.1` · Last verified on `dsh-v0.4.0-rc.1` (2026-12-24)
<!-- /automd:compat -->

<!-- automd:npm-downloads -->
> npm total downloads: **14,518** (2026-08-17 to 2026-12-21, [official API](https://api.npmjs.org/downloads/point/2026-08-17:2026-12-21/dsh-test-drive); raw npm count incl. CI/mirrors/bots)
<!-- /automd:npm-downloads -->

## Extensions & Advanced Usage

- Enable `capability.enabled: true` with `forwardEnv: [DEEPSEEK_API_KEY]` to assert that a plugin's named tool or slash command runs end-to-end inside a persisted session.
- Share a profile with `dsh-score` so `dsh-score` automatically ingests `test_drive` records for its install-success dimension.

## FAQ

- **Does it ever touch my real `~/.dsh`?** No; every run uses an isolated `mkdtemp` root.
- **What happens if `storageDomain` is absent?** Runs still succeed and return full output, with persistence cleanly disabled.
- **Does a missing `DEEPSEEK_API_KEY` fail the run?** No; the `capability` stage is marked `skipped` rather than `fail`.

## Ecosystem & Interoperability

`dsh-test-drive` is part of the PerryLink DSH plugin family and feeds verified install evidence into `dsh-score`. See [docs/family.md](docs/family.md) for the full 99-plugin catalog.

## Development & License

```sh
pnpm install
pnpm run check
```

License: [Apache-2.0](LICENSE).

<!-- automd:footer -->
© PerryLink · [GitHub](https://github.com/PerryLink/dsh-test-drive) · [Gitee](https://gitee.com/perrylink/dsh-test-drive) · [npm](https://www.npmjs.com/package/dsh-test-drive)
<!-- /automd:footer -->

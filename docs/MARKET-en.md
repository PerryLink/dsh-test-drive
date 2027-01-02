# Test Drive (dsh-test-drive)

Install, boot, assert, uninstall, and clean up inside a throwaway profile — turning "let's see if it installs" into a reproducible six-stage pipeline.

## Why Install

- **Six-stage deterministic pipeline**: Runs `install` → `config` → `smoke` → `capability` (optional) → `uninstall` → `cleanup`, emitting structured `dsh-test-drive/v1` records.
- **Zero host profile mutation**: Every run executes inside an isolated `mkdtemp` root (throwaway `DSH_HOME`, workspace, and redirected pnpm store) without touching your real `~/.dsh` (`isolation.hostHomeTouched` is always `false`).
- **Single-target & batch matrices**: Use `test_drive` for single runs, `/testdrive <targets...>` for background compatibility matrices (`tdm_...`), and `drive_report` to inspect stored results.
- **Credential stripping & redaction**: Child processes receive a credential-stripped environment (forwarding only variable names in `forwardEnv`), and reports redact tokens and temp paths.

## Try Immediately

```text
test_drive({ target: "dsh-click" })
```

Or run an isolated test drive against any npm package, GitHub repository, or local plugin directory right from chat.

## Works Great With

Share a profile with `dsh-score` so `dsh-score` automatically ingests `test_drive` records as verified install-dimension evidence.

See `README-en.md` and `docs/configuration.md` for full documentation and configuration keys.

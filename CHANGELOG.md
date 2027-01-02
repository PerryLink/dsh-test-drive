# Changelog

## [0.3.44] - 2027-01-02

- Docs: standardize the 11-language READMEs, market docs, and documentation gate.
- Release: patch version bump.

## [0.3.43] - 2026-12-27

- Compatibility: support DeepSeek Harness `0.4.0-rc.1` and Node `>=24.9.0 <25 || >=26.13.1`.

## [0.3.30] - 2026-12-09

### Fixed

- **Removed the non-functional GitHub Action.** `action.yml` wrote a placeholder result file and never installed `dsh-test-drive` into the headless profile, so its render step always failed; the README also pinned a nonexistent `v0.2.4` tag. The CLI/tool path remains the supported interface.
- **Workshop metadata matches the code:** dropped the unused `session:append` permission and declared `storage:read` / `storage:write` for the `test-drive` domain.
- **The tool description no longer says "ISOLATED" without qualification.** It is state isolation (throwaway `DSH_HOME`), not a security sandbox; the child inherits the real `HOME`, `PATH` and network.

## [0.3.25] - 2026-11-05

### Changed

- **Host 0.2.2 line support.** devDependencies move from 0.2.1-rc.2 to 0.2.2-rc.1, cordis to 4.1.0 / include 1.1.0 / loader 1.1.0, and schemastery to ~3.19.0 so a single copy resolves against `@deepseek-ai/dsh-llm` 0.2.2. `engines.dsh` appends `>=0.2.2-0 <0.3.0` (append-only), `engines.node` becomes `^22.19.0 || >=24.9.0`, and `dshWorkshop.compatibility.dshVersions` lists `0.2.2-rc.1`.
- **The tests drive the 0.2.2 batch tool runtime.** The harness mounts `@deepseek-ai/dsh-tool-executor-native` after `ToolRuntime` (0.2.2's `ToolRuntime` delegates a raw `ToolCallBlock` batch to a selected executor) and `SessionProjectionRegistry` between the session store and `AgentRegistry` (0.2.2's `AgentRegistry` injects `sessionProjections`). The tool-call helpers now send `{ calls: [{ type: 'tool-call', id, name, arguments: JSON.stringify(args) }] }` and read `results[0].result`.

### Fixed

- Add `@deepseek-ai/dsh-package-manifest` (0.2.2 `dsh-llm` types import it without declaring it), plus `@deepseek-ai/dsh-tool-executor-native` and `@deepseek-ai/dsh-session-projection` as devDependencies the tests need to publish an executor and the projection registry.
- `tests/helpers/memory-backend.ts` implements `KvUnit.deleteRecords`: the 0.2.2 storage backend contract gained the batch delete, so the in-memory double must satisfy it.

## [0.3.24] - 2026-10-24

### Fixed

- **Ignore dependabot's `zod` bump until the host packages move past 4.4.3.** The npm-minor-patch group pulled `zod@4.6.7` alongside the host's `4.4.3`; the duplicated `ZodType` identity breaks `tsc`.

## [0.3.23] - 2026-10-22

### Fixed

- The release workflow now skips a version that is already on the registry and
  treats npm E409 ("cannot publish over previously staged version") as success.
  v0.3.22 failed with E409 because it had a staged publish; this patch
  republishes the same code with a re-run-safe workflow.

## [0.3.22] - 2026-10-19

### Fixed

- **A DSH Desktop launcher now fails with an actionable message (issue #6).** `parseNpmShim` detects the Electron/`DSH Desktop` launcher and explains that its CLI policy rejects a second headless boot; it tells the operator to point `config.dshBin` at an npm/pnpm `dsh` CLI (or Node + dsh JS entry). A five-language README section documents the unsupported host. Version constant synced to 0.3.22.

## [0.3.21] - 2026-10-19

### Fixed

- **A stored UNREACHED stage no longer poisons `drive_report` (issue #7).** `UNREACHED` is `{ status: "skipped", attempts: 0 }`, but `StageResultSchema` required `attempts >= 1`; one such record made every run/matrix read fail schema validation. The schema now allows `attempts: 0`; existing poisoned records load again.

## [0.3.20] - 2026-10-18

### Changed

- Move `tsdown`/`typescript` (and `@types/react` where present) from runtime dependencies to devDependencies. Git installs still build: pnpm installs devDependencies for a git dependency and runs `prepare`; npm tarballs ship the built `lib/`. The runtime tree no longer carries the build chain.

## [0.3.19] - 2026-10-18

### Changed

- Add a 1280×720 hero and a 960×540, 4-second terminal GIF rendered from the test run; `screenshots.json` is an object array and `capture.json` records the command.

## [0.3.18] - 2026-10-18

### Added

- **A completed drive writes its Markdown and JSON reports into the session workspace.** `test_drive` writes `.dsh-test-drive/<runId>.md` and `.json` under `exec.agent.session.header.cwd` and logs their absolute paths; a write failure is logged and never fails the drive (C3).

## [0.3.17] - 2026-10-18

### Fixed

- **A relative local-path target is anchored to the session workspace.**
- Compatibility: `engines.dsh` -> `>=0.2.1-0 <0.3.0`; devDependencies to `0.2.1-rc.2`; add `dsh-working-directory`; pin `zod` 4.4.3; `dshVersions` includes rc.2. `anchorLocalTarget` fell back to `process.cwd()`; the tool now passes `exec.agent.session.header.cwd` and the batch path keeps the process fallback (C4).

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.3.16] - 2026-10-10

### Fixed

- Publish with `npm publish` instead of `pnpm publish`.

  pnpm's publish omits the README and a gitHead from the packument, so the registry
  stored an empty readme and the package page showed no documentation at all.
  Both symptoms are known upstream: pnpm#12966 and pnpm#3373.


## [0.3.15] - 2026-10-10

### Changed

- The README now carries the terminal demo and an animated version of it: the same
  real run, shown assembling line by line. The static image stays as the primary
  one, because a crawler or an assistant can read a PNG and cannot read a GIF.

  Both frames are that plugin's own output — the card is generated by running its
  code over its own fixture, not drawn by hand.


## [Unreleased]

## [0.3.42] - 2026-12-24

- Compatibility: align with DeepSeek Harness 0.4.0-alpha.1 (`dsh-v0.4.0-alpha.1`); refresh devDependencies/toolchain pins, append-only peer/engines clauses, and the five-language README verification stamps.

## [0.3.41] - 2026-12-23

- Maintenance release: sync the latest repository state, metadata and documentation.

## [0.3.40] - 2026-12-21

- Maintenance release: sync the latest repository state, metadata and documentation.

## [0.3.39] - 2026-12-20

- Add v2 modules, tests and main-entry wiring.

## [0.3.38] - 2026-12-18

- Compatibility: verify against DeepSeek Harness 0.3.0-rc.4 and refresh the README verification stamps; devDependencies/toolchain pins are aligned to 0.3.0-rc.4 (engines.dsh/peers only append >=0.3.0-0 <0.4.0-0 where the previous range did not already admit it).

## [0.3.37] - 2026-12-15

### Fixed

- Security, correctness, documentation, and DSH 0.3.x compatibility fixes from the 2026-12-14 audit; peer dependencies aligned to the 0.3 line.
- Docs: the Spanish, Portuguese and Hindi READMEs now carry the "current version" line (`0.3.36`), matching the Chinese and English editions and `package.json`. No code/API change.

## [0.3.36] - 2026-12-13

### Fixed

- `engines.dsh` now accepts `0.3.0-0 <0.4.0-0`: the previous range excluded `0.3.0-rc.1` (the `<0.3.0-0` bound excludes 0.3.0 prereleases), so the bundle was rejected by the current host. No runtime change.

## [0.3.35] - 2026-12-13

### Changed

- Docs: the five-language README hero is now a **real tool-result-card screenshot** instead of an illustrative banner — `docs/assets/dsh-test-drive-tool-card-2026-12-13.png`, captured with Playwright from the live DeepSeek Harness `dsh-v0.3.0-rc.1` Web UI rendering a fixture session whose tool result is this plugin's genuine `test_drive` drive report (six-stage pipeline install / config / smoke / capability / uninstall / cleanup, verdict ✅ pass, isolation note, installed dsh-click@0.2.0). The drive pipeline ran through the repo's real Cordis/ToolRuntime/jobs/storage harness; the `dsh` CLI process answers are the repo's own scripted subprocess fixtures (`tests/tools.spec.ts` PASS_SCRIPTS), recorded as `input_constructed: true` in `capture.json`. `capture.json` and `screenshots.json` are updated so the capture is recorded as `real: true` with the session fixture, generation command, selectors, assertions and sha256. README version lines synced to 0.3.35; `src/version.ts` bumped with `package.json`. Generated banner/flow/demo images stay in docs/assets as illustrative mockups. No code/API change.

## [0.3.34] - 2026-12-13

### Changed

- Image assets are now labelled as **Illustrative mockup** (frames rendered from real command output, not screenshots): README captions/alt text were corrected, and `capture.json`/`screenshots.json` record the illustrative flag. No code/API change.

## [0.3.33] - 2026-12-13

### Changed

- README language filenames switched from `README.<lang>.md` to `README-<lang>.md` so the npm package page selects `README.md` (npm takes the alphabetically last `README*` file). Five-language switch links, `package.json#files`, and packaging checks were updated accordingly. No code/API change.

## [0.3.32] - 2026-12-12

- Compatibility: verify against DeepSeek Harness 0.3.0-rc.1 and refresh the five-language README verification stamps; declared ranges are aligned to 0.3.0-rc.1 (engines.dsh/peers only gain >=0.3.0-0 <0.4.0-0 where the previous range did not already admit it).

## [0.3.31] - 2026-12-12

- Compatibility: verify against DeepSeek Harness 0.3.0-alpha.1 and refresh the five-language README verification stamps; declared ranges are aligned to 0.3.0-alpha.1 (engines.dsh/peers only gain >=0.3.0-0 <0.4.0-0 where the previous range did not already admit it).

- Compatibility: declare DeepSeek Harness 0.2.3-alpha.4 support (>=0.2.3-0 <0.3.0-0 in engines.dsh and every @deepseek-ai/dsh-* peer range) and refresh README verification stamps.

## [0.3.29] - 2026-11-22

### Changed

- Marketplace display metadata: icon, localized title/description, author.

## [0.3.28] - 2026-11-22

- Compatibility: declare DeepSeek Harness 0.2.3-alpha.1 support (>=0.2.3-0 <0.3.0-0 in engines.dsh and every @deepseek-ai/dsh-* peer range) and refresh README verification stamps.

## [0.3.27] - 2026-11-18

## [0.3.14] - 2026-10-04


### Changed

- Host pins move to `0.2.1-alpha.1`; re-verified against that host line. Every `@deepseek-ai/dsh-*` dev/test dependency now pins `0.2.1-alpha.1`, the `dshWorkshop.compatibility.dshVersions` timeline appends `0.2.1-alpha.1`, and the compatibility baseline in every README records the `dsh-v0.2.1-alpha.1` host. The declared host ranges (`engines.dsh` and the `peerDependencies` union) gain the `|| >=0.2.0-0 <0.3.0 || >=0.2.1-0 <0.3.0` clauses: the previous upper bound was `<0.2.0`, which under semver rejects every 0.2.x host, so the probe host itself was not installable. Nothing was narrowed — the `0.1.x` clauses are unchanged, in place and in order.

## [0.3.13] - 2026-09-25

### Changed

- Host pins move to `0.1.7-rc.2`; re-verified against that host line. Every `@deepseek-ai/dsh-*` dev/test dependency now pins `0.1.7-rc.2`, the `dshWorkshop.compatibility.dshVersions` timeline appends `0.1.7-rc.2`, and the compatibility baseline in every README records the `dsh-v0.1.7-rc.2` host. The declared host ranges (`engines.dsh` and the `peerDependencies` union) are deliberately **unchanged** — they already admit `0.1.7-rc.2`, and a range is what the manifest accepts, not what has been tested.

- Implement the new `SubprocessRuntime.terminalEnvironment` member and `SubprocessHandle.control` field in the scripted test provider (0.1.6-alpha.1 extended the subprocess seam).

## [0.3.12] - 2026-09-12

### Changed

- Rename the four translated READMEs to `README-<lang>.md`. npm selects the package-page readme as the first markdown file matching its `{README,README.*}` glob (`@npmcli/package-json`, publish path), and that glob order puts `README.<lang>.md` ahead of `README.md` — so npm was serving the Simplified-Chinese file for this package too (measured on 15/15 sampled packages of the family). The new names sit outside the glob, so the English source is served again. No content changed apart from the language-switcher link each translation holds to its siblings, and the repo readme gate still passes. Takes effect with the next release; an already-published version cannot gain a corrected readme retroactively.
- Pin the `@deepseek-ai/dsh-*` dev/test dependencies to the published `0.1.5-rc.2` line and record `0.1.5-rc.2` in `dshWorkshop.compatibility.dshVersions`; the monthly Compat workflow now runs against `0.1.5-rc.2`. The peer range `>=0.1.2-rc.1 <0.2.0 || >=0.1.5-alpha.1 <0.2.0` is unchanged, so no supported host line is dropped.

## [0.3.11] - 2026-09-10

### Changed

- Pin the `@deepseek-ai/dsh-*` dev/test dependencies to the published `0.1.5-rc.1` line and record `0.1.5-rc.1` in `dshWorkshop.compatibility.dshVersions`; the monthly Compat workflow now runs against `0.1.5-rc.1`. The peer range `>=0.1.2-rc.1 <0.2.0 || >=0.1.5-alpha.1 <0.2.0` is unchanged, so no supported host line is dropped.

### Docs

- Refresh the five-language README compatibility baseline to `dsh-v0.1.5-rc.1` (verified 2026-09-10).

## [0.3.10] - 2026-09-09

### Fixed

- Read the newest durable session log from the harness's real layout. `DshDriver.readNewestSession` scanned only `.jsonl` files directly under `$DSH_HOME/sessions`, but the harness stores one artifact per session at `sessions/<projectKey>/<sessionId>/session[.vN].jsonl[.zstd]`, so on a real profile the lookup always returned `''` and the capability stage reported `not-registered` for every tool and command — a false negative with no test coverage. The new `src/session-log.ts` drills both directory levels, accepts only canonical generation names (`session.jsonl` / `session.vN.jsonl`, N >= 1, optional `.zstd`), prefers the highest generation inside a session directory (mtime breaks ties and orders sessions), and skips root-level stray files, symlinks, and non-canonical names. The legacy flat layout is not read: the harness itself rejects it, so a stray root-level `*.jsonl` can no longer be mistaken for a session.
- Decode every frame of a compressed session artifact. The harness writes `.jsonl.zstd` as a concatenated Zstandard container (one header frame plus one frame per durable batch), and Node's whole-file `zstdDecompressSync` silently returns only the first frame — measured on this baseline (4 frames / 256 bytes → 41 bytes, header only). `src/session-log.ts` scans the frame structure and decodes frame by frame, so `tool/call`/`tool/result` lines after the header are visible again; a torn final frame still yields every earlier frame, and a corrupt container degrades to `''` instead of throwing (the pre-fix tolerant contract).

### Changed

- Capability semantics: `stages.capability.status` now reflects what the headless task actually recorded instead of a structural false negative, so downstream `dsh-score` reads a real `observed`/`invoked`/`not-registered` verdict from new runs. Existing records and the `dsh-test-drive/v1` shape are unchanged (`DOMAIN_VERSION` stays `1`).

### Docs

- `THIRD_PARTY_NOTICES.md` records the MIT-licensed Zstandard frame scanner mirrored from DeepSeek Harness (`packages/session/session-persistence-jsonl/src/zstd.ts`, host `dsh-v0.1.5-alpha.1`) with the full MIT notice; `AGENTS.md` documents the new module; the five READMEs refresh the structured-result sample to `pluginVersion` `0.3.10`.
- New tests: `tests/session-log.spec.ts` covers the layout and decoding contract on synthetic fixtures only (two-level drill-down, `_no-cwd`, generation preference over newer mtimes, checksummed multi-frame containers, torn-tail recovery, tail truncation, empty/missing store, corrupt artifact, ignored flat legacy layout), and `tests/driver.spec.ts` closes the decode → `analyzeSessionLog` → `observed` loop through the driver.

## [0.3.9] - 2026-09-09

### Fixed

- Adapt the shared test harness to the DeepSeek Harness `0.1.5-alpha.1` seam: `Inbox` is now a type-only interface (the concrete class moved loop-internal), so the fake agent carries the official `unsupportedInbox()` shape — empty `nextTurn`/`nextStep` lists and six mutation methods that throw — instead of `new Inbox(...)`; `SubprocessHandle` no longer declares `pid`, so the scripted handle drops it. No plugin behavior change: `src/` never touched either API, and the 24 previously failing tests were all this one fixture cascade.

### Changed

- Pin the 13 `@deepseek-ai/dsh-*` devDependencies to `0.1.5-alpha.1`, widen the six `@deepseek-ai/dsh-*` peer ranges to `>=0.1.2-rc.1 <0.2.0 || >=0.1.5-alpha.1 <0.2.0` (one band cannot resolve both prerelease lines under registry-driven resolution), and add `0.1.5-alpha.1` to `dshWorkshop.compatibility.dshVersions`. The seam re-check found no consumer-facing break: `DOMAIN_VERSION` stays `1` and the `dsh-test-drive/v1` record shape is unchanged, so `dsh-score` keeps reading existing `test_drive` records.
- Raise the compat workflow's `@deepseek-ai/dsh` CLI and `dsh-base`/`dsh-headless` profile installs to `0.1.5-alpha.1`, so the monthly compatibility job verifies the declared baseline.

### Docs

- Move the verified host baseline in all five READMEs to `dsh-v0.1.5-alpha.1` (2026-09-09: full gate chain + profile install smoke), record both published dependency lines and the composite peer range, refresh the `typecheck:ci` target, and update the structured-result sample (`harnessVersion` `0.1.5-alpha.1` / `pluginVersion` `0.3.9`).
- Align the repo `AGENTS.md` facts with the new baseline (peer line, harness peers, `typecheck:ci` target, storage-domain mounting).

## [0.3.8] - 2026-09-07

### Docs

- Fix the DSH plugin badge URL: shields.io rejects the four-segment static badge form with "404 badge not found"; the label now uses the documented double-dash form (`dsh--plugin`), rendering identically; no behavior change.

## [0.3.7] - 2026-09-07

### Fixed

- Align the `@deepseek-ai/dsh-*` peer ranges to `>=0.1.2-rc.1 <0.2.0`: the older `>=0.1.0-rc.8 <0.2.0` band resolved to only the `0.1.0-rc.8` prerelease under registry-driven resolution and broke fresh tarball installs; no behavior change.

### Docs

- Refresh the five-language README support-version wording: the verified GitHub tag `dsh-v0.1.3-alpha.1` now leads the compatibility claim, while npm `0.1.2-rc.1` stays the published dependency-pin line (peers `>=0.1.2-rc.1 <0.2.0`); no behavior change.


## [0.3.6] - 2026-09-04

### Changed

- Align the devDependency pins to the published dsh `0.1.2-rc.1` line (13 `@deepseek-ai/dsh-*` packages), the `dshWorkshop` compatibility list, and the compat workflow's CLI/base/headless installs; the five-language READMEs record the rc.1 facts. No behavior change (the seam re-check on the 0.1.3-alpha.1 checkout found no consumer-facing break; `DOMAIN_VERSION` stays `1`, so dsh-score keeps reading existing `test_drive` records unchanged).

## [0.3.5] - 2026-09-02

### Docs

- Sync the five-language READMEs to the 0.1.2-alpha.5 facts; no behavior change.

## [0.3.4] - 2026-09-02

### Changed

- Align the devDependency pins to the published dsh 0.1.2-alpha.5 line and re-verify the adaptation claims; no behavior change.

## [0.3.3] - 2026-09-01

### Changed

- Align the devDependency pins to the published dsh `0.1.2-alpha.3` line (14 `@deepseek-ai/dsh-*` packages), align `cordis`/`schemastery` to `^4.0.2`/`^3.18.2`, and raise the compat probe pins and `dshWorkshop.compatibility.dshVersions` to `0.1.2-alpha.3`. The real-CLI e2e anchor now expects `harnessVersion` `0.1.2-alpha.3`. No behavior change.

## [0.3.2] - 2026-08-30

### Changed

- Compatibility: verified against host checkout `0.1.2-alpha.1` (2026-08-30) — all 12 consumed seams unchanged; the five-language README compatibility tables note the verified checkout baseline while the published baseline stays `0.1.1-rc.2`. `storageDomain` remains deliberately optional: the published `dsh-base` bundle does not mount it, host HEAD does (since `3a4232a8fa`), and the plugin boots on either line.

### Fixed

- Test harness: derive synthetic tool-call ids from `tools.execute`'s input type instead of importing `CallId` (renamed to `ToolCallId` on host HEAD), keeping `typecheck` (checkout) and `typecheck:ci` (published `0.1.1-rc.2`) both green.

## [0.3.1] - 2026-08-29

### Changed

- Verification release: trusted publishing (npm provenance) enabled in the publish workflow; no code changes.

## [0.3.0] - 2026-08-26

### Added

- **JUnit output.** `renderDriveJUnitXml` / `renderMatrixJUnitXml` render a settled `DriveResult` / `MatrixRecord` as JUnit XML (one testcase per stage / per target; failing stages/targets become `<failure>` entries with XML-escaped text) for GitHub Actions test reporters.
- **Composite CI action.** A root [`action.yml`](action.yml) (`uses: PerryLink/dsh-test-drive@<version>`) drives a target in an isolated throwaway profile and emits the report pair CI consumes — Markdown (PR comment) and JUnit (status check) — via the `scripts/ci-report.mjs` converter. The isolation/ownership/cleanup red lines are untouched: the action only runs the existing pipeline and serializes its already-settled result.

## [0.2.3] - 2026-08-22

### Changed

- **DeepSeek Harness 0.1.1-rc.2 compatibility release.** All `@deepseek-ai/dsh-*` devDependencies pin the exact `0.1.1-rc.2` line; the workshop compatibility manifest, the compat workflow, and the five-language READMEs declare the rc.2 baseline (harness peerDependencies stay `>=0.1.0-rc.8 <0.2.0` — the plugin requires no rc.2-only API). Full gate (typecheck, typecheck:ci against the published rc.2 types, tests, build, verify, pack) and a real rc.2 headless smoke run pass.

## [0.2.2] - 2026-08-21

### Changed

- **DeepSeek Harness 0.1.0-rc.8 compatibility release.** All `@deepseek-ai/dsh-*` devDependencies pin the exact `0.1.0-rc.8` line and the harness peerDependencies widen to `>=0.1.0-rc.8 <0.2.0`; the workshop compatibility manifest and the five-language READMEs declare the rc.8 baseline. Full gate (typecheck, typecheck:ci against the published rc.8 types, tests, build, verify, pack) and a real rc.8 headless smoke run pass.

## [0.2.1] - 2026-08-19

### Fixed

- The e2e pipeline read `pluginVersion` from `src/version.ts` instead of a hardcoded literal that went stale at 0.1.0, so the real-CLI drive verifies the version the package actually reports.

### Added

- Capability-config negative suite (empty name, invalid kind, non-alphanumeric name, over-length args/expect), lifecycle gates, and coverage/lint/README CI; declaration-specifier rewrite for NodeNext consumers.

## [0.2.0] - 2026-08-18

### Added

- Capability-assertion stage: after the boot smoke, the pipeline can drive one headless task that calls a named tool (or runs a `/command`) and verify the durable session log recorded the invocation and that the observed output contains `expect` (case-insensitive substring of the serialized event). Status ladder `observed` → `invoked` → `not-registered`, plus `skipped` (disabled or no `DEEPSEEK_API_KEY`) and `failed` (task failure); `not-registered`/`failed` fail the drive verdict. Config block `capability.*` + `capabilityTimeoutMs`, per-drive `capability` tool argument, and the stage record is an OPTIONAL `stages.capability` field (backward-compatible: pre-capability v1 records still validate, no domain-version bump).

## [0.1.0] - 2026-08-16

### Added

- `test_drive` tool: isolated install → dump-config → boot smoke → uninstall → cleanup pipeline for one target (repo, npm package, local path, or tarball), with a background-job branch.
- `/testdrive` slash command: batch drive over `ctx.jobs` producing a matrix report (JSON + Markdown).
- `drive_report` tool: fetch runs (`tdr_...`), matrices (`tdm_...`), or the latest matrix.
- Structured result contract `dsh-test-drive/v1`: per-stage status/duration/summary fields plus an overall verdict, stored in the `test_drive` storage domain.
- Owned temp-directory discipline: `dsh-test-drive-` prefix registry, dry-run logging, quarantine-rename → delete ladder, teardown sweep.
- Sanitizers for token literals, URL credentials, bearer headers, temp-root paths, and output tails.
- Five-language README, cordis.patch.yml with per-key comments, CI/compat/release workflows, and the full gate chain.
- Issue forms (bug/feature), pull request template, and repository badges.

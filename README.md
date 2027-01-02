# dsh-test-drive

**在一次性 profile 里装、启动、断言、卸载、清理——把「装一下看看能不能跑」变成可复现的流水线。**

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

[![License](https://img.shields.io/badge/license-Apache--2.0-3366CC?style=flat-square&labelColor=2B3245)](LICENSE) [![npm](https://img.shields.io/npm/v/dsh-test-drive?style=flat-square&labelColor=2B3245&color=CB3837)](https://www.npmjs.com/package/dsh-test-drive) [![CI](https://img.shields.io/github/actions/workflow/status/PerryLink/dsh-test-drive/ci.yml?branch=main&label=CI&style=flat-square&labelColor=2B3245)](https://github.com/PerryLink/dsh-test-drive/actions/workflows/ci.yml) [![dshfind](https://dshfind.com/api/badge/PerryLink/dsh-test-drive?metric=downloads)](https://dshfind.com/plugins/PerryLink/dsh-test-drive?ref=badge) [![Gitee](https://img.shields.io/badge/Gitee-mirror-C71D23?style=flat-square&labelColor=2B3245&logo=gitee)](https://gitee.com/perrylink/dsh-test-drive)

![dsh-test-drive 在 DeepSeek Harness 中的真实工具结果卡片截图](docs/assets/dsh-test-drive-tool-card-2026-12-13.png)

*真实截图（2026-12-13，DSH `dsh-v0.3.0-rc.1`）：Web UI 中 `test_drive` 工具返回的六段流水线报告（`install` / `config` / `smoke` / `capability` / `uninstall` / `cleanup`，判定 `pass`）。*


### 装完后第一句试试

> 用 `test_drive` 在一次性隔离 `DSH_HOME` 里试驾 `dsh-click`，并汇报六段流水线（`install` / `config` / `smoke` / `capability` / `uninstall` / `cleanup`）结果。

## 简介

`dsh-test-drive` 是面向 DeepSeek Harness 插件的隔离式安装冒烟实测流水线：每次运行都在独立 `mkdtemp` 临时根（一次性 `DSH_HOME`、一次性工作区与重定向 pnpm store）内完成安装、配置核对、无头启动、可选能力断言、卸载与隔离清理，宿主机 `~/.dsh` 全程不被读写，最终输出 `schema: "dsh-test-drive/v1"` 结构化记录。

## 快速上手

1. 在 DeepSeek Harness 中安装 `dsh-test-drive`：

```sh
dsh plugin --profile web add dsh-test-drive
```

2. 重启 profile 并确认挂载生效：

```sh
# macOS / Linux
dsh --profile web --dump-config | grep -A3 'id: test-drive'
# Windows PowerShell
dsh --profile web --dump-config | Select-String -Pattern 'id: test-drive' -Context 0,3
```

3. 对单个 npm 包、GitHub 仓库或本地目录发起隔离试驾（对话中直接说：`用 test_drive 在隔离环境里试驾 dsh-click 并汇报六段流水线结果`）：

```text
test_drive({ target: "dsh-click" })
```

## 核心能力

- **六段可复现流水线**：依次执行 `install`（`dsh plugin add`）→ `config`（`--dump-config` 核对 patch 层）→ `smoke`（无头启动并扫描 loader 失败标记）→ `capability`（可选工具/命令调用断言）→ `uninstall`（`dsh plugin remove`）→ `cleanup`（`dry-run` → 隔离改名 → 删除）。
- **单测与批量矩阵**：单目标用 `test_drive`（支持 `background: true`），批量用 `/testdrive <targets...>` 跑 `drive-batch` 后台任务并产出 JSON + Markdown 矩阵（`tdm_...`），回查用 `drive_report`。
- **机器可读契约**：输出 `dsh-test-drive/v1` 记录（含各阶段状态、退出码、耗时、脱敏尾部输出与总判定 `pass` / `fail` / `partial` / `unknown`），可直接被 `dsh-score` 消费。

## 工作原理

![dsh-test-drive 隔离舱与六段流水线架构图](docs/assets/dsh-test-drive-flow-v5-light.svg)

每次试驾都会以 `dsh-test-drive-` 前缀创建受控临时根并登记在活跃所有权表中，子进程继承剥离凭据后的环境变量（仅转发 `forwardEnv` 显式点名的变量名），无论成功、失败、超时还是中止，均在 `finally` 阶段经隔离改名与重试删除清空临时目录。

## 命令、工具与界面

| 入口 | 类型 | 说明 |
| :--- | :--- | :--- |
| `test_drive` | 模型工具 | 对单个目标运行六段隔离流水线，返回 `dsh-test-drive/v1` 记录或后台 `jobId` |
| `/testdrive <targets...>` | 斜杠命令 | 批量驱动多个目标并产出兼容矩阵 ID（`tdm_...`） |
| `drive_report` | 模型工具 | 按 ID 读取单次记录（`tdr_...`）、矩阵（`tdm_...`）或最新矩阵 |

## 配置

完整 19 项配置键及超时阈值见 [docs/configuration.md](docs/configuration.md)。

| 键 | 默认值 | 说明 |
| :--- | :--- | :--- |
| `profileName` | `headless` | 一次性 `DSH_HOME` 内初始化的 profile 模板 |
| `dshBin` | `""` | `dsh` 可执行文件绝对路径覆盖（为空时自动探测 `PATH`） |
| `headlessTask` | `"Reply with exactly: ok"` | 引导冒烟阶段的一句任务（为空时跳过） |
| `forwardEnv` | `[]` | 转发给子进程的环境变量**名**列表（值永不落日志） |
| `allowBuilds` | `true` | 在临时 profile 中放行被拦截的 git `prepare` 构建并重试安装 |
| `capability.enabled` | `false` | 是否启用工具/命令能力断言阶段 |
| `capability.expect` | `""` | 能力断言期望匹配的输出子串（不区分大小写） |
| `keepTempDirs` | `false` | 失败时保留临时目录供取证（保留后由用户自行清理） |

## 安全边界、权限与已知限制

- **宿主零触碰**：宿主机真实 `~/.dsh` 永不被读写（记录中 `isolation.hostHomeTouched` 恒为 `false`）；清理阶段只删除本插件登记的 `dsh-test-drive-` 目录。
- **凭据剥离与脱敏**：子进程默认剥离宿主凭据；日志与报告经纯函数脱敏，屏蔽令牌、URL 凭据与临时根绝对路径。
- **Launcher 限制**：DSH Desktop 的 `dsh.CMD` 策略性拒绝第二次 headless 启动，请将 `dshBin` 指向 npm/pnpm 安装的 `dsh` CLI 或普通 Node 入口。
- **权限声明**：`fs:read`、`fs:write`、`subprocess:spawn`、`storage:read`、`storage:write`、`network:inherit`、`native-code:none`。

## 兼容性

<!-- automd:compat -->
DSH `>=0.4.0-rc.1 <0.5.0-0`（已对齐 `0.4.1-alpha.1` 与 PTC 默认模式）· Node `^24.22.3 || >=26.13.1` · 最近核验 `dsh-v0.4.1-alpha.1`（2026-12-29）
<!-- /automd:compat -->

<!-- automd:npm-downloads -->
> npm 累计下载量：**14,518**（2026-08-17 至 2026-12-21，[官方 API 核验](https://api.npmjs.org/downloads/point/2026-08-17:2026-12-21/dsh-test-drive)；npm 官方口径，含 CI/镜像/爬虫）
<!-- /automd:npm-downloads -->

## 扩展与进阶

- 开启 `capability.enabled: true` 并配置 `forwardEnv: [DEEPSEEK_API_KEY]`，可验证目标插件的工具或斜杠命令不仅能挂载，还能在真实会话中完成一次端到端调用。
- 与 `dsh-score` 共用同一 profile 存储域时，`dsh-score` 会自动读取 `test_drive` 域中的实测结果作为安装维度证据。

## FAQ

- **会修改我真实的 `~/.dsh` 吗？** 不会，所有安装与卸载均在独立 `mkdtemp` 临时根中进行。
- **没有 `storageDomain` 时还能运行吗？** 可以，`test_drive` 照常运行并返回结果，仅禁用持久化与 `drive_report` 回查。
- **缺少 `DEEPSEEK_API_KEY` 会导致能力断言失败吗？** 不会，缺少密钥时 `capability` 阶段标记为 `skipped`，不计为失败。

## 生态与互操作

`dsh-test-drive` 属于 PerryLink DSH 插件家族，为 `dsh-score` 提供可验证的安装维度实测证据；全家族 99 款插件目录见 [docs/family.md](docs/family.md)。

## 开发与许可证

```sh
pnpm install
pnpm run check
```

许可证：[Apache-2.0](LICENSE)。

<!-- automd:footer -->
© PerryLink · [GitHub](https://github.com/PerryLink/dsh-test-drive) · [Gitee](https://gitee.com/perrylink/dsh-test-drive) · [npm](https://www.npmjs.com/package/dsh-test-drive)
<!-- /automd:footer -->

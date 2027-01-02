# dsh-test-drive

**在一次性 profile 裡安裝、啟動、斷言、卸載、清理——把「裝一下看看能不能跑」變成可複現的流水線。**

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

![dsh-test-drive 在 DeepSeek Harness 中的真實工具結果卡片截圖](docs/assets/dsh-test-drive-tool-card-2026-12-13.png)

*真實截圖（2026-12-13，DSH `dsh-v0.3.0-rc.1`）：Web UI 中 `test_drive` 工具回傳的六段流水線報告（`install` / `config` / `smoke` / `capability` / `uninstall` / `cleanup`，判定 `pass`）。*

## 簡介

`dsh-test-drive` 是面向 DeepSeek Harness 插件的隔離式安裝冒煙實測流水線：每次執行都在獨立 `mkdtemp` 暫存根目錄（一次性 `DSH_HOME`、一次性工作區與重導向 pnpm store）內完成安裝、配置核對、無頭啟動、可選能力斷言、卸載與隔離清理，宿主機 `~/.dsh` 全程不被讀寫，最終輸出 `schema: "dsh-test-drive/v1"` 結構化記錄。

## 快速上手

1. 在 DeepSeek Harness 中安裝 `dsh-test-drive`：

```sh
dsh plugin --profile web add dsh-test-drive
```

2. 重啟 profile 並確認掛載生效：

```sh
# macOS / Linux
dsh --profile web --dump-config | grep -A3 'id: test-drive'
# Windows PowerShell
dsh --profile web --dump-config | Select-String -Pattern 'id: test-drive' -Context 0,3
```

3. 對單個 npm 套件、GitHub 倉庫或本地目錄發起隔離試駕：

```text
test_drive({ target: "dsh-click" })
```

## 核心能力

- **六段可複現流水線**：依序執行 `install`（`dsh plugin add`）→ `config`（`--dump-config` 核對 patch 層）→ `smoke`（無頭啟動並掃描 loader 失敗標記）→ `capability`（可選工具/命令呼叫斷言）→ `uninstall`（`dsh plugin remove`）→ `cleanup`（`dry-run` → 隔離改名 → 刪除）。
- **單測與批次矩陣**：單目標用 `test_drive`（支援 `background: true`），批次用 `/testdrive <targets...>` 跑 `drive-batch` 背景任務並產出 JSON + Markdown 矩陣（`tdm_...`），回查用 `drive_report`。
- **機器可讀契約**：輸出 `dsh-test-drive/v1` 記錄（含各階段狀態、退出碼、耗時、脫敏尾部輸出與總判定 `pass` / `fail` / `partial` / `unknown`），可直接被 `dsh-score` 消費。

## 工作原理

![dsh-test-drive 隔離艙與六段流水線架構圖](docs/assets/dsh-test-drive-flow-v5-light.svg)

每次試駕都會以 `dsh-test-drive-` 前綴建立受控暫存根並登記在活躍所有權表中，子程序繼承剝離憑證後的環境變數（僅轉發 `forwardEnv` 顯式點名的變數名），無論成功、失敗、逾時或中止，均在 `finally` 階段經隔離改名與重試刪除清空暫存目錄。

## 命令、工具與介面

| 入口 | 類型 | 說明 |
| :--- | :--- | :--- |
| `test_drive` | 模型工具 | 對單個目標執行六段隔離流水線，回傳 `dsh-test-drive/v1` 記錄或背景 `jobId` |
| `/testdrive <targets...>` | 斜線命令 | 批次驅動多個目標並產出相容矩陣 ID（`tdm_...`） |
| `drive_report` | 模型工具 | 按 ID 讀取單次記錄（`tdr_...`）、矩陣（`tdm_...`）或最新矩陣 |

## 配置

完整 19 項配置鍵與逾時閾值見 [docs/configuration.md](docs/configuration.md)。

| 鍵 | 預設值 | 說明 |
| :--- | :--- | :--- |
| `profileName` | `headless` | 一次性 `DSH_HOME` 內初始化的 profile 範本 |
| `dshBin` | `""` | `dsh` 可執行檔絕對路徑覆蓋（為空時自動偵測 `PATH`） |
| `headlessTask` | `"Reply with exactly: ok"` | 引導冒煙階段的一句任務（為空時略過） |
| `forwardEnv` | `[]` | 轉發給子程序的環境變數**名**清單（值永不落日誌） |
| `allowBuilds` | `true` | 在暫存 profile 中放行被攔截的 git `prepare` 建置並重試安裝 |
| `capability.enabled` | `false` | 是否啟用工具/命令能力斷言階段 |
| `capability.expect` | `""` | 能力斷言期望符合的輸出子字串（不分大小寫） |
| `keepTempDirs` | `false` | 失敗時保留暫存目錄供取證（保留後由使用者自行清理） |

## 安全邊界、權限與已知限制

- **宿主零觸碰**：宿主機真實 `~/.dsh` 永不被讀寫（記錄中 `isolation.hostHomeTouched` 恆為 `false`）；清理階段只刪除本插件登記的 `dsh-test-drive-` 目錄。
- **憑證剝離與脫敏**：子程序預設剝離宿主憑證；日誌與報告經純函式脫敏，屏蔽權杖、URL 憑證與暫存根絕對路徑。
- **Launcher 限制**：DSH Desktop 的 `dsh.CMD` 策略性拒絕第二次 headless 啟動，請將 `dshBin` 指向 npm/pnpm 安裝的 `dsh` CLI 或一般 Node 入口。
- **權限聲明**：`fs:read`、`fs:write`、`subprocess:spawn`、`storage:read`、`storage:write`、`network:inherit`、`native-code:none`。

## 相容性

- DeepSeek Harness：`>=0.3.0-rc.4 <0.4.0-0 || >=0.4.0-alpha.1 <0.5.0-0`（已對齊 `0.4.1-alpha.1` 與 PTC 預設模式）
- Node.js：`^24.22.3 || >=26.13.1`

## 擴展與進階

- 開啟 `capability.enabled: true` 並配置 `forwardEnv: [DEEPSEEK_API_KEY]`，可驗證目標插件的工具或斜線命令在真實會話中完成端到端呼叫。
- 與 `dsh-score` 共用同一 profile 儲存域時，`dsh-score` 會自動讀取 `test_drive` 域中的實測結果作為安裝維度證據。

## FAQ

- **會修改我真實的 `~/.dsh` 嗎？** 不會，所有安裝與卸載均在獨立 `mkdtemp` 暫存根中進行。
- **沒有 `storageDomain` 時還能執行嗎？** 可以，`test_drive` 照常執行並回傳結果，僅停用持久化與 `drive_report` 回查。
- **缺少 `DEEPSEEK_API_KEY` 會導致能力斷言失敗嗎？** 不會，缺少金鑰時 `capability` 階段標記為 `skipped`，不計為失敗。

## 生態與互操作

`dsh-test-drive` 屬於 PerryLink DSH 插件家族，為 `dsh-score` 提供可驗證的安裝維度實測證據；全家族插件目錄見 [docs/family.md](docs/family.md)。

## 開發與授權條款

```sh
pnpm install
pnpm run check
```

授權條款：[Apache-2.0](LICENSE)。

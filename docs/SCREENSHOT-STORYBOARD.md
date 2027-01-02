# dsh-test-drive Screenshot Storyboard

用于指导市场卡片与多语种 README 真实截图复拍，保留既有 `docs/assets/dsh-test-drive-tool-card-2026-12-13.png` 与 `docs/assets/dsh-test-drive-flow-v5-light.svg`。

## 画面 1：六段隔离试驾结果卡片（主图）
- **画幅**：1440×900，DSH Web UI 浅色主题。
- **触发动作**：调用 `test_drive({ target: "dsh-click" })`。
- **关键元素**：`install` / `config` / `smoke` / `capability` / `uninstall` / `cleanup` 六段状态、退出码、耗时、`isolation.hostHomeTouched: false` 与总判定 `pass`。
- **脱敏检查**：确认临时根绝对路径与环境变量值均已脱敏。

## 画面 2：批量兼容矩阵报告
- **画幅**：1440×900。
- **触发动作**：执行 `/testdrive dsh-click dsh-score` 后调用 `drive_report`。
- **关键元素**：矩阵 ID（`tdm_...`）、多目标阶段对比表与整体通过率。

## 画面 3：隔离清理确认
- **画幅**：1440×900。
- **触发动作**：展示 `cleanup` 阶段明细（`dry-run` → 隔离改名 → 删除确认）。
- **关键元素**：确认 `dsh-test-drive-` 临时目录零残留且宿主 `~/.dsh` 未被触碰。

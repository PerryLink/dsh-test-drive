# 装机试驾（dsh-test-drive）

在一次性 profile 里装、启动、断言、卸载、清理——把「装一下看看能不能跑」变成可复现的六段隔离流水线。

## 为什么值得装

- **六段可复现流水线**：自动串行执行 `install` → `config` → `smoke` → `capability`（可选）→ `uninstall` → `cleanup`，输出结构化 `dsh-test-drive/v1` 报告。
- **宿主零触碰**：每次试驾独占独立 `mkdtemp` 临时根（一次性 `DSH_HOME`、工作区与重定向 pnpm store），宿主机真实 `~/.dsh` 全程不被读写（`isolation.hostHomeTouched` 恒为 `false`）。
- **单目标与批量兼容矩阵**：支持 `test_drive` 单测与 `/testdrive <targets...>` 后台批量矩阵（`tdm_...`），并通过 `drive_report` 回查历史结果。
- **凭据剥离与脱敏**：子进程默认剥离宿主凭据（仅转发 `forwardEnv` 显式点名的变量名），报告自动脱敏令牌与临时路径。

## 装完立刻试

```text
test_drive({ target: "dsh-click" })
```

或在对话中直接让助手在隔离环境里试驾任意 npm 包、GitHub 仓库或本地插件目录。

## 推荐搭配

与 `dsh-score` 共用同一 profile 存储域时，`dsh-score` 会自动读取 `test_drive` 实测结果作为安装维度证据。

完整文档与配置见 `README.md` 与 `docs/configuration.md`。

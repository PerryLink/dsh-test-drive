# dsh-test-drive 完整配置参考

所有配置键均可选，非法值在加载期显式失败。在 profile patch 的 `config` 对象中按需覆盖即可。

| 键 | 默认值 | 说明 |
| :--- | :--- | :--- |
| `profileName` | `headless` | 每次一次性 `DSH_HOME` 内初始化的 profile 模板（base + headless bundles） |
| `dshBin` | `""` | `dsh` 可执行文件绝对路径覆盖；为空则自动探测 `PATH`（Windows 下解析 npm `.cmd`/`.bat` shim） |
| `headlessTask` | `"Reply with exactly: ok"` | 引导冒烟阶段的一句任务；为空则跳过该阶段 |
| `forwardEnv` | `[]` | 转发进测试 profile 子进程的环境变量**名称**（绝不转发值，值永不落日志） |
| `allowBuilds` | `true` | 在测试 profile 中放行被拦截的 git `prepare` 构建并重试一次安装 |
| `installTimeoutMs` | `600000` | `dsh plugin add` 阶段超时（毫秒） |
| `configTimeoutMs` | `60000` | `--dump-config` 阶段超时（毫秒） |
| `smokeTimeoutMs` | `300000` | headless 引导冒烟阶段超时（毫秒） |
| `capabilityTimeoutMs` | `300000` | 能力断言任务超时（毫秒） |
| `capability.enabled` | `false` | 是否运行能力断言阶段（注册 → 调用 → 观察到） |
| `capability.kind` | `tool` | 断言对象类型：`tool` 或 `command` |
| `capability.name` | `""` | 工具或命令名称（不带前导 `/`） |
| `capability.args` | `""` | 调用参数文本（工具 JSON 参数或命令参数） |
| `capability.expect` | `""` | 期望出现在观察输出中的字面量（不区分大小写子串） |
| `uninstallTimeoutMs` | `120000` | `dsh plugin remove` 阶段超时（毫秒） |
| `outputTailBytes` | `8000` | 每阶段记录的脱敏输出尾部上限（字节） |
| `keepTempDirs` | `false` | 失败时保留临时目录供取证（保留后需手动清理） |
| `maxBatchTargets` | `20` | `/testdrive` 单批最大目标数 |
| `batchConcurrency` | `1` | 批并发度（默认串行以避免 pnpm store 争用） |

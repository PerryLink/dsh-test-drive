# dsh-test-drive

**使い捨てプロファイル内でインストール・起動・検証・アンインストール・清掃まで一括実行——「とりあえず入れて試す」を再現可能なパイプラインへ。**

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

![DeepSeek Harness Web UI の dsh-test-drive 実ツールカード画面](docs/assets/dsh-test-drive-tool-card-2026-12-13.png)

*実画面（2026-12-13、DSH `dsh-v0.3.0-rc.1`）：`test_drive` ツールが返した 6 段階パイプライン報告（`install` / `config` / `smoke` / `capability` / `uninstall` / `cleanup`、判定 `pass`）。*

## 概要

`dsh-test-drive` は DeepSeek Harness プラグイン向けの隔離インストール・スモーク検証パイプラインです。実行ごとに独立した `mkdtemp` 一時ルート（使い捨て `DSH_HOME`・作業ディレクトリ・リダイレクト済み pnpm store）でインストール、設定確認、ヘッドレス起動、任意の機能アサーション、アンインストール、隔離清掃を行い、ホストの `~/.dsh` には一切触れず `schema: "dsh-test-drive/v1"` レコードを出力します。

## クイックスタート

1. DeepSeek Harness に `dsh-test-drive` をインストールします：

```sh
dsh plugin --profile web add dsh-test-drive
```

2. プロファイルを再読み込みし、マウントを確認します：

```sh
# macOS / Linux
dsh --profile web --dump-config | grep -A3 'id: test-drive'
# Windows PowerShell
dsh --profile web --dump-config | Select-String -Pattern 'id: test-drive' -Context 0,3
```

3. 単一の npm パッケージ・GitHub リポジトリ・ローカルディレクトリに対し隔離試運転を実行します：

```text
test_drive({ target: "dsh-click" })
```

## 主な機能

- **6 段階の再現可能なパイプライン**：`install`（`dsh plugin add`）→ `config`（`--dump-config` で patch 層検証）→ `smoke`（ヘッドレス起動・loader エラー走査）→ `capability`（任意のツール／コマンド検証）→ `uninstall`（`dsh plugin remove`）→ `cleanup`（dry-run → 隔離リネーム → 削除）。
- **単体実行とバッチマトリクス**：単体は `test_drive`（`background: true` 対応）、一括は `/testdrive <targets...>` で `drive-batch` ジョブを実行して JSON + Markdown マトリクス（`tdm_...`）を生成し、`drive_report` で参照できます。
- **機械可読コントラクト**：各段階の状態・終了コード・所要時間・マスク済み出力末尾・総合判定（`pass` / `fail` / `partial` / `unknown`）を含む `dsh-test-drive/v1` レコードを出力し、`dsh-score` がそのまま利用できます。

## 仕組み

![dsh-test-drive の隔離サンドボックスと 6 段階パイプライン構成図](docs/assets/dsh-test-drive-flow-v5-light.svg)

各実行は `dsh-test-drive-` 接頭辞の管理下にある一時ルートを作成して所有権レジストリに登録します。子プロセスには資格情報を除去した環境（`forwardEnv` で明示した変数名のみ転送）を渡し、成功・失敗・タイムアウト・中断にかかわらず `finally` で隔離リネームと再試行削除を行います。

## コマンド・ツール・UI

| エントリ | 種別 | 説明 |
| :--- | :--- | :--- |
| `test_drive` | モデルツール | 単一対象に 6 段階隔離パイプラインを実行し `dsh-test-drive/v1` または `jobId` を返す |
| `/testdrive <targets...>` | スラッシュコマンド | 複数対象を一括試運転し互換マトリクス ID（`tdm_...`）を返す |
| `drive_report` | モデルツール | 保存済みの単体記録（`tdr_...`）、マトリクス（`tdm_...`）、または最新マトリクスを取得 |

## 設定

全 19 項目の設定キーとタイムアウト閾値は [docs/configuration.md](docs/configuration.md) を参照してください。

| キー | 既定値 | 説明 |
| :--- | :--- | :--- |
| `profileName` | `headless` | 使い捨て `DSH_HOME` 内で初期化するプロファイルテンプレート |
| `dshBin` | `""` | `dsh` 実行ファイルの明示パス（空なら `PATH` から自動検出） |
| `headlessTask` | `"Reply with exactly: ok"` | ヘッドレス起動スモーク時に実行するプロンプト（空でスキップ） |
| `forwardEnv` | `[]` | 子プロセスへ転送する環境変数**名**の一覧（値はログに出力しない） |
| `allowBuilds` | `true` | 一時プロファイル内でブロックされた git `prepare` ビルドを許可し再試行 |
| `capability.enabled` | `false` | 任意のツール／コマンド能力アサーション段階を有効化 |
| `capability.expect` | `""` | 能力アサーション出力に含めるべき期待部分文字列（大文字小文字不問） |
| `keepTempDirs` | `false` | 失敗時に解析用として一時ディレクトリを保持（後始末は利用者側） |

## セキュリティ境界・権限・既知の制限

- **ホストプロファイル非変更**：実環境の `~/.dsh` は一切読み書きされません（`isolation.hostHomeTouched` は常に `false`）。清掃は登録済み `dsh-test-drive-` ディレクトリのみ対象です。
- **資格情報の除去とマスク**：子プロセス環境から資格情報を剥がし、レポートではトークン・URL 資格情報・一時パスをマスクします。
- **Launcher 制限**：DSH Desktop の `dsh.CMD` は 2 重ヘッドレス起動を拒否するため、`dshBin` には npm/pnpm 経由の `dsh` CLI を指定してください。
- **宣言権限**：`fs:read`、`fs:write`、`subprocess:spawn`、`storage:read`、`storage:write`、`network:inherit`、`native-code:none`。

## 互換性

- DeepSeek Harness：`>=0.3.0-rc.4 <0.4.0-0 || >=0.4.0-alpha.1 <0.5.0-0`（`0.4.1-alpha.1` および PTC 既定モード対応）
- Node.js：`^24.22.3 || >=26.13.1`

## 拡張と応用

- `capability.enabled: true` と `forwardEnv: [DEEPSEEK_API_KEY]` を有効にすると、対象プラグインのツールやスラッシュコマンドが実セッションで完走するまで検証できます。
- 同一プロファイルで `dsh-score` と併用すると、`dsh-score` が `test_drive` ドメインの実測記録を自動的にインストール根拠として取り込みます。

## FAQ

- **実環境の `~/.dsh` は変更されますか？** いいえ。すべて独立した `mkdtemp` 一時ルート内で完結します。
- **`storageDomain` が無くても動作しますか？** はい。永続化と `drive_report` 参照のみ無効になり、試運転自体は完了します。
- **`DEEPSEEK_API_KEY` が無いと失敗しますか？** いいえ。`capability` 段階は `fail` ではなく `skipped` になります。

## エコシステムと相互運用

`dsh-test-drive` は PerryLink DSH プラグインファミリーの一員で、`dsh-score` に検証済みのインストール根拠を供給します。一覧は [docs/family.md](docs/family.md) を参照してください。

## 開発とライセンス

```sh
pnpm install
pnpm run check
```

ライセンス：[Apache-2.0](LICENSE)。

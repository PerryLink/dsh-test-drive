# dsh-test-drive

**일회용 프로필에서 설치, 부팅, 검증, 제거, 정리까지 — "일단 설치해서 돌려보자"를 재현 가능한 파이프라인으로 바꿉니다.**

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

![DeepSeek Harness Web UI의 dsh-test-drive 실제 도구 결과 카드](docs/assets/dsh-test-drive-tool-card-2026-12-13.png)

*실제 캡처(2026-12-13, DSH `dsh-v0.3.0-rc.1`): `test_drive` 도구가 반환한 6단계 파이프라인 보고서(`install` / `config` / `smoke` / `capability` / `uninstall` / `cleanup`, 판정 `pass`).*

## 개요

`dsh-test-drive`는 DeepSeek Harness 플러그인을 위한 격리형 설치·스모크 시운전 파이프라인입니다. 매 실행마다 독립된 `mkdtemp` 임시 루트(일회용 `DSH_HOME`, 임시 작업 공간, 리디렉션된 pnpm store) 안에서 설치, 설정 확인, 헤드리스 부팅, 선택적 기능 단언, 제거 및 격리 정리를 수행하며 호스트 `~/.dsh`에는 전혀 접근하지 않고 `schema: "dsh-test-drive/v1"` 레코드를 출력합니다.

## 빠른 시작

1. DeepSeek Harness 프로필에 `dsh-test-drive`를 설치합니다:

```sh
dsh plugin --profile web add dsh-test-drive
```

2. 프로필을 다시 불러와 마운트를 확인합니다:

```sh
# macOS / Linux
dsh --profile web --dump-config | grep -A3 'id: test-drive'
# Windows PowerShell
dsh --profile web --dump-config | Select-String -Pattern 'id: test-drive' -Context 0,3
```

3. 단일 npm 패키지, GitHub 저장소 또는 로컬 디렉터리에 대해 격리 시운전을 실행합니다:

```text
test_drive({ target: "dsh-click" })
```

## 핵심 기능

- **6단계 재현 가능 파이프라인**: `install`(`dsh plugin add`) → `config`(`--dump-config` 패치 검증) → `smoke`(헤드리스 부팅 및 로더 오류 스캔) → `capability`(선택적 도구/명령 단언) → `uninstall`(`dsh plugin remove`) → `cleanup`(dry-run → 격리 이름 변경 → 삭제).
- **단일 실행 및 일괄 매트릭스**: 단일 대상은 `test_drive`(`background: true` 지원), 일괄 대상은 `/testdrive <targets...>`로 `drive-batch` 백그라운드 작업을 돌려 JSON + Markdown 매트릭스(`tdm_...`)를 생성하고 `drive_report`로 조회합니다.
- **기계 판독 계약**: 단계별 상태, 종료 코드, 소요 시간, 마스킹된 출력 꼬리, 최종 판정(`pass` / `fail` / `partial` / `unknown`)을 담은 `dsh-test-drive/v1` 레코드를 출력해 `dsh-score`가 바로 소비할 수 있습니다.

## 작동 방식

![dsh-test-drive 격리 샌드박스 및 6단계 파이프라인 아키텍처](docs/assets/dsh-test-drive-flow-v5-light.svg)

각 실행은 `dsh-test-drive-` 접두사의 임시 루트를 생성해 활성 소유권 레지스트리에 등록합니다. 자식 프로세스에는 자격 증명이 제거된 환경(`forwardEnv`에 명시된 변수명만 전달)을 넘기며, 성공·실패·타임아웃·중단 여부와 관계없이 `finally` 단계에서 격리 이름 변경 후 재시도 삭제를 수행합니다.

## 명령, 도구 및 UI

| 진입점 | 유형 | 설명 |
| :--- | :--- | :--- |
| `test_drive` | 모델 도구 | 단일 대상에 6단계 격리 파이프라인 실행(`dsh-test-drive/v1` 또는 `jobId` 반환) |
| `/testdrive <targets...>` | 슬래시 명령 | 여러 대상을 일괄 시운전하고 호환성 매트릭스 ID(`tdm_...`) 반환 |
| `drive_report` | 모델 도구 | 저장된 단일 기록(`tdr_...`), 매트릭스(`tdm_...`) 또는 최신 매트릭스 조회 |

## 설정

전체 19개 설정 키와 단계별 제한 시간은 [docs/configuration.md](docs/configuration.md)를 참고하세요.

| 키 | 기본값 | 설명 |
| :--- | :--- | :--- |
| `profileName` | `headless` | 일회용 `DSH_HOME` 내부에 초기화할 프로필 템플릿 |
| `dshBin` | `""` | `dsh` 실행 파일 절대 경로 지정(비어 있으면 `PATH` 자동 탐색) |
| `headlessTask` | `"Reply with exactly: ok"` | 헤드리스 스모크 부팅 시 실행할 프롬프트(비어 있으면 건너뜀) |
| `forwardEnv` | `[]` | 자식 프로세스로 전달할 환경 변수 **이름** 목록(값은 로그에 기록되지 않음) |
| `allowBuilds` | `true` | 임시 프로필에서 차단된 git `prepare` 빌드를 허용하고 설치 재시도 |
| `capability.enabled` | `false` | 선택적 도구/명령 기능 단언 단계 활성화 여부 |
| `capability.expect` | `""` | 기능 단언 출력에서 기대하는 부분 문자열(대소문자 구분 없음) |
| `keepTempDirs` | `false` | 실패 시 분석을 위해 임시 디렉터리 유지(사용자가 직접 정리) |

## 보안 경계, 권한 및 알려진 제한 사항

- **호스트 프로필 무접촉**: 실제 `~/.dsh`는 절대 읽거나 쓰지 않습니다(`isolation.hostHomeTouched`는 항상 `false`). 정리는 등록된 `dsh-test-drive-` 디렉터리만 대상으로 합니다.
- **자격 증명 제거 및 마스킹**: 자식 프로세스 환경에서 자격 증명을 제거하고, 보고서에서 토큰·URL 자격 증명·임시 경로를 마스킹합니다.
- **런처 제한**: DSH Desktop의 `dsh.CMD`는 두 번째 헤드리스 실행을 거부하므로 `dshBin`은 npm/pnpm으로 설치된 `dsh` CLI를 가리켜야 합니다.
- **선언된 권한**: `fs:read`, `fs:write`, `subprocess:spawn`, `storage:read`, `storage:write`, `network:inherit`, `native-code:none`.

## 호환성

- DeepSeek Harness: `>=0.3.0-rc.4 <0.4.0-0 || >=0.4.0-alpha.1 <0.5.0-0`(`0.4.1-alpha.1` 및 PTC 기본 모드 정렬)
- Node.js: `^24.22.3 || >=26.13.1`

## 확장 및 고급 활용

- `capability.enabled: true`와 `forwardEnv: [DEEPSEEK_API_KEY]`를 설정하면 대상 플러그인의 도구·슬래시 명령이 실제 세션에서 끝까지 동작하는지 검증할 수 있습니다.
- 같은 프로필 스토리지 도메인에서 `dsh-score`와 함께 쓰면 `dsh-score`가 `test_drive` 실측 기록을 설치 차원 근거로 자동 활용합니다.

## FAQ

- **실제 `~/.dsh`를 수정하나요?** 아니요. 모든 설치와 제거는 독립 `mkdtemp` 임시 루트 안에서만 이루어집니다.
- **`storageDomain`이 없어도 실행되나요?** 네. 영구 저장과 `drive_report` 조회만 비활성화되고 시운전 결과는 정상 반환됩니다.
- **`DEEPSEEK_API_KEY`가 없으면 실패하나요?** 아니요. `capability` 단계가 `fail` 대신 `skipped`로 기록됩니다.

## 생태계 및 상호운용성

`dsh-test-drive`는 PerryLink DSH 플러그인 패밀리의 일부로 `dsh-score`에 검증된 설치 근거를 제공합니다. 전체 목록은 [docs/family.md](docs/family.md)를 확인하세요.

## 개발 및 라이선스

```sh
pnpm install
pnpm run check
```

라이선스: [Apache-2.0](LICENSE).

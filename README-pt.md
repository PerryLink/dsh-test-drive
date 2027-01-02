# dsh-test-drive

**Instale, inicialize, valide, desinstale e limpe dentro de um perfil descartável — transformando «vamos ver se instala» em um pipeline reproduzível.**

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

[![License](https://img.shields.io/badge/license-Apache--2.0-3366CC?style=flat-square&labelColor=2B3245)](LICENSE) [![npm](https://img.shields.io/npm/v/dsh-test-drive?style=flat-square&labelColor=2B3245&color=CB3837)](https://www.npmjs.com/package/dsh-test-drive) [![CI](https://img.shields.io/github/actions/workflow/status/PerryLink/dsh-test-drive/ci.yml?branch=main&label=CI&style=flat-square&labelColor=2B3245)](https://github.com/PerryLink/dsh-test-drive/actions/workflows/ci.yml) [![dshfind](https://dshfind.com/api/badge/PerryLink/dsh-test-drive?metric=downloads)](https://dshfind.com/plugins/PerryLink/dsh-test-drive?ref=badge) [![Gitee](https://img.shields.io/badge/Gitee-mirror-C71D23?style=flat-square&labelColor=2B3245&logo=gitee)](https://gitee.com/perrylink/dsh-test-drive)

![dsh-test-drive real tool-result card in DeepSeek Harness Web UI](docs/assets/dsh-test-drive-tool-card-2026-12-13.png)

*Captura real (2026-12-13, DSH `dsh-v0.3.0-rc.1`): cartão de ferramenta `test_drive` exibindo um relatório de pipeline em seis etapas (`install` / `config` / `smoke` / `capability` / `uninstall` / `cleanup`, veredito `pass`).*

## Visão geral

`dsh-test-drive` executa testes isolados de instalação e fumaça para plugins do DeepSeek Harness. Cada alvo é executado em uma raiz `mkdtemp` limpa (`DSH_HOME` descartável, workspace descartável e store pnpm redirecionado) sem tocar no seu `~/.dsh` real, emitindo um registro estruturado `schema: "dsh-test-drive/v1"` para ferramentas downstream.

## Início rápido

1. Instale o `dsh-test-drive` no seu perfil do DeepSeek Harness:

```sh
dsh plugin --profile web add dsh-test-drive
```

2. Recarregue o perfil e verifique se o plugin foi montado:

```sh
dsh --profile web --dump-config | grep -A3 'id: test-drive'
# Windows PowerShell
dsh --profile web --dump-config | Select-String 'id: test-drive'
```

3. Execute um test drive isolado em um pacote npm, repositório GitHub ou diretório local:

```text
test_drive({ target: "dsh-click" })
```

## Principais recursos

- **Pipeline determinístico em seis etapas**: executa `install` (`dsh plugin add`) → `config` (verificação de patch com `--dump-config`) → `smoke` (boot headless + varredura de falhas de carga) → `capability` (asserção opcional de ferramenta/comando) → `uninstall` (`dsh plugin remove`) → `cleanup` (dry-run → renomeação em quarentena → exclusão).
- **Alvo único e matriz em lote**: use `test_drive` para execuções individuais (suporta `background: true`), `/testdrive <targets...>` para matrizes em lote (`tdm_...`) e `drive_report` para inspecionar resultados armazenados.
- **Contrato legível por máquina**: gera registros `dsh-test-drive/v1` com status por etapa, códigos de saída, durações, trechos finais redigidos e vereditos (`pass` / `fail` / `partial` / `unknown`) consumíveis pelo `dsh-score`.

## Como funciona

![dsh-test-drive isolated sandbox and six-stage pipeline diagram](docs/assets/dsh-test-drive-flow-v5-light.svg)

Cada execução aloca uma raiz temporária própria `dsh-test-drive-` rastreada em um registro ativo de propriedade. Subprocessos recebem um ambiente sem credenciais (repassando apenas os *nomes* das variáveis listadas em `forwardEnv`), e o manipulador `finally` coloca em quarentena e remove os diretórios temporários próprios em caso de sucesso, falha, timeout ou cancelamento.

## Comandos, ferramentas e interface

| Entrada | Tipo | Descrição |
| :--- | :--- | :--- |
| `test_drive` | Ferramenta de modelo | Executa o pipeline isolado de seis etapas em um alvo; retorna um registro `dsh-test-drive/v1` ou `jobId` em segundo plano |
| `/testdrive <targets...>` | Comando slash | Executa testes em lote para múltiplos alvos e retorna um ID de matriz (`tdm_...`) |
| `drive_report` | Ferramenta de modelo | Recupera uma execução armazenada (`tdr_...`), matriz (`tdm_...`) ou a matriz mais recente |

## Configuração

Consulte [docs/configuration.md](docs/configuration.md) para todas as 19 chaves de configuração e tempos limite por etapa.

| Chave | Padrão | Descrição |
| :--- | :--- | :--- |
| `profileName` | `headless` | Modelo de perfil inicializado dentro de cada `DSH_HOME` descartável |
| `dshBin` | `""` | Caminho explícito para o executável `dsh` (detectado automaticamente no `PATH` quando vazio) |
| `headlessTask` | `"Reply with exactly: ok"` | Prompt executado no smoke headless (vazio pula a etapa) |
| `forwardEnv` | `[]` | *Nomes* de variáveis de ambiente encaminhadas a processos filhos (valores nunca registrados) |
| `allowBuilds` | `true` | Permite builds git `prepare` bloqueados no perfil descartável e tenta novamente uma vez |
| `capability.enabled` | `false` | Ativa a etapa opcional de asserção de ferramenta/comando |
| `capability.expect` | `""` | Literal sem distinção de maiúsculas esperado na saída observada |
| `keepTempDirs` | `false` | Mantém diretórios temporários em caso de falha para perícia (limpeza manual) |

## Limites de segurança, permissões e limitações conhecidas

- **Zero mutação do perfil host**: seu `~/.dsh` real nunca é lido ou escrito (`isolation.hostHomeTouched` é sempre `false`); a limpeza afeta apenas diretórios registrados sob `dsh-test-drive-`.
- **Remoção de credenciais e redação**: processos filhos herdam ambientes limpos; relatórios redigem tokens, credenciais de URL e caminhos temporários.
- **Nota sobre o launcher Desktop**: o `dsh.CMD` do DSH Desktop impede iniciar um segundo host headless; aponte `dshBin` para uma CLI `dsh` instalada via npm/pnpm.
- **Permissões declaradas**: `fs:read`, `fs:write`, `subprocess:spawn`, `storage:read`, `storage:write`, `network:inherit`, `native-code:none`.

## Compatibilidade

<!-- automd:compat -->
DSH `>=0.4.0-rc.1 <0.5.0-0` · Node `>=24.9.0 <25 || >=26.13.1` · Última verificação em `dsh-v0.4.0-rc.1` (2026-12-24)
<!-- /automd:compat -->

<!-- automd:npm-downloads -->
> Downloads acumulados no npm: **14,518** (2026-08-17 a 2026-12-21, [API oficial](https://api.npmjs.org/downloads/point/2026-08-17:2026-12-21/dsh-test-drive); contagem bruta do npm incl. CI/espelhos/bots)
<!-- /automd:npm-downloads -->

## Extensões e uso avançado

- Ative `capability.enabled: true` com `forwardEnv: [DEEPSEEK_API_KEY]` para validar de ponta a ponta que a ferramenta ou comando slash de um plugin funciona em uma sessão persistida.
- Compartilhe um perfil com o `dsh-score` para que ele consuma automaticamente os registros de `test_drive` na dimensão de sucesso de instalação.

## FAQ

- **Ele modifica meu `~/.dsh` real?** Não; toda execução usa uma raiz `mkdtemp` isolada.
- **O que acontece se `storageDomain` não estiver disponível?** As execuções continuam com sucesso e retornam a saída completa, com a persistência desativada de forma limpa.
- **A falta de `DEEPSEEK_API_KEY` faz a execução falhar?** Não; a etapa `capability` é marcada como `skipped` em vez de `fail`.

## Ecossistema e interoperabilidade

`dsh-test-drive` faz parte da família de plugins PerryLink DSH e fornece evidências verificadas de instalação para o `dsh-score`. Veja [docs/family.md](docs/family.md) para o catálogo completo de 99 plugins.

## Desenvolvimento e licença

```sh
pnpm install
pnpm run check
```

Licença: [Apache-2.0](LICENSE).

<!-- automd:footer -->
© PerryLink · [GitHub](https://github.com/PerryLink/dsh-test-drive) · [Gitee](https://gitee.com/perrylink/dsh-test-drive) · [npm](https://www.npmjs.com/package/dsh-test-drive)
<!-- /automd:footer -->

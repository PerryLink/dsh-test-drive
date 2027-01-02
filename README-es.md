# dsh-test-drive

**Instala, arranca, verifica, desinstala y limpia dentro de un perfil desechable: convierte «veamos si se instala» en una canalización reproducible.**

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

[![License](https://img.shields.io/badge/license-Apache--2.0-3366CC?style=flat-square&labelColor=2B3245)](LICENSE) [![npm](https://img.shields.io/npm/v/dsh-test-drive?style=flat-square&labelColor=2B3245&color=CB3837)](https://www.npmjs.com/package/dsh-test-drive) [![CI](https://img.shields.io/github/actions/workflow/status/PerryLink/dsh-test-drive/ci.yml?branch=main&label=CI&style=flat-square&labelColor=2B3245)](https://github.com/PerryLink/dsh-test-drive/actions/workflows/ci.yml) [![dshfind](https://dshfind.com/api/badge/PerryLink/dsh-test-drive?metric=downloads)](https://dshfind.com/plugins/PerryLink/dsh-test-drive?ref=badge) [![Gitee](https://img.shields.io/badge/Gitee-mirror-C71D23?style=flat-square&labelColor=2B3245&logo=gitee)](https://gitee.com/perrylink/dsh-test-drive)

![dsh-test-drive real tool-result card in DeepSeek Harness Web UI](docs/assets/dsh-test-drive-tool-card-2026-12-13.png)

*Captura real (2026-12-13, DSH `dsh-v0.3.0-rc.1`): tarjeta de herramienta `test_drive` mostrando el informe de canalización de seis etapas (`install` / `config` / `smoke` / `capability` / `uninstall` / `cleanup`, veredicto `pass`).*

## Descripción general

`dsh-test-drive` ejecuta pruebas aisladas de instalación y arranque para plugins de DeepSeek Harness. Cada objetivo se ejecuta dentro de una raíz `mkdtemp` nueva (`DSH_HOME` desechable, espacio de trabajo desechable y almacén pnpm redirigido) sin tocar tu `~/.dsh` real, emitiendo un registro estructurado `schema: "dsh-test-drive/v1"` para herramientas posteriores.

## Inicio rápido

1. Instala `dsh-test-drive` en tu perfil de DeepSeek Harness:

```sh
dsh plugin --profile web add dsh-test-drive
```

2. Recarga el perfil y verifica que el plugin esté montado:

```sh
dsh --profile web --dump-config | grep -A3 'id: test-drive'
# Windows PowerShell
dsh --profile web --dump-config | Select-String 'id: test-drive'
```

3. Ejecuta una prueba aislada sobre un paquete npm, repositorio de GitHub o directorio local:

```text
test_drive({ target: "dsh-click" })
```

## Capacidades principales

- **Canalización determinista de seis etapas**: ejecuta `install` (`dsh plugin add`) → `config` (verificación de parche con `--dump-config`) → `smoke` (arranque headless + escaneo de fallos de carga) → `capability` (aserción opcional de herramienta/comando) → `uninstall` (`dsh plugin remove`) → `cleanup` (simulacro → renombrado en cuarentena → eliminación).
- **Objetivo único y matriz por lotes**: usa `test_drive` para ejecuciones individuales (admite `background: true`), `/testdrive <targets...>` para matrices por lotes (`tdm_...`) y `drive_report` para inspeccionar resultados almacenados.
- **Contrato legible por máquina**: genera registros `dsh-test-drive/v1` con estado por etapa, códigos de salida, duraciones, colas de salida redactadas y veredictos (`pass` / `fail` / `partial` / `unknown`) consumibles por `dsh-score`.

## Cómo funciona

![dsh-test-drive isolated sandbox and six-stage pipeline diagram](docs/assets/dsh-test-drive-flow-v5-light.svg)

Cada ejecución asigna una raíz temporal propia `dsh-test-drive-` registrada en un inventario activo de propiedad. Los subprocesos reciben un entorno sin credenciales (reenviando únicamente los *nombres* de variables listados en `forwardEnv`), y el manejador `finally` pone en cuarentena y elimina los directorios temporales propios en caso de éxito, fallo, tiempo agotado o cancelación.

## Comandos, herramientas e interfaz

| Entrada | Tipo | Descripción |
| :--- | :--- | :--- |
| `test_drive` | Herramienta de modelo | Ejecuta la canalización aislada de seis etapas en un objetivo; devuelve un registro `dsh-test-drive/v1` o un `jobId` en segundo plano |
| `/testdrive <targets...>` | Comando de barra | Ejecuta pruebas por lotes sobre múltiples objetivos y devuelve un ID de matriz (`tdm_...`) |
| `drive_report` | Herramienta de modelo | Recupera una ejecución almacenada (`tdr_...`), una matriz (`tdm_...`) o la última matriz |

## Configuración

Consulta [docs/configuration.md](docs/configuration.md) para ver las 19 claves de configuración y los tiempos límite por etapa.

| Clave | Predeterminado | Descripción |
| :--- | :--- | :--- |
| `profileName` | `headless` | Plantilla de perfil inicializada dentro de cada `DSH_HOME` desechable |
| `dshBin` | `""` | Ruta explícita al ejecutable `dsh` (se detecta automáticamente en `PATH` si está vacío) |
| `headlessTask` | `"Reply with exactly: ok"` | Prompt ejecutado durante el smoke headless (vacío omite la prueba) |
| `forwardEnv` | `[]` | *Nombres* de variables de entorno reenviadas a subprocesos (los valores nunca se registran) |
| `allowBuilds` | `true` | Permite compilaciones git `prepare` bloqueadas en el perfil desechable y reintenta una vez |
| `capability.enabled` | `false` | Activa la etapa opcional de aserción de herramienta/comando |
| `capability.expect` | `""` | Literal sin distinción de mayúsculas esperado en la salida observada |
| `keepTempDirs` | `false` | Conserva directorios temporales tras fallos para análisis forense (limpieza manual) |

## Límites de seguridad, permisos y limitaciones conocidas

- **Cero mutación del perfil host**: nunca se lee ni escribe tu `~/.dsh` real (`isolation.hostHomeTouched` es siempre `false`); la limpieza solo toca directorios registrados bajo `dsh-test-drive-`.
- **Eliminación de credenciales y redacción**: los subprocesos heredan entornos depurados; los informes redactan tokens, credenciales en URL y rutas temporales raíz.
- **Nota sobre el lanzador de escritorio**: `dsh.CMD` de DSH Desktop bloquea iniciar un segundo host headless; apunta `dshBin` a un CLI `dsh` instalado con npm/pnpm.
- **Permisos declarados**: `fs:read`, `fs:write`, `subprocess:spawn`, `storage:read`, `storage:write`, `network:inherit`, `native-code:none`.

## Compatibilidad

<!-- automd:compat -->
DSH `>=0.4.0-rc.1 <0.5.0-0` · Node `>=24.9.0 <25 || >=26.13.1` · Última verificación en `dsh-v0.4.0-rc.1` (2026-12-24)
<!-- /automd:compat -->

<!-- automd:npm-downloads -->
> Descargas acumuladas en npm: **14,518** (2026-08-17 a 2026-12-21, [API oficial](https://api.npmjs.org/downloads/point/2026-08-17:2026-12-21/dsh-test-drive); conteo bruto de npm incl. CI/espejos/bots)
<!-- /automd:npm-downloads -->

## Extensiones y uso avanzado

- Activa `capability.enabled: true` con `forwardEnv: [DEEPSEEK_API_KEY]` para verificar que la herramienta o comando de barra de un plugin funciona de extremo a extremo en una sesión persistida.
- Comparte un perfil con `dsh-score` para que ingiera automáticamente los registros de `test_drive` en su dimensión de éxito de instalación.

## FAQ

- **¿Toca alguna vez mi `~/.dsh` real?** No; cada ejecución usa una raíz `mkdtemp` aislada.
- **¿Qué ocurre si falta `storageDomain`?** Las ejecuciones siguen teniendo éxito y devuelven la salida completa, con la persistencia desactivada limpiamente.
- **¿Falla la ejecución si falta `DEEPSEEK_API_KEY`?** No; la etapa `capability` se marca como `skipped` en lugar de `fail`.

## Ecosistema e interoperabilidad

`dsh-test-drive` forma parte de la familia de plugins PerryLink DSH y aporta evidencia verificada de instalación a `dsh-score`. Consulta [docs/family.md](docs/family.md) para ver el catálogo completo de 99 plugins.

## Desarrollo y licencia

```sh
pnpm install
pnpm run check
```

Licencia: [Apache-2.0](LICENSE).

<!-- automd:footer -->
© PerryLink · [GitHub](https://github.com/PerryLink/dsh-test-drive) · [Gitee](https://gitee.com/perrylink/dsh-test-drive) · [npm](https://www.npmjs.com/package/dsh-test-drive)
<!-- /automd:footer -->

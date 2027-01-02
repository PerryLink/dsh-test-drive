# dsh-test-drive

**Installieren, starten, prüfen, deinstallieren und aufräumen in einem Wegwerf-Profil – aus „mal sehen, ob es sich installieren lässt“ wird eine reproduzierbare Pipeline.**

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

![Echter dsh-test-drive-Werkzeugkarten-Screenshot in der DeepSeek Harness Web UI](docs/assets/dsh-test-drive-tool-card-2026-12-13.png)

*Echter Screenshot (2026-12-13, DSH `dsh-v0.3.0-rc.1`): `test_drive`-Karte mit sechsstufigem Pipeline-Bericht (`install` / `config` / `smoke` / `capability` / `uninstall` / `cleanup`, Urteil `pass`).*

## Überblick

`dsh-test-drive` führt isolierte Installations- und Smoke-Testläufe für DeepSeek-Harness-Plugins aus. Jeder Lauf arbeitet in einem eigenen `mkdtemp`-Temporärverzeichnis (Wegwerf-`DSH_HOME`, eigener Workspace, umgeleiteter pnpm-Store), ohne Ihr echtes `~/.dsh` anzutasten, und gibt strukturierte `schema: "dsh-test-drive/v1"`-Datensätze aus.

## Schnellstart

1. Installieren Sie `dsh-test-drive` in Ihrem DeepSeek-Harness-Profil:

```sh
dsh plugin --profile web add dsh-test-drive
```

2. Laden Sie das Profil neu und prüfen Sie die Einbindung:

```sh
# macOS / Linux
dsh --profile web --dump-config | grep -A3 'id: test-drive'
# Windows PowerShell
dsh --profile web --dump-config | Select-String -Pattern 'id: test-drive' -Context 0,3
```

3. Starten Sie eine isolierte Testfahrt für ein npm-Paket, GitHub-Repo oder lokales Verzeichnis:

```text
test_drive({ target: "dsh-click" })
```

## Kernfunktionen

- **Sechsstufige deterministische Pipeline**: `install` (`dsh plugin add`) → `config` (`--dump-config`-Prüfung) → `smoke` (Headless-Start + Loader-Fehlerscan) → `capability` (optionale Tool-/Befehlsprüfung) → `uninstall` (`dsh plugin remove`) → `cleanup` (Dry-Run → Quarantäne-Umbenennung → Löschung).
- **Einzellauf & Batch-Matrix**: `test_drive` für einzelne Ziele (`background: true` unterstützt), `/testdrive <targets...>` für Batch-Matrizen (`tdm_...`) und `drive_report` zum Abruf gespeicherter Ergebnisse.
- **Maschinenlesbarer Vertrag**: Erzeugt `dsh-test-drive/v1`-Datensätze (Status, Exit-Codes, Laufzeiten, bereinigte Ausgaben, Urteil `pass` / `fail` / `partial` / `unknown`), direkt nutzbar durch `dsh-score`.

## Funktionsweise

![Architekturdiagramm der isolierten dsh-test-drive-Sandbox und sechsstufigen Pipeline](docs/assets/dsh-test-drive-flow-v5-light.svg)

Jeder Lauf legt ein registriertes `dsh-test-drive-`-Temporärverzeichnis an. Kindprozesse erhalten eine von Zugangsdaten bereinigte Umgebung (nur die in `forwardEnv` genannten Variablen*namen* werden durchgereicht); der `finally`-Block räumt bei Erfolg, Fehler, Timeout oder Abbruch zuverlässig per Quarantäne und Wiederholungslöschung auf.

## Befehle, Werkzeuge & Oberfläche

| Eintrag | Typ | Beschreibung |
| :--- | :--- | :--- |
| `test_drive` | Modell-Tool | Führt die sechsstufige isolierte Pipeline auf einem Ziel aus (`dsh-test-drive/v1` oder `jobId`) |
| `/testdrive <targets...>` | Slash-Befehl | Testet mehrere Ziele im Batch und liefert eine Matrix-ID (`tdm_...`) |
| `drive_report` | Modell-Tool | Liest einen gespeicherten Lauf (`tdr_...`), eine Matrix (`tdm_...`) oder die neueste Matrix |

## Konfiguration

Alle 19 Konfigurationsschlüssel und Stufen-Timeouts finden Sie in [docs/configuration.md](docs/configuration.md).

| Schlüssel | Standard | Beschreibung |
| :--- | :--- | :--- |
| `profileName` | `headless` | Profilvorlage im jeweiligen Wegwerf-`DSH_HOME` |
| `dshBin` | `""` | Expliziter Pfad zur `dsh`-Binärdatei (leer = Suche über `PATH`) |
| `headlessTask` | `"Reply with exactly: ok"` | Prompt für den Headless-Smoke-Start (leer überspringt) |
| `forwardEnv` | `[]` | An Kindprozesse weitergereichte Umgebungsvariablen-*Namen* (Werte nie im Log) |
| `allowBuilds` | `true` | Erlaubt blockierte git-`prepare`-Builds im Temporärprofil und wiederholt die Installation |
| `capability.enabled` | `false` | Aktiviert die optionale Tool-/Befehls-Fähigkeitsprüfung |
| `capability.expect` | `""` | Erwartete Teilzeichenkette in der Fähigkeitsausgabe (Groß-/Kleinschreibung ignoriert) |
| `keepTempDirs` | `false` | Behält Temporärverzeichnisse bei Fehlern zur Analyse (manuelle Bereinigung) |

## Sicherheitsgrenzen, Berechtigungen & bekannte Einschränkungen

- **Keine Änderung am Host-Profil**: Ihr echtes `~/.dsh` wird weder gelesen noch geschrieben (`isolation.hostHomeTouched` ist stets `false`).
- **Bereinigte Umgebung & Redaktion**: Zugangsdaten werden entfernt; Berichte schwärzen Tokens, URL-Credentials und temporäre Pfade.
- **Desktop-Launcher-Hinweis**: `dsh.CMD` von DSH Desktop blockiert einen zweiten Headless-Start; setzen Sie `dshBin` auf eine per npm/pnpm installierte `dsh`-CLI.
- **Deklarierte Berechtigungen**: `fs:read`, `fs:write`, `subprocess:spawn`, `storage:read`, `storage:write`, `network:inherit`, `native-code:none`.

## Kompatibilität

- DeepSeek Harness: `>=0.3.0-rc.4 <0.4.0-0 || >=0.4.0-alpha.1 <0.5.0-0` (abgestimmt auf `0.4.1-alpha.1` und PTC-Modus)
- Node.js: `^24.22.3 || >=26.13.1`

## Erweiterungen & Fortgeschrittene Nutzung

- Mit `capability.enabled: true` und `forwardEnv: [DEEPSEEK_API_KEY]` prüfen Sie End-to-End, dass Tools oder Slash-Befehle in einer echten Sitzung laufen.
- Teilen Sie ein Profil mit `dsh-score`, damit `dsh-score` die `test_drive`-Nachweise automatisch für die Installationsdimension übernimmt.

## FAQ

- **Wird mein echtes `~/.dsh` verändert?** Nein; jeder Lauf nutzt ein isoliertes `mkdtemp`-Verzeichnis.
- **Funktioniert es ohne `storageDomain`?** Ja; Läufe liefern volle Ergebnisse, nur Persistenz und `drive_report` werden deaktiviert.
- **Führt ein fehlender `DEEPSEEK_API_KEY` zum Fehlschlag?** Nein; `capability` wird als `skipped` statt `fail` markiert.

## Ökosystem & Interoperabilität

`dsh-test-drive` gehört zur PerryLink-DSH-Plugin-Familie und liefert `dsh-score` verifizierte Installationsnachweise. Gesamtkatalog siehe [docs/family.md](docs/family.md).

## Entwicklung & Lizenz

```sh
pnpm install
pnpm run check
```

Lizenz: [Apache-2.0](LICENSE).

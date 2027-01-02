# dsh-test-drive

**Installez, démarrez, vérifiez, désinstallez et nettoyez dans un profil jetable : transformez « essayons de l'installer » en un pipeline reproductible.**

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

![Carte réelle de résultat d'outil dsh-test-drive dans DeepSeek Harness Web UI](docs/assets/dsh-test-drive-tool-card-2026-12-13.png)

*Capture réelle (2026-12-13, DSH `dsh-v0.3.0-rc.1`) : carte `test_drive` affichant le rapport en six étapes (`install` / `config` / `smoke` / `capability` / `uninstall` / `cleanup`, verdict `pass`).*

## Présentation

`dsh-test-drive` exécute des essais isolés d'installation et de démarrage pour les plugins DeepSeek Harness. Chaque cible s'exécute dans une racine temporaire `mkdtemp` dédiée (`DSH_HOME` jetable, espace de travail isolé, store pnpm redirigé) sans jamais toucher votre vrai `~/.dsh`, et émet un enregistrement structuré `schema: "dsh-test-drive/v1"`.

## Démarrage rapide

1. Installez `dsh-test-drive` dans votre profil DeepSeek Harness :

```sh
dsh plugin --profile web add dsh-test-drive
```

2. Rechargez le profil et vérifiez le montage :

```sh
# macOS / Linux
dsh --profile web --dump-config | grep -A3 'id: test-drive'
# Windows PowerShell
dsh --profile web --dump-config | Select-String -Pattern 'id: test-drive' -Context 0,3
```

3. Lancez un essai isolé sur un paquet npm, un dépôt GitHub ou un dossier local :

```text
test_drive({ target: "dsh-click" })
```

## Capacités clés

- **Pipeline déterministe en six étapes** : `install` (`dsh plugin add`) → `config` (vérification `--dump-config`) → `smoke` (démarrage headless + scan d'erreurs loader) → `capability` (assertion optionnelle d'outil/commande) → `uninstall` (`dsh plugin remove`) → `cleanup` (dry-run → renommage en quarantaine → suppression).
- **Essai unitaire et matrice par lot** : utilisez `test_drive` pour une cible (`background: true` pris en charge), `/testdrive <targets...>` pour une matrice JSON + Markdown (`tdm_...`), et `drive_report` pour consulter l'historique.
- **Contrat lisible par machine** : produit des enregistrements `dsh-test-drive/v1` (statuts, codes de sortie, durées, sorties expurgées, verdict `pass` / `fail` / `partial` / `unknown`) directement consommables par `dsh-score`.

## Fonctionnement

![Schéma du bac à sable isolé et du pipeline en six étapes dsh-test-drive](docs/assets/dsh-test-drive-flow-v5-light.svg)

Chaque exécution alloue une racine temporaire préfixée `dsh-test-drive-` suivie dans un registre de propriété. Les sous-processus reçoivent un environnement dépouillé des secrets (seuls les *noms* listés dans `forwardEnv` sont transmis) et le bloc `finally` met en quarantaine puis supprime les répertoires temporaires en toutes circonstances.

## Commandes, outils et interface

| Entrée | Type | Description |
| :--- | :--- | :--- |
| `test_drive` | Outil modèle | Exécute le pipeline isolé en six étapes sur une cible (`dsh-test-drive/v1` ou `jobId`) |
| `/testdrive <targets...>` | Commande slash | Teste un lot de cibles et renvoie un ID de matrice (`tdm_...`) |
| `drive_report` | Outil modèle | Lit une exécution (`tdr_...`), une matrice (`tdm_...`) ou la dernière matrice |

## Configuration

Voir [docs/configuration.md](docs/configuration.md) pour les 19 clés et délais d'expiration.

| Clé | Valeur par défaut | Description |
| :--- | :--- | :--- |
| `profileName` | `headless` | Modèle de profil initialisé dans chaque `DSH_HOME` jetable |
| `dshBin` | `""` | Chemin explicite vers l'exécutable `dsh` (détection `PATH` si vide) |
| `headlessTask` | `"Reply with exactly: ok"` | Invite exécutée lors du test headless (ignorée si vide) |
| `forwardEnv` | `[]` | *Noms* des variables d'environnement transmises aux sous-processus (valeurs jamais journalisées) |
| `allowBuilds` | `true` | Autorise les builds git `prepare` bloqués dans le profil temporaire et réessaie |
| `capability.enabled` | `false` | Active l'étape optionnelle d'assertion d'outil/commande |
| `capability.expect` | `""` | Sous-chaîne attendue dans la sortie de capacité (insensible à la casse) |
| `keepTempDirs` | `false` | Conserve les répertoires temporaires en cas d'échec pour analyse |

## Limites de sécurité, permissions et restrictions connues

- **Zéro modification du profil hôte** : votre vrai `~/.dsh` n'est jamais lu ni écrit (`isolation.hostHomeTouched` vaut toujours `false`).
- **Expurgation et nettoyage** : l'environnement enfant est dépourvu de secrets ; les rapports masquent jetons, identifiants URL et chemins temporaires.
- **Note Desktop launcher** : `dsh.CMD` de DSH Desktop bloque un second hôte headless ; pointez `dshBin` vers une CLI `dsh` installée via npm/pnpm.
- **Permissions déclarées** : `fs:read`, `fs:write`, `subprocess:spawn`, `storage:read`, `storage:write`, `network:inherit`, `native-code:none`.

## Compatibilité

- DeepSeek Harness : `>=0.3.0-rc.4 <0.4.0-0 || >=0.4.0-alpha.1 <0.5.0-0` (aligné sur `0.4.1-alpha.1` et mode PTC)
- Node.js : `^24.22.3 || >=26.13.1`

## Extensions et usage avancé

- Activez `capability.enabled: true` avec `forwardEnv: [DEEPSEEK_API_KEY]` pour vérifier de bout en bout l'appel réel d'un outil ou d'une commande slash.
- Partagez un profil avec `dsh-score` afin que ce dernier importe automatiquement les résultats `test_drive` comme preuve d'installation.

## FAQ

- **Modifie-t-il mon vrai `~/.dsh` ?** Non ; chaque essai tourne dans une racine `mkdtemp` isolée.
- **Fonctionne-t-il sans `storageDomain` ?** Oui ; les résultats sont renvoyés normalement, seule la persistance et `drive_report` sont désactivés.
- **L'absence de `DEEPSEEK_API_KEY` fait-elle échouer l'essai ?** Non ; l'étape `capability` est marquée `skipped` et non `fail`.

## Écosystème et interopérabilité

`dsh-test-drive` fait partie de la famille PerryLink DSH et fournit des preuves d'installation vérifiées à `dsh-score`. Catalogue complet dans [docs/family.md](docs/family.md).

## Développement et licence

```sh
pnpm install
pnpm run check
```

Licence : [Apache-2.0](LICENSE).

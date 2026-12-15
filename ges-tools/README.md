# GES Tools

Tous mes userscripts Geschool, GESPlanning, SharePoint et Outlook regroupés dans un seul script Tampermonkey.
Les anciens scripts séparés restent dans `scripts-scolarite/` pour mémoire.

## Installation (une seule fois)
1. Dans Tampermonkey, désactiver (ou supprimer) les 12 anciens scripts.
2. Ouvrir ce lien dans Chrome, puis cliquer sur « Installer » :
   https://raw.githubusercontent.com/Owlynn/TamperMonkeyScripts/main/ges-tools/dist/ges-tools.user.js

Ensuite, Tampermonkey vérifie lui-même les mises à jour à cette adresse. Pour forcer : Tableau de bord > GES Tools > « Vérifier les mises à jour ».

## Utilisation
- Un bouton rond **GES** apparaît en bas à droite, seulement sur les sites concernés.
- Il ouvre un menu qui ne montre que les outils de la page en cours (Geschool, GESPlanning, SharePoint ou Outlook).
- Cliquer sur un outil ouvre sa fenêtre ; recliquer la ferme. `–` réduit la fenêtre, `×` la ferme.
- Une fenêtre laissée ouverte se rouvre après un rechargement : les reprises automatiques (contrôle des notes, export des groupes) continuent donc de marcher.
- « Planifier les partiels » écoute GESPlanning dès le chargement (pour récupérer la session), même fenêtre fermée.

## Modifier ou ajouter un outil (sans rien installer)
1. Sur github.com, ouvrir le fichier de l'outil dans `ges-tools/modules/`, cliquer sur le crayon, modifier, puis « Commit changes ».
   Pour un nouvel outil : « Add file > Create new file » dans `ges-tools/modules/`, en recopiant le bloc `==GXModule==` d'un autre module.
2. GitHub reconstruit `dist/ges-tools.user.js` tout seul en une minute environ (onglet « Actions » pour suivre ; une croix rouge = erreur à corriger).
3. Tampermonkey récupère la nouvelle version à sa prochaine vérification.

Ne pas modifier `dist/ges-tools.user.js` à la main : il est réécrit à chaque build.

## Organisation
- `modules/` : un fichier par outil, avec en tête le bloc `==GXModule==` (id, nom, groupe, adresses, `@early`, `@xlsx`).
- `core/ui.css` : le design commun. `core/gx.js` : le lanceur (bouton, menu, fenêtres).
- `build.js` : assemble le tout (lancé par GitHub, `.github/workflows/build-ges-tools.yml`).

### Classes du design commun
| Classe | Usage |
|---|---|
| `gx-section` | bloc de formulaire |
| `gx-row`, `gx-field`, `gx-grid` | mise en page des champs |
| `gx-status` | ligne d'état (en gras, fond violet clair) |
| `gx-log` | journal (police mono) ; lignes `is-err`, `is-warn` |
| `gx-actions` | barre de boutons en bas |
| `gx-btn` + `is-primary` / `is-success` / `is-ghost` | boutons |
| `gx-table` | tableaux |

### Fonctions disponibles dans un module (objet `GX`)
- `GX.panel({ title, wide })` : crée la fenêtre standard, renvoie `{ root, body }`.
- `GX.checkList(box, noms)` : cases à cocher (écoles…), renvoie une fonction qui liste les cases.
- `GX.logLine(box, texte, 'err' | 'warn')` : ajoute une ligne au journal.
- `GX.toast(message, erreur)` : petite notification.
- `GX.onOpen(fn)` : pour un module `@early`, code à lancer à l'ouverture de la fenêtre.

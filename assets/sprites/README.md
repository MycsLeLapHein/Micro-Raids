# Sprites

Un fichier par élément, nommé par son identifiant. Pour remplacer un visuel, déposez un fichier du même nom (`.png` ou `.svg`) ; un PNG l'emporte sur le SVG.

| Fichiers | Usage | Taille conseillée |
| --- | --- | --- |
| `bouchon`, `pyrobic`, `elastika`, `docseve`, `klick`, `trombo`, `lanciers`, `tireurs`, `sapeurs`, `porteurs` | Champions et troupes, regardent vers la droite | carré |
| `cafard`, `moisissure`, `limace`, `moustique`, `soldat`, `mite`, `scarabee`, `araignee`, `guepe` | Ennemis et boss, regardent vers la gauche | carré |
| `base`, `gisement-vis`, `gisement-resine` | Éléments de la carte | carré |
| `batiment-fonderie`, `batiment-caserne`, `batiment-pile`, `batiment-labo`, `batiment-radar` | Bâtiments dans la maison | carré |
| `carte-evier`, `carte-potager`, `carte-grenier` (à ajouter) | Fond de carte complet (`evier` = le tiroir) | 4800 × 3600 |
| `fond-evier`, `fond-potager`, `fond-grenier` (à ajouter) | Fond de combat | 960 × 660 |

La position des obstacles est définie dans `src/data/maps.ts`.

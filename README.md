# Micro-Raids : La Cité-Atelier

MVP d'un Idle / AFK Gacha Auto-Battler à l'échelle de 3 cm. React, TypeScript, Tailwind CSS et Canvas 2D, sans backend.

**Jouer :** https://mycslelaphein.github.io/Micro-Raids/

## Lancer en local

```bash
npm install
npm run dev     # serveur de développement
npm test        # moteur de combat, économie, gacha, sauvegarde
npm run build   # dist/index.html, un seul fichier ouvrable par double-clic
```

Chaque `push` sur `main` teste, construit et republie le jeu (`.github/workflows/deploy.yml`).

## Architecture

```
assets/sprites/     SVG remplaçables (même nom de fichier, .png accepté)
src/data/           champions, troupes, bâtiments, biomes, équilibrage
src/game/           logique pure : économie, AFK, gacha, synergies, sauvegarde
src/game/combat/    moteur de combat auto, sans dépendance à l'écran
src/render/         dessin Canvas 2D
src/store/          état de partie et enchaînement des combats
src/ui/             React : ressources, combat, 5 onglets, popup « Récolte AFK »
tests/              tests Vitest
```

## Règles du MVP

- Combats 100 % automatiques, ultime déclenchée à 100 % de jauge, vitesses x1 / x2 / x4.
- Placement sur une grille 3x3 (arrière, milieu, avant), 5 Champions maximum.
- Synergies : 2 unités d'une faction +10 % PV/ATK, 3 +20 %. Un type de troupe déployé compte pour 1 si un Champion de sa faction est présent.
- Gains hors-ligne calculés depuis la dernière sauvegarde, plafonnés à 12 h.
- Sauvegarde automatique dans `localStorage` (propre à chaque appareil et navigateur).
- Après une défaite en progression automatique, l'escouade recule d'un niveau.

Les réglages d'équilibrage sont dans `src/data/balance.ts` et `src/data/biomes.ts`.

## Contenu P1

Cuivre et Chitine, Labo-Bocal (3 recherches), Radar-Trombone (ouvre le Grenier, ennemis rares), Sapeurs-Pétards, Porteurs de Butin, équipement (4 emplacements, 4 raretés, 3 sets, forge) et le Grenier avec la Guêpe Mutante.

## Pas encore là (P2)

Garage, Congélateur, Rat-Roi et Aspirateur-Robot.

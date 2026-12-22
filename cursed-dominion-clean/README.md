# CURSED DOMINION — Echoes of the Veil

A Cursed Dominion adaptation built on the open-source **Veilspire** browser RPG engine by Lunaneco.

## Play
https://chris21-cloud.github.io/elite-cuts/cursed-dominion-clean/

## What this build includes
The original Veilspire game systems and world are retained as the foundation:
- Procedural 3D fantasy valley with castle, village, ruins and cavern
- Third-person exploration, swimming, flight and lock-on combat
- Spells, enemies, boss encounter, quests and dialogue
- Equipment, crafting, inventory and progression
- North-up world map/minimap with player, quest, treasure and enemy markers
- Weather, day/night cycle, ambient audio and world effects
- PC keyboard/mouse controls and mobile touch controls
- Local browser save data

Cursed Dominion branding has been added while preserving the original world layout and gameplay foundation. Future expansion can add original cursed shrines, rift events, anime character styles, weapons, bosses and story chapters without losing the map.

## Run locally
Requirements: Node.js 22.12+ (or supported Node 20.19+) and npm.

```bash
npm ci
npm run dev
```

Production build:
```bash
npm run build
```

## GitHub Pages
The repository-level workflow builds this folder with Vite and deploys the generated `dist/` directory. In the repository Settings → Pages, set the publishing source to **GitHub Actions**.

## Upstream project and license
This project includes source code adapted from **Veilspire** by **Lunaneco**:
https://github.com/Lunaneco/veilspire

Veilspire is released under the MIT License. The original MIT license and third-party notices are retained in this folder. This adaptation is independent and is not affiliated with or endorsed by the original author. Please preserve the upstream copyright and license notices when redistributing.

The upstream repository's optional promotional MP4 files were not copied; they are not needed to run the game.

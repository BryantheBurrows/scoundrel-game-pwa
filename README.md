# Scoundrel

**A card-based dungeon crawl with three ways to face the dark.**

Explore a dungeon on your own, or challenge the Warden in two local demo modes. Choose your cards before their values are revealed, then watch the battle unfold with animated artwork and synthesized sound.

## Play

Play online at [Scoundrel on GitHub Pages](https://bryantheburrows.github.io/Scoundrel-game/).

Open [index.html](index.html) in a modern browser with JavaScript enabled. No installation, account, server, or build step is required. All three modes run locally; Dungeon Duel and Cursed Rooms are demos against a fictional opponent, not online multiplayer.

Use the mode selector to switch between games. Illustrated cards show their suit and category while keeping their values hidden until the encounter. Solo adventures and demo matches automatically resume in the current browser when local storage is available. New players can choose a guided first fight, which can also be started from **Settings** when a monster is available.

In **Settings**, save or restore a separate solo checkpoint; adjust volume, sound effects, optional ambient music, and spoken boasts; reduce motion or graphics effects; and enable larger text, higher contrast, and colorblind-friendly suit borders. Challenging difficulty starts new solo adventures with 15 health instead of 20. Spanish navigation and core guidance are available as a partial translation; detailed game text remains in English.

Gamepad controls can be enabled in Settings. On a standard controller, use the D-pad or left stick to move focus, A to activate, and B to close a dialog. Left and right adjust focused sliders and menus. Gamepad support depends on browser and controller compatibility.

**Progress** shows achievements, earned titles, and the ten best completed solo scores on this device. These are local records, not an online leaderboard. Optional usage counts are disabled by default, stored only on this device, never sent, and can be cleared in Progress. Clearing browser storage removes saves, settings, and progress. Spoken boasts depend on browser speech support. Google Fonts requires an internet connection; fallback fonts are provided.

**Replay** lets you step through recorded solo game actions without changing the current adventure. You can export replay data, import it on another device, or share a text highlight. Recordings begin when the feature first sees an adventure, store up to 500 actions, and include the shuffled deck, so exported data reveals hidden cards. The most recent completed replay is retained locally. Demo matches are not recorded.

When served over HTTPS or localhost, Scoundrel can be installed from a compatible browser's install menu. Visit once online to cache the game for offline use. Opening the HTML file directly still works, but installation and service-worker caching are unavailable on `file:` URLs.

## Game Modes

### Solo Adventure

Start with 20 health (15 on challenging difficulty) and clear the dungeon. Each newly dealt room has four cards, including a weapon, a monster, and a potion; when cards run out, cards can be copied into new rooms.

- Select a monster and a weapon to reveal their values in battle. The higher value wins; a draw causes no damage. A stronger monster deals the difference in damage.
- Use one potion per room to restore health, up to 20. Choose an equipped weapon or a weapon in the room; fight barehanded when none is available.
- After a fight, select **Next adventure** to deal a fresh room while returning unplayed cards to the deck. You can also complete three encounters and carry a remaining card forward.
- You can avoid a room at its start, but not two rooms in succession. Once the deck is empty, finish the remaining cards in the final room.
- Clear the dungeon to win with your remaining health as your score. If your health reaches zero, your score is the negative sum of the remaining monsters' values.

### Dungeon Duel

Choose the weapon or monster side and face the Warden. Each side picks one hidden card; the higher total wins the round. Potion and Fury each add 2 once per match. Ties award no points, and the first side to win three rounds wins the match.

### Cursed Rooms

The monster sets a hidden card and curse. The explorer can fight, earning 3 points for a victory, 1 for a draw, or 0 for a defeat; retreat earns 1 point without a fight. After the first room, the sides swap. The higher explorer score after two rooms wins.

| Curse | Effect |
| --- | --- |
| Wither | Subtracts 2 from the weapon total. |
| Dread | Adds 1 to the monster total. |
| Thorns | Reduces an explorer's victory to 2 points. |

## Publish On GitHub Pages

1. Push the project files to a GitHub repository.
2. In the repository's **Settings > Pages**, choose **Deploy from a branch**.
3. Select the branch to publish and the `/ (root)` folder, then save. GitHub will provide the site URL once deployment completes.

The included effects bundle and card artwork are static files and must remain alongside the HTML, styles, and scripts.

If uploading files manually, exclude `node_modules`, `.DS_Store`, and `.scoundrel-matches.json` (which can contain private match credentials). These are excluded by `.gitignore` when using Git.

## Publish On Vercel

Import the repository in Vercel and keep the defaults: `vercel.json` rebuilds `effects.bundle.js` and serves the game from the repository root, with the service worker and manifest uncached so updates reach players. `.vercelignore` leaves out the tests and the unused development server.

## Development

Node.js is only needed to run the local server, tests, or rebuild the optional lighting effect. Use Node 20 or newer.

```sh
npm install
npm test
npm run build
npm start
```

The local server defaults to `http://localhost:3000`; set `PORT` to use another port. After changing `effects.jsx`, rebuild its committed browser bundle:

```sh
npm run build:effects
```

The game logic is in `game.js`, the demo match rules are in `multiplayer.js` and `demo-opponent.js`, and the browser interface is in `app.js` and `online.js`. Settings and local progress live in `experience.js` and `progress.js`; `replay.js` validates and replays inputs, `controller.js` handles gamepads, and `locale.js` contains the partial Spanish translations. `server.js` retains a separate match API for development; the current interface does not use it for multiplayer. GitHub Actions runs tests and checks the effects build on Node 20 and 22.

## Credits

The atmospheric lighting is adapted from [Aceternity UI's Spotlight](https://ui.aceternity.com/components/spotlight) and bundled with React. The authorized card artwork in the `assets` directory is included for this demo.

No project-wide license is specified in this repository.
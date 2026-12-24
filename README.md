# Amber Tide

**[Play Amber Tide · Zagraj w Amber Tide](https://claude-enhancement.github.io/amber-tide/)**

![A merchant cog moored at Lübeck’s waterfront](docs/art/home.webp)

It’s May 1372. You have a cog, 2,500 Lübeck shillings and a sealed letter. Trade among eight Baltic ports, hire captains, and decide whether to risk your reputation on a widow’s claim against a powerful merchant.

**English / Polski** — Use **PL** or **EN** in the top bar or any open panel. Your browser remembers the setting. The switch preserves trades, voyages, story choices and saves.

**Po polsku** — Przełącz język przyciskiem **PL** lub **EN** na górnym pasku gry albo w dowolnym oknie. Przeglądarka zapamięta twój wybór. Żeby rozpocząć *Księgę soli*, otwórz list w Lubece lub naciśnij **J**. Zajrzyj do zakładki **Historia → Sztuka**, aby obejrzeć dzieła, które posłużyły za wzór ilustracji portowych.

## First voyage

1. Open the sealed letter in Lübeck to begin *The Salt Ledger*. Decide how to copy an entry from a wartime tax book.
2. Visit the market and buy six loads of salt for the cooper. If you also sign a salt contract, buy enough for both. The harbor clerk fills contracts first.
3. Set sail for Rostock. When you arrive, open the letter again to meet Klaas.

The four chapters lead to four endings. You can keep trading after the case is closed. For a trading victory, earn 120 reputation and reach a net worth of 20,000 shillings. Claim each promotion at the Town Hall.

| Key | Action |
| --- | --- |
| J | Read the letter or revisit your case |
| H | Explore historical notes, art, records and market news |
| M | Trade at the market |
| S | Plan a voyage |
| F | Manage the fleet |
| C | Check contracts |
| L | Read the ledger |
| Space | Pause or resume time |
| Esc | Close a window or open the game menu |

The game autosaves in the current browser and offers one manual save. Saves stay on the host where you play. A different domain, browser or device starts with its own progress.

## History and art

The gallery contains six historical works. Select **History → Art** to compare their details with the imagined waterfronts. The pictures postdate the game’s setting. The port illustrations and story scenes are AI-assisted interpretations. The characters and court case are fictional.

The archive draws on surviving Hanseatic poundage accounts from 1368–71. Prices, distances, ranks and trade bonuses are game rules. [See the artwork and historical sources](SOURCES.md).

## Run locally

Open `docs/index.html` in a browser, or serve the game over HTTP for consistent browser storage.

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory docs
```

Open [localhost on port 8000](http://127.0.0.1:8000/). The game needs no build, dependencies or API keys. Only the outbound reference links need an internet connection.

## Test

With Node.js 20 or newer, run these commands from the project root.

```sh
node test/economy.cjs
node test/site.cjs
node test/language.cjs
```

The tests check cargo accounting, contracts, ship routing, legacy saves, promotions, 16 story paths, nine sea encounters, twelve market changes, Polish translation coverage, and static assets at a GitHub Pages project path.

## Publishing updates

[GitHub Pages](https://claude-enhancement.github.io/amber-tide/) serves the root of the `gh-pages` branch. The game source lives in `docs/` on `main`. Publishing is a separate step, so work in progress on `main` stays out of the live game.

To release a tested version from a clone of this repository, commit the changes on `main` and push them first. In a POSIX shell, run the following from the repository root with a clean working tree.

```sh
git fetch origin main gh-pages &&
git diff --exit-code origin/main -- docs &&
node test/economy.cjs &&
node test/site.cjs &&
node test/language.cjs &&
release=$(git commit-tree origin/main:docs -p origin/gh-pages -m "Publish Amber Tide from $(git rev-parse --short origin/main)") &&
git push origin "$release:refs/heads/gh-pages"
```

Check the [Pages deployment runs](https://github.com/Claude-Enhancement/amber-tide/actions) for the result. If you publish a fork at a different path, change the base URL in `docs/404.html` to match it.

## Project layout

- `docs/engine.js` handles prices, ships, trade routes, seasonal changes, random events and saves.
- `docs/story.js` defines the case, dialogue and consequences.
- `docs/archive.js` holds the historical notes, artwork captions and references.
- `docs/chronicle.js` renders the journal, gallery and history screens.
- `docs/game.js`, `docs/art.js` and `docs/game.css` handle controls, the harbor, the sea chart and layout.
- `docs/locale.js` and `docs/polish.js` translate the interface and saved game text without changing simulation data.
- `docs/art/` and `docs/fonts/` contain the visual assets, soundtrack and typefaces.

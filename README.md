# Amber Tide

**[Play Amber Tide · Zagraj w Amber Tide](https://claude-enhancement.github.io/amber-tide/)**

![A merchant cog moored at Lübeck’s waterfront](docs/art/home.webp)

It’s May 1372. You have a cog, 2,500 Lübeck shillings and a sealed letter. Trade among eight Baltic ports, hire captains, and decide whether to risk your reputation on a widow’s claim against a powerful merchant.

**English / Polski** — Choose the captain’s name, ship name and language on the opening screen. The dice suggest names. **Continue game** keeps your progress and applies any name changes. You can rename the captain and the selected ship later under **Game menu → Captain & ship**. Switch languages with **PL** or **EN** in the top bar or any open panel.

**Po polsku** — Na ekranie startowym wybierz imię kapitana, nazwę statku i język. Przyciski z kostką losują propozycje. Wybierz **Kontynuuj grę**, aby zachować postępy. Nazwy zmienisz także w **Menu gry → Kapitan i statek**. Język możesz przełączyć przyciskiem **PL** lub **EN**. Żeby rozpocząć *Księgę soli*, otwórz list w Lubece lub naciśnij **J**. Zajrzyj do zakładki **Historia → Sztuka**, aby obejrzeć dzieła, które posłużyły za wzór ilustracji portowych.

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

## Saves and privacy

The game stores one autosave, one manual save and your language in first-party cookies. Each cookie has a one-year lifetime from its last write. **New game** replaces the autosave once you confirm and leaves the manual save intact. Open the game on the same site, browser and device to resume. Clearing site data removes your saves. There is no account or cloud sync.

Use fictional names. Saves are compressed and include the names you enter. Browsers send cookies to the host with requests under the game path. On HTTPS the cookies use the Secure flag.

Existing browser saves migrate automatically. A temporary copy in local storage protects progress if you reload during compression. The game removes that copy after checking the cookie. When cookies are blocked or a save exceeds the size limit, the game keeps the local copy. With both unavailable you can still play until you close the tab.

**Zapisy gry** — Gra przechowuje zapis automatyczny, zapis ręczny i język w plikach cookie przez rok od ostatniego zapisu. Używaj fikcyjnych nazw, bo przeglądarka przesyła pliki cookie do serwera gry. Aby wrócić do gry, otwórz tę samą stronę w tej samej przeglądarce na tym samym urządzeniu. Wyczyszczenie danych witryny usuwa zapisy. Nowa gra zachowuje zapis ręczny.

## History and art

The gallery contains six historical works. Select **History → Art** to compare their details with the imagined waterfronts. The pictures postdate the game’s setting. The opening illustration, port views and story scenes are AI-assisted interpretations. The characters and court case are fictional.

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
node test/saves.cjs
node test/motion.cjs
```

The tests check cargo accounting, contracts, ship routing, save migration, cookie sizes, refresh recovery, storage failures, promotions, 16 story paths, nine sea encounters, twelve market changes, Polish translation coverage, and static assets at a GitHub Pages project path.

## Publishing updates

[GitHub Pages](https://claude-enhancement.github.io/amber-tide/) serves the root of the `gh-pages` branch. The game source lives in `docs/` on `main`. Publishing is a separate step, so work in progress on `main` stays out of the live game.

To release a tested version from a clone of this repository, commit the changes on `main` and push them first. In a POSIX shell, run the following from the repository root with a clean working tree.

```sh
git fetch origin main gh-pages &&
git diff --exit-code origin/main -- docs &&
node test/economy.cjs &&
node test/site.cjs &&
node test/language.cjs &&
node test/saves.cjs &&
node test/motion.cjs &&
release=$(git commit-tree origin/main:docs -p origin/gh-pages -m "Publish Amber Tide from $(git rev-parse --short origin/main)") &&
git push origin "$release:refs/heads/gh-pages"
```

Check the [Pages deployment runs](https://github.com/Claude-Enhancement/amber-tide/actions) for the result. If you publish a fork at a different path, change the base URL in `docs/404.html` to match it.

## Project layout

- `docs/engine.js` handles prices, ships, trade routes, seasonal changes and random events.
- `docs/start.js` handles the opening screen and `docs/saves.js` manages save slots and language storage.
- `docs/story.js` defines the case, dialogue and consequences.
- `docs/archive.js` holds the historical notes, artwork captions and references.
- `docs/chronicle.js` renders the journal, gallery and history screens.
- `docs/game.js`, `docs/art.js` and `docs/game.css` handle controls, the harbor, the sea chart and layout.
- `docs/motion.js` draws gulls, water reflections, bow spray and window light. The game follows the device’s reduced-motion preference.
- `docs/locale.js` and `docs/polish.js` translate the interface and saved game text without changing simulation data.
- `docs/art/` and `docs/fonts/` contain the visual assets, soundtrack and typefaces.

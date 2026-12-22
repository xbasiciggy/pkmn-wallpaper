# PKMN Wallpaper

A living pixel art wallpaper for Mac and Windows. Pokémon swim in a reef, wander a route, haunt Lavender Town and battle in a snowy Christmas village. Fan project, free, not for sale.

## Download

Get the latest build from the **Releases** page.

- **Mac** (macOS 13+, Apple silicon and Intel): unzip, drag to Applications, then right-click → Open the first time (the app is not notarized). Controls live in the fish icon in the menu bar.
- **Windows** (64-bit): unzip and run `PKMN Wallpaper.exe`. Controls live in the tray icon near the clock. It runs on every monitor, behind your icons.

Pick a scene, how many creatures, frame rate, and whether to show the clock. It can pause on battery or when a window covers the screen (Mac).

## Build it yourself

The repo has the code and original art only. Pokémon sprite sheets are not included, so a build from this repo runs but shows no Pokémon. Release downloads include them.

```bash
python3 tools/build_mac.py        # macOS, needs Xcode command line tools
python3 tools/build_windows.py    # any OS with Node 18+
```

## Layout

- `src/`: the scene (HTML canvas) shared by both apps
- `mac/`: Swift menu bar app
- `windows/`: Electron app
- `art/`: original backgrounds, plants and clock art
- `tools/`: build scripts

## Credits and legal

Pokémon, its characters and names are owned by Nintendo, Game Freak and The Pokémon Company. This is an unofficial fan project, not affiliated with or endorsed by them. Sprites in the release builds come from [PMD SpriteCollab](https://sprites.pmdcollab.org) and belong to their artists. If a rights holder asks, they will be removed.

Code and original art: MIT, see `LICENSE`.

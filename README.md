# PKMN Wallpaper

A living pixel art wallpaper for Mac and Windows. Pokémon swim around a reef, wander a route, drift through haunted Lavender Town and battle in a snowy Christmas village, while a pixel clock keeps time. Everything moves on its own, on every monitor, behind your desktop icons.

Unofficial fan project. Free, not for sale, not affiliated with Nintendo, Game Freak or The Pokémon Company.

![Christmas village](docs/screenshots/village.png)

## Download

Grab the latest zip from the [Releases page](../../releases/latest).

| | |
|---|---|
| **Mac** | macOS 13 or newer, Apple silicon and Intel. Unzip, drag **PKMN Wallpaper** to Applications, then **right-click → Open** the first time (the app is not notarized, so a plain double-click is blocked once). Controls live in the fish icon in the menu bar. |
| **Windows** | 64-bit Windows 10 or 11. Unzip and run `PKMN Wallpaper.exe`. Controls live in the tray icon near the clock. The Windows build has had less testing than the Mac one, so please report problems. |

Nothing to install and nothing to configure: sprites and scenes are inside the download.

## Scenes

Pick one from the menu. Each has its own mood, creatures and events.

| | |
|---|---|
| ![Reef](docs/screenshots/reef.png) **Reef**: a sunny tide pool with coral and kelp. | ![Deep sea](docs/screenshots/deep.png) **Deep sea**: darker water, deeper-dwelling Pokémon. |
| ![Arctic](docs/screenshots/arctic.png) **Arctic**: icy water, ice and water types. | ![Volcano](docs/screenshots/volcano.png) **Volcano**: lava glow and fire types. |
| ![Shipwreck](docs/screenshots/wreck.png) **Shipwreck**: light rays, glinting gold, silt, and a treasure chest. | ![Route](docs/screenshots/route.png) **Route**: a trail with grass, items, trainers and walking Pokémon. |
| ![Lavender Town](docs/screenshots/lavender.png) **Lavender Town**: dusk, gravestones, lanterns, fog and ghost types. | ![Christmas village](docs/screenshots/village.png) **Christmas village**: twinkling lights, a tree, snow, and a Stantler-drawn sleigh. |

The menu also has a Sunset lagoon, a Kelp forest and a Christmas aquarium.

## What happens on screen

- **Creatures with habits.** Pokémon swim, walk, fly, rest and show off tricks, each in the part of the scene that suits their type.
- **Battles.** Pokémon and trainers square off with moves that match their types, and a small name-and-HP panel above each one. Winners get a star.
- **Trainers.** They stroll along the route and through town, each with a Pokémon following.
- **Fishing.** In the water scenes a hook is cast and something bites.
- **Items.** Poké Balls and berries lie on the floor and get picked up.
- **Visitors.** Legendary Pokémon pass through now and then: fourteen of them, from Articuno to Xerneas, each with a glow. In the village, Delibird's sleigh flies by with a Stantler team led by a red glowing nose.
- **Clock.** A pixel clock and date, which you can hide.
- **Mouse.** Creatures notice your pointer, and the wallpaper never blocks clicks on your desktop.

## Controls

Open the menu from the icon.

- Scene, number of creatures (a few, some, lots), frame rate (30, 60, 120)
- Show or hide the clock
- React to the mouse
- Pause on battery
- Pause when a window covers the screen (Mac)
- Open at login
- Quit

## Build it yourself

This repository holds the code and the original art only. The Pokémon sprite sheets are not included, so a build from here runs but shows no Pokémon; the release downloads include them.

```bash
python3 tools/build_mac.py        # macOS 13+, needs the Xcode command line tools
python3 tools/build_windows.py    # any OS, needs Node 18+
```

Both write a zip to `dist/`.

## How it works

- `src/` is one HTML canvas page that draws every scene. Both apps simply show this page full screen, so the Mac and Windows versions look the same.
- `mac/` is a small Swift app (WebKit) that puts one window behind the desktop icons on each display.
- `windows/` is an Electron app that does the same on Windows.
- `art/` has the original backgrounds, plants and clock art, with the Aseprite source files.
- `tools/` has the build scripts.

## Credits

- **Pokémon sprites:** [PMD SpriteCollab](https://sprites.pmdcollab.org), a community project. The sprites are the work of its many artists, who are credited per sprite on the SpriteCollab site. Thank you to everyone who draws and maintains them.
- **Pokémon, its characters and names:** © Nintendo, Game Freak, Creatures Inc. and The Pokémon Company. Used here as fan art, without permission or endorsement. If a rights holder asks, the sprites will be removed from the releases.
- **Original art and code:** the aquarium backgrounds, plants, coral, clock and decor in `art/`, the scene code, and both apps. The Christmas village and shipwreck backdrops were made with AI image tools and cleaned up into pixel art.
- **Built with:** [Electron](https://www.electronjs.org) for Windows, Swift and WebKit for Mac, and [Aseprite](https://www.aseprite.org) for the source art.

## License

Code and original art are MIT, see [LICENSE](LICENSE). That does not cover Pokémon artwork, which belongs to its owners.

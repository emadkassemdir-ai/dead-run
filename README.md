# Dead Run

A first-person horror game that runs in a phone or desktop browser. You're Nora, a locksmith, called to open one door in a hotel that's coming down on Monday.

![The Night Line](docs/line.jpg)

## Play

There's nothing to install or build. The game loads its own files, so it needs a web server; opening `index.html` straight from disk won't work.

```
python3 -m http.server 8000
```

Then open http://localhost:8000.

To host it on GitHub Pages: Settings, Pages, deploy from a branch, `main`, `/ (root)`. On a free account the repository has to be public for that.

## Modes

![The Shadow](docs/shadow.jpg)

- **Story**: 20 chapters, six of them flat-out chases
- **The Shadow**: one brutal course and a 40-metre shadow behind you. Every death makes it shorter and the course easier
- **Endless**: random floors, upgrades between them, best run saved
- **Explore**: five separate rooms, each with its own monster. A code found in the story opens the original rooms

## Controls

| | Phone | Keyboard |
|---|---|---|
| Move | Left thumb, push out to run | WASD, Shift to run |
| Look | Right thumb | Mouse |
| Use / throw | On-screen buttons | E / G |
| Look back | On-screen button | Q |
| In a chase | Drag to steer, swipe up to jump, down to slide | A and D, Space, S |

Contains flashing lights, jump scares and violence. "Less flashing and shaking" is in the pause menu.

## Where things are

| File | What it does |
|---|---|
| `js/engine.js` | Renderer, shaders, lighting, asset loading |
| `js/audio.js` | Sound mixing |
| `js/props.js` | Furniture and the Concierge's body |
| `js/game.js` | Map loading, player, the Concierge's AI, menus, saving |
| `js/maps.js` | Story chapters |
| `js/run.js`, `js/levels.js` | The chase engine, and the six chases |
| `js/shadow.js` | The Shadow: its course, its body, how it shrinks |
| `js/explore.js` | Explore mode and its monsters |
| `js/endless.js` | Endless mode |
| `js/fight.js` | Bottles, shelves, breaking free |
| `js/scare.js`, `js/gut.js` | What happens when you're caught |
| `data/` | Models, textures and sounds, packed as JSON |

Progress is kept in the browser's local storage. See [CREDITS.md](CREDITS.md) for where the models, sounds and icons came from.

# NEON VEIL

[![ИГРАТЬ — PLAY NOW](https://img.shields.io/badge/%E2%96%B6%20%D0%98%D0%93%D0%A0%D0%90%D0%A2%D0%AC-PLAY%20NOW-7C4DFF?style=for-the-badge)](https://darklinedixx.github.io/neon-veil/)

**[Открыть игру / Play instantly](https://darklinedixx.github.io/neon-veil/)** — без установки и скачивания.

**Original ASCII first-person sci-fi survival game.** A signal led you into three abandoned sectors. Recover the cores, keep your energy alive, and reach extraction before the shades consume the grid.

A dependency-free browser game, rendered as a live perspective field of text characters. No network connection is required during play after the page loads. All game code and art are original procedural assets; no external game assets.

## Play

Run a static web server from the project directory:

```sh
python3 -m http.server 8080
```

Open http://localhost:8080. On GitHub Pages select the main branch and root folder as the source; no build step required.

- **Desktop:** WASD movement, arrows or mouse to turn, space for energy pulse, Shift for dash, E to interact, Esc/P to pause. A click on the game enables mouse look where supported, subsequent clicks emit an energy pulse.
- **Phone:** left thumb joystick, drag the right half to look, then use dedicated pulse, dash and interact controls. Landscape is recommended.
- Collect signal cores and activate the next gate. Pick up med and energy resources. Complete three sectors to win.
- High score and sound preference are stored on the device only.

## Development

```sh
npm test
```

- `game.js`: gameplay, maps, entity logic
- `render.js`: perspective raycaster and ASCII rendering
- `main.js`: application lifecycle, inputs, HUD and original synthetic sound effects
- `index.html`, `style.css`: responsive UI

## Русский

NEON VEIL — оригинальный браузерный ASCII-хоррор с перспективным рендером от первого лица. Восстановите сигнал, соберите ядра и покиньте три заброшенных сектора. Игра рассчитана и на клавиатуру с мышью, и на сенсорный экран. Никаких CDN, регистрации или внешних игровых ресурсов.

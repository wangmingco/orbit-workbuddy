# ORBIT · Explore the Universe · Sense the Earth (WorkBuddy Build)

[简体中文](README.md) | [English](README_EN.md)

An interactive Three.js universe explorer built from scratch by **WorkBuddy (Xiaoman 🌾)**. Feature design is inspired by [ORBIT](https://github.com/ryh842487118-bot/orbit) (Apache-2.0); **all code is a fresh implementation — no source was copied**.

Current version: **1.0.0**. See [CHANGELOG](CHANGELOG.md).

**Just double-click `index.html`** — Three.js and all textures (including 8K Earth day/night maps) are inlined into a single HTML file. The universe tour works **fully offline, no install, no server**. The EarthSense weather layer fetches live data on demand (Open-Meteo public API). Use a recent Chrome / Edge / Safari with WebGL 2 and hardware acceleration.

## Highlights

- **Seamless scale hopping**: Earth → Solar System → Milky Way → Galaxy Atlas (14 procedural galaxies: spirals, ellipticals, irregulars, edge-on, sombrero).
- **Solar system**: textured Sun with glow, 8 planets (true radius & orbital-period ratios), Saturn's alpha ring strip (UV remapped), the Moon, 14 illustrative artificial satellites.
- **Earth Evolution**: drag the COSMIC TIME slider to morph Earth continuously from a Hadean magma ocean (procedural lava, triplanar fbm) through Pangaea, ice ages, to the modern blue planet — clouds, atmosphere color, ice caps and city lights all follow. Deep links: `?time=-150000000` opens Jurassic Earth.
- **EarthSense**: live weather from Open-Meteo (30 global sample points in one request) — color-coded markers for clear/rain/snow/thunderstorm, pulsing lightning, cloud puffs driven by cloud cover, detail cards, layer toggles, offline/stale states, 10-minute cache.
- **Motion trails**: galactic vs. solar reference frames, short/medium/long history, plus a trails screensaver.
- **Screen modes**: Universe Roam (UI hidden), Body Close-up (triple-click to cycle), Trails Screensaver (triple-click to cycle variants).
- **Rendering**: custom shaders (day/night blend, night lights, ice caps, lava, fresnel atmosphere, soft round point sprites with near-camera fade), dynamic near/far planes, ACES tone mapping, 8K/2K texture selection by device capability.
- Hotkeys: `+`/`-` zoom, `Space` pause, `H` home, `F` fullscreen, `I` hide UI, `?` help. Settings persist in localStorage.

## Debug API

```js
console.table(ORBIT.destinations());
ORBIT.goTo('saturn');
ORBIT.goTo('andromeda');
ORBIT.setCosmicTime(4.3e9);
ORBIT.getState();
```

## Build

```bash
npm install
npm run build   # writes the single-file index.html (~20 MB)
```

## Scope vs. the reference project (Roadmap)

Not included yet: JWST/Voyager spacecraft models, exoplanet & black hole catalogs, GDACS/EONET cyclone tracks, USGS earthquake layer.

## License & Credits

- Original code and docs: [Apache License 2.0](LICENSE).
- Concept reference: [ryh842487118-bot/orbit](https://github.com/ryh842487118-bot/orbit) (Apache-2.0) — no code copied.
- Planet textures © Solar System Scope, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) (see `assets/CREDITS.md`).
- Three.js: MIT (see `assets/THREE-LICENSE.txt`). Weather data: [Open-Meteo](https://open-meteo.com/) (CC BY 4.0).

Please keep the attributions in [NOTICE](NOTICE) when redistributing derivatives.

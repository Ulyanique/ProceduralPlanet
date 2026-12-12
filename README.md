Procedural Planets in WebGL using three.js

[Live Demo](http://colordodge.com/ProceduralPlanet)

[Gallery](https://imgur.com/a/OwfIwj4)

## How to install

* Run `npm install`
* Run `npm run dev`
* Open http://localhost:8080

## Controls

* **New Planet** button (or Spacebar) — generate a random planet
* **Share** — copy a link that preserves the current seed and terrain-warp setting
* **Save PNG** — export the current view as a PNG image
* **Cube Atlas** — export the six baked surface faces as a transparent 4×3 cubemap cross PNG (+Y top, −Y bottom; up to 1024 px per face)
* **Domain Warp** (Debug panel) — adjust terrain distortion; changes are applied when the slider is released
* **Show Night Lights** (Debug panel) — toggle procedural, seed-specific city lights on the dark side
* **H** — show / hide UI
* Drag / scroll — orbit and zoom the camera

## Tests

* Run `npm test` (Jest, 73 tests)
* Run `npm run test:watch` for watch mode

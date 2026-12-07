Procedural Planets in WebGL using three.js

[Live Demo](http://colordodge.com/ProceduralPlanet)

[Gallery](https://imgur.com/a/OwfIwj4)

## How to install

* Run `npm install`
* Run `npm run dev`
* Open http://localhost:8080

## Controls

* **New Planet** button (or Spacebar) — generate a random planet
* **Share** — copy a shareable link with the current seed to the clipboard
* **Save PNG** — export the current view as a PNG image
* **Domain Warp** (Debug panel) — adjust terrain distortion; changes are applied when the slider is released
* **Show Night Lights** (Debug panel) — toggle procedural, seed-specific city lights on the dark side
* **H** — show / hide UI
* Drag / scroll — orbit and zoom the camera

## Tests

* Run `npm test` (Jest, 62 tests)
* Run `npm run test:watch` for watch mode

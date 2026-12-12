import * as THREE from 'three'
import { randomTintedColor, randomWaterColor as buildWaterColor, toCanvasColor as formatCanvasColor, mix as mixValues } from '../utils/color'
import { randInRange } from '../utils/rng'
import { biomeBaseColor, hashGrain } from '../utils/biomePalette'


class Biome {

  constructor() {

    this.canvas = document.createElement("canvas");
    this.canvas.id = "biomeCanvas";
    this.canvas.width = 512;
    this.canvas.height = 512;
    this.canvas.style.width = "200px";
    this.canvas.style.height = "200px";
    this.width = this.canvas.width;
    this.height = this.canvas.height;
    this.ctx = this.canvas.getContext("2d");

    document.body.appendChild(this.canvas);
    this.toggleCanvasDisplay(false);

  }

  generateTexture(props) {

    this.waterLevel = props.waterLevel;

    // Seeded palette used by the coastal overlays (inland / beach / water).
    let h = this.randRange(0.0, 1.0);
    let s = this.randRange(0.0, 0.7);
    let l = this.randRange(0.0, 0.6);
    this.baseColor = new THREE.Color().setHSL(h, s, l);
    this.colorAngle = this.randRange(0.2, 0.4)
    this.satRange = this.randRange(0.3, 0.5);
    this.lightRange = this.randRange(0.3, 0.5);

    // Deterministic height × moisture biome matrix (utils/biomePalette):
    // replaces the old random gradient art with a real biome diagram.
    this.paintBiomeMatrix();
    this.drawInland();
    this.drawBeach();
    this.drawWater();

    this.texture = new THREE.CanvasTexture(this.canvas);
  }

  /**
   * Paint the full biome lookup: canvas x = moisture, canvas y = height
   * (top row = highest terrain, matching texture v = 1 after flipY).
   */
  paintBiomeMatrix() {
    const image = this.ctx.createImageData(this.width, this.height);
    const data = image.data;

    for (let y = 0; y < this.height; y++) {
      const heightValue = 1 - y / (this.height - 1);
      for (let x = 0; x < this.width; x++) {
        const moisture = x / (this.width - 1);
        const color = biomeBaseColor(heightValue, moisture, this.waterLevel, hashGrain(x, y));
        const i = (y * this.width + x) * 4;
        data[i] = color.r;
        data[i + 1] = color.g;
        data[i + 2] = color.b;
        data[i + 3] = 255;
      }
    }

    this.ctx.putImageData(image, 0, 0);
  }

  toggleCanvasDisplay(value) {
    if (value) {
      this.canvas.style.display = "block";
    } else {
      this.canvas.style.display = "none";
    }
  }

  drawWater() {
    let x1 = 0;
    let y1 = this.height - (this.height * this.waterLevel);
    let x2 = 0;
    let y2 = this.height;

    let gradient = this.ctx.createLinearGradient(x1, y1, x2, y2);

    let c = this.randomWaterColor();

    let falloff = 1.3;
    let falloff2 = 1.0;
    let falloff3 = 0.7;
    let opacity = 0.9;
    gradient.addColorStop(0.0, "rgba("+Math.round(c.r*falloff)+", "+Math.round(c.g*falloff)+", "+Math.round(c.b*falloff)+", "+opacity+")");
    gradient.addColorStop(0.2, "rgba("+Math.round(c.r*falloff2)+", "+Math.round(c.g*falloff2)+", "+Math.round(c.b*falloff2)+", "+opacity+")");
    gradient.addColorStop(0.8, "rgba("+Math.round(c.r*falloff3)+", "+Math.round(c.g*falloff3)+", "+Math.round(c.b*falloff3)+", "+opacity+")");

    this.ctx.fillStyle = gradient;
    this.ctx.fillRect(x1, y1, this.width, this.height);
  }

  drawBeach() {
    this.beachSize = 7;

    let x1 = 0;
    let y1 = this.height - (this.height * this.waterLevel) - this.beachSize;
    let x2 = 0;
    let y2 = this.height - (this.height * this.waterLevel);

    let gradient = this.ctx.createLinearGradient(x1, y1, x2, y2);

    let c = this.randomColor();
    let falloff = 1.0;
    let falloff2 = 1.0;
    gradient.addColorStop(0.0, "rgba("+Math.round(c.r*falloff)+", "+Math.round(c.g*falloff)+", "+Math.round(c.b*falloff)+", "+0.0+")");
    gradient.addColorStop(1.0, "rgba("+Math.round(c.r*falloff2)+", "+Math.round(c.g*falloff2)+", "+Math.round(c.b*falloff2)+", "+0.3+")");

    this.ctx.fillStyle = gradient;
    this.ctx.fillRect(x1, y1, this.width, this.beachSize);
  }

  drawInland() {
    this.inlandSize = 100;

    let x1 = 0;
    let y1 = this.height - (this.height * this.waterLevel) - this.inlandSize;
    let x2 = 0;
    let y2 = this.height - (this.height * this.waterLevel);

    let gradient = this.ctx.createLinearGradient(x1, y1, x2, y2);

    let c = this.randomColor();
    let falloff = 1.0;
    let falloff2 = 1.0;
    gradient.addColorStop(0.0, "rgba("+Math.round(c.r*falloff)+", "+Math.round(c.g*falloff)+", "+Math.round(c.b*falloff)+", "+0.0+")");
    gradient.addColorStop(1.0, "rgba("+Math.round(c.r*falloff2)+", "+Math.round(c.g*falloff2)+", "+Math.round(c.b*falloff2)+", "+0.5+")");

    this.ctx.fillStyle = gradient;
    this.ctx.fillRect(x1, y1, this.width, this.inlandSize);
  }

  randomWaterColor() {
    return buildWaterColor(window.rng, this.baseColor, {
      colorAngle: this.colorAngle
    });
  }

  randomColor() {
    return randomTintedColor(window.rng, this.baseColor, {
      colorAngle: this.colorAngle,
      satRange: this.satRange,
      lightRange: this.lightRange
    });
  }

  toCanvasColor(c) {
    return formatCanvasColor(c);
  }

  randRange(low, high) {
    return randInRange(window.rng, low, high);
  }

  mix(v1, v2, amount) {
    return mixValues(v1, v2, amount);
  }

}

export default Biome;

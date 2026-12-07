import * as THREE from 'three'
import shaderVert from 'shaders/planet.vert'
import shaderFrag from 'shaders/atmos.frag'

class Atmosphere {
  constructor() {
    this.view = new THREE.Object3D();
    this.color = new THREE.Color(0x86caff);
    this.size = 1002;
    this.atmosphere = 0.3;

    this.mat = new THREE.ShaderMaterial({
      vertexShader: shaderVert,
      fragmentShader: shaderFrag,
      uniforms: {
        alpha: { type: 'f', value: this.atmosphere },
        color: { type: 'c', value: this.color }
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });

    this.geo = new THREE.IcosahedronBufferGeometry(1, 6);
    this.sphere = new THREE.Mesh(this.geo, this.mat);
    this.sphere.scale.set(this.size, this.size, this.size);
    this.view.add(this.sphere);
  }

  update() {
    this.mat.uniforms.alpha.value = this.atmosphere;
    this.mat.uniforms.color.value = this.color;
  }

  randomizeColor() {
    // Keep atmosphere palettes coherent: mostly blue/cyan, occasionally warm
    // amber haze. Three seeded draws preserve downstream RNG ordering.
    const paletteChoice = this.randRange(0.0, 1.0);
    const hue = paletteChoice < 0.78
      ? 0.54 + (paletteChoice / 0.78) * 0.10
      : 0.08 + ((paletteChoice - 0.78) / 0.22) * 0.08;
    const saturation = this.randRange(0.35, 0.55);
    const lightness = this.randRange(0.48, 0.62);
    this.color = new THREE.Color().setHSL(hue, saturation, lightness);
  }

  randRange(low, high) {
    const range = high - low;
    return low + window.rng() * range;
  }
}

export default Atmosphere;

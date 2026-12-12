import * as THREE from 'three'
import vertShader from 'shaders/texture.vert'
import fragShader from 'shaders/textureMap.frag'
import Map from 'views/Map.js'

class TextureMap extends Map {

  constructor() {
    super();
    this.giantTextureLoader = new THREE.TextureLoader();
    this.giantTextures = [];
    this.giantTexturesReady = false;
    this.giantTexturesPromise = Promise.all([
      'gas-giant-jupiter.jpg',
      'gas-giant-saturn.jpg',
      'ice-giant-neptune.jpg',
      'ice-giant-uranus.jpg'
    ].map(filename => new Promise((resolve, reject) => {
      this.giantTextureLoader.load(
        `assets/textures/${filename}`,
        texture => resolve(texture),
        undefined,
        reject
      );
    }))).then(textures => {
      textures.forEach(texture => {
        texture.wrapS = THREE.RepeatWrapping;
        texture.wrapT = THREE.ClampToEdgeWrapping;
        texture.generateMipmaps = true;
        texture.needsUpdate = true;
      });
      this.giantTextures = textures;
      this.giantTexturesReady = true;
      if (this.lastProps && (this.lastProps.planetType === 5 || this.lastProps.planetType === 6)) {
        // The first pass may already have completed with the procedural
        // fallback. Repaint its render targets once the local map images load.
        window.renderQueue.start();
        this.render(this.lastProps);
      }
      return textures;
    }).catch(error => {
      // Keep the procedural shader path available if a local photo map is
      // missing or cannot be decoded.
      this.giantTextureLoadError = error;
      this.giantTexturesReady = true;
      return [];
    });
    this.setup();
    super.setup();
  }

  setup() {
    this.mats = [];

    for (let i = 0; i < 6; i++) {
      this.mats[i] = new THREE.ShaderMaterial({
        uniforms: {
          index: {type: "i", value: i},
          resolution: {type: "f", value: 0},
          waterLevel: {type: "f", value: 0},
          planetType: {type: "i", value: 0},
          temperatureK: {type: "f", value: 288},
          seed: {type: "f", value: 0},
          biomeMap: {type: "t", value: new THREE.Texture()},
          giantTexture: {type: "t", value: new THREE.Texture()},
          giantLongitudeOffset: {type: "f", value: 0},
          useGiantTexture: {type: "i", value: 0},
          heightMap: {type: "t", value: new THREE.Texture()},
          moistureMap: {type: "t", value: new THREE.Texture()}
        },
        vertexShader: vertShader,
        fragmentShader: fragShader,
        transparent: true,
        depthWrite: false
      });
    }
  }

  render(props) {
    // props.resolution, props.heightMaps[], props.moistureMaps[], props.biomeMap
    this.lastProps = props;
    // Favor Jupiter's strongly resolved storm belts; give one seed in four
    // Saturn's gentler banding for visual diversity.
    const giantTextureIndex = props.planetType === 5
      ? (Math.floor(Math.abs(props.seed)) % 4 === 0 ? 1 : 0)
      : 2 + (Math.floor(Math.abs(props.seed)) % 2);
    const useGiantTexture = this.giantTexturesReady && this.giantTextures.length > 0
      && (props.planetType === 5 || props.planetType === 6);
    this.usesSaturnMap = props.planetType === 5 && giantTextureIndex === 1;
    let resolution = props.resolution;

    for (let i = 0; i < 6; i++) {

      this.mats[i].uniforms.resolution.value = props.resolution;
      this.mats[i].uniforms.waterLevel.value = props.waterLevel;
      this.mats[i].uniforms.planetType.value = props.planetType;
      this.mats[i].uniforms.temperatureK.value = props.temperatureK;
      this.mats[i].uniforms.seed.value = props.seed;
      this.mats[i].uniforms.heightMap.value = props.heightMaps[i];
      this.mats[i].uniforms.moistureMap.value = props.moistureMaps[i];
      this.mats[i].uniforms.biomeMap.value = props.biomeMap;
      if (useGiantTexture) {
        this.mats[i].uniforms.giantTexture.value = this.giantTextures[giantTextureIndex];
      }
      this.mats[i].uniforms.giantLongitudeOffset.value = Math.abs(props.seed * 0.61803398875) % 1;
      this.mats[i].uniforms.useGiantTexture.value = useGiantTexture ? 1 : 0;
      this.mats[i].needsUpdate = true;
    }

    super.render(props);
  }

}

export default TextureMap;

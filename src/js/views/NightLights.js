import * as THREE from 'three'
import vertShader from 'shaders/nightLights.vert'
import fragShader from 'shaders/nightLights.frag'

class NightLights {
  constructor(geometry) {
    this.enabled = true;
    this.materials = [];

    for (let i = 0; i < 6; i++) {
      this.materials[i] = new THREE.ShaderMaterial({
        uniforms: {
          heightMap: { type: 't', value: new THREE.Texture() },
          waterLevel: { type: 'f', value: 0.25 },
          seed: { type: 'f', value: 0 },
          civilization: { type: 'f', value: 0 },
          sunDirection: {
            type: 'v3',
            value: new THREE.Vector3(-1, 1, 1).normalize()
          }
        },
        vertexShader: vertShader,
        fragmentShader: fragShader,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      });
    }

    this.mesh = new THREE.Mesh(geometry, this.materials);
    this.mesh.scale.setScalar(1.0005);
    this.mesh.visible = this.enabled;

    this.view = new THREE.Object3D();
    this.view.add(this.mesh);
  }

  render(props) {
    this.mesh.visible = this.enabled;

    for (let i = 0; i < 6; i++) {
      const uniforms = this.materials[i].uniforms;
      uniforms.heightMap.value = props.heightMaps[i];
      uniforms.waterLevel.value = props.waterLevel;
      uniforms.seed.value = props.seed;
      uniforms.civilization.value = props.civilization;
    }
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
    this.mesh.visible = this.enabled;
  }
}

export default NightLights;

import * as THREE from 'three'
import Biome from 'views/Biome'
import Atmosphere from 'views/Atmosphere.js'
import NoiseMap from 'views/NoiseMap.js'
import TextureMap from 'views/TextureMap.js'
import NormalMap from 'views/NormalMap.js'
import RoughnessMap from 'views/RoughnessMap.js'
import Clouds from 'views/Clouds.js'
import NightLights from 'views/NightLights.js'
import Stars from 'views/Stars.js'
import Nebula from 'views/Nebula.js'
import Sun from 'views/Sun.js'
import Glow from 'views/Glow.js'
import NebulaeGradient from 'views/NebulaeGradient.js'
import AtmosphereRing from 'views/AtmosphereRing.js'
import { createRng, randInRange } from 'js/utils/rng'
import { getParameterByName } from 'js/utils/url'
import { generatePlanetName } from 'js/utils/planetName'
import { DEFAULT_DOMAIN_WARP, domainWarpFromParam, updatePlanetUrl } from 'js/utils/planetUrl'
import { normalScaleForResolution } from 'js/utils/normalScale'
import { createCubeAtlas } from 'js/utils/cubeAtlas'
import { civilizationLevel } from 'js/utils/civilization'
import { createPlanetaryProfile } from 'js/utils/planetaryPhysics'

const MAX_CUBE_ATLAS_FACE_SIZE = 1024

function formatPeriodHours(hours) {
  return hours < 72 ? `${hours.toFixed(1)} h` : `${(hours / 24).toFixed(1)} d`;
}

function formatMolePercent(percent) {
  if (percent >= 10) return `${percent.toFixed(0)}%`;
  if (percent >= 1) return `${percent.toFixed(1)}%`;
  if (percent >= 0.01) return `${percent.toFixed(2)}%`;
  return `${percent.toExponential(1)}%`;
}

class Planet {

  constructor() {

    this.seedString = "Scarlett";
    this.initSeed();

    this.view = new THREE.Object3D();

    this.materials = [];
    this.roughness = 0.8;
    // Rock, soil and liquid water are dielectrics, not metal.
    this.metalness = 0.0;
    this.normalScale = 3.0;
    this.resolution = 1024;
    this.size = 1000;
    this.waterLevel = 0.0;
    // Matches the shader's previous hard-coded warp amplitude, preserving
    // existing seed output until the user changes this control.
    this.domainWarp = DEFAULT_DOMAIN_WARP;
    this.showNightLights = true;
    // this.waterLevel = 0.5;

    this.heightMaps = [];
    this.moistureMaps = [];
    this.textureMaps = [];
    this.normalMaps = [];
    this.roughnessMaps = [];

    let matFolder = gui.addFolder('Material');

    this.roughnessControl = matFolder.add(this, "roughness", 0.0, 1.0);
    this.roughnessControl.onChange(value => { this.updateMaterial(); });

    this.metalnessControl = matFolder.add(this, "metalness", 0.0, 1.0);
    this.metalnessControl.onChange(value => { this.updateMaterial(); });

    this.normalScaleControl = matFolder.add(this, "normalScale", -3.0, 6.0).listen();
    this.normalScaleControl.onChange(value => { this.updateMaterial(); });

    // debug options
    this.displayMap = "textureMap";
    let debugFolder = gui.addFolder('Debug');
    this.displayMapControl = debugFolder.add(this, "displayMap", ["textureMap", "heightMap", "moistureMap", "normalMap", "roughnessMap"]);
    this.displayMapControl.onChange(value => { this.updateMaterial(); });

    this.showBiomeMap = false;
    this.showBiomeMapControl = debugFolder.add(this, "showBiomeMap");
    this.showBiomeMapControl.onChange(value => {
      if (this.biome) {
        this.biome.toggleCanvasDisplay(value);
      }
     });

     this.showNebulaMap = false;
     this.showNebulaMapControl = debugFolder.add(this, "showNebulaMap");
     this.showNebulaMapControl.onChange(value => {
       if (this.nebulaeGradient) {
         this.nebulaeGradient.toggleCanvasDisplay(value);
       }
      });

    this.domainWarpControl = debugFolder.add(this, "domainWarp", 0.0, 0.25).step(0.01).name("Domain Warp");
    this.domainWarpControl.onFinishChange(() => { this.regenerate(); });
    debugFolder.add(this, "showNightLights").name("Show Night Lights").onChange(value => {
      if (this.nightLights) this.nightLights.setEnabled(value);
    });

    this.biome = new Biome();
    this.nebulaeGradient = new NebulaeGradient();

    this.createScene();
    this.createStars();
    this.createNebula();
    this.createSun();
    this.createClouds();

    // this.atmosphereRing = new AtmosphereRing();
    // this.view.add(this.atmosphereRing.view);

    this.createAtmosphere();
    this.loadSeedFromURL();


    ////////////////// environment gui
    let enviromentFolder = gui.addFolder('Environment');
    this.atmosphereControl = enviromentFolder.add(this.atmosphere, "atmosphere", 0.0, 1.0).step(0.01);
    enviromentFolder.add(this.nebula, "nebula", 0.0, 1.0).step(0.01).onChange(value => {
      this.nebula.updateMaterial();
    });


    this.rotate = true;
    this.autoGenerate = false;
    this.autoGenCountCurrent = 0;
    this.autoGenTime = 3*60;
    this.autoGenCountMax = this.autoGenTime * 60;

    window.gui.add(this, "rotate");

    this.resolutionControl = window.gui.add(this, "resolution", [256, 512, 1024, 2048, 4096]);
    this.resolutionControl.onChange(value => { this.regenerate(); });

    debugFolder.add(this, "autoGenerate");
    this.autoGenTimeControl = debugFolder.add(this, "autoGenTime", 30, 300).step(1);
    this.autoGenTimeControl.onChange(value => { this.autoGenCountMax = this.autoGenTime * 60 });

    this.seedStringControl = window.gui.add(this, "seedString").listen();
    this.seedStringControl.onFinishChange(value => { this.loadSeedFromTextfield(); });
    // window.gui.add(this, "regenerate");
    window.gui.add(this, "randomize");

    document.addEventListener('keydown', (event) => {
      if (event.keyCode == 32) {
        this.randomize();
      }
    });

    window.onpopstate = (event) => {
      this.loadSeedFromURL();
    };

    this.renderUI();

  }

  update() {
    if (this.rotate) {
      this.ground.rotation.y += 0.0005;
      this.stars.view.rotation.y += 0.0003;
      this.nebula.view.rotation.y += 0.0003;
      this.clouds.view.rotation.y += 0.0007;
    }

    this.atmosphere.update();



    // this.glow.update();

    if (this.autoGenerate) {
      this.autoGenCountCurrent++;
      if (this.autoGenCountCurrent > this.autoGenCountMax) {
        this.randomize();
      }
    }

    this.stars.view.position.copy(window.camera.position);
    this.nebula.view.position.copy(window.camera.position);

    // this.atmosphereRing.update();

  }

  renderUI(){
    let infoBoxHolder = document.createElement("div");
    infoBoxHolder.setAttribute("id", "infoBoxHolder");
    document.body.appendChild(infoBoxHolder);

    let infoBox = document.createElement("div");
    infoBox.setAttribute("id", "infoBox");
    infoBox.innerHTML = "Planet<br><div id='planetName'></div><div id='planetSummary'></div><br><div id='instructions'>H - Show/Hide UI<br>SPACEBAR - New Planet</div>";
    infoBoxHolder.appendChild(infoBox);

    let line = document.createElement("div");
    line.setAttribute("id", "line");
    infoBoxHolder.appendChild(line);
    infoBoxHolder.appendChild(window.gui.domElement);

    // mobile info box
    let mobileInfoBox = document.createElement("div");
    mobileInfoBox.setAttribute("id", "infoBoxHolderMobile");
    mobileInfoBox.innerHTML = "<div id='infoBoxMobile'>Planet<br><div id='planetNameMobile'></div><div id='planetSummaryMobile'></div></div>";
    document.body.appendChild(mobileInfoBox);

    this.updatePlanetName();

    // action buttons: new random planet / share link / export image
    let actionButtons = [
      { id: 'newPlanetButton', label: 'New Planet', onClick: () => this.randomize() },
      { id: 'shareButton', label: 'Share', onClick: () => this.shareSeed() },
      { id: 'exportButton', label: 'Save PNG', onClick: () => this.exportPNG() },
      { id: 'cubeAtlasButton', label: 'Cube Atlas', onClick: () => this.exportCubeAtlas() }
    ];

    let actionBarHolder = document.createElement("div");
    actionBarHolder.setAttribute("id", "newPlanetButtonHolder");
    document.body.appendChild(actionBarHolder);

    for (let action of actionButtons) {
      let button = document.createElement("div");
      button.setAttribute("id", action.id);
      button.setAttribute("class", "actionButton");
      button.innerHTML = action.label;
      button.addEventListener('click', action.onClick);
      actionBarHolder.appendChild(button);
    }
  }

  updatePlanetName() {
    let planetName = document.getElementById("planetName");
    if (planetName != null) {
      // Seeds may come directly from a shared URL; render them as text, never HTML.
      planetName.textContent = this.seedString;
    }

    let planetNameMobile = document.getElementById("planetNameMobile");
    if (planetNameMobile != null) {
      planetNameMobile.textContent = this.seedString;
    }

    this.updatePlanetSummary();
  }

  updatePlanetSummary() {
    if (!this.planetProfile) return;
    const profile = this.planetProfile;
    const summary = [
      `<strong>${profile.label}</strong> · ${profile.surfaceState}`,
      `Radius ${profile.radiusEarth.toFixed(2)} R⊕ · Mass ${profile.massEarth.toFixed(2)} M⊕ · g ${profile.gravityG.toFixed(2)} g⊕`,
      `Star ${profile.star.spectralType} · ${profile.star.massSolar.toFixed(2)} M☉ · ${profile.star.radiusSolar.toFixed(2)} R☉ · ${Math.round(profile.star.effectiveTemperatureK)} K · ${profile.star.luminositySolar.toFixed(3)} L☉ · Age ${profile.star.ageGyr.toFixed(1)} Gyr`,
      `Orbit ${profile.orbitalDistanceAU.toFixed(3)} AU · e ${profile.orbitalEccentricity.toFixed(2)} · Period ${formatPeriodHours(profile.orbitalPeriodHours)}`,
      `Rotation ${formatPeriodHours(profile.rotationPeriodHours)} · Tilt ${profile.axialTiltDeg.toFixed(1)}°${profile.tidallyLocked ? ' · synchronous' : ''} · Albedo ${profile.bondAlbedo.toFixed(2)}`,
      `Atmosphere ${profile.atmosphericPressureBar.toFixed(2)} bar (${profile.atmosphereReference}) · H ${profile.scaleHeightKm.toFixed(1)} km`,
      `Mole % · ${profile.atmosphere.map(gas => `${gas.name} ${formatMolePercent(gas.percent)}`).join(' · ')}`,
      `T eq ${Math.round(profile.equilibriumTemperatureK)} K · ${profile.temperatureLocation} ${Math.round(profile.temperatureK)} K`,
      `Estimated range ${Math.round(profile.seasonalTemperatureMinK)}–${Math.round(profile.seasonalTemperatureMaxK)} K · day/night ±${Math.round(profile.dayNightAmplitudeK)} K`,
      `Gray-atmosphere τ ${profile.greenhouseOpticalDepth.toFixed(2)} · Internal heat ${Math.round(profile.internalHeatK)} K`,
      `<details class="modelNotes"><summary>Model limitations</summary><div>Global-average blackbody energy balance with Bond albedo and a gray-atmosphere greenhouse estimate. Seasonal and day/night ranges are heuristic, not local weather. No wavelength-resolved radiative transfer or atmospheric circulation is modeled, and visual clouds are not coupled to the climate estimate. Giant cloud maps use Solar System reference imagery where available; map selection and procedural fallbacks are visual approximations, not seed-specific weather or fluid-dynamics simulations. Saturn-like rings use a public-domain radial opacity map on procedurally built geometry. Liquid-water potential uses a pure-water vapor-pressure estimate, not actual surface-water abundance. Giant temperatures refer to modeled cloud tops, not a solid surface.</div></details>`
    ].map(line => `<div>${line}</div>`).join('');

    const desktopSummary = document.getElementById('planetSummary');
    const mobileSummary = document.getElementById('planetSummaryMobile');
    if (desktopSummary) desktopSummary.innerHTML = summary;
    if (mobileSummary) mobileSummary.innerHTML = summary;
  }

  initSeed() {
    window.rng = createRng(this.seedString);
  }

  loadSeedFromURL() {
    this.seedString = getParameterByName("seed");
    this.domainWarp = domainWarpFromParam(getParameterByName("warp"));
    if (this.domainWarpControl) this.domainWarpControl.updateDisplay();
    if (this.seedString) {
      console.log("seed string exists");
      this.regenerate();
    } else {
      console.log("no seed string");
      this.randomize();
    }

  }

  loadSeedFromTextfield() {
    let url = updatePlanetUrl(this.seedString, this.domainWarp);
    window.history.pushState({seed: this.seedString, domainWarp: this.domainWarp}, this.seedString, url);
    this.regenerate();
  }

  regenerate() {
    this.autoGenCountCurrent = 0;
    this.renderScene();
  }

  randomize() {
    this.seedString = generatePlanetName();

    let url = updatePlanetUrl(this.seedString, this.domainWarp);
    window.history.pushState({seed: this.seedString, domainWarp: this.domainWarp}, this.seedString, url);
    this.autoGenCountCurrent = 0;
    this.renderScene();
  }

  shareSeed() {
    let url = updatePlanetUrl(this.seedString, this.domainWarp);
    let button = document.getElementById("shareButton");

    let flash = (text) => {
      if (!button) return;
      let original = button.innerHTML;
      button.innerHTML = text;
      setTimeout(() => { button.innerHTML = original; }, 1500);
    };

    let fallbackCopy = () => {
      let textarea = document.createElement("textarea");
      textarea.value = url;
      document.body.appendChild(textarea);
      textarea.select();
      try { document.execCommand("copy"); } catch (e) { /* ignore */ }
      document.body.removeChild(textarea);
      flash("Copied!");
    };

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url)
        .then(() => flash("Copied!"))
        .catch(fallbackCopy);
    } else {
      fallbackCopy();
    }
  }

  exportPNG() {
    if (!window.renderer || !window.scene || !window.camera) return;

    // draw one fresh frame so the drawing buffer holds the current state
    window.renderer.render(window.scene, window.camera);
    let dataUrl = window.renderer.domElement.toDataURL("image/png");

    let link = document.createElement("a");
    link.href = dataUrl;
    link.download = "planet-" + String(this.seedString).replace(/\s+/g, "-") + ".png";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  exportCubeAtlas() {
    if (!window.renderer || !this.textureMap || !this.textureMap.textures.length) return;

    const queue = window.renderQueue;
    if (queue && (queue.actions.length > 0 || queue.callbacks.length > 0)) {
      window.alert("Wait for planet generation to finish before exporting the cube atlas.");
      return;
    }

    const faceSize = this.textureMap.textures[0].width;
    if (faceSize > MAX_CUBE_ATLAS_FACE_SIZE) {
      window.alert("Cube atlas export supports resolutions up to 1024 px per face. Lower the planet resolution and regenerate first.");
      return;
    }

    const faces = this.textureMap.textures.map(target => {
      const pixels = new Uint8Array(faceSize * faceSize * 4);
      window.renderer.readRenderTargetPixels(target, 0, 0, faceSize, faceSize, pixels);
      return pixels;
    });
    const atlas = createCubeAtlas(faces, faceSize);
    const canvas = document.createElement("canvas");
    canvas.width = atlas.width;
    canvas.height = atlas.height;
    const context = canvas.getContext("2d");
    const image = context.createImageData(atlas.width, atlas.height);
    image.data.set(atlas.data);
    context.putImageData(image, 0, 0);

    const link = document.createElement("a");
    link.href = canvas.toDataURL("image/png");
    link.download = "planet-" + String(this.seedString).replace(/\s+/g, "-") + "-cube-atlas.png";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  createScene() {
    this.heightMap = new NoiseMap();
    this.heightMaps = this.heightMap.maps;

    this.moistureMap = new NoiseMap();
    this.moistureMaps = this.moistureMap.maps;

    this.textureMap = new TextureMap();
    this.textureMaps = this.textureMap.maps;

    this.normalMap = new NormalMap();
    this.normalMaps = this.normalMap.maps;

    this.roughnessMap = new RoughnessMap();
    this.roughnessMaps = this.roughnessMap.maps;

    for (let i=0; i<6; i++) {
      let material = new THREE.MeshStandardMaterial({
        color: new THREE.Color(0xFFFFFF)
      });
      this.materials[i] = material;
    }

    let geo = new THREE.BoxGeometry(1, 1, 1, 64, 64, 64);
    let radius = this.size;
    for (var i in geo.vertices) {
  		var vertex = geo.vertices[i];
  		vertex.normalize().multiplyScalar(radius);
  	}
    this.computeGeometry(geo);
    this.ground = new THREE.Mesh(geo, this.materials);
    this.view.add(this.ground);

    this.nightLights = new NightLights(geo);
    // Keep the light layer locked to the rotating terrain mesh.
    this.ground.add(this.nightLights.view);
    this.createSaturnRings();
  }

  createSaturnRings() {
    const innerRadius = this.size * 1.23;
    const outerRadius = this.size * 2.27;
    const ringGeometry = new THREE.RingGeometry(innerRadius, outerRadius, 384, 1);
    const ringMaterial = new THREE.ShaderMaterial({
      uniforms: {
        ringAlphaMap: {value: new THREE.Texture()},
        starColor: {value: new THREE.Color(0xffffff)}
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vRingNormal;
        varying vec3 vLightDirection;
        void main() {
          vUv = uv;
          vRingNormal = normalize(normalMatrix * normal);
          vLightDirection = normalize((viewMatrix * vec4(vec3(-1.0, 1.0, 1.0), 0.0)).xyz);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec2 vUv;
        varying vec3 vRingNormal;
        varying vec3 vLightDirection;
        uniform sampler2D ringAlphaMap;
        uniform vec3 starColor;
        void main() {
          float radius = length((vUv - vec2(0.5)) * 2.0);
          float ringRadius = clamp((radius - 0.54) / 0.46, 0.0, 1.0);
          float ringDensity = texture2D(ringAlphaMap, vec2(ringRadius, 0.5)).a;
          float broadBand = 0.5 + 0.5 * sin(ringRadius * 30.0);
          vec3 ringColor = mix(vec3(0.30, 0.28, 0.25), vec3(0.78, 0.73, 0.65),
            0.36 + ringDensity * 0.34 + broadBand * 0.08);
          float opacity = ringDensity * 0.72;
          opacity *= smoothstep(0.0, 0.018, ringRadius)
            * (1.0 - smoothstep(0.985, 1.0, ringRadius));
          float diffuseLight = 0.42 + 0.58 * abs(dot(
            normalize(vRingNormal), normalize(vLightDirection)
          ));
          ringColor *= diffuseLight * mix(vec3(1.0), starColor, 0.36);
          gl_FragColor = vec4(ringColor, opacity);
        }
      `,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    this.saturnRing = new THREE.Mesh(ringGeometry, ringMaterial);
    this.saturnRing.visible = false;
    this.saturnRing.renderOrder = 1;
    this.ground.add(this.saturnRing);
    this.ringAlphaTexture = new THREE.TextureLoader().load('assets/textures/saturn-ring-alpha.png');
    this.ringAlphaTexture.minFilter = THREE.LinearFilter;
    this.saturnRing.material.uniforms.ringAlphaMap.value = this.ringAlphaTexture;
  }

  renderScene() {

    this.initSeed();
    this.planetProfile = createPlanetaryProfile(this.seedString);
    this.updatePlanetName();

    this.seed = this.randRange(0, 1) * 1000.0;
    const oceanRoll = this.randRange(0, 1);
    const oceanRange = this.planetProfile.oceanCoverageRange;
    this.waterLevel = !this.planetProfile.surfaceLiquidWaterPossible
      ? 0
      : oceanRange[0] + oceanRoll * (oceanRange[1] - oceanRange[0]);
    this.clouds.resolution = this.resolution;

    const scale = normalScaleForResolution(this.resolution);
    if (scale !== undefined) this.normalScale = scale;
    this.renderBiomeTexture();
    this.renderNebulaeGradient();

    this.stars.resolution = this.resolution;
    this.nebula.resolution = this.resolution;
    this.atmosphere.randomizeColor();
    this.atmosphere.applyProfile(this.planetProfile);
    if (this.atmosphereControl) this.atmosphereControl.updateDisplay();
    this.sun.setSpectrumColor(this.planetProfile.star.color);
    if (window.setStellarSpectrumColor) window.setStellarSpectrumColor(this.planetProfile.star.color);
    this.clouds.randomizeColor();
    this.clouds.clouds = this.planetProfile.solidSurface ? 1.0 : 0.0;
    this.clouds.cloudControl.updateDisplay();

    window.renderQueue.start();

    let resMin = 0.01;
    let resMax = 5.0;

    this.heightMap.render({
      seed: this.seed,
      resolution: this.resolution,
      res1: this.randRange(resMin, resMax),
      res2: this.randRange(resMin, resMax),
      resMix: this.randRange(resMin, resMax),
      mixScale: this.randRange(0.5, 1.0),
      domainWarp: this.domainWarp,
      doesRidged: Math.floor(this.randRange(0, 4))
      // doesRidged: 1
    });

    let resMod = this.randRange(3, 10);
    resMax *= resMod;
    resMin *= resMod;

    this.moistureMap.render({
      seed: this.seed + 392.253,
      resolution: this.resolution,
      res1: this.randRange(resMin, resMax),
      res2: this.randRange(resMin, resMax),
      resMix: this.randRange(resMin, resMax),
      mixScale: this.randRange(0.5, 1.0),
      domainWarp: this.domainWarp,
      doesRidged: Math.floor(this.randRange(0, 4))
      // doesRidged: 0
    });

    this.nightLights.render({
      heightMaps: this.heightMaps,
      waterLevel: this.waterLevel,
      seed: this.seed,
      civilization: civilizationLevel(this.seedString, this.planetProfile)
    });

    this.textureMap.render({
      resolution: this.resolution,
      waterLevel: this.waterLevel,
      planetType: this.planetProfile.renderType,
      temperatureK: this.planetProfile.temperatureK,
      seed: this.seed,
      heightMaps: this.heightMaps,
      moistureMaps: this.moistureMaps,
      biomeMap: this.biome.texture
    });
    this.saturnRing.visible = this.planetProfile.renderType === 5
      && this.textureMap.usesSaturnMap;
    if (this.saturnRing.visible) {
      // Tilt the whole giant so its ring plane stays aligned with the spin
      // axis, while choosing a seed-stable view angle that keeps the rings
      // from being edge-on in every generated Saturn.
      const opening = 0.38 + (Math.abs(this.seed * 0.61803398875) % 1) * 0.72;
      this.saturnRing.material.uniforms.starColor.value.setHex(this.planetProfile.star.color);
      this.ground.rotation.x = opening;
      this.saturnRing.rotation.set(-Math.PI / 2, 0, 0);
    } else {
      this.ground.rotation.x = 0;
    }

    this.normalMap.render({
      resolution: this.resolution,
      waterLevel: this.waterLevel,
      heightMaps: this.heightMaps,
      textureMaps: this.textureMaps
    });

    this.roughnessMap.render({
      resolution: this.resolution,
      heightMaps: this.heightMaps,
      waterLevel: this.waterLevel
    });

    this.clouds.render({
      waterLevel: this.waterLevel
    });

    this.stars.render({
      nebulaeMap: this.nebulaeGradient.texture
    });

    this.nebula.render({
      nebulaeMap: this.nebulaeGradient.texture
    });

    this.sun.render();


    window.renderQueue.addCallback(() => {
      this.updateMaterial();
    });
  }

  updateMaterial() {
    for (let i=0; i<6; i++) {
      let material = this.materials[i];
      material.roughness = this.roughness;
      material.metalness = this.metalness;

      if (this.displayMap == "textureMap") {
        material.map = this.textureMaps[i];
        material.normalMap = this.planetProfile && this.planetProfile.solidSurface
          ? this.normalMaps[i]
          : null;
        material.normalScale = new THREE.Vector2(this.normalScale, this.normalScale);
        material.roughnessMap = this.planetProfile && this.planetProfile.solidSurface
          ? this.roughnessMaps[i]
          : null;
        // material.metalnessMap = this.roughnessMaps[i];
      }
      else if (this.displayMap == "heightMap") {
        material.map = this.heightMaps[i];
        material.normalMap = null;
        material.roughnessMap = null;
      }
      else if (this.displayMap == "moistureMap") {
        material.map = this.moistureMaps[i];
        material.normalMap = null;
        material.roughnessMap = null;
      }
      else if (this.displayMap == "normalMap") {
        material.map = this.normalMaps[i];
        material.normalMap = null;
        material.roughnessMap = null;
      }
      else if (this.displayMap == "roughnessMap") {
        material.map = this.roughnessMaps[i];
        material.normalMap = null;
        material.roughnessMap = null;
      }

      material.needsUpdate = true;
    }
  }

  renderBiomeTexture() {
    this.biome.generateTexture({waterLevel: this.waterLevel});
  }

  renderNebulaeGradient() {
    this.nebulaeGradient.generateTexture();
  }

  createAtmosphere() {
    this.atmosphere = new Atmosphere();
    // this.atmosphere.color = this.glow.color;
    this.view.add(this.atmosphere.view);
  }

  createGlow() {
    this.glow = new Glow();
    // this.glow.color = this.atmosphere.color;
    this.view.add(this.glow.view);
  }

  createClouds() {
    this.clouds = new Clouds();
    this.view.add(this.clouds.view);
  }

  createStars() {
    this.stars = new Stars();
    this.view.add(this.stars.view);
  }

  createNebula() {
    this.nebula = new Nebula();
    this.view.add(this.nebula.view);
  }

  createSun() {
    this.sun = new Sun();
    this.view.add(this.sun.view);
  }

  randRange(low, high) {
    return randInRange(window.rng, low, high);
  }

  computeGeometry(geometry) {
 	// geometry.makeGroups();
 	geometry.computeVertexNormals()
 	geometry.computeFaceNormals();
 	geometry.computeMorphNormals();
 	geometry.computeBoundingSphere();
 	geometry.computeBoundingBox();
 	// geometry.computeLineDistances();

 	geometry.verticesNeedUpdate = true;
 	geometry.elementsNeedUpdate = true;
 	geometry.uvsNeedUpdate = true;
 	geometry.normalsNeedUpdate = true;
 	// geometry.tangentsNeedUpdate = true;
 	geometry.colorsNeedUpdate = true;
 	geometry.lineDistancesNeedUpdate = true;
 	// geometry.buffersNeedUpdate = true;
 	geometry.groupsNeedUpdate = true;
  }

}

export default Planet;

// MonkeyScene.js — Three.js scene with transparent canvas, ortho camera, cel-shading lighting
import * as THREE from 'three';

export function createToonMaterial(color, opts = {}) {
  const colors = new Uint8Array([60, 140, 255]);
  const gradientMap = new THREE.DataTexture(colors, 3, 1, THREE.RedFormat);
  gradientMap.minFilter = THREE.NearestFilter;
  gradientMap.magFilter = THREE.NearestFilter;
  gradientMap.needsUpdate = true;

  return new THREE.MeshToonMaterial({
    color: new THREE.Color(color),
    gradientMap,
    transparent: opts.transparent || false,
    opacity: opts.opacity ?? 1.0,
    side: opts.doubleSided ? THREE.DoubleSide : THREE.FrontSide,
  });
}

export class MonkeyScene {
  constructor(containerEl) {
    this.renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      premultipliedAlpha: false,
    });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.setPixelRatio(window.devicePixelRatio);
    this.renderer.setSize(window.innerWidth, window.innerHeight);

    const canvas = this.renderer.domElement;
    canvas.style.position = 'fixed';
    canvas.style.inset = '0';
    canvas.style.zIndex = '998';
    canvas.style.pointerEvents = 'none';
    containerEl.appendChild(canvas);

    const w = window.innerWidth;
    const h = window.innerHeight;

    // Ortho camera: 1 unit = 1 pixel, Y-down to match screen coords
    this.camera = new THREE.OrthographicCamera(0, w, 0, h, 0.1, 1000);
    this.camera.position.set(0, 0, 500);
    this.camera.lookAt(0, 0, 0);

    this.scene = new THREE.Scene();
    this._setupLighting();
  }

  _setupLighting() {
    // Key light — warm, upper-left
    const key = new THREE.DirectionalLight(0xfff8e0, 1.3);
    key.position.set(-300, -400, 500);
    this.scene.add(key);

    // Fill light — cool, from right
    const fill = new THREE.DirectionalLight(0xb0c4de, 0.45);
    fill.position.set(400, -150, 250);
    this.scene.add(fill);

    // Rim light — behind, for silhouette edge
    const rim = new THREE.DirectionalLight(0xffe0b0, 0.5);
    rim.position.set(0, 0, -400);
    this.scene.add(rim);

    // Ambient base
    this.scene.add(new THREE.AmbientLight(0x505050, 0.35));
  }

  resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.right = w;
    this.camera.bottom = h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }
}

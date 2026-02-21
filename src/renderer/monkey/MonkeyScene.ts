import * as THREE from 'three';

interface ToonMaterialOptions {
  transparent?: boolean;
  opacity?: number;
  doubleSided?: boolean;
}

export function createToonMaterial(color: string | number, opts: ToonMaterialOptions = {}): THREE.MeshToonMaterial {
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
  renderer: THREE.WebGLRenderer;
  camera: THREE.OrthographicCamera;
  scene: THREE.Scene;

  constructor(containerEl: HTMLElement) {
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

    this.camera = new THREE.OrthographicCamera(0, w, 0, h, 0.1, 1000);
    this.camera.position.set(0, 0, 500);
    this.camera.lookAt(0, 0, 0);

    this.scene = new THREE.Scene();
    this._setupLighting();
  }

  private _setupLighting(): void {
    const key = new THREE.DirectionalLight(0xfff8e0, 1.3);
    key.position.set(-300, -400, 500);
    this.scene.add(key);

    const fill = new THREE.DirectionalLight(0xb0c4de, 0.45);
    fill.position.set(400, -150, 250);
    this.scene.add(fill);

    const rim = new THREE.DirectionalLight(0xffe0b0, 0.5);
    rim.position.set(0, 0, -400);
    this.scene.add(rim);

    this.scene.add(new THREE.AmbientLight(0x505050, 0.35));
  }

  resize(): void {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.right = w;
    this.camera.bottom = h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  render(): void {
    this.renderer.render(this.scene, this.camera);
  }
}

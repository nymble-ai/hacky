import * as THREE from 'three';
import { createToonMaterial } from './MonkeyScene';
import type { MonkeyParts, EyeParts, LimbParts } from './types';

const MOUTH_SHAPES: Record<string, number[][]> = {
  'smile-slight':  [[-9,0],[0,6],[9,0]],
  'smile-wide':    [[-12,0],[0,10],[12,0]],
  'smile-open':    [[-10,-1],[0,12],[10,-1]],
  'flat':          [[-7,0],[0,0],[7,0]],
  'open-round':    [[-7,0],[-7,9],[7,9],[7,0]],
  'smirk':         [[-9,1],[0,3],[9,7]],
  'chewing':       [[-6,0],[-6,5],[6,5],[6,0]],
};

interface MonkeyMaterials {
  fur: THREE.MeshToonMaterial;
  belly: THREE.MeshToonMaterial;
  eyeWhite: THREE.MeshToonMaterial;
  iris: THREE.MeshToonMaterial;
  pupil: THREE.MeshToonMaterial;
  dark: THREE.MeshToonMaterial;
  earInner: THREE.MeshToonMaterial;
  banana: THREE.MeshToonMaterial;
  coconut: THREE.MeshToonMaterial;
  highlight: THREE.MeshBasicMaterial;
  brow: THREE.MeshToonMaterial;
  mouthLine: THREE.MeshToonMaterial;
}

function createMouthMesh(shapeName: string, material: THREE.Material): THREE.Mesh {
  const pts = MOUTH_SHAPES[shapeName] || MOUTH_SHAPES['smile-slight'];
  const shape = new THREE.Shape();
  shape.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    if (pts.length === 3 && i === 1) {
      shape.quadraticCurveTo(pts[1][0], pts[1][1], pts[2][0], pts[2][1]);
      break;
    }
    shape.lineTo(pts[i][0], pts[i][1]);
  }
  const geo = new THREE.ShapeGeometry(shape);
  const mesh = new THREE.Mesh(geo, material);
  mesh.visible = false;
  return mesh;
}

export class MonkeyModel {
  root: THREE.Group;
  parts = {} as MonkeyParts;
  mouthMeshes: Record<string, THREE.Mesh> = {};
  currentMouth = 'smile-slight';
  private mat!: MonkeyMaterials;

  constructor() {
    this.root = new THREE.Group();
    this._buildMaterials();
    this._buildTorso();
    this._buildHead();
    this._buildArms();
    this._buildLegs();
    this._buildBanana();
  }

  private _buildMaterials(): void {
    this.mat = {
      fur: createToonMaterial('#8B5E3C'),
      belly: createToonMaterial('#D4A574'),
      eyeWhite: createToonMaterial('#FFF8F0'),
      iris: createToonMaterial('#3A2A1A'),
      pupil: createToonMaterial('#0A0A0A'),
      dark: createToonMaterial('#5C3A1E'),
      earInner: createToonMaterial('#C4956A'),
      banana: createToonMaterial('#FFE135'),
      coconut: createToonMaterial('#8B6914'),
      highlight: new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 }),
      brow: createToonMaterial('#5C3A1E'),
      mouthLine: createToonMaterial('#5C3A1E'),
    };
  }

  private _buildTorso(): void {
    const torsoGroup = new THREE.Group();
    const bodyGeo = new THREE.SphereGeometry(20, 16, 12);
    bodyGeo.scale(1, 1.2, 0.85);
    const body = new THREE.Mesh(bodyGeo, this.mat.fur);
    torsoGroup.add(body);
    const bellyGeo = new THREE.SphereGeometry(14, 12, 10);
    bellyGeo.scale(1, 1.25, 0.9);
    const belly = new THREE.Mesh(bellyGeo, this.mat.belly);
    belly.position.set(0, 4, 4);
    torsoGroup.add(belly);
    this.parts.torso = torsoGroup;
    this.root.add(torsoGroup);
  }

  private _buildHead(): void {
    const headGroup = new THREE.Group();
    const skullGeo = new THREE.SphereGeometry(26, 16, 12);
    skullGeo.scale(1, 0.95, 0.85);
    const skull = new THREE.Mesh(skullGeo, this.mat.fur);
    headGroup.add(skull);
    this.parts.skull = skull;
    const faceGeo = new THREE.SphereGeometry(18, 12, 10);
    faceGeo.scale(1.0, 0.9, 0.6);
    const face = new THREE.Mesh(faceGeo, this.mat.belly);
    face.position.set(0, 4, 12);
    headGroup.add(face);
    this.parts.face = face;
    this._buildEar(headGroup, -20, -2, 'earL');
    this._buildEar(headGroup, 20, -2, 'earR');
    this._buildEye(headGroup, -10, -2, 'eyeL');
    this._buildEye(headGroup, 10, -2, 'eyeR');
    const noseGeo = new THREE.SphereGeometry(3, 8, 6);
    noseGeo.scale(1.2, 0.7, 0.4);
    const nose = new THREE.Mesh(noseGeo, this.mat.dark);
    nose.position.set(0, 7, 19);
    headGroup.add(nose);
    this.parts.nose = nose;
    this._buildMouths(headGroup);
    this._buildBrow(headGroup, -10, -8, 'browL');
    this._buildBrow(headGroup, 10, -8, 'browR');
    headGroup.position.set(0, -36, 0);
    this.parts.head = headGroup;
    this.root.add(headGroup);
  }

  private _buildEar(parent: THREE.Group, x: number, y: number, name: 'earL' | 'earR'): void {
    const earGroup = new THREE.Group();
    earGroup.position.set(x, y, -2);
    const outerGeo = new THREE.SphereGeometry(8, 10, 8);
    outerGeo.scale(0.7, 1, 0.4);
    earGroup.add(new THREE.Mesh(outerGeo, this.mat.fur));
    const innerGeo = new THREE.SphereGeometry(5.5, 8, 6);
    innerGeo.scale(0.65, 0.9, 0.3);
    const inner = new THREE.Mesh(innerGeo, this.mat.earInner);
    inner.position.z = 1;
    earGroup.add(inner);
    parent.add(earGroup);
    this.parts[name] = earGroup;
  }

  private _buildEye(parent: THREE.Group, x: number, y: number, name: 'eyeL' | 'eyeR'): void {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(x, y, 14);
    const scleraGeo = new THREE.SphereGeometry(9, 12, 10);
    scleraGeo.scale(1, 1.15, 0.5);
    const sclera = new THREE.Mesh(scleraGeo, this.mat.eyeWhite);
    eyeGroup.add(sclera);
    const irisGeo = new THREE.SphereGeometry(5.5, 10, 8);
    irisGeo.scale(1, 1, 0.35);
    const iris = new THREE.Mesh(irisGeo, this.mat.iris);
    iris.position.set(0, 1, 3);
    eyeGroup.add(iris);
    const pupilGeo = new THREE.SphereGeometry(3.5, 8, 6);
    pupilGeo.scale(1, 1, 0.35);
    const pupil = new THREE.Mesh(pupilGeo, this.mat.pupil);
    pupil.position.set(0, 1, 4);
    eyeGroup.add(pupil);
    const hlGeo = new THREE.SphereGeometry(2, 6, 4);
    const hl = new THREE.Mesh(hlGeo, this.mat.highlight);
    hl.position.set(-2, -1.5, 4.5);
    eyeGroup.add(hl);
    parent.add(eyeGroup);
    this.parts[name] = { group: eyeGroup, sclera, iris, pupil, highlight: hl };
  }

  private _buildBrow(parent: THREE.Group, x: number, y: number, name: 'browL' | 'browR'): void {
    const browGeo = new THREE.BoxGeometry(10, 1.5, 1);
    const brow = new THREE.Mesh(browGeo, this.mat.brow);
    brow.position.set(x, y, 16);
    parent.add(brow);
    this.parts[name] = brow;
  }

  private _buildMouths(parent: THREE.Group): void {
    for (const [shapeName] of Object.entries(MOUTH_SHAPES)) {
      const mesh = createMouthMesh(shapeName, this.mat.mouthLine);
      mesh.position.set(0, 13, 17);
      mesh.scale.set(1, 1, 1);
      parent.add(mesh);
      this.mouthMeshes[shapeName] = mesh;
    }
    this.mouthMeshes['smile-slight'].visible = true;
    this.currentMouth = 'smile-slight';
  }

  setMouth(shapeName: string): void {
    if (shapeName === this.currentMouth) return;
    if (this.mouthMeshes[this.currentMouth]) this.mouthMeshes[this.currentMouth].visible = false;
    if (this.mouthMeshes[shapeName]) {
      this.mouthMeshes[shapeName].visible = true;
      this.currentMouth = shapeName;
    }
  }

  private _buildArms(): void {
    this.parts.armL = this._buildLimb(-1);
    this.parts.armR = this._buildLimb(1);
  }

  private _buildLimb(side: number): LimbParts {
    const limbGroup = new THREE.Group();
    const upperGeo = new THREE.CapsuleGeometry(4, 18, 6, 8);
    const upper = new THREE.Mesh(upperGeo, this.mat.fur);
    limbGroup.add(upper);
    const lowerGeo = new THREE.CapsuleGeometry(3.5, 15, 6, 8);
    const lower = new THREE.Mesh(lowerGeo, this.mat.fur);
    lower.position.set(0, 20, 0);
    limbGroup.add(lower);
    const handGeo = new THREE.SphereGeometry(5, 8, 6);
    handGeo.scale(1, 0.85, 0.6);
    const hand = new THREE.Mesh(handGeo, this.mat.belly);
    hand.position.set(0, 34, 0);
    limbGroup.add(hand);
    limbGroup.position.set(side * 22, -5, 0);
    this.root.add(limbGroup);
    return { group: limbGroup, upper, lower, hand };
  }

  private _buildLegs(): void {
    this.parts.legL = this._buildLeg(-1);
    this.parts.legR = this._buildLeg(1);
  }

  private _buildLeg(side: number): LimbParts {
    const legGroup = new THREE.Group();
    const upperGeo = new THREE.CapsuleGeometry(4.5, 16, 6, 8);
    const upper = new THREE.Mesh(upperGeo, this.mat.fur);
    legGroup.add(upper);
    const lowerGeo = new THREE.CapsuleGeometry(3.5, 13, 6, 8);
    const lower = new THREE.Mesh(lowerGeo, this.mat.fur);
    lower.position.set(0, 18, 0);
    legGroup.add(lower);
    const footGeo = new THREE.SphereGeometry(5.5, 8, 6);
    footGeo.scale(1.1, 0.7, 0.8);
    const foot = new THREE.Mesh(footGeo, this.mat.belly);
    foot.position.set(0, 30, 2);
    legGroup.add(foot);
    legGroup.position.set(side * 10, 22, 0);
    this.root.add(legGroup);
    return { group: legGroup, upper, lower, foot };
  }

  private _buildBanana(): void {
    const bananaGroup = new THREE.Group();
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-5, 0, 0),
      new THREE.Vector3(0, 8, 0),
      new THREE.Vector3(5, 0, 0)
    );
    const tubeGeo = new THREE.TubeGeometry(curve, 8, 2, 6, false);
    const banana = new THREE.Mesh(tubeGeo, this.mat.banana);
    bananaGroup.add(banana);
    const stemGeo = new THREE.CylinderGeometry(0.5, 0.3, 3, 4);
    const stem = new THREE.Mesh(stemGeo, createToonMaterial('#8B7D3C'));
    stem.position.set(5, 1, 0);
    stem.rotation.z = -0.3;
    bananaGroup.add(stem);
    bananaGroup.visible = false;
    bananaGroup.position.set(-25, -8, 5);
    this.root.add(bananaGroup);
    this.parts.banana = bananaGroup;
  }

  setPosition(x: number, y: number): void {
    this.root.position.set(x, y, 0);
  }
}

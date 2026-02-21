import type { MonkeyExpression, ExpressionConfig, MonkeyParts } from './types';

const EXPRESSIONS: Record<MonkeyExpression, ExpressionConfig> = {
  normal:    { iris: { dx: 0, dy: 0 }, mouth: 'smile-slight', browL: 0, browR: 0 },
  happy:     { iris: { dx: 0, dy: 0 }, mouth: 'smile-wide', browL: -4, browR: -4 },
  excited:   { iris: { dx: 0, dy: 0.8 }, mouth: 'smile-open', browL: -6, browR: -6 },
  thinking:  { iris: { dx: -3.5, dy: -2.5 }, mouth: 'smile-slight', browL: 2, browR: 1 },
  surprised: { iris: { dx: 0, dy: -0.8 }, mouth: 'open-round', browL: -7, browR: -7 },
  listening: { iris: { dx: 3.5, dy: 0 }, mouth: 'smile-slight', browL: -3, browR: 0 },
  lookLeft:  { iris: { dx: -4.5, dy: 0 }, mouth: 'smile-slight', browL: 0, browR: 0 },
  lookRight: { iris: { dx: 4.5, dy: 0 }, mouth: 'smile-slight', browL: 0, browR: 0 },
  lookUp:    { iris: { dx: 0, dy: -4 }, mouth: 'smile-slight', browL: -3, browR: -3 },
  sleeping:  { iris: { dx: 0, dy: 0 }, mouth: 'smile-slight', browL: 0, browR: 0 },
  dizzy:     { iris: { dx: 0, dy: 0, spin: true }, mouth: 'smile-wide', browL: -3, browR: 4 },
  love:      { iris: { dx: 0, dy: 0, hearts: true }, mouth: 'smile-wide', browL: -4, browR: -4 },
  mischief:  { iris: { dx: 3, dy: -1.5 }, mouth: 'smirk', browL: 0, browR: -5 },
  eating:    { iris: { dx: 0, dy: 1.5 }, mouth: 'chewing', browL: 0, browR: 0 },
};

export { EXPRESSIONS };

interface MonkeyModel {
  setMouth(shape: string): void;
  mouthMeshes: Record<string, THREE.Mesh>;
  parts: MonkeyParts;
}

import type * as THREE from 'three';

export class ExpressionController {
  model: MonkeyModel;
  current: MonkeyExpression;
  target: MonkeyExpression;
  blend: number;
  blendSpeed: number;
  autoResetTimer: ReturnType<typeof setTimeout> | null;
  blinkTimer: number;
  blinkInterval: number;
  isBlinking: boolean;
  blinkDuration: number;
  blinkElapsed: number;
  dizzyAngle: number;
  chewPhase: number;

  constructor(model: MonkeyModel) {
    this.model = model;
    this.current = 'normal';
    this.target = 'normal';
    this.blend = 1;
    this.blendSpeed = 5;
    this.autoResetTimer = null;
    this.blinkTimer = 0;
    this.blinkInterval = 3 + Math.random() * 4;
    this.isBlinking = false;
    this.blinkDuration = 0.12;
    this.blinkElapsed = 0;
    this.dizzyAngle = 0;
    this.chewPhase = 0;
  }

  set(name: MonkeyExpression, durationMs: number = 0): void {
    if (!EXPRESSIONS[name]) return;
    if (name === this.target && this.blend >= 0.9) return;
    this.current = this.target;
    this.target = name;
    this.blend = 0;
    if (this.autoResetTimer) clearTimeout(this.autoResetTimer);
    if (durationMs > 0) {
      this.autoResetTimer = setTimeout(() => this.set('normal'), durationMs);
    }
  }

  update(dt: number): void {
    if (this.blend < 1) {
      this.blend = Math.min(1, this.blend + dt * this.blendSpeed);
    }
    const t = this._easeInOut(this.blend);
    const from = EXPRESSIONS[this.current] || EXPRESSIONS.normal;
    const to = EXPRESSIONS[this.target] || EXPRESSIONS.normal;

    const dx = this._lerp(from.iris.dx, to.iris.dx, t);
    const dy = this._lerp(from.iris.dy, to.iris.dy, t);
    this._setIris(dx, dy);

    if (to.iris.spin) {
      this.dizzyAngle += dt * 8;
      const spinR = 3;
      const sdx = Math.cos(this.dizzyAngle) * spinR;
      const sdy = Math.sin(this.dizzyAngle) * spinR;
      this._setIris(sdx, sdy);
    }

    const mouthShape = t > 0.5 ? to.mouth : from.mouth;
    this.model.setMouth(mouthShape);

    if (to.mouth === 'chewing') {
      this.chewPhase += dt * 6;
      const chewScale = 1 + Math.sin(this.chewPhase) * 0.15;
      const mouthMesh = this.model.mouthMeshes['chewing'];
      if (mouthMesh) mouthMesh.scale.y = chewScale;
    }

    const browLAngle = this._lerp(from.browL, to.browL, t);
    const browRAngle = this._lerp(from.browR, to.browR, t);
    if (this.model.parts.browL) {
      this.model.parts.browL.position.y = -8 + browLAngle * 0.35;
      this.model.parts.browL.rotation.z = browLAngle * 0.04;
    }
    if (this.model.parts.browR) {
      this.model.parts.browR.position.y = -8 + browRAngle * 0.35;
      this.model.parts.browR.rotation.z = -browRAngle * 0.04;
    }
  }

  private _setIris(dx: number, dy: number): void {
    const m = this.model;
    if (m.parts.eyeL && m.parts.eyeL.iris) {
      m.parts.eyeL.iris.position.x = dx;
      m.parts.eyeL.iris.position.y = 1 + dy;
      m.parts.eyeL.pupil.position.x = dx;
      m.parts.eyeL.pupil.position.y = 1 + dy;
    }
    if (m.parts.eyeR && m.parts.eyeR.iris) {
      m.parts.eyeR.iris.position.x = dx;
      m.parts.eyeR.iris.position.y = 1 + dy;
      m.parts.eyeR.pupil.position.x = dx;
      m.parts.eyeR.pupil.position.y = 1 + dy;
    }
  }

  private _lerp(a: number, b: number, t: number): number { return a + (b - a) * t; }
  private _easeInOut(t: number): number { return t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t; }
}

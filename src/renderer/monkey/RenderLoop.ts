import type { MonkeyScene } from './MonkeyScene';
import type { PhysicsWorld } from './PhysicsWorld';
import type { ExpressionController } from './Expressions';

interface Ragdoll {
  applyAngularDamping(factor: number): void;
  clampAngularVelocity(max: number): void;
  getTorsoPosition(): { x: number; y: number };
  syncToModel(model: MonkeyModel): void;
  bodies: { torso: { angle: number } };
}

interface Tail {
  setAnchor(x: number, y: number): void;
  update(): void;
  applyWind(force: number): void;
  syncMeshes(): void;
}

interface StateMachine {
  update(dt: number): void;
}

interface Projectiles {
  update(dt: number): void;
}

interface MonkeyModel {}

interface Controller {
  _updateVine(): void;
}

interface RenderLoopConfig {
  scene: MonkeyScene;
  physics: PhysicsWorld;
  ragdoll: Ragdoll;
  tail: Tail;
  stateMachine: StateMachine;
  expressions: ExpressionController;
  projectiles: Projectiles;
  model: MonkeyModel;
  controller: Controller | null;
}

export class RenderLoop {
  scene: MonkeyScene;
  physics: PhysicsWorld;
  ragdoll: Ragdoll;
  tail: Tail;
  sm: StateMachine;
  expr: ExpressionController;
  projectiles: Projectiles;
  model: MonkeyModel;
  controller: Controller | null;
  lastTime: number;
  running: boolean;
  fixedStep: number;
  accumulator: number;

  constructor({ scene, physics, ragdoll, tail, stateMachine, expressions, projectiles, model, controller }: RenderLoopConfig) {
    this.scene = scene;
    this.physics = physics;
    this.ragdoll = ragdoll;
    this.tail = tail;
    this.sm = stateMachine;
    this.expr = expressions;
    this.projectiles = projectiles;
    this.model = model;
    this.controller = controller;
    this.lastTime = 0;
    this.running = false;
    this.fixedStep = 1000 / 60;
    this.accumulator = 0;
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    this._loop(this.lastTime);
  }

  stop(): void {
    this.running = false;
  }

  private _loop(timestamp: number): void {
    if (!this.running) return;
    const dt = Math.min(timestamp - this.lastTime, 50);
    this.lastTime = timestamp;
    this.accumulator += dt;
    while (this.accumulator >= this.fixedStep) {
      this.physics.step(this.fixedStep);
      this.ragdoll.applyAngularDamping(0.82);
      this.ragdoll.clampAngularVelocity(0.08);
      this.accumulator -= this.fixedStep;
    }
    const dtSec = dt / 1000;
    this.sm.update(dtSec);
    const torsoPos = this.ragdoll.getTorsoPosition();
    const torsoAngle = this.ragdoll.bodies.torso.angle;
    const tailAnchorX = torsoPos.x + Math.cos(torsoAngle + 0.5) * 18;
    const tailAnchorY = torsoPos.y + Math.sin(torsoAngle + 0.5) * 18;
    this.tail.setAnchor(tailAnchorX, tailAnchorY);
    this.tail.update();
    this.tail.applyWind(0.06);
    this.expr.update(dtSec);
    this.projectiles.update(dtSec);
    this.ragdoll.syncToModel(this.model);
    this.tail.syncMeshes();
    if (this.controller) this.controller._updateVine();
    this.scene.render();
    requestAnimationFrame((t) => this._loop(t));
  }
}

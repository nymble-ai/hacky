// RenderLoop.js — Orchestrates physics, tail, expressions, projectiles, and rendering

export class RenderLoop {
  constructor({ scene, physics, ragdoll, tail, stateMachine, expressions, projectiles, model, controller }) {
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
    this.fixedStep = 1000 / 60; // 16.67ms
    this.accumulator = 0;
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    this._loop(this.lastTime);
  }

  stop() {
    this.running = false;
  }

  _loop(timestamp) {
    if (!this.running) return;

    const dt = Math.min(timestamp - this.lastTime, 50); // cap at 50ms
    this.lastTime = timestamp;
    this.accumulator += dt;

    // 1. Fixed-step physics
    while (this.accumulator >= this.fixedStep) {
      this.physics.step(this.fixedStep);
      // Angular damping each physics step to prevent crazy spinning
      this.ragdoll.applyAngularDamping(0.82);
      this.ragdoll.clampAngularVelocity(0.08);
      this.accumulator -= this.fixedStep;
    }

    const dtSec = dt / 1000;

    // 2. State machine update
    this.sm.update(dtSec);

    // 3. Verlet tail
    const torsoPos = this.ragdoll.getTorsoPosition();
    const torsoAngle = this.ragdoll.bodies.torso.angle;
    // Tail attaches at lower-right of torso, rotated with body
    const tailAnchorX = torsoPos.x + Math.cos(torsoAngle + 0.5) * 18;
    const tailAnchorY = torsoPos.y + Math.sin(torsoAngle + 0.5) * 18;
    this.tail.setAnchor(tailAnchorX, tailAnchorY);
    this.tail.update();
    this.tail.applyWind(0.06);

    // 4. Expressions
    this.expr.update(dtSec);

    // 5. Projectiles
    this.projectiles.update(dtSec);

    // 6. Sync physics bodies -> Three.js meshes
    this.ragdoll.syncToModel(this.model);
    this.tail.syncMeshes();

    // 7. Update vine
    if (this.controller) this.controller._updateVine();

    // 8. Render
    this.scene.render();

    requestAnimationFrame((t) => this._loop(t));
  }
}

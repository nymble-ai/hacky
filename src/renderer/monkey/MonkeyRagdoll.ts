import Matter from 'matter-js';
import type { RagdollBodies, LimbParts, MonkeyParts, Point2D } from './types';

const { Bodies, Composite, Constraint, Body } = Matter;

interface PhysicsWorld {
  world: Matter.Composite;
  engine: Matter.Engine;
}

export class MonkeyRagdoll {
  pw: PhysicsWorld;
  bodies: RagdollBodies;
  constraints: Record<string, Matter.Constraint> = {};
  hangConstraint: Matter.Constraint | null = null;
  hangConstraintR: Matter.Constraint | null = null;
  gravityEnabled = true;

  constructor(physicsWorld: PhysicsWorld, startX: number, startY: number) {
    this.pw = physicsWorld;
    const group = Body.nextGroup(true);
    const cf = { group };
    this.bodies = {
      torso: Bodies.circle(startX, startY, 18, { collisionFilter: cf, mass: 5, frictionAir: 0.15, restitution: 0.15, inertia: 1500 }),
      head: Bodies.circle(startX, startY - 36, 20, { collisionFilter: cf, mass: 4, frictionAir: 0.25, restitution: 0.1, inertia: 4000 }),
      upperArmL: Bodies.rectangle(startX - 16, startY - 16, 7, 22, { collisionFilter: cf, mass: 0.7, frictionAir: 0.10, inertia: 200 }),
      upperArmR: Bodies.rectangle(startX + 16, startY - 16, 7, 22, { collisionFilter: cf, mass: 0.7, frictionAir: 0.10, inertia: 200 }),
      lowerArmL: Bodies.rectangle(startX - 16, startY - 36, 6, 18, { collisionFilter: cf, mass: 0.4, frictionAir: 0.10, inertia: 100 }),
      lowerArmR: Bodies.rectangle(startX + 16, startY - 36, 6, 18, { collisionFilter: cf, mass: 0.4, frictionAir: 0.10, inertia: 100 }),
      upperLegL: Bodies.rectangle(startX - 10, startY + 24, 8, 20, { collisionFilter: cf, mass: 0.9, frictionAir: 0.10, inertia: 200 }),
      upperLegR: Bodies.rectangle(startX + 10, startY + 24, 8, 20, { collisionFilter: cf, mass: 0.9, frictionAir: 0.10, inertia: 200 }),
      lowerLegL: Bodies.rectangle(startX - 10, startY + 44, 6, 16, { collisionFilter: cf, mass: 0.4, frictionAir: 0.10, inertia: 100 }),
      lowerLegR: Bodies.rectangle(startX + 10, startY + 44, 6, 16, { collisionFilter: cf, mass: 0.4, frictionAir: 0.10, inertia: 100 }),
    };
    Composite.add(this.pw.world, Object.values(this.bodies));
    this._createJoints();
  }

  private _pin(
    bodyA: Matter.Body, bodyB: Matter.Body,
    ptA: Matter.Vector, ptB: Matter.Vector,
    stiffness = 0.7, damping = 0.3
  ): Matter.Constraint {
    return Constraint.create({ bodyA, bodyB, pointA: ptA, pointB: ptB, stiffness, damping, length: 0 });
  }

  private _createJoints(): void {
    const b = this.bodies;
    this.constraints.neck = this._pin(b.torso, b.head, { x: 0, y: -18 }, { x: 0, y: 18 }, 1.0, 0.9);
    this.constraints.shoulderL = this._pin(b.torso, b.upperArmL, { x: -16, y: -10 }, { x: 0, y: -11 }, 0.8, 0.5);
    this.constraints.shoulderR = this._pin(b.torso, b.upperArmR, { x: 16, y: -10 }, { x: 0, y: -11 }, 0.8, 0.5);
    this.constraints.elbowL = this._pin(b.upperArmL, b.lowerArmL, { x: 0, y: 11 }, { x: 0, y: -9 }, 0.75, 0.5);
    this.constraints.elbowR = this._pin(b.upperArmR, b.lowerArmR, { x: 0, y: 11 }, { x: 0, y: -9 }, 0.75, 0.5);
    this.constraints.hipL = this._pin(b.torso, b.upperLegL, { x: -10, y: 16 }, { x: 0, y: -10 }, 0.85, 0.5);
    this.constraints.hipR = this._pin(b.torso, b.upperLegR, { x: 10, y: 16 }, { x: 0, y: -10 }, 0.85, 0.5);
    this.constraints.kneeL = this._pin(b.upperLegL, b.lowerLegL, { x: 0, y: 10 }, { x: 0, y: -8 }, 0.7, 0.5);
    this.constraints.kneeR = this._pin(b.upperLegR, b.lowerLegR, { x: 0, y: 10 }, { x: 0, y: -8 }, 0.7, 0.5);
    Composite.add(this.pw.world, Object.values(this.constraints));
  }

  syncToModel(model: { parts: MonkeyParts }): void {
    const b = this.bodies;
    model.parts.torso.position.set(b.torso.position.x, b.torso.position.y, 0);
    model.parts.torso.rotation.z = b.torso.angle;
    model.parts.head.position.set(b.head.position.x, b.head.position.y, 0);
    model.parts.head.rotation.z = b.head.angle;
    this._syncLimb(b.upperArmL, b.lowerArmL, model.parts.armL);
    this._syncLimb(b.upperArmR, b.lowerArmR, model.parts.armR);
    this._syncLimb(b.upperLegL, b.lowerLegL, model.parts.legL);
    this._syncLimb(b.upperLegR, b.lowerLegR, model.parts.legR);
  }

  private _syncLimb(upperBody: Matter.Body, lowerBody: Matter.Body, limbParts: LimbParts): void {
    if (!limbParts) return;
    limbParts.group.position.set(upperBody.position.x, upperBody.position.y, 0);
    limbParts.group.rotation.z = upperBody.angle;
    const wdx = lowerBody.position.x - upperBody.position.x;
    const wdy = lowerBody.position.y - upperBody.position.y;
    const cos = Math.cos(-upperBody.angle);
    const sin = Math.sin(-upperBody.angle);
    const ldx = wdx * cos - wdy * sin;
    const ldy = wdx * sin + wdy * cos;
    limbParts.lower.position.set(ldx, ldy, 0);
    limbParts.lower.rotation.z = lowerBody.angle - upperBody.angle;
    if (limbParts.hand) { limbParts.hand.position.set(ldx, ldy + 14, 0); limbParts.hand.rotation.z = lowerBody.angle - upperBody.angle; }
    if (limbParts.foot) { limbParts.foot.position.set(ldx, ldy + 12, 2); limbParts.foot.rotation.z = lowerBody.angle - upperBody.angle; }
  }

  createHangConstraint(worldX: number, worldY: number): void {
    this.removeHangConstraint();
    this.hangConstraint = Constraint.create({ bodyA: this.bodies.lowerArmL, pointA: { x: 0, y: -9 }, pointB: { x: worldX, y: worldY }, stiffness: 0.9, damping: 0.5, length: 0 });
    this.hangConstraintR = Constraint.create({ bodyA: this.bodies.lowerArmR, pointA: { x: 0, y: -9 }, pointB: { x: worldX + 8, y: worldY }, stiffness: 0.85, damping: 0.5, length: 0 });
    Composite.add(this.pw.world, [this.hangConstraint, this.hangConstraintR]);
  }

  removeHangConstraint(): void {
    if (this.hangConstraint) { Composite.remove(this.pw.world, this.hangConstraint); this.hangConstraint = null; }
    if (this.hangConstraintR) { Composite.remove(this.pw.world, this.hangConstraintR); this.hangConstraintR = null; }
  }

  setGravity(enabled: boolean): void {
    this.gravityEnabled = enabled;
    this.pw.engine.gravity.y = enabled ? 0.8 : 0;
  }

  applyAngularDamping(factor = 0.85): void {
    for (const body of Object.values(this.bodies)) {
      Body.setAngularVelocity(body, body.angularVelocity * factor);
      if (body === this.bodies.torso) { const correction = -body.angle * 0.06; Body.setAngularVelocity(body, body.angularVelocity + correction); }
      if (body === this.bodies.head) { const angleDiff = body.angle - this.bodies.torso.angle; Body.setAngularVelocity(body, body.angularVelocity - angleDiff * 0.2); }
    }
  }

  clampAngularVelocity(max = 0.08): void {
    for (const body of Object.values(this.bodies)) {
      const limit = body === this.bodies.head ? max * 0.3 : max;
      if (Math.abs(body.angularVelocity) > limit) { Body.setAngularVelocity(body, Math.sign(body.angularVelocity) * limit); }
    }
  }

  getTorsoPosition(): Point2D { return { x: this.bodies.torso.position.x, y: this.bodies.torso.position.y }; }
  getTorsoVelocity(): Point2D { return { x: this.bodies.torso.velocity.x, y: this.bodies.torso.velocity.y }; }
  getHandPosition(): Point2D {
    const lL = this.bodies.lowerArmL;
    const lR = this.bodies.lowerArmR;
    return { x: (lL.position.x + lR.position.x) / 2, y: Math.min(lL.position.y, lR.position.y) - 9 };
  }
}

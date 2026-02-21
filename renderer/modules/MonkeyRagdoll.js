// MonkeyRagdoll.js — Matter.js ragdoll bodies, constraints, physics-to-mesh sync
const Matter = window.Matter;
const { Bodies, Composite, Constraint, Body } = Matter;

export class MonkeyRagdoll {
  constructor(physicsWorld, startX, startY) {
    this.pw = physicsWorld;
    this.bodies = {};
    this.constraints = {};
    this.hangConstraint = null;
    this.gravityEnabled = true;

    const group = Body.nextGroup(true); // non-colliding within group
    const cf = { group };

    // --- Bodies (high frictionAir + inertia for rigid feel) ---
    this.bodies.torso = Bodies.circle(startX, startY, 18, {
      collisionFilter: cf, mass: 5, frictionAir: 0.15, restitution: 0.15, inertia: 1500,
    });
    this.bodies.head = Bodies.circle(startX, startY - 36, 20, {
      collisionFilter: cf, mass: 4, frictionAir: 0.25, restitution: 0.1, inertia: 4000,
    });

    // Arms
    this.bodies.upperArmL = Bodies.rectangle(startX - 16, startY - 16, 7, 22, {
      collisionFilter: cf, mass: 0.7, frictionAir: 0.10, inertia: 200,
    });
    this.bodies.upperArmR = Bodies.rectangle(startX + 16, startY - 16, 7, 22, {
      collisionFilter: cf, mass: 0.7, frictionAir: 0.10, inertia: 200,
    });
    this.bodies.lowerArmL = Bodies.rectangle(startX - 16, startY - 36, 6, 18, {
      collisionFilter: cf, mass: 0.4, frictionAir: 0.10, inertia: 100,
    });
    this.bodies.lowerArmR = Bodies.rectangle(startX + 16, startY - 36, 6, 18, {
      collisionFilter: cf, mass: 0.4, frictionAir: 0.10, inertia: 100,
    });

    // Legs
    this.bodies.upperLegL = Bodies.rectangle(startX - 10, startY + 24, 8, 20, {
      collisionFilter: cf, mass: 0.9, frictionAir: 0.10, inertia: 200,
    });
    this.bodies.upperLegR = Bodies.rectangle(startX + 10, startY + 24, 8, 20, {
      collisionFilter: cf, mass: 0.9, frictionAir: 0.10, inertia: 200,
    });
    this.bodies.lowerLegL = Bodies.rectangle(startX - 10, startY + 44, 6, 16, {
      collisionFilter: cf, mass: 0.4, frictionAir: 0.10, inertia: 100,
    });
    this.bodies.lowerLegR = Bodies.rectangle(startX + 10, startY + 44, 6, 16, {
      collisionFilter: cf, mass: 0.4, frictionAir: 0.10, inertia: 100,
    });

    Composite.add(this.pw.world, Object.values(this.bodies));
    this._createJoints();
  }

  _pin(bodyA, bodyB, ptA, ptB, stiffness = 0.7, damping = 0.3) {
    return Constraint.create({
      bodyA, bodyB, pointA: ptA, pointB: ptB,
      stiffness, damping, length: 0,
    });
  }

  _createJoints() {
    const b = this.bodies;

    // Neck — nearly rigid to keep head locked to torso
    this.constraints.neck = this._pin(b.torso, b.head, { x: 0, y: -18 }, { x: 0, y: 18 }, 1.0, 0.9);

    // Shoulders — tight
    this.constraints.shoulderL = this._pin(b.torso, b.upperArmL, { x: -16, y: -10 }, { x: 0, y: -11 }, 0.8, 0.5);
    this.constraints.shoulderR = this._pin(b.torso, b.upperArmR, { x: 16, y: -10 }, { x: 0, y: -11 }, 0.8, 0.5);

    // Elbows
    this.constraints.elbowL = this._pin(b.upperArmL, b.lowerArmL, { x: 0, y: 11 }, { x: 0, y: -9 }, 0.75, 0.5);
    this.constraints.elbowR = this._pin(b.upperArmR, b.lowerArmR, { x: 0, y: 11 }, { x: 0, y: -9 }, 0.75, 0.5);

    // Hips — stiff
    this.constraints.hipL = this._pin(b.torso, b.upperLegL, { x: -10, y: 16 }, { x: 0, y: -10 }, 0.85, 0.5);
    this.constraints.hipR = this._pin(b.torso, b.upperLegR, { x: 10, y: 16 }, { x: 0, y: -10 }, 0.85, 0.5);

    // Knees
    this.constraints.kneeL = this._pin(b.upperLegL, b.lowerLegL, { x: 0, y: 10 }, { x: 0, y: -8 }, 0.7, 0.5);
    this.constraints.kneeR = this._pin(b.upperLegR, b.lowerLegR, { x: 0, y: 10 }, { x: 0, y: -8 }, 0.7, 0.5);

    Composite.add(this.pw.world, Object.values(this.constraints));
  }

  // Sync Three.js model parts to physics body positions
  syncToModel(model) {
    const b = this.bodies;

    // Torso group — positioned at torso body center
    model.parts.torso.position.set(b.torso.position.x, b.torso.position.y, 0);
    model.parts.torso.rotation.z = b.torso.angle;

    // Head — positioned at head body
    model.parts.head.position.set(b.head.position.x, b.head.position.y, 0);
    model.parts.head.rotation.z = b.head.angle;

    // Arms
    this._syncLimb(b.upperArmL, b.lowerArmL, model.parts.armL);
    this._syncLimb(b.upperArmR, b.lowerArmR, model.parts.armR);

    // Legs
    this._syncLimb(b.upperLegL, b.lowerLegL, model.parts.legL);
    this._syncLimb(b.upperLegR, b.lowerLegR, model.parts.legR);
  }

  _syncLimb(upperBody, lowerBody, limbParts) {
    if (!limbParts) return;
    // Position the group at the upper body center (world space)
    limbParts.group.position.set(upperBody.position.x, upperBody.position.y, 0);
    limbParts.group.rotation.z = upperBody.angle;

    // World-space delta between lower and upper bodies
    const wdx = lowerBody.position.x - upperBody.position.x;
    const wdy = lowerBody.position.y - upperBody.position.y;

    // Transform world delta into group's local frame (rotate by -upperBody.angle)
    const cos = Math.cos(-upperBody.angle);
    const sin = Math.sin(-upperBody.angle);
    const ldx = wdx * cos - wdy * sin;
    const ldy = wdx * sin + wdy * cos;

    limbParts.lower.position.set(ldx, ldy, 0);
    limbParts.lower.rotation.z = lowerBody.angle - upperBody.angle;

    // Hand/foot follows lower in local space
    if (limbParts.hand) {
      limbParts.hand.position.set(ldx, ldy + 14, 0);
      limbParts.hand.rotation.z = lowerBody.angle - upperBody.angle;
    }
    if (limbParts.foot) {
      limbParts.foot.position.set(ldx, ldy + 12, 2);
      limbParts.foot.rotation.z = lowerBody.angle - upperBody.angle;
    }
  }

  // Hang from a point (vine attachment)
  createHangConstraint(worldX, worldY) {
    this.removeHangConstraint();
    this.hangConstraint = Constraint.create({
      bodyA: this.bodies.lowerArmL,
      pointA: { x: 0, y: -9 },
      pointB: { x: worldX, y: worldY },
      stiffness: 0.9,
      damping: 0.5,
      length: 0,
    });
    // Also pin right hand near same point
    this.hangConstraintR = Constraint.create({
      bodyA: this.bodies.lowerArmR,
      pointA: { x: 0, y: -9 },
      pointB: { x: worldX + 8, y: worldY },
      stiffness: 0.85,
      damping: 0.5,
      length: 0,
    });
    Composite.add(this.pw.world, [this.hangConstraint, this.hangConstraintR]);
  }

  removeHangConstraint() {
    if (this.hangConstraint) {
      Composite.remove(this.pw.world, this.hangConstraint);
      this.hangConstraint = null;
    }
    if (this.hangConstraintR) {
      Composite.remove(this.pw.world, this.hangConstraintR);
      this.hangConstraintR = null;
    }
  }

  setGravity(enabled) {
    this.gravityEnabled = enabled;
    this.pw.engine.gravity.y = enabled ? 0.8 : 0;
  }

  // Apply angular damping to prevent wild spinning — call each frame
  applyAngularDamping(factor = 0.85) {
    for (const body of Object.values(this.bodies)) {
      // Strong angular damping — multiply angular velocity by factor each frame
      Body.setAngularVelocity(body, body.angularVelocity * factor);

      // Pull torso toward upright (angle 0)
      if (body === this.bodies.torso) {
        const correction = -body.angle * 0.06;
        Body.setAngularVelocity(body, body.angularVelocity + correction);
      }
      // Head tightly follows torso angle — no independent flopping
      if (body === this.bodies.head) {
        const angleDiff = body.angle - this.bodies.torso.angle;
        Body.setAngularVelocity(body, body.angularVelocity - angleDiff * 0.2);
      }
    }
  }

  // Clamp all angular velocities to prevent extreme spinning
  clampAngularVelocity(max = 0.08) {
    for (const body of Object.values(this.bodies)) {
      // Head gets much tighter clamping
      const limit = body === this.bodies.head ? max * 0.3 : max;
      if (Math.abs(body.angularVelocity) > limit) {
        Body.setAngularVelocity(body, Math.sign(body.angularVelocity) * limit);
      }
    }
  }

  getTorsoPosition() {
    return { x: this.bodies.torso.position.x, y: this.bodies.torso.position.y };
  }

  getTorsoVelocity() {
    return { x: this.bodies.torso.velocity.x, y: this.bodies.torso.velocity.y };
  }

  getHandPosition() {
    // Average of both lower arm tips (where hands are)
    const lL = this.bodies.lowerArmL;
    const lR = this.bodies.lowerArmR;
    return {
      x: (lL.position.x + lR.position.x) / 2,
      y: Math.min(lL.position.y, lR.position.y) - 9,
    };
  }
}

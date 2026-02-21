// StateMachine.js — 10 behavior states with transitions and per-state update logic
const Matter = window.Matter;
const { Body } = Matter;

export const STATES = {
  IDLE:      'idle',
  WALKING:   'walking',
  CLIMBING:  'climbing',
  HANGING:   'hanging',
  SWINGING:  'swinging',
  FLYING:    'flying',
  LANDING:   'landing',
  DRAGGED:   'dragged',
  THROWN:     'thrown',
  THROWING:  'throwing',
};

const TRANSITIONS = {
  idle:      { startWalk: 'walking', startClimb: 'climbing', grabbed: 'dragged', fall: 'flying', startSwing: 'swinging', throwBanana: 'throwing', hang: 'hanging' },
  walking:   { stop: 'idle', reachEdge: 'climbing', grabbed: 'dragged', fall: 'flying' },
  climbing:  { reachTop: 'hanging', fall: 'flying', grabbed: 'dragged', stop: 'idle' },
  hanging:   { grabbed: 'dragged' },
  swinging:  { release: 'flying', settle: 'hanging', grabbed: 'dragged' },
  flying:    { land: 'landing', hitWall: 'landing', grabbed: 'dragged', hang: 'hanging' },
  landing:   { recovered: 'hanging', bounce: 'flying' },
  dragged:   { released: 'thrown', releasedGently: 'idle', releasedHanging: 'hanging' },
  thrown:    { land: 'landing', hitWall: 'landing', grabbed: 'dragged', hang: 'hanging' },
  throwing:  { done: 'idle', doneHanging: 'hanging' },
};

export class MonkeyStateMachine {
  constructor(ragdoll, model, expressionCtrl, tail, projectiles) {
    this.state = STATES.HANGING;
    this.ragdoll = ragdoll;
    this.model = model;
    this.expr = expressionCtrl;
    this.tail = tail;
    this.projectiles = projectiles;
    this.stateTimer = 0;
    this.data = {};
    this.onStateChange = null; // callback(newState, oldState)

    // Fidget tracking
    this.fidgetTimer = 0;
    this.fidgetInterval = 4 + Math.random() * 5;
    this.idleTime = 0;
  }

  transition(event, eventData = {}) {
    const allowed = TRANSITIONS[this.state];
    if (!allowed || !allowed[event]) return false;

    const oldState = this.state;
    const newState = allowed[event];
    this._exitState(oldState);
    this.state = newState;
    this.stateTimer = 0;
    this.data = { ...eventData };
    this._enterState(newState);
    if (this.onStateChange) this.onStateChange(newState, oldState);
    return true;
  }

  _enterState(state) {
    const b = this.ragdoll.bodies;
    switch (state) {
      case STATES.IDLE:
        this.expr.set('normal');
        this.ragdoll.setGravity(true);
        this.idleTime = 0;
        break;

      case STATES.HANGING: {
        this.expr.set('happy', 2000);
        this.ragdoll.setGravity(true);
        const hangX = this.data.hangX ?? this.ragdoll.getTorsoPosition().x;
        const hangY = this.data.hangY ?? 60;
        this.ragdoll.createHangConstraint(hangX, hangY);
        break;
      }

      case STATES.WALKING:
        this.expr.set('normal');
        this.data.walkDir = this.data.walkDir || (Math.random() > 0.5 ? 1 : -1);
        this.data.walkSpeed = 1.8;
        this.data.stepPhase = 0;
        break;

      case STATES.CLIMBING:
        this.expr.set('excited');
        break;

      case STATES.SWINGING:
        this.expr.set('excited');
        // Apply angular force for swinging
        Body.setAngularVelocity(b.torso, (this.data.swingDir || 1) * 0.05);
        break;

      case STATES.FLYING:
        this.expr.set('surprised');
        this.ragdoll.removeHangConstraint();
        this.ragdoll.setGravity(true);
        this.tail.applyImpulse(
          b.torso.velocity.x * 0.4,
          b.torso.velocity.y * 0.4
        );
        break;

      case STATES.LANDING:
        this.expr.set('dizzy', 1200);
        this.data.landTimer = 0;
        this.data.landDuration = 800;
        // Squash effect
        this.model.parts.torso.scale.set(1.3, 0.7, 1);
        break;

      case STATES.DRAGGED:
        this.expr.set('surprised');
        this.ragdoll.removeHangConstraint();
        this.ragdoll.setGravity(false);
        // Kill all velocities
        for (const body of Object.values(b)) {
          Body.setVelocity(body, { x: 0, y: 0 });
          Body.setAngularVelocity(body, 0);
        }
        break;

      case STATES.THROWN:
        this.expr.set('excited');
        this.ragdoll.setGravity(true);
        if (this.data.throwVelocity) {
          Body.setVelocity(b.torso, this.data.throwVelocity);
        }
        this.tail.applyImpulse(
          (this.data.throwVelocity?.x || 0) * 0.5,
          (this.data.throwVelocity?.y || 0) * 0.5
        );
        break;

      case STATES.THROWING:
        this.expr.set('mischief');
        this.data.throwTimer = 0;
        this.data.throwPhase = 'windup'; // windup -> release -> done
        break;
    }
  }

  _exitState(state) {
    switch (state) {
      case STATES.DRAGGED:
        this.ragdoll.setGravity(true);
        break;
      case STATES.LANDING:
        // Restore squash
        this.model.parts.torso.scale.set(1, 1, 1);
        break;
    }
  }

  update(dt) {
    this.stateTimer += dt;

    switch (this.state) {
      case STATES.IDLE: this._updateIdle(dt); break;
      case STATES.WALKING: this._updateWalking(dt); break;
      case STATES.HANGING: this._updateHanging(dt); break;
      case STATES.SWINGING: this._updateSwinging(dt); break;
      case STATES.FLYING: this._updateFlying(dt); break;
      case STATES.LANDING: this._updateLanding(dt); break;
      case STATES.DRAGGED: this._updateDragged(dt); break;
      case STATES.THROWN: this._updateFlying(dt); break; // same physics as flying
      case STATES.CLIMBING: this._updateClimbing(dt); break;
      case STATES.THROWING: this._updateThrowing(dt); break;
    }
  }

  // --- Per-State Updates ---

  _updateIdle(dt) {
    this.idleTime += dt;

    // Auto-return to vine quickly
    if (this.idleTime > 0.5) {
      const sw = this.ragdoll.pw.screenWidth;
      const hangX = sw * (0.3 + Math.random() * 0.4);
      this.transition('hang', { hangX, hangY: 60 });
      return;
    }

    // Check if monkey fell off screen
    const pos = this.ragdoll.getTorsoPosition();
    if (pos.y > this.ragdoll.pw.screenHeight + 50) {
      this.transition('hang', { hangX: this.ragdoll.pw.screenWidth / 2, hangY: 60 });
    }
  }

  _doFidget() {
    const roll = Math.random();
    if (roll < 0.12) {
      this.expr.set('thinking', 1500);
    } else if (roll < 0.22) {
      this.expr.set('lookLeft', 800);
      setTimeout(() => this.expr.set('lookRight', 800), 900);
    } else if (roll < 0.32) {
      this.expr.set('listening', 2200);
    } else if (roll < 0.42) {
      this.expr.set('eating', 2500);
      this.model.parts.banana.visible = true;
      setTimeout(() => { this.model.parts.banana.visible = false; }, 2500);
    } else if (roll < 0.50) {
      this.expr.set('lookUp', 1500);
    } else if (roll < 0.58) {
      this.expr.set('happy', 2000);
    } else if (roll < 0.66) {
      this.expr.set('excited', 1500);
    } else {
      // Natural pause
    }
  }

  _doHangingFidget() {
    // Expression-only fidgets for hanging — always happy/curious
    const roll = Math.random();
    if (roll < 0.12) {
      this.expr.set('thinking', 1500);
    } else if (roll < 0.22) {
      this.expr.set('lookLeft', 800);
      setTimeout(() => this.expr.set('lookRight', 800), 900);
    } else if (roll < 0.32) {
      this.expr.set('listening', 2200);
    } else if (roll < 0.42) {
      this.expr.set('lookUp', 1500);
    } else if (roll < 0.52) {
      this.expr.set('eating', 2500);
      this.model.parts.banana.visible = true;
      setTimeout(() => { this.model.parts.banana.visible = false; }, 2500);
    } else if (roll < 0.62) {
      this.expr.set('happy', 2000);
    } else if (roll < 0.72) {
      this.expr.set('excited', 1500);
    } else if (roll < 0.80) {
      this.expr.set('mischief', 1500);
    } else {
      // Natural pause
    }
  }

  _updateWalking(dt) {
    const b = this.ragdoll.bodies.torso;
    Body.setVelocity(b, {
      x: this.data.walkSpeed * this.data.walkDir,
      y: b.velocity.y,
    });

    // Walk cycle phase for leg animation
    this.data.stepPhase += dt * 5;

    // Stop after 2-5 seconds
    if (this.stateTimer > 2 + Math.random() * 3) {
      this.transition('stop');
      return;
    }

    // Screen edge -> start climbing
    const pos = this.ragdoll.getTorsoPosition();
    if (pos.x < 60 || pos.x > this.ragdoll.pw.screenWidth - 60) {
      this.transition('reachEdge', { edge: pos.x < 60 ? 'left' : 'right' });
    }
  }

  _updateHanging(dt) {
    // Subtle pendulum sway
    const t = performance.now() * 0.001;
    const torso = this.ragdoll.bodies.torso;
    Body.applyForce(torso, torso.position, {
      x: Math.sin(t * 0.8) * 0.00003,
      y: 0,
    });

    // Expression-only fidgets while hanging (no state transitions)
    this.fidgetTimer += dt;
    if (this.fidgetTimer >= this.fidgetInterval) {
      this.fidgetTimer = 0;
      this.fidgetInterval = 4 + Math.random() * 6;
      this._doHangingFidget();
    }
  }

  _updateSwinging(dt) {
    // Apply periodic force for swinging
    const t = performance.now() * 0.001;
    const torso = this.ragdoll.bodies.torso;
    const dir = this.data.swingDir || 1;
    Body.applyForce(torso, torso.position, {
      x: Math.sin(t * 2) * 0.0002 * dir,
      y: 0,
    });

    // After a few swings, settle or release
    if (this.stateTimer > 3 + Math.random() * 3) {
      if (Math.random() > 0.5) {
        this.transition('release');
      } else {
        this.transition('settle');
      }
    }
  }

  _updateFlying(dt) {
    const pos = this.ragdoll.getTorsoPosition();
    const sw = this.ragdoll.pw.screenWidth;
    const sh = this.ragdoll.pw.screenHeight;

    // Landing check (near bottom)
    if (pos.y > sh - 80) {
      this.transition('land');
      return;
    }
    // Wall collision
    if (pos.x < 40 || pos.x > sw - 40) {
      this.transition('hitWall');
      return;
    }
    // Auto-return to vine after 2 seconds of flying
    if (this.stateTimer > 2) {
      this.transition('hang', {
        hangX: Math.max(80, Math.min(pos.x, sw - 80)),
        hangY: 60,
      });
    }
  }

  _updateLanding(dt) {
    this.data.landTimer += dt * 1000;

    // Animate squash->stretch recovery
    const t = Math.min(1, this.data.landTimer / this.data.landDuration);
    const squashX = 1.3 - 0.3 * t;
    const squashY = 0.7 + 0.3 * t;
    this.model.parts.torso.scale.set(squashX, squashY, 1);

    if (this.data.landTimer >= this.data.landDuration) {
      const pos = this.ragdoll.getTorsoPosition();
      const sw = this.ragdoll.pw.screenWidth;
      this.transition('recovered', {
        hangX: Math.max(80, Math.min(pos.x, sw - 80)),
        hangY: 60,
      });
    }
  }

  _updateDragged(dt) {
    if (this.data.mousePos) {
      const torso = this.ragdoll.bodies.torso;
      Body.setPosition(torso, this.data.mousePos);
      Body.setVelocity(torso, { x: 0, y: 0 });
    }
  }

  _updateClimbing(dt) {
    // Basic climbing: move upward along screen edge
    const torso = this.ragdoll.bodies.torso;
    const climbSpeed = -1.5;
    Body.setVelocity(torso, { x: 0, y: climbSpeed });

    const pos = this.ragdoll.getTorsoPosition();
    if (pos.y < 100) {
      this.transition('reachTop', { hangX: pos.x, hangY: 60 });
    }
  }

  _updateThrowing(dt) {
    this.data.throwTimer += dt * 1000;

    if (this.data.throwPhase === 'windup' && this.data.throwTimer > 400) {
      // Release projectile
      this.data.throwPhase = 'release';
      const pos = this.ragdoll.getTorsoPosition();
      const dir = Math.random() > 0.5 ? 1 : -1;
      const type = Math.random() > 0.7 ? 'coconut' : 'banana';
      if (this.projectiles) {
        this.projectiles.throw(
          pos.x + dir * 30,
          pos.y - 20,
          dir * (6 + Math.random() * 4),
          -(4 + Math.random() * 3),
          type
        );
      }
    }

    if (this.data.throwTimer > 900) {
      if (this.ragdoll.hangConstraint) {
        this.transition('doneHanging');
      } else {
        this.transition('done');
      }
    }
  }
}

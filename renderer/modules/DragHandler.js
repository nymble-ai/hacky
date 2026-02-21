// DragHandler.js — Mouse drag/throw interaction with physics
const Matter = window.Matter;
const { Body } = Matter;

export class DragHandler {
  constructor(ragdoll, stateMachine) {
    this.ragdoll = ragdoll;
    this.sm = stateMachine;
    this.isDragging = false;
    this.mousePos = { x: 0, y: 0 };
    this.prevMousePos = { x: 0, y: 0 };
    this.velocityHistory = []; // last N mouse deltas for throw velocity
    this.maxHistory = 6;
    this.hitRadius = 55; // px radius for clicking the monkey

    this._onMouseMove = this._onMouseMove.bind(this);
    this._onMouseDown = this._onMouseDown.bind(this);
    this._onMouseUp = this._onMouseUp.bind(this);

    document.addEventListener('mousemove', this._onMouseMove);
    document.addEventListener('mousedown', this._onMouseDown);
    document.addEventListener('mouseup', this._onMouseUp);
  }

  isOverMonkey(screenX, screenY) {
    const pos = this.ragdoll.getTorsoPosition();
    const dx = screenX - pos.x;
    const dy = screenY - pos.y;
    return Math.sqrt(dx * dx + dy * dy) < this.hitRadius;
  }

  _onMouseMove(e) {
    this.prevMousePos = { ...this.mousePos };
    this.mousePos = { x: e.clientX, y: e.clientY };

    if (this.isDragging) {
      // Track velocity for throw calculation
      this.velocityHistory.push({
        dx: this.mousePos.x - this.prevMousePos.x,
        dy: this.mousePos.y - this.prevMousePos.y,
        t: performance.now(),
      });
      if (this.velocityHistory.length > this.maxHistory) {
        this.velocityHistory.shift();
      }

      // Update state machine drag position
      this.sm.data.mousePos = { x: e.clientX, y: e.clientY };
    }
  }

  _onMouseDown(e) {
    if (!this.isOverMonkey(e.clientX, e.clientY)) return;

    // Prevent default to avoid text selection
    e.preventDefault();

    this.isDragging = true;
    this.velocityHistory = [];
    this.sm.transition('grabbed');
    this.sm.data.mousePos = { x: e.clientX, y: e.clientY };
  }

  _onMouseUp(e) {
    if (!this.isDragging) return;
    this.isDragging = false;

    // Calculate throw velocity from recent mouse movement
    const vel = this._calculateThrowVelocity();
    const speed = Math.sqrt(vel.x * vel.x + vel.y * vel.y);

    if (speed > 3) {
      // Fast release = throw
      const maxSpeed = 25;
      const scale = speed > maxSpeed ? maxSpeed / speed : 1;
      this.sm.transition('released', {
        throwVelocity: { x: vel.x * scale, y: vel.y * scale },
      });
    } else {
      // Gentle release = return to vine
      const sw = this.ragdoll.pw.screenWidth;
      const hangX = this.ragdoll.getTorsoPosition().x;
      this.sm.transition('releasedHanging', {
        hangX: Math.max(80, Math.min(hangX, sw - 80)),
        hangY: 60,
      });
    }
  }

  _calculateThrowVelocity() {
    if (this.velocityHistory.length < 2) return { x: 0, y: 0 };

    // Average the recent velocity samples (weighted toward most recent)
    let totalDx = 0, totalDy = 0, totalWeight = 0;
    for (let i = 0; i < this.velocityHistory.length; i++) {
      const weight = (i + 1) / this.velocityHistory.length; // more recent = higher weight
      totalDx += this.velocityHistory[i].dx * weight;
      totalDy += this.velocityHistory[i].dy * weight;
      totalWeight += weight;
    }

    return {
      x: (totalDx / totalWeight) * 1.5, // amplify a bit for fun
      y: (totalDy / totalWeight) * 1.5,
    };
  }

  destroy() {
    document.removeEventListener('mousemove', this._onMouseMove);
    document.removeEventListener('mousedown', this._onMouseDown);
    document.removeEventListener('mouseup', this._onMouseUp);
  }
}

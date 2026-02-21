import Matter from 'matter-js';
import type { VelocitySample, Point2D } from './types';

const { Body } = Matter;

interface Ragdoll {
  pw: { screenWidth: number };
  getTorsoPosition(): Point2D;
  bodies: Record<string, Matter.Body>;
}

interface StateMachine {
  data: Record<string, unknown>;
  transition(state: string, payload?: Record<string, unknown>): void;
}

export class DragHandler {
  ragdoll: Ragdoll;
  sm: StateMachine;
  isDragging: boolean;
  mousePos: Point2D;
  prevMousePos: Point2D;
  velocityHistory: VelocitySample[];
  maxHistory: number;
  hitRadius: number;

  private _onMouseMove: (e: MouseEvent) => void;
  private _onMouseDown: (e: MouseEvent) => void;
  private _onMouseUp: (e: MouseEvent) => void;

  constructor(ragdoll: Ragdoll, stateMachine: StateMachine) {
    this.ragdoll = ragdoll;
    this.sm = stateMachine;
    this.isDragging = false;
    this.mousePos = { x: 0, y: 0 };
    this.prevMousePos = { x: 0, y: 0 };
    this.velocityHistory = [];
    this.maxHistory = 6;
    this.hitRadius = 55;
    this._onMouseMove = this._handleMouseMove.bind(this);
    this._onMouseDown = this._handleMouseDown.bind(this);
    this._onMouseUp = this._handleMouseUp.bind(this);
    document.addEventListener('mousemove', this._onMouseMove);
    document.addEventListener('mousedown', this._onMouseDown);
    document.addEventListener('mouseup', this._onMouseUp);
  }

  isOverMonkey(screenX: number, screenY: number): boolean {
    const pos = this.ragdoll.getTorsoPosition();
    const dx = screenX - pos.x;
    const dy = screenY - pos.y;
    return Math.sqrt(dx * dx + dy * dy) < this.hitRadius;
  }

  private _handleMouseMove(e: MouseEvent): void {
    this.prevMousePos = { ...this.mousePos };
    this.mousePos = { x: e.clientX, y: e.clientY };
    if (this.isDragging) {
      this.velocityHistory.push({
        dx: this.mousePos.x - this.prevMousePos.x,
        dy: this.mousePos.y - this.prevMousePos.y,
        t: performance.now(),
      });
      if (this.velocityHistory.length > this.maxHistory) {
        this.velocityHistory.shift();
      }
      this.sm.data.mousePos = { x: e.clientX, y: e.clientY };
    }
  }

  private _handleMouseDown(e: MouseEvent): void {
    if (!this.isOverMonkey(e.clientX, e.clientY)) return;
    e.preventDefault();
    this.isDragging = true;
    this.velocityHistory = [];
    this.sm.transition('grabbed');
    this.sm.data.mousePos = { x: e.clientX, y: e.clientY };
  }

  private _handleMouseUp(_e: MouseEvent): void {
    if (!this.isDragging) return;
    this.isDragging = false;
    const vel = this._calculateThrowVelocity();
    const speed = Math.sqrt(vel.x * vel.x + vel.y * vel.y);
    if (speed > 3) {
      const maxSpeed = 25;
      const scale = speed > maxSpeed ? maxSpeed / speed : 1;
      this.sm.transition('released', {
        throwVelocity: { x: vel.x * scale, y: vel.y * scale },
      });
    } else {
      const sw = this.ragdoll.pw.screenWidth;
      const hangX = this.ragdoll.getTorsoPosition().x;
      this.sm.transition('releasedHanging', {
        hangX: Math.max(80, Math.min(hangX, sw - 80)),
        hangY: 60,
      });
    }
  }

  private _calculateThrowVelocity(): Point2D {
    if (this.velocityHistory.length < 2) return { x: 0, y: 0 };
    let totalDx = 0;
    let totalDy = 0;
    let totalWeight = 0;
    for (let i = 0; i < this.velocityHistory.length; i++) {
      const weight = (i + 1) / this.velocityHistory.length;
      totalDx += this.velocityHistory[i].dx * weight;
      totalDy += this.velocityHistory[i].dy * weight;
      totalWeight += weight;
    }
    return {
      x: (totalDx / totalWeight) * 1.5,
      y: (totalDy / totalWeight) * 1.5,
    };
  }

  destroy(): void {
    document.removeEventListener('mousemove', this._onMouseMove);
    document.removeEventListener('mousedown', this._onMouseDown);
    document.removeEventListener('mouseup', this._onMouseUp);
  }
}

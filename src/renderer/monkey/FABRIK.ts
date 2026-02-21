import Matter from 'matter-js';
import type { Point2D, RagdollBodies } from './types';

const { Body } = Matter;

interface Ragdoll {
  pw: { screenWidth: number };
  getTorsoPosition(): Point2D;
  bodies: RagdollBodies;
}

export class FABRIKChain {
  lengths: number[];
  joints: Point2D[];
  tolerance: number;
  maxIterations: number;

  constructor(segmentLengths: number[]) {
    this.lengths = segmentLengths;
    this.joints = [];
    let y = 0;
    for (let i = 0; i <= segmentLengths.length; i++) {
      this.joints.push({ x: 0, y });
      if (i < segmentLengths.length) y += segmentLengths[i];
    }
    this.tolerance = 1;
    this.maxIterations = 10;
  }

  solve(rootX: number, rootY: number, targetX: number, targetY: number): void {
    const n = this.joints.length;
    this.joints[0].x = rootX;
    this.joints[0].y = rootY;
    const totalLen = this.lengths.reduce((a, b) => a + b, 0);
    const distToTarget = this._dist({ x: rootX, y: rootY }, { x: targetX, y: targetY });
    if (distToTarget > totalLen) {
      for (let i = 0; i < n - 1; i++) {
        const d = this._dist(this.joints[i], { x: targetX, y: targetY });
        const lambda = this.lengths[i] / d;
        this.joints[i + 1].x = (1 - lambda) * this.joints[i].x + lambda * targetX;
        this.joints[i + 1].y = (1 - lambda) * this.joints[i].y + lambda * targetY;
      }
      return;
    }
    let iteration = 0;
    let diff = this._dist(this.joints[n - 1], { x: targetX, y: targetY });
    while (diff > this.tolerance && iteration < this.maxIterations) {
      this.joints[n - 1].x = targetX;
      this.joints[n - 1].y = targetY;
      for (let i = n - 2; i >= 0; i--) {
        const d = this._dist(this.joints[i], this.joints[i + 1]);
        if (d < 0.001) continue;
        const lambda = this.lengths[i] / d;
        this.joints[i].x = (1 - lambda) * this.joints[i + 1].x + lambda * this.joints[i].x;
        this.joints[i].y = (1 - lambda) * this.joints[i + 1].y + lambda * this.joints[i].y;
      }
      this.joints[0].x = rootX;
      this.joints[0].y = rootY;
      for (let i = 0; i < n - 2; i++) {
        const d = this._dist(this.joints[i], this.joints[i + 1]);
        if (d < 0.001) continue;
        const lambda = this.lengths[i] / d;
        this.joints[i + 1].x = (1 - lambda) * this.joints[i].x + lambda * this.joints[i + 1].x;
        this.joints[i + 1].y = (1 - lambda) * this.joints[i].y + lambda * this.joints[i + 1].y;
      }
      diff = this._dist(this.joints[n - 1], { x: targetX, y: targetY });
      iteration++;
    }
  }

  private _dist(a: Point2D, b: Point2D): number {
    return Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
  }
}

type EdgeSide = 'left' | 'right';

export class ClimbingController {
  ragdoll: Ragdoll;
  ikArmL: FABRIKChain;
  ikArmR: FABRIKChain;
  grabPointL: Point2D | null;
  grabPointR: Point2D | null;
  edge: EdgeSide | null;
  climbPhase: number;
  handSpacing: number;

  constructor(ragdoll: Ragdoll) {
    this.ragdoll = ragdoll;
    this.ikArmL = new FABRIKChain([22, 18]);
    this.ikArmR = new FABRIKChain([22, 18]);
    this.grabPointL = null;
    this.grabPointR = null;
    this.edge = null;
    this.climbPhase = 0;
    this.handSpacing = 40;
  }

  startClimb(edge: EdgeSide): void {
    this.edge = edge;
    const pos = this.ragdoll.getTorsoPosition();
    const edgeX = edge === 'left' ? 15 : this.ragdoll.pw.screenWidth - 15;
    this.grabPointL = { x: edgeX, y: pos.y - 30 };
    this.grabPointR = { x: edgeX, y: pos.y - 30 - this.handSpacing };
    this.climbPhase = 0;
  }

  update(dt: number): void {
    if (!this.edge) return;
    const pos = this.ragdoll.getTorsoPosition();
    const edgeX = this.edge === 'left' ? 15 : this.ragdoll.pw.screenWidth - 15;
    this.climbPhase += dt * 2;
    if (Math.sin(this.climbPhase) > 0) {
      this.grabPointL!.y -= dt * 60;
    } else {
      this.grabPointR!.y -= dt * 60;
    }
    const shoulderLX = pos.x - 16;
    const shoulderLY = pos.y - 10;
    const shoulderRX = pos.x + 16;
    const shoulderRY = pos.y - 10;
    this.ikArmL.solve(shoulderLX, shoulderLY, this.grabPointL!.x, this.grabPointL!.y);
    this.ikArmR.solve(shoulderRX, shoulderRY, this.grabPointR!.x, this.grabPointR!.y);
    this._applyToPhysics(this.ikArmL, 'upperArmL', 'lowerArmL');
    this._applyToPhysics(this.ikArmR, 'upperArmR', 'lowerArmR');
  }

  private _applyToPhysics(
    chain: FABRIKChain,
    upperName: keyof RagdollBodies,
    lowerName: keyof RagdollBodies,
  ): void {
    if (chain.joints.length < 3) return;
    const [shoulder, elbow, hand] = chain.joints;
    const upperMid = { x: (shoulder.x + elbow.x) / 2, y: (shoulder.y + elbow.y) / 2 };
    const lowerMid = { x: (elbow.x + hand.x) / 2, y: (elbow.y + hand.y) / 2 };
    Body.setPosition(this.ragdoll.bodies[upperName], upperMid);
    Body.setAngle(this.ragdoll.bodies[upperName], Math.atan2(elbow.y - shoulder.y, elbow.x - shoulder.x));
    Body.setPosition(this.ragdoll.bodies[lowerName], lowerMid);
    Body.setAngle(this.ragdoll.bodies[lowerName], Math.atan2(hand.y - elbow.y, hand.x - elbow.x));
  }

  stop(): void {
    this.edge = null;
    this.grabPointL = null;
    this.grabPointR = null;
  }
}

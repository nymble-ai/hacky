// VerletTail.js — Verlet integration chain for organic monkey tail
import * as THREE from 'three';
import { createToonMaterial } from './MonkeyScene.js';

export class VerletTail {
  constructor(segmentCount = 10, segmentLength = 7) {
    this.points = [];
    this.segmentCount = segmentCount;
    this.segmentLength = segmentLength;
    this.gravity = { x: 0.03, y: 0.18 };
    this.damping = 0.965;
    this.constraintIterations = 6;
    this._tailMesh = null;
    this._tipMesh = null;

    for (let i = 0; i <= segmentCount; i++) {
      this.points.push({
        x: i * segmentLength * 0.7,
        y: i * segmentLength * 0.4,
        prevX: i * segmentLength * 0.7,
        prevY: i * segmentLength * 0.4,
        pinned: i === 0,
      });
    }
  }

  buildMeshes(scene) {
    this._scene = scene;
    this._tailMat = createToonMaterial('#8B5E3C');
    this._tipMat = createToonMaterial('#C4956A');

    // Single tapered tube mesh (rebuilt each frame from Verlet points)
    const curve = this._buildCurve();
    const geo = this._buildTaperedTube(curve);
    this._tailMesh = new THREE.Mesh(geo, this._tailMat);
    this._tailMesh.position.z = -8;
    scene.add(this._tailMesh);

    // Small tip sphere at the curl end
    const tipGeo = new THREE.SphereGeometry(1.8, 6, 4);
    this._tipMesh = new THREE.Mesh(tipGeo, this._tipMat);
    this._tipMesh.position.z = -8;
    scene.add(this._tipMesh);
  }

  _buildCurve() {
    const pts = [];
    for (let i = 0; i < this.points.length; i++) {
      pts.push(new THREE.Vector3(this.points[i].x, this.points[i].y, 0));
    }

    // Add curl at the tip — spiral inward like a real monkey tail
    const last = this.points[this.points.length - 1];
    const prev = this.points[this.points.length - 2];
    const dx = last.x - prev.x;
    const dy = last.y - prev.y;
    const len = Math.sqrt(dx * dx + dy * dy) || 1;
    // Direction the tail is going
    const nx = dx / len;
    const ny = dy / len;
    // Perpendicular (for curling)
    const px = -ny;
    const py = nx;

    // 5 curl points spiraling inward
    for (let i = 1; i <= 5; i++) {
      const t = i / 5;
      const angle = t * Math.PI * 1.8; // ~1.8 turns
      const r = (1 - t * 0.8) * 8; // shrinking radius
      pts.push(new THREE.Vector3(
        last.x + nx * t * 6 + Math.cos(angle) * r * px - Math.sin(angle) * r * nx,
        last.y + ny * t * 6 + Math.cos(angle) * r * py - Math.sin(angle) * r * ny,
        0
      ));
    }

    return new THREE.CatmullRomCurve3(pts);
  }

  _buildTaperedTube(curve) {
    const tubularSegments = 28;
    const radialSegments = 6;
    const baseRadius = 4.5;

    const geo = new THREE.TubeGeometry(curve, tubularSegments, baseRadius, radialSegments, false);

    // Taper: scale each ring of vertices from full width at base to thin at tip
    const positions = geo.attributes.position;
    const ringCount = tubularSegments + 1;
    const vertsPerRing = radialSegments + 1;

    for (let ring = 0; ring < ringCount; ring++) {
      const t = ring / tubularSegments;
      // Smooth taper: full at base, narrow at tip
      const taper = Math.max(0.08, 1.0 - t * 0.92);

      // Calculate ring center
      let cx = 0, cy = 0, cz = 0;
      for (let v = 0; v < vertsPerRing; v++) {
        const idx = ring * vertsPerRing + v;
        if (idx >= positions.count) break;
        cx += positions.getX(idx);
        cy += positions.getY(idx);
        cz += positions.getZ(idx);
      }
      cx /= vertsPerRing;
      cy /= vertsPerRing;
      cz /= vertsPerRing;

      // Scale each vertex toward the ring center
      for (let v = 0; v < vertsPerRing; v++) {
        const idx = ring * vertsPerRing + v;
        if (idx >= positions.count) break;
        const x = positions.getX(idx);
        const y = positions.getY(idx);
        const z = positions.getZ(idx);
        positions.setXYZ(idx,
          cx + (x - cx) * taper,
          cy + (y - cy) * taper,
          cz + (z - cz) * taper
        );
      }
    }

    positions.needsUpdate = true;
    geo.computeVertexNormals();
    return geo;
  }

  setAnchor(x, y) {
    const p = this.points[0];
    p.x = x;
    p.y = y;
    p.prevX = x;
    p.prevY = y;
  }

  update() {
    // Verlet integration
    for (let i = 1; i < this.points.length; i++) {
      const p = this.points[i];
      const vx = (p.x - p.prevX) * this.damping;
      const vy = (p.y - p.prevY) * this.damping;
      p.prevX = p.x;
      p.prevY = p.y;
      p.x += vx + this.gravity.x;
      p.y += vy + this.gravity.y;
    }

    // Constraint satisfaction
    for (let iter = 0; iter < this.constraintIterations; iter++) {
      for (let i = 0; i < this.points.length - 1; i++) {
        const a = this.points[i];
        const b = this.points[i + 1];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 0.001) continue;

        const diff = (this.segmentLength - dist) / dist;
        const ox = dx * diff * 0.5;
        const oy = dy * diff * 0.5;

        if (!a.pinned) { a.x -= ox; a.y -= oy; }
        if (!b.pinned) { b.x += ox; b.y += oy; }
      }
    }
  }

  applyWind(strength = 0.08) {
    const t = performance.now() * 0.001;
    for (let i = 1; i < this.points.length; i++) {
      const frac = i / this.points.length;
      this.points[i].x += Math.sin(t * 1.8 + i * 0.6) * strength * frac;
      this.points[i].y += Math.cos(t * 1.1 + i * 0.4) * strength * 0.25 * frac;
    }
  }

  applyImpulse(vx, vy) {
    for (let i = 1; i < this.points.length; i++) {
      const frac = i / this.points.length;
      this.points[i].prevX -= vx * 0.25 * frac;
      this.points[i].prevY -= vy * 0.25 * frac;
    }
  }

  syncMeshes() {
    if (!this._tailMesh) return;

    // Rebuild tube from current Verlet points + curl
    const curve = this._buildCurve();
    if (this._tailMesh.geometry) this._tailMesh.geometry.dispose();
    this._tailMesh.geometry = this._buildTaperedTube(curve);

    // Position tip sphere at the end of the curl
    if (this._tipMesh) {
      const tipPt = curve.getPointAt(0.98);
      this._tipMesh.position.set(tipPt.x, tipPt.y, -8);
    }
  }
}

// Projectiles.js — Banana and coconut projectile physics and rendering
import * as THREE from 'three';
import { createToonMaterial } from './MonkeyScene.js';

const Matter = window.Matter;
const { Bodies, Composite, Body: MBody } = Matter;

export class ProjectileSystem {
  constructor(physicsWorld, scene) {
    this.pw = physicsWorld;
    this.scene = scene;
    this.active = [];
  }

  throw(originX, originY, vx, vy, type = 'banana') {
    const radius = type === 'banana' ? 7 : 10;
    const body = Bodies.circle(originX, originY, radius, {
      restitution: 0.55,
      friction: 0.3,
      frictionAir: 0.008,
      mass: type === 'banana' ? 0.4 : 0.8,
    });
    MBody.setVelocity(body, { x: vx, y: vy });
    Composite.add(this.pw.world, body);

    const mesh = type === 'banana' ? this._bananaMesh() : this._coconutMesh();
    this.scene.add(mesh);

    // Trail particles
    const trail = [];

    this.active.push({
      body, mesh, trail,
      type, elapsed: 0, lifetime: 4500,
      spin: (Math.random() - 0.5) * 12,
    });
  }

  _bananaMesh() {
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-5, 0, 0),
      new THREE.Vector3(0, 7, 0),
      new THREE.Vector3(5, 0, 0)
    );
    const geo = new THREE.TubeGeometry(curve, 8, 1.8, 6, false);
    return new THREE.Mesh(geo, createToonMaterial('#FFE135'));
  }

  _coconutMesh() {
    const geo = new THREE.SphereGeometry(9, 10, 8);
    const mesh = new THREE.Mesh(geo, createToonMaterial('#8B6914'));

    // Darker stripe detail
    const stripeGeo = new THREE.RingGeometry(7, 9, 12);
    const stripe = new THREE.Mesh(stripeGeo, createToonMaterial('#6B4E0A'));
    stripe.position.z = 1;
    mesh.add(stripe);

    return mesh;
  }

  update(dt) {
    for (let i = this.active.length - 1; i >= 0; i--) {
      const p = this.active[i];
      p.elapsed += dt * 1000;

      // Sync mesh to physics
      p.mesh.position.x = p.body.position.x;
      p.mesh.position.y = p.body.position.y;
      p.mesh.position.z = 5; // slightly in front
      p.mesh.rotation.z += p.spin * dt;

      // Check off-screen or expired
      const pos = p.body.position;
      const offScreen = pos.y > this.pw.screenHeight + 100
        || pos.x < -100 || pos.x > this.pw.screenWidth + 100;

      if (p.elapsed > p.lifetime || offScreen) {
        this._remove(i);
      }
    }
  }

  _remove(index) {
    const p = this.active[index];
    Composite.remove(this.pw.world, p.body);
    this.scene.remove(p.mesh);
    if (p.mesh.geometry) p.mesh.geometry.dispose();
    this.active.splice(index, 1);
  }

  clear() {
    while (this.active.length > 0) this._remove(0);
  }
}

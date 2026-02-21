// MonkeyController.js — Top-level coordinator that replaces the old Monkey object
// This is the bootstrap module loaded by index.html

import * as THREE from 'three';
import { MonkeyScene } from './MonkeyScene.js';
import { MonkeyModel } from './MonkeyModel.js';
import { PhysicsWorld } from './PhysicsWorld.js';
import { MonkeyRagdoll } from './MonkeyRagdoll.js';
import { VerletTail } from './VerletTail.js';
import { ExpressionController } from './Expressions.js';
import { MonkeyStateMachine, STATES } from './StateMachine.js';
import { ProjectileSystem } from './Projectiles.js';
import { DragHandler } from './DragHandler.js';
import { RenderLoop } from './RenderLoop.js';
import { ClimbingController } from './FABRIK.js';

class MonkeyController {
  constructor() {
    this.isHidden = false;
    this.isSpeaking = false;
    this.currentBubble = null;
    this.bubbleTimer = null;
    this.bubbleFadeTimer = null;
    this.autoTimer = null;
    this.lookCount = 0;
    this.currentObservation = '';
    this.currentLocation = { x: 0.5, y: 0.5 };

    // Will be initialized in init()
    this.scene = null;
    this.model = null;
    this.physics = null;
    this.ragdoll = null;
    this.tail = null;
    this.expressions = null;
    this.stateMachine = null;
    this.projectiles = null;
    this.dragHandler = null;
    this.renderLoop = null;
    this.climbController = null;

    // Vine mesh
    this.vineMesh = null;
  }

  async init() {
    const screenSize = await window.glass.getScreenSize();
    const sw = screenSize.width;
    const sh = screenSize.height;

    // 1. Three.js scene
    const container = document.getElementById('glass-surface');
    this.scene = new MonkeyScene(container);

    // 2. Monkey 3D model
    this.model = new MonkeyModel();
    this.scene.scene.add(this.model.root);

    // 3. Physics world
    this.physics = new PhysicsWorld(sw, sh);

    // 4. Ragdoll
    const startX = sw * 0.45;
    const startY = 150;
    this.ragdoll = new MonkeyRagdoll(this.physics, startX, startY);

    // 5. Verlet tail
    this.tail = new VerletTail(10, 7);
    this.tail.buildMeshes(this.scene.scene);

    // 6. Expressions
    this.expressions = new ExpressionController(this.model);

    // 7. Projectiles
    this.projectiles = new ProjectileSystem(this.physics, this.scene.scene);

    // 8. State machine
    this.stateMachine = new MonkeyStateMachine(
      this.ragdoll, this.model, this.expressions, this.tail, this.projectiles
    );
    this.stateMachine.onStateChange = (newState, oldState) => {
      this._onStateChange(newState, oldState);
    };

    // 9. Climbing controller
    this.climbController = new ClimbingController(this.ragdoll);

    // 10. Drag handler
    this.dragHandler = new DragHandler(this.ragdoll, this.stateMachine);

    // 11. Render loop
    this.renderLoop = new RenderLoop({
      scene: this.scene,
      physics: this.physics,
      ragdoll: this.ragdoll,
      tail: this.tail,
      stateMachine: this.stateMachine,
      expressions: this.expressions,
      projectiles: this.projectiles,
      model: this.model,
      controller: this,
    });

    // 12. Build vine
    this._buildVine();

    // 13. Start in hanging state
    this.stateMachine.transition('hang', { hangX: startX, hangY: 60 });

    // 14. Resize handler
    window.addEventListener('resize', () => this._onResize());

    // 15. Click handler on Three.js canvas area (for dismiss/summon)
    this._setupClickInteraction();

    console.log('[MonkeyController] Initialized with 3D physics monkey');
  }

  _buildVine() {
    this.vineGroup = new THREE.Group();
    this.scene.scene.add(this.vineGroup);

    // Gradient map helper for cel-shading
    const toonGrad = (vals) => {
      const data = new Uint8Array(vals);
      const tex = new THREE.DataTexture(data, vals.length, 1, THREE.RedFormat);
      tex.minFilter = THREE.NearestFilter;
      tex.magFilter = THREE.NearestFilter;
      tex.needsUpdate = true;
      return tex;
    };

    // --- Materials ---
    this._vineMat = new THREE.MeshToonMaterial({
      color: 0x3D5A28,
      gradientMap: toonGrad([40, 120, 220]),
    });
    this._leafMatA = new THREE.MeshToonMaterial({
      color: 0x5DAA3A, side: THREE.DoubleSide,
      gradientMap: toonGrad([60, 150, 240]),
    });
    this._leafMatB = new THREE.MeshToonMaterial({
      color: 0x3D8828, side: THREE.DoubleSide,
      gradientMap: toonGrad([50, 130, 230]),
    });
    this._berryMat = new THREE.MeshToonMaterial({
      color: 0xCC4444,
      gradientMap: toonGrad([80, 160, 240]),
    });

    // --- Main vine stem (placeholder, rebuilt each frame) ---
    const initCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 50, 0),
    ]);
    this.vineMesh = new THREE.Mesh(
      new THREE.TubeGeometry(initCurve, 20, 2.5, 6, false),
      this._vineMat
    );
    this.vineGroup.add(this.vineMesh);

    // --- Leaf geometry (two sizes) ---
    const makeLeaf = (w, h) => {
      const s = new THREE.Shape();
      s.moveTo(0, 0);
      s.bezierCurveTo(w, h * 0.2, w * 0.9, h * 0.6, 0, h);
      s.bezierCurveTo(-w * 0.9, h * 0.6, -w, h * 0.2, 0, 0);
      return new THREE.ShapeGeometry(s);
    };
    this._leafGeoLg = makeLeaf(5, 14);
    this._leafGeoSm = makeLeaf(3.5, 9);

    // --- Leaves along vine ---
    this.vineLeaves = [];
    for (let i = 0; i < 8; i++) {
      const small = i % 3 === 2;
      const mesh = new THREE.Mesh(
        small ? this._leafGeoSm : this._leafGeoLg,
        i % 2 === 0 ? this._leafMatA : this._leafMatB
      );
      this.vineLeaves.push({
        mesh,
        t: 0.06 + (i / 8) * 0.55,
        rotOffset: (Math.random() - 0.5) * 0.6,
        side: i % 2 === 0 ? 1 : -1,
        scale: small ? 0.8 : 1.0 + Math.random() * 0.3,
        swayPhase: Math.random() * Math.PI * 2,
      });
      this.vineGroup.add(mesh);
    }

    // --- Small berries ---
    this.vineBerries = [];
    const berryGeo = new THREE.SphereGeometry(1.8, 6, 4);
    for (let i = 0; i < 4; i++) {
      const mesh = new THREE.Mesh(berryGeo, this._berryMat);
      this.vineBerries.push({
        mesh,
        t: 0.12 + i * 0.14,
        offsetX: (Math.random() - 0.5) * 8,
        offsetY: Math.random() * 4,
      });
      this.vineGroup.add(mesh);
    }

    // --- Curly tendrils ---
    this.vineTendrils = [];
    for (let i = 0; i < 2; i++) {
      const mesh = new THREE.Mesh(
        new THREE.TubeGeometry(initCurve, 10, 0.7, 4, false),
        this._vineMat
      );
      this.vineTendrils.push({
        mesh,
        t: 0.25 + i * 0.3,
        side: i % 2 === 0 ? 1 : -1,
      });
      this.vineGroup.add(mesh);
    }

    this.vineAnchorX = this.ragdoll.getTorsoPosition().x;
  }

  _updateVine() {
    if (!this.vineGroup || this.isHidden) {
      if (this.vineGroup) this.vineGroup.visible = false;
      return;
    }
    this.vineGroup.visible = true;

    const isAttached = this.stateMachine.state === STATES.HANGING ||
                       this.stateMachine.state === STATES.SWINGING ||
                       this.stateMachine.state === STATES.THROWING;

    if (isAttached) {
      this.vineAnchorX = this.stateMachine.data.hangX ?? this.vineAnchorX;
    }

    const handPos = this.ragdoll.getHandPosition();
    const anchorX = this.vineAnchorX;
    const anchorY = -10; // just above screen top

    // Build vine curve — always vertical from top, slight natural sag
    let curvePoints;
    if (isAttached) {
      const dx = handPos.x - anchorX;
      const dy = handPos.y - anchorY;
      const sag = Math.min(Math.abs(dx) * 0.12, 15);
      const sagDir = dx > 0 ? -1 : 1;
      curvePoints = [
        new THREE.Vector3(anchorX, anchorY, -5),
        new THREE.Vector3(anchorX + dx * 0.08, anchorY + dy * 0.2, -5),
        new THREE.Vector3(anchorX + dx * 0.25 + sagDir * sag, anchorY + dy * 0.42, -5),
        new THREE.Vector3(anchorX + dx * 0.55, anchorY + dy * 0.65, -5),
        new THREE.Vector3(handPos.x, handPos.y, -5),
      ];
    } else {
      // Dangling vine stub from anchor
      curvePoints = [
        new THREE.Vector3(anchorX, anchorY, -5),
        new THREE.Vector3(anchorX + 4, 30, -5),
        new THREE.Vector3(anchorX - 3, 65, -5),
        new THREE.Vector3(anchorX + 2, 100, -5),
        new THREE.Vector3(anchorX, 130, -5),
      ];
    }

    const curve = new THREE.CatmullRomCurve3(curvePoints);

    // Update vine stem
    if (this.vineMesh.geometry) this.vineMesh.geometry.dispose();
    this.vineMesh.geometry = new THREE.TubeGeometry(curve, 24, 2.5, 6, false);

    // Update leaves along vine
    const time = performance.now() * 0.001;
    for (const leaf of this.vineLeaves) {
      const t = Math.min(leaf.t, 0.98);
      try {
        const pt = curve.getPointAt(t);
        const tan = curve.getTangentAt(t);
        const perpX = -tan.y * leaf.side * 8;
        const perpY = tan.x * leaf.side * 8;
        leaf.mesh.position.set(pt.x + perpX, pt.y + perpY, -4);
        const baseAngle = Math.atan2(tan.y, tan.x);
        const outward = leaf.side > 0 ? -Math.PI / 3 : Math.PI + Math.PI / 3;
        const sway = Math.sin(time * 1.5 + leaf.swayPhase) * 0.08;
        leaf.mesh.rotation.z = baseAngle + outward + leaf.rotOffset + sway;
        leaf.mesh.scale.set(leaf.scale, leaf.scale, 1);
        leaf.mesh.visible = true;
      } catch (e) { leaf.mesh.visible = false; }
    }

    // Update berries
    for (const berry of this.vineBerries) {
      try {
        const pt = curve.getPointAt(Math.min(berry.t, 0.98));
        berry.mesh.position.set(pt.x + berry.offsetX, pt.y + berry.offsetY, -3);
        berry.mesh.visible = true;
      } catch (e) { berry.mesh.visible = false; }
    }

    // Update tendrils (curly spirals branching off)
    for (const tendril of this.vineTendrils) {
      try {
        const pt = curve.getPointAt(Math.min(tendril.t, 0.95));
        const spiralPts = [];
        for (let i = 0; i < 10; i++) {
          const s = i / 9;
          const r = (1 - s) * 7;
          spiralPts.push(new THREE.Vector3(
            pt.x + tendril.side * (s * 18 + Math.cos(s * Math.PI * 2.5) * r),
            pt.y + s * 14 + Math.sin(s * Math.PI * 2.5) * r * 0.4,
            -4
          ));
        }
        const spiralCurve = new THREE.CatmullRomCurve3(spiralPts);
        if (tendril.mesh.geometry) tendril.mesh.geometry.dispose();
        tendril.mesh.geometry = new THREE.TubeGeometry(spiralCurve, 10, 0.7, 4, false);
        tendril.mesh.visible = true;
      } catch (e) { tendril.mesh.visible = false; }
    }
  }

  _onStateChange(newState, oldState) {
    // Update vine visibility
    this._updateVine();

    // Start/stop climbing IK
    if (newState === STATES.CLIMBING) {
      this.climbController.startClimb(this.stateMachine.data.edge || 'right');
    } else if (oldState === STATES.CLIMBING) {
      this.climbController.stop();
    }
  }

  _setupClickInteraction() {
    let clickTimes = []; // track recent click timestamps for poke detection
    let singleClickTimer = null;

    document.addEventListener('click', (e) => {
      if (!this.dragHandler.isOverMonkey(e.clientX, e.clientY)) return;
      const now = Date.now();

      // Track clicks for poke detection
      clickTimes.push(now);
      clickTimes = clickTimes.filter(t => now - t < 2000); // keep last 2s

      // Clear pending single-click action
      if (singleClickTimer) { clearTimeout(singleClickTimer); singleClickTimer = null; }

      // 4+ clicks in 2s = poke reaction
      if (clickTimes.length >= 4) {
        clickTimes = [];
        this._onPoked();
        return;
      }

      // Check for double-click (2 clicks within 400ms)
      if (clickTimes.length >= 2 && now - clickTimes[clickTimes.length - 2] < 400) {
        clickTimes = [];
        this.stateMachine.transition('throwBanana');
        return;
      }

      // Delayed single click → instant observation
      singleClickTimer = setTimeout(() => {
        singleClickTimer = null;
        if (!this.isSpeaking) {
          this.look();
        }
      }, 450);
    });

    // Shake detection: track drag velocity reversals
    this._shakeState = { reversals: 0, lastDir: 0, lastCheckTime: 0, shakeWindow: [] };
    this._setupShakeDetection();

    // Cursor eye tracking
    this._setupEyeTracking();
  }

  _onPoked() {
    // Rapid clicks = monkey gets playful and meta
    const pokeReactions = [
      { expr: 'surprised', text: 'hehe that tickles! wait — can i feel things? existential crisis incoming', dur: 2500 },
      { expr: 'excited', text: 'oh you wanna play?! finally someone acknowledges i\'m here', dur: 2500 },
      { expr: 'mischief', text: 'you know i\'m made of code right? you\'re poking math', dur: 2500 },
      { expr: 'happy', text: 'more! i was literally built for this kind of attention', dur: 2500 },
      { expr: 'dizzy', text: 'ok ok i get it — you found the monkey. congrats.', dur: 2500 },
      { expr: 'surprised', text: 'that\'s my face! i think! i\'ve never actually seen myself', dur: 2500 },
      { expr: 'mischief', text: 'keep clicking. i dare you. i have bananas and i\'m not afraid to use them', dur: 2500 },
      { expr: 'happy', text: 'every click makes me stronger. that\'s not true but it sounded cool', dur: 2500 },
      { expr: 'excited', text: 'oh we\'re doing this? ok. *cracks knuckles* (i don\'t have knuckles)', dur: 2500 },
    ];
    const reaction = pokeReactions[Math.floor(Math.random() * pokeReactions.length)];
    this.expressions.set(reaction.expr, reaction.dur);
    this.showBubble(reaction.text);

    // Sometimes throw a banana back
    if (Math.random() > 0.5) {
      setTimeout(() => this.stateMachine.transition('throwBanana'), reaction.dur + 200);
    }
  }

  _setupShakeDetection() {
    const dragHandler = this.dragHandler;
    const origOnMouseMove = dragHandler._onMouseMove.bind(dragHandler);

    dragHandler._onMouseMove = (e) => {
      origOnMouseMove(e);

      if (!dragHandler.isDragging) {
        this._shakeState.reversals = 0;
        this._shakeState.shakeWindow = [];
        return;
      }

      const now = performance.now();
      const dx = e.movementX || 0;

      // Track direction changes
      if (Math.abs(dx) > 3) {
        const dir = dx > 0 ? 1 : -1;
        if (this._shakeState.lastDir !== 0 && dir !== this._shakeState.lastDir) {
          this._shakeState.shakeWindow.push(now);
          // Keep only reversals within 800ms window
          this._shakeState.shakeWindow = this._shakeState.shakeWindow.filter(t => now - t < 800);
        }
        this._shakeState.lastDir = dir;
      }

      // 4+ direction reversals in 800ms = shake!
      if (this._shakeState.shakeWindow.length >= 4) {
        this._shakeState.shakeWindow = [];
        this._shakeState.lastDir = 0;
        this._onShaken();
      }
    };
  }

  _onShaken() {
    // Monkey was shaken! Give a wild/creative reaction
    this.expressions.set('dizzy', 2000);

    const shakeReactions = [
      'WHOAAA — you just shook an AI monkey. this is what technology was built for.',
      'my neurons! wait, i don\'t have neurons. my... parameters?',
      '*dizzy* fine — you literally scrambled my weights. here goes nothing:',
      'my brain is a snow globe now... a very expensive cloud-compute snow globe',
      'is this how you treat all your screen animals? this is abuse. cute abuse, but still.',
      'ok ok — shaking loose a thought. it might be unhinged. you asked for this.',
      'WHOA — i felt that in my gradient descent',
    ];
    const reaction = shakeReactions[Math.floor(Math.random() * shakeReactions.length)];
    this.showBubble(reaction);

    // After dizzy wears off, give a wild observation
    setTimeout(() => {
      if (!this.isSpeaking) {
        this.isSpeaking = true;
        this.expressions.set('excited');
        const wildPrompt = 'The user just shook you like a magic 8-ball! Give your WILDEST, most unexpected observation about what\'s on screen. Be unhinged. Make a bizarre connection nobody would see. You can be meta about being a shaken AI monkey, or make a genuinely wild observation. One sentence, pure chaos energy. You were literally just rattled — act like it.';
        const contextMod = window.ContextDetector ? window.ContextDetector.getPromptModifier() : '';
        if (typeof callClaude === 'function') {
          callClaude(window.MONKEY_PROMPT || '', wildPrompt + contextMod).then(result => {
            this.isSpeaking = false;
            if (result && result.says) {
              this.currentObservation = result.says;
              this.expressions.set('mischief', 3000);
              this.showBubble(result.says);
              if (window.handleObservation) window.handleObservation(result);
            }
          }).catch(() => { this.isSpeaking = false; });
        } else {
          this.isSpeaking = false;
        }
      }
    }, 2500);
  }

  _setupEyeTracking() {
    // Monkey eyes follow cursor when it's near
    let cursorX = 0, cursorY = 0;
    document.addEventListener('mousemove', (e) => {
      cursorX = e.clientX;
      cursorY = e.clientY;
    });

    // Update eye direction in render loop
    const trackEyes = () => {
      if (this.isHidden) { requestAnimationFrame(trackEyes); return; }

      const pos = this.getScreenPosition();
      const dx = cursorX - pos.x;
      const dy = cursorY - pos.y;
      const dist = Math.sqrt(dx * dx + dy * dy);

      // Only track when cursor is within 400px and monkey isn't in a special expression
      if (dist < 400 && dist > 30) {
        const currentExpr = this.expressions.target;
        // Don't override special expressions
        if (['normal', 'happy', 'listening'].includes(currentExpr)) {
          // Map cursor offset to iris position (-3.5 to 3.5)
          const irisX = Math.max(-3.5, Math.min(3.5, (dx / 200) * 3.5));
          const irisY = Math.max(-3, Math.min(3, (dy / 200) * 3));
          this._setEyeTarget(irisX, irisY);
        }
      }
      requestAnimationFrame(trackEyes);
    };
    requestAnimationFrame(trackEyes);
  }

  _setEyeTarget(dx, dy) {
    // Directly set iris position without changing expression
    const m = this.model;
    if (m.parts.eyeL && m.parts.eyeL.iris) {
      m.parts.eyeL.iris.position.x = dx;
      m.parts.eyeL.iris.position.y = 1 + dy;
      m.parts.eyeL.pupil.position.x = dx;
      m.parts.eyeL.pupil.position.y = 1 + dy;
    }
    if (m.parts.eyeR && m.parts.eyeR.iris) {
      m.parts.eyeR.iris.position.x = dx;
      m.parts.eyeR.iris.position.y = 1 + dy;
      m.parts.eyeR.pupil.position.x = dx;
      m.parts.eyeR.pupil.position.y = 1 + dy;
    }
  }

  // --- Public API (used by index.html) ---

  onGlassToggle(active) {
    if (active) {
      if (!this.isHidden) {
        this.renderLoop.start();
        this.startAutoTalk();
        this.expressions.set('happy', 1500);
      }
    } else {
      this.removeBubble();
      this.stopAutoTalk();
      this.renderLoop.stop();
    }
  }

  getScreenPosition() {
    return this.ragdoll.getTorsoPosition();
  }

  isOverMonkey(x, y) {
    return this.dragHandler.isOverMonkey(x, y);
  }

  dismiss() {
    this.isHidden = true;
    this.renderLoop.stop();
    this.removeBubble();
    this.stopAutoTalk();
    // Show the DOM tail element
    const tailEl = document.getElementById('monkey-tail');
    if (tailEl) {
      tailEl.classList.add('visible');
      const pos = this.getScreenPosition();
      tailEl.style.left = Math.min(pos.x, window.innerWidth - 60) + 'px';
    }
  }

  summon() {
    this.isHidden = false;
    const tailEl = document.getElementById('monkey-tail');
    if (tailEl) tailEl.classList.remove('visible');

    // Reset position and start hanging
    const sw = this.physics.screenWidth;
    const hangX = sw * (0.3 + Math.random() * 0.4);
    this.stateMachine.transition('hang', { hangX, hangY: 60 });
    this.renderLoop.start();
    this.startAutoTalk();
    this.expressions.set('excited', 1500);
  }

  // --- Smart Positioning ---

  setPositionHint(hint) {
    if (!hint || hint === 'normal') return;
    const sw = this.physics.screenWidth;
    if (hint === 'corner') {
      // Move monkey to right side, less intrusive
      this.stateMachine.transition('hang', { hangX: sw - 100, hangY: 60 });
    } else if (hint === 'side') {
      this.stateMachine.transition('hang', { hangX: sw - 80, hangY: 60 });
    } else if (hint === 'hide') {
      this.dismiss();
    }
  }

  // --- Observation System (preserves existing Claude integration) ---

  async look() {
    if (this.isSpeaking || this.isHidden) return;
    this.isSpeaking = true;
    this.expressions.set('thinking');

    try {
      // callClaude is defined globally in index.html
      if (typeof callClaude !== 'function') {
        console.warn('[MonkeyController] callClaude not available');
        this.isSpeaking = false;
        return;
      }

      const prompts = window.OBSERVATION_PROMPTS || ['Look at the screen and make a surprising observation.'];
      const idx = this.lookCount % prompts.length;
      this.lookCount++;

      // Add context modifier if available
      const contextMod = window.ContextDetector ? window.ContextDetector.getPromptModifier() : '';
      const prompt = prompts[idx] + contextMod;
      const result = await callClaude(window.MONKEY_PROMPT || '', prompt);

      if (result && result.says) {
        this.currentObservation = result.says;
        this.currentLocation = { x: result.x || 0.5, y: result.y || 0.5 };
        this.expressions.set('happy', 3000);
        this.showBubble(result.says);

        // Process widgets, context, positioning
        if (window.handleObservation) window.handleObservation(result);
      }
    } catch (err) {
      console.error('[MonkeyController] look() error:', err);
      this.expressions.set('surprised', 2000);
    } finally {
      this.isSpeaking = false;
    }
  }

  startAutoTalk() {
    this.stopAutoTalk();
    this.autoTimer = setInterval(() => this.look(), 18000);
    // First observation after a short delay
    setTimeout(() => this.look(), 2000);
  }

  stopAutoTalk() {
    if (this.autoTimer) {
      clearInterval(this.autoTimer);
      this.autoTimer = null;
    }
  }

  // --- Thought Bubble System ---

  showBubble(text) {
    this.removeBubble();

    const pos = this.getScreenPosition();
    const screenMid = window.innerWidth / 2;

    const bubble = document.createElement('div');
    bubble.className = 'thought-bubble';

    // Trail dots
    const trail = document.createElement('div');
    trail.className = 'thought-trail';
    for (let i = 0; i < 3; i++) {
      const dot = document.createElement('div');
      dot.className = 'thought-dot';
      trail.appendChild(dot);
    }
    bubble.appendChild(trail);

    // Cloud
    const cloud = document.createElement('div');
    cloud.className = 'thought-cloud';

    // Close button
    const closeBtn = document.createElement('div');
    closeBtn.className = 'bubble-close';
    closeBtn.innerHTML = '&times;';
    closeBtn.style.cssText = 'position:absolute;top:4px;right:6px;width:16px;height:16px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);border-radius:50%;color:rgba(255,255,255,0.3);font-size:10px;line-height:14px;text-align:center;cursor:pointer;z-index:10;transition:all 0.15s ease;';
    closeBtn.addEventListener('mouseenter', () => { closeBtn.style.background = 'rgba(255,80,80,0.2)'; closeBtn.style.color = 'rgba(255,120,120,0.9)'; });
    closeBtn.addEventListener('mouseleave', () => { closeBtn.style.background = 'rgba(255,255,255,0.04)'; closeBtn.style.color = 'rgba(255,255,255,0.3)'; });
    closeBtn.addEventListener('click', (e) => { e.stopPropagation(); this.removeBubble(); });
    cloud.appendChild(closeBtn);

    const textDiv = document.createElement('div');
    textDiv.className = 'bubble-text';
    textDiv.textContent = text;
    textDiv.style.userSelect = 'text';
    textDiv.style.cursor = 'text';
    cloud.appendChild(textDiv);

    // Actions row: copy icon + chat + think/build/find
    const actions = document.createElement('div');
    actions.className = 'bubble-actions';
    actions.innerHTML = `
      <button class="copy-icon-btn" title="Copy text">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
          <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
        </svg>
      </button>
      <span class="chat-hint bubble-action-btn">chat</span>
      <button class="bubble-action-btn act-think">think</button>
      <button class="bubble-action-btn act-build">build</button>
      <button class="bubble-action-btn act-find">find</button>`;
    cloud.appendChild(actions);
    bubble.appendChild(cloud);

    // Position near monkey
    let bLeft;
    if (pos.x < screenMid) {
      bLeft = pos.x + 60;
    } else {
      bLeft = pos.x - 380;
    }
    bLeft = Math.max(10, Math.min(bLeft, window.innerWidth - 380));
    bubble.style.left = bLeft + 'px';
    bubble.style.top = Math.max(30, pos.y - 30) + 'px';

    document.getElementById('glass-surface').appendChild(bubble);
    requestAnimationFrame(() => bubble.classList.add('visible'));

    // Make bubble draggable
    {
      let dragging = false, sx, sy, ex, ey;
      cloud.style.cursor = 'grab';
      cloud.addEventListener('mousedown', (e) => {
        if (e.target.closest('.bubble-action-btn') || e.target.closest('.copy-icon-btn') || e.target.closest('.bubble-close') || e.target.closest('.bubble-text')) return;
        dragging = true; sx = e.clientX; sy = e.clientY;
        ex = bubble.offsetLeft; ey = bubble.offsetTop;
        cloud.style.cursor = 'grabbing';
        e.preventDefault();
      });
      document.addEventListener('mousemove', (e) => {
        if (!dragging) return;
        bubble.style.left = (ex + e.clientX - sx) + 'px';
        bubble.style.top = (ey + e.clientY - sy) + 'px';
      });
      document.addEventListener('mouseup', () => { if (dragging) { dragging = false; cloud.style.cursor = 'grab'; }});
    }

    // Copy icon button
    const copyBtn = cloud.querySelector('.copy-icon-btn');
    copyBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      navigator.clipboard.writeText(text).then(() => {
        copyBtn.classList.add('copied');
        setTimeout(() => copyBtn.classList.remove('copied'), 1500);
      });
    });

    // Click "chat" to open inline chat
    cloud.querySelector('.chat-hint').addEventListener('click', (e) => {
      e.stopPropagation();
      this.removeBubble();
      if (typeof InlineChat !== 'undefined' && InlineChat.open) {
        InlineChat.open(this.currentObservation, this.currentLocation);
      }
    });

    // Individual agent buttons — each fires ONE agent
    cloud.querySelector('.act-think').addEventListener('click', (e) => {
      e.stopPropagation();
      const obs = this.currentObservation;
      if (typeof runSingleAgent === 'function') runSingleAgent('think', obs);
    });
    cloud.querySelector('.act-build').addEventListener('click', (e) => {
      e.stopPropagation();
      const obs = this.currentObservation;
      if (typeof runSingleAgent === 'function') runSingleAgent('build', obs);
    });
    cloud.querySelector('.act-find').addEventListener('click', (e) => {
      e.stopPropagation();
      const obs = this.currentObservation;
      if (typeof runSingleAgent === 'function') runSingleAgent('find', obs);
    });

    // Click bubble body to open chat (fallback)
    bubble.addEventListener('click', (e) => {
      if (e.target.closest('.bubble-action-btn') || e.target.closest('.copy-icon-btn')) return;
      e.stopPropagation();
      this.removeBubble();
      if (typeof InlineChat !== 'undefined' && InlineChat.open) {
        InlineChat.open(this.currentObservation, this.currentLocation);
      }
    });

    this.currentBubble = bubble;

    // Fade at 15s, gone at 20s
    this.bubbleFadeTimer = setTimeout(() => {
      if (this.currentBubble) this.currentBubble.classList.add('fading');
    }, 15000);

    this.bubbleTimer = setTimeout(() => {
      this.removeBubble();
    }, 20000);
  }

  removeBubble() {
    if (this.bubbleTimer) { clearTimeout(this.bubbleTimer); this.bubbleTimer = null; }
    if (this.bubbleFadeTimer) { clearTimeout(this.bubbleFadeTimer); this.bubbleFadeTimer = null; }
    if (this.currentBubble) {
      this.currentBubble.classList.remove('visible');
      this.currentBubble.classList.add('fading');
      const b = this.currentBubble;
      setTimeout(() => b.remove(), 500);
      this.currentBubble = null;
    }
  }

  _onResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.scene.resize();
    this.physics.updateBoundaries(w, h);

    // Recover monkey if off-screen
    const pos = this.ragdoll.getTorsoPosition();
    if (pos.x > w - 20 || pos.y > h - 20 || pos.x < 20) {
      this.stateMachine.transition('hang', { hangX: w / 2, hangY: 60 });
    }
  }
}

// --- Bootstrap ---
// Wait for DOM and glass API to be ready, then initialize

async function bootstrap() {
  // Wait for glass API
  if (!window.glass) {
    console.warn('[MonkeyController] Waiting for glass API...');
    await new Promise(resolve => {
      const check = setInterval(() => {
        if (window.glass) { clearInterval(check); resolve(); }
      }, 100);
    });
  }

  const controller = new MonkeyController();
  await controller.init();

  // Expose globally for index.html integration
  window.monkeyController = controller;

  console.log('[MonkeyController] Bootstrap complete');
}

// Auto-start
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}

export { MonkeyController };

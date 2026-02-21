// ===== WANDER.JS — Enhanced Wander Mode =====
// Small glowing orbs drift on glass, text content goes to side panel

const Wander = {
  orbs: [],
  active: false,
  interval: null,
  animFrame: null,

  toggle() {
    this.active = !this.active;

    if (this.active) {
      showMode('☁ Wandering...');
      setThinking(false, 'Claude is daydreaming...');
      Panel.clear();
      Panel.open('Wander', 'Drifting thoughts...');
      this.generateBubbles();
      this.interval = setInterval(() => this.generateBubbles(), 15000);
      this.startPhysics();
    } else {
      hideMode();
      setThinking(false, 'Ready');
      clearInterval(this.interval);
      this.interval = null;
      if (this.animFrame) cancelAnimationFrame(this.animFrame);
      this.animFrame = null;
      Panel.close();
    }
  },

  async generateBubbles() {
    if (!this.active) return;

    const result = await Claude.wander();
    if (!result || !result.bubbles) return;

    const sw = state.screenSize.width;
    const sh = state.screenSize.height;

    result.bubbles.forEach((b, i) => {
      const x = (b.region?.x_pct || (0.15 + Math.random() * 0.55)) * sw;
      const y = (b.region?.y_pct || (0.15 + Math.random() * 0.7)) * sh;
      setTimeout(() => this.createOrb(x, y, b.text), i * 400);
    });
  },

  createOrb(x, y, text) {
    // Small glowing orb on the glass surface
    const orb = document.createElement('div');
    orb.style.cssText = `
      position: absolute;
      left: ${x}px; top: ${y}px;
      width: 16px; height: 16px;
      border-radius: 50%;
      background: radial-gradient(circle, rgba(251, 191, 36, 0.6), rgba(251, 191, 36, 0.1));
      box-shadow: 0 0 12px rgba(251, 191, 36, 0.2), 0 0 30px rgba(251, 191, 36, 0.08);
      pointer-events: auto;
      cursor: pointer;
      z-index: 25;
      opacity: 0;
      transform: scale(0);
      transition: opacity 0.5s ease, transform 0.5s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.2s ease;
    `;

    // Animate in
    requestAnimationFrame(() => {
      orb.style.opacity = '1';
      orb.style.transform = 'scale(1)';
    });

    const orbState = {
      el: orb,
      x, y,
      vx: (Math.random() - 0.5) * 0.3,
      vy: -0.1 - Math.random() * 0.15,
      text,
      phase: Math.random() * Math.PI * 2,
      age: 0,
      card: null
    };

    // Add text to panel
    orbState.card = Panel.addCard(text, {
      source: '☁ wandering thought',
      className: 'wander',
      onClick: () => {
        // Highlight the orb on glass
        orb.style.boxShadow = '0 0 25px rgba(251, 191, 36, 0.5), 0 0 50px rgba(251, 191, 36, 0.2)';
        orb.style.transform = 'scale(2)';
        setTimeout(() => {
          orb.style.boxShadow = '0 0 12px rgba(251, 191, 36, 0.2)';
          orb.style.transform = 'scale(1)';
        }, 1000);
      }
    });

    // Hover: glow up
    orb.addEventListener('mouseenter', () => {
      orb.style.boxShadow = '0 0 20px rgba(251, 191, 36, 0.4), 0 0 40px rgba(251, 191, 36, 0.15)';
      orb.style.transform = 'scale(1.8)';
      // Highlight corresponding card
      if (orbState.card) orbState.card.style.borderColor = 'rgba(251, 191, 36, 0.5)';
    });
    orb.addEventListener('mouseleave', () => {
      orb.style.boxShadow = '0 0 12px rgba(251, 191, 36, 0.2)';
      orb.style.transform = 'scale(1)';
      if (orbState.card) orbState.card.style.borderColor = '';
    });

    // Click orb: dismiss
    orb.addEventListener('click', () => {
      this.popOrb(orbState);
    });

    annotationsLayer.appendChild(orb);
    this.orbs.push(orbState);
  },

  popOrb(o) {
    o.el.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
    o.el.style.opacity = '0';
    o.el.style.transform = 'scale(0.3)';
    if (o.card) {
      o.card.style.opacity = '0.3';
      o.card.style.textDecoration = 'line-through';
    }
    setTimeout(() => {
      o.el.remove();
      this.orbs = this.orbs.filter(ob => ob !== o);
    }, 300);
  },

  startPhysics() {
    const tick = () => {
      if (!this.active) return;

      const time = Date.now() * 0.001;
      const w = window.innerWidth;
      const h = window.innerHeight;

      this.orbs.forEach(o => {
        o.age++;

        // Sine wobble drift
        o.x += o.vx + Math.sin(time + o.phase) * 0.12;
        o.y += o.vy + Math.cos(time * 0.7 + o.phase) * 0.08;

        // Friction
        o.vx *= 0.999;
        o.vy *= 0.999;

        // Edge bounce (keep away from panel area on right)
        const rightBound = w - 340; // panel width + margin
        if (o.x < 70) { o.x = 70; o.vx = Math.abs(o.vx) * 0.5; }
        if (o.x > rightBound) { o.x = rightBound; o.vx = -Math.abs(o.vx) * 0.5; }
        if (o.y < 40) { o.y = 40; o.vy = Math.abs(o.vy) * 0.5; }
        if (o.y > h - 50) { o.y = h - 50; o.vy = -Math.abs(o.vy) * 0.5; }

        o.el.style.left = `${o.x}px`;
        o.el.style.top = `${o.y}px`;

        // Breathing glow
        const breathe = 0.5 + 0.5 * Math.sin(time * 0.4 + o.phase);
        o.el.style.opacity = `${0.5 + breathe * 0.5}`;

        // Auto-fade after ~50 seconds
        if (o.age > 3000) {
          o.el.style.opacity = `${Math.max(0, 1 - (o.age - 3000) / 300)}`;
          if (o.age > 3300) o.el.remove();
        }
      });

      // Remove dead orbs
      this.orbs = this.orbs.filter(o => o.el.parentNode);

      // Collision avoidance
      for (let i = 0; i < this.orbs.length; i++) {
        for (let j = i + 1; j < this.orbs.length; j++) {
          const a = this.orbs[i];
          const b = this.orbs[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 60 && dist > 0) {
            const force = (60 - dist) / 60 * 0.03;
            a.vx -= (dx / dist) * force;
            a.vy -= (dy / dist) * force;
            b.vx += (dx / dist) * force;
            b.vy += (dy / dist) * force;
          }
        }
      }

      this.animFrame = requestAnimationFrame(tick);
    };
    tick();
  },

  clear() {
    this.orbs.forEach(o => o.el.remove());
    this.orbs = [];
    if (this.active) this.toggle();
  }
};

// Override global
window.toggleWander = () => Wander.toggle();

console.log('✦ wander.js loaded — Orbs on glass, thoughts in panel');

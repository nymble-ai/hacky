// ===== EFFECTS.JS — Visual Effects for Hevrutah =====
// Particle constellation background, corner glows, pull-down sweep, ink-spread text

const Effects = {
  canvas: null,
  ctx: null,
  particles: [],
  animationFrame: null,
  mouseX: -1000,
  mouseY: -1000,
  cornerGlows: [],

  init() {
    this.createParticleCanvas();
    this.createCornerGlows();
    this.startParticles();
    this.listenMouse();
    console.log('✦ effects.js — Visual effects initialized');
  },

  destroy() {
    if (this.animationFrame) cancelAnimationFrame(this.animationFrame);
    if (this.canvas) this.canvas.remove();
    this.cornerGlows.forEach(g => g.remove());
    this.cornerGlows = [];
  },

  // ===== PARTICLE CONSTELLATION BACKGROUND =====
  createParticleCanvas() {
    this.canvas = document.createElement('canvas');
    this.canvas.id = 'particle-canvas';
    this.canvas.style.cssText = `
      position: fixed; inset: 0; z-index: 1;
      pointer-events: none; opacity: 0;
      transition: opacity 0.8s ease;
    `;
    document.getElementById('glass-surface').insertBefore(
      this.canvas,
      document.getElementById('glass-tint')
    );
    this.ctx = this.canvas.getContext('2d');
    this.resize();
    window.addEventListener('resize', () => this.resize());
  },

  resize() {
    if (!this.canvas) return;
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
  },

  startParticles() {
    // Create 50 particles
    this.particles = [];
    for (let i = 0; i < 50; i++) {
      this.particles.push({
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        vx: (Math.random() - 0.5) * 0.3,
        vy: (Math.random() - 0.5) * 0.3,
        size: 1 + Math.random() * 2,
        opacity: 0.1 + Math.random() * 0.3,
        phase: Math.random() * Math.PI * 2
      });
    }
    this.animate();
  },

  animate() {
    if (!this.ctx || !this.canvas) return;

    const w = this.canvas.width;
    const h = this.canvas.height;
    this.ctx.clearRect(0, 0, w, h);

    const time = Date.now() * 0.001;

    // Update and draw particles
    this.particles.forEach(p => {
      // Sine-wave drift
      p.x += p.vx + Math.sin(time + p.phase) * 0.1;
      p.y += p.vy + Math.cos(time * 0.7 + p.phase) * 0.08;

      // Wrap around
      if (p.x < -10) p.x = w + 10;
      if (p.x > w + 10) p.x = -10;
      if (p.y < -10) p.y = h + 10;
      if (p.y > h + 10) p.y = -10;

      // Mouse repulsion
      const dx = p.x - this.mouseX;
      const dy = p.y - this.mouseY;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 120) {
        const force = (120 - dist) / 120 * 0.8;
        p.x += (dx / dist) * force;
        p.y += (dy / dist) * force;
      }

      // Breathing opacity
      const breathe = 0.5 + 0.5 * Math.sin(time * 0.5 + p.phase);
      const finalOpacity = p.opacity * (0.6 + breathe * 0.4);

      // Draw particle
      this.ctx.beginPath();
      this.ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      this.ctx.fillStyle = `rgba(129, 140, 248, ${finalOpacity})`;
      this.ctx.fill();
    });

    // Draw connection lines between nearby particles
    for (let i = 0; i < this.particles.length; i++) {
      for (let j = i + 1; j < this.particles.length; j++) {
        const a = this.particles[i];
        const b = this.particles[j];
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < 150) {
          const opacity = (1 - dist / 150) * 0.12;
          this.ctx.beginPath();
          this.ctx.moveTo(a.x, a.y);
          this.ctx.lineTo(b.x, b.y);
          this.ctx.strokeStyle = `rgba(129, 140, 248, ${opacity})`;
          this.ctx.lineWidth = 0.5;
          this.ctx.stroke();
        }
      }
    }

    this.animationFrame = requestAnimationFrame(() => this.animate());
  },

  listenMouse() {
    document.addEventListener('mousemove', (e) => {
      this.mouseX = e.clientX;
      this.mouseY = e.clientY;
    });
  },

  // ===== CORNER GLOWS =====
  createCornerGlows() {
    const corners = [
      { pos: 'top:0;left:0', color: '129,140,248' },       // indigo - top left
      { pos: 'top:0;right:0', color: '167,139,250' },       // violet - top right
      { pos: 'bottom:0;left:0', color: '251,191,36' },      // amber - bottom left
      { pos: 'bottom:0;right:0', color: '34,211,238' }      // cyan - bottom right
    ];

    corners.forEach((corner, i) => {
      const glow = document.createElement('div');
      glow.className = 'corner-glow';
      glow.style.cssText = `
        position: fixed; ${corner.pos};
        width: 200px; height: 200px;
        background: radial-gradient(circle at ${corner.pos.includes('left') ? '0%' : '100%'} ${corner.pos.includes('top') ? '0%' : '100%'},
          rgba(${corner.color}, 0.06) 0%, transparent 70%);
        pointer-events: none; z-index: 2;
        opacity: 0; transition: opacity 0.8s ease;
        animation: cornerBreathe ${3 + i * 0.5}s ease-in-out infinite;
        animation-delay: ${i * 0.7}s;
      `;
      document.getElementById('glass-surface').appendChild(glow);
      this.cornerGlows.push(glow);
    });
  },

  // ===== SHOW / HIDE (called on glass toggle) =====
  show() {
    if (this.canvas) this.canvas.style.opacity = '1';
    this.cornerGlows.forEach(g => g.style.opacity = '1');
  },

  hide() {
    if (this.canvas) this.canvas.style.opacity = '0';
    this.cornerGlows.forEach(g => g.style.opacity = '0');
  },

  // ===== PULL-DOWN SWEEP =====
  playPullDown() {
    const sweep = document.createElement('div');
    sweep.style.cssText = `
      position: fixed; top: 0; left: 0; right: 0;
      height: 2px;
      background: linear-gradient(90deg,
        transparent 0%,
        rgba(129, 140, 248, 0.4) 30%,
        rgba(167, 139, 250, 0.6) 50%,
        rgba(129, 140, 248, 0.4) 70%,
        transparent 100%);
      z-index: 1000; pointer-events: none;
      box-shadow: 0 0 20px rgba(129, 140, 248, 0.3),
                  0 0 60px rgba(129, 140, 248, 0.1);
      transition: top 0.4s cubic-bezier(0.25, 0.46, 0.45, 0.94),
                  opacity 0.3s ease;
    `;
    document.getElementById('glass-surface').appendChild(sweep);

    // Animate sweep down
    requestAnimationFrame(() => {
      sweep.style.top = '100vh';
    });

    setTimeout(() => {
      sweep.style.opacity = '0';
      setTimeout(() => sweep.remove(), 300);
    }, 400);
  },

  // ===== INK SPREAD TEXT ANIMATION =====
  // Returns a DOM element with animated text appearing character by character
  createInkText(text, options = {}) {
    const {
      color = '#c7d2fe',
      fontSize = '16px',
      fontFamily = "'Caveat', cursive",
      charDelay = 30,
      className = ''
    } = options;

    const container = document.createElement('span');
    container.className = className;
    container.style.cssText = `font-family: ${fontFamily}; font-size: ${fontSize}; color: ${color};`;

    // Split into characters and animate each
    [...text].forEach((char, i) => {
      const span = document.createElement('span');
      span.textContent = char;
      span.style.cssText = `
        opacity: 0; display: inline;
        animation: charAppear 0.3s ease-out forwards;
        animation-delay: ${i * charDelay}ms;
      `;
      container.appendChild(span);
    });

    return container;
  }
};

// ===== CSS KEYFRAMES (inject into document) =====
const effectsStyle = document.createElement('style');
effectsStyle.textContent = `
  @keyframes cornerBreathe {
    0%, 100% { opacity: 0.3; transform: scale(1); }
    50% { opacity: 0.7; transform: scale(1.1); }
  }

  @keyframes charAppear {
    from { opacity: 0; transform: translateY(2px); }
    to { opacity: 1; transform: translateY(0); }
  }

  @keyframes flashFade {
    0% { opacity: 1; }
    100% { opacity: 0; }
  }

  @keyframes threadDraw {
    from { stroke-dashoffset: 1000; }
    to { stroke-dashoffset: 0; }
  }
`;
document.head.appendChild(effectsStyle);

// Hook into glass toggle to show/hide effects
const _origUpdateGlassState = updateGlassState;
window.updateGlassState = function() {
  _origUpdateGlassState();
  if (state.glassActive) {
    Effects.show();
    Effects.playPullDown();
  } else {
    Effects.hide();
  }
};

// Initialize effects
Effects.init();

console.log('✦ effects.js loaded — Particles, glows, and animations ready');

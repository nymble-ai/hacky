// ===== SEANCE.JS — Enhanced Séance Mode =====
// Bioluminescent orbs on glass, provocation text in side panel

const Seance = {
  presences: [],
  dimOverlay: null,

  colorMap: {
    amber:   { bg: 'rgba(251, 191, 36, 0.15)', glow: '#fbbf24', text: '#fde68a', rgb: '251,191,36' },
    cyan:    { bg: 'rgba(34, 211, 238, 0.15)', glow: '#22d3ee', text: '#a5f3fc', rgb: '34,211,238' },
    violet:  { bg: 'rgba(167, 139, 250, 0.15)', glow: '#a78bfa', text: '#ddd6fe', rgb: '167,139,250' },
    emerald: { bg: 'rgba(52, 211, 153, 0.15)', glow: '#34d399', text: '#a7f3d0', rgb: '52,211,153' },
    rose:    { bg: 'rgba(251, 113, 133, 0.15)', glow: '#fb7185', text: '#fecdd3', rgb: '251,113,133' }
  },

  async run() {
    showMode('👁 Séance beginning...');
    setThinking(true, 'Presences emerging...');

    const result = await Claude.seance();

    if (!result || !result.presences) {
      setThinking(false, 'No presences emerged');
      hideMode();
      return;
    }

    // Clear previous
    this.clear();

    // Dim the glass
    this.addDimOverlay();

    // Open panel
    Panel.clear();
    Panel.open('Séance', 'Presences speaking...');

    const sw = state.screenSize.width;
    const sh = state.screenSize.height;

    // Stagger presence appearance
    result.presences.forEach((presence, i) => {
      setTimeout(() => this.createPresence(presence, i, sw, sh), 500 + i * 600);
    });

    showMode(`👁 ${result.presences.length} presences emerged`);
    setThinking(false, 'Séance active');
  },

  addDimOverlay() {
    this.dimOverlay = document.createElement('div');
    this.dimOverlay.style.cssText = `
      position: fixed; inset: 0;
      background: rgba(5, 3, 15, 0.3);
      pointer-events: none; z-index: 15;
      opacity: 0; transition: opacity 1s ease;
    `;
    document.getElementById('glass-surface').insertBefore(
      this.dimOverlay,
      document.getElementById('annotations-layer')
    );
    requestAnimationFrame(() => { this.dimOverlay.style.opacity = '1'; });
  },

  createPresence(data, index, sw, sh) {
    // Keep orbs away from the right panel area
    const maxX = sw * 0.7;
    const x = (data.source_region?.x_pct || (0.1 + index * 0.2)) * maxX + sw * 0.05;
    const y = (data.source_region?.y_pct || 0.3 + (index % 2) * 0.25) * sh;
    const colors = this.colorMap[data.color] || this.colorMap.violet;

    // Orb container on glass
    const container = document.createElement('div');
    container.className = 'seance-presence';
    container.style.left = `${x - 40}px`;
    container.style.top = `${y - 40}px`;
    container.style.pointerEvents = 'auto';
    container.style.opacity = '0';
    container.style.transform = 'scale(0.3)';
    container.style.transition = 'opacity 1s ease, transform 1s cubic-bezier(0.34, 1.56, 0.64, 1)';

    // Multi-layered orb (visual only, no text on glass)
    const orbOuter = document.createElement('div');
    orbOuter.style.cssText = `
      position: absolute; width: 80px; height: 80px; border-radius: 50%;
      background: radial-gradient(circle, rgba(${colors.rgb}, 0.08), transparent 70%);
      animation: breathe 4s ease-in-out infinite;
      animation-delay: ${index * 0.5}s;
    `;
    container.appendChild(orbOuter);

    const orbMiddle = document.createElement('div');
    orbMiddle.style.cssText = `
      position: absolute; left: 15px; top: 15px; width: 50px; height: 50px; border-radius: 50%;
      background: radial-gradient(circle, rgba(${colors.rgb}, 0.2), transparent 70%);
      animation: breathe 3s ease-in-out infinite;
      animation-delay: ${index * 0.5 + 0.5}s;
      filter: blur(2px);
    `;
    container.appendChild(orbMiddle);

    const orbCore = document.createElement('div');
    orbCore.style.cssText = `
      position: absolute; left: 20px; top: 20px; width: 40px; height: 40px; border-radius: 50%;
      background: radial-gradient(circle, ${colors.glow}, transparent 70%);
      animation: breathe 2.5s ease-in-out infinite;
      animation-delay: ${index * 0.3}s;
      filter: blur(1px);
    `;
    container.appendChild(orbCore);

    // Small name tag under the orb
    const nameTag = document.createElement('div');
    nameTag.style.cssText = `
      position: absolute; top: 85px; left: 50%; transform: translateX(-50%);
      font-size: 10px; text-transform: uppercase; letter-spacing: 0.1em;
      color: ${colors.glow}; opacity: 0.6;
      font-family: 'IBM Plex Mono', monospace;
      white-space: nowrap; pointer-events: none;
    `;
    nameTag.textContent = data.name;
    container.appendChild(nameTag);

    // Animate in
    requestAnimationFrame(() => {
      container.style.opacity = '1';
      container.style.transform = 'scale(1)';
    });

    // Jellyfish drift
    const driftData = {
      baseX: x - 40,
      baseY: y - 40,
      phase: Math.random() * Math.PI * 2,
      speed: 0.3 + Math.random() * 0.2
    };

    const drift = () => {
      if (!container.parentNode) return;
      const t = Date.now() * 0.001;
      const dx = Math.sin(t * driftData.speed + driftData.phase) * 15;
      const dy = Math.cos(t * driftData.speed * 0.7 + driftData.phase) * 10;
      container.style.left = `${driftData.baseX + dx}px`;
      container.style.top = `${driftData.baseY + dy}px`;
      requestAnimationFrame(drift);
    };
    drift();

    // Mouse proximity: brighten orb
    container.addEventListener('mouseenter', () => {
      orbCore.style.transform = 'scale(1.5)';
      orbCore.style.transition = 'transform 0.4s ease';
      orbMiddle.style.transform = 'scale(1.3)';
      orbMiddle.style.transition = 'transform 0.4s ease';
      container.style.zIndex = '50';
      // Highlight card in panel
      if (presenceState.card) presenceState.card.style.borderColor = colors.glow;
    });
    container.addEventListener('mouseleave', () => {
      orbCore.style.transform = '';
      orbMiddle.style.transform = '';
      container.style.zIndex = '20';
      if (presenceState.card) presenceState.card.style.borderColor = '';
    });

    // Draggable (for debate trigger)
    let isDragging = false;
    let dragOff = { x: 0, y: 0 };
    container.addEventListener('mousedown', (e) => {
      isDragging = true;
      dragOff.x = e.clientX - container.offsetLeft;
      dragOff.y = e.clientY - container.offsetTop;
      container.style.cursor = 'grabbing';
      e.stopPropagation();
    });
    document.addEventListener('mousemove', (e) => {
      if (!isDragging) return;
      driftData.baseX = e.clientX - dragOff.x;
      driftData.baseY = e.clientY - dragOff.y;
    });
    document.addEventListener('mouseup', () => {
      if (!isDragging) return;
      isDragging = false;
      container.style.cursor = 'pointer';
      this.checkDebate(presenceState);
    });

    // Provocation text goes to PANEL
    const card = Panel.addCard(data.provocation, {
      source: data.name,
      className: `seance-${data.color}`,
    });

    const presenceState = {
      el: container,
      name: data.name,
      provocation: data.provocation,
      color: data.color,
      colors,
      card
    };

    annotationsLayer.appendChild(container);
    this.presences.push(presenceState);
  },

  async checkDebate(presenceA) {
    const rectA = presenceA.el.getBoundingClientRect();
    const acx = rectA.left + rectA.width / 2;
    const acy = rectA.top + rectA.height / 2;

    for (const presenceB of this.presences) {
      if (presenceB === presenceA) continue;
      const rectB = presenceB.el.getBoundingClientRect();
      const bcx = rectB.left + rectB.width / 2;
      const bcy = rectB.top + rectB.height / 2;
      const dist = Math.sqrt((acx - bcx) ** 2 + (acy - bcy) ** 2);

      if (dist < 150) {
        // Debate! Text goes to panel
        setThinking(true, 'Presences debating...');
        const result = await Claude.debate(presenceA, presenceB);
        setThinking(false, 'Ready');

        if (result && result.exchange) {
          Panel.addDivider();
          result.exchange.forEach((line) => {
            const speaker = this.presences.find(p => p.name === line.speaker);
            Panel.addCard(line.says, {
              source: `💬 ${line.speaker}`,
              className: speaker ? `seance-${speaker.color}` : 'constellation'
            });
          });
        }
        break;
      }
    }
  },

  clear() {
    this.presences.forEach(p => p.el.remove());
    this.presences = [];
    if (this.dimOverlay) {
      this.dimOverlay.style.opacity = '0';
      setTimeout(() => {
        if (this.dimOverlay) this.dimOverlay.remove();
        this.dimOverlay = null;
      }, 1000);
    }
    annotationsLayer.querySelectorAll('.seance-presence').forEach(el => el.remove());
  }
};

// Override global
window.runSeance = () => Seance.run();

console.log('✦ seance.js loaded — Orbs on glass, voices in panel');

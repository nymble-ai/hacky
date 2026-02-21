// ===== CONSTELLATION.JS — Enhanced Constellation Mode =====
// Animated thread drawing, star interactions, curved connections,
// Text goes to frosted side panel, visuals stay on glass

const Constellation = {
  stars: [],
  threads: [],
  shapeCard: null,

  async run() {
    showMode('✦ Constellation forming...');
    setThinking(true, 'Claude is seeing connections...');

    const result = await Claude.constellation();

    if (!result || !result.observations) {
      setThinking(false, 'No connections found');
      hideMode();
      return;
    }

    // Clear previous
    this.clear();

    // Open side panel
    Panel.clear();
    Panel.open('Constellation', 'Hidden connections...');

    // Play scan effect
    this.playScanEffect();

    const sw = state.screenSize.width;
    const sh = state.screenSize.height;

    // Overall shape goes to panel first
    if (result.overall_shape) {
      setTimeout(() => {
        Panel.addOverallShape(result.overall_shape);
      }, 200);
    }

    // Stagger the appearance of visual elements + panel cards
    result.observations.forEach((obs, i) => {
      setTimeout(() => this.renderConnection(obs, i, sw, sh), 300 + i * 400);
    });

    showMode(`✦ ${result.observations.length} connections found`);
    setThinking(false, 'Constellation complete');
  },

  renderConnection(obs, index, sw, sh) {
    const fromX = obs.from_region.x_pct * sw;
    const fromY = obs.from_region.y_pct * sh;
    const toX = obs.to_region.x_pct * sw;
    const toY = obs.to_region.y_pct * sh;
    const strength = obs.strength || 0.7;

    // Curve control point
    const midX = (fromX + toX) / 2;
    const midY = (fromY + toY) / 2;
    const dx = toX - fromX;
    const dy = toY - fromY;
    const len = Math.sqrt(dx * dx + dy * dy);
    const curveOffset = len * 0.15 * (index % 2 === 0 ? 1 : -1);
    const ctrlX = midX + (-dy / len) * curveOffset;
    const ctrlY = midY + (dx / len) * curveOffset;

    // Draw curved thread (stays on glass)
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    const d = `M ${fromX} ${fromY} Q ${ctrlX} ${ctrlY} ${toX} ${toY}`;
    path.setAttribute('d', d);
    path.setAttribute('fill', 'none');
    path.setAttribute('stroke', `rgba(129, 140, 248, ${strength * 0.45})`);
    path.setAttribute('stroke-width', Math.max(1, strength * 2.5));
    path.setAttribute('stroke-linecap', 'round');
    path.setAttribute('filter', 'url(#soft-glow)');
    path.classList.add('constellation-thread');

    const pathLength = 1000;
    path.setAttribute('stroke-dasharray', pathLength);
    path.setAttribute('stroke-dashoffset', pathLength);
    path.style.animation = `threadDraw 0.8s ease-out forwards`;

    if (strength <= 0.6) {
      path.setAttribute('stroke-dasharray', '6 4');
    }

    connectionsGroup.appendChild(path);
    this.threads.push(path);

    // Stars on glass (visual markers)
    const starFrom = this.createStar(fromX, fromY, obs.from_description, 'rgba(129,140,248,0.9)', index);
    const starTo = this.createStar(toX, toY, obs.to_description, 'rgba(167,139,250,0.9)', index);

    // Small numbered indicator at the midpoint on glass
    const numDot = document.createElement('div');
    numDot.style.cssText = `
      position: absolute;
      left: ${ctrlX - 10}px; top: ${ctrlY - 10}px;
      width: 20px; height: 20px; border-radius: 50%;
      background: rgba(129, 140, 248, 0.25);
      border: 1px solid rgba(129, 140, 248, 0.4);
      display: flex; align-items: center; justify-content: center;
      font-size: 10px; color: rgba(129, 140, 248, 0.8);
      font-family: 'IBM Plex Mono', monospace;
      pointer-events: none; z-index: 30;
      animation: fadeIn 0.5s ease-out;
    `;
    numDot.textContent = `${index + 1}`;
    annotationsLayer.appendChild(numDot);
    this.stars.push({ el: numDot, description: '', x: ctrlX, y: ctrlY });

    // Connection text goes to PANEL
    const card = Panel.addCard(obs.connection_text, {
      source: `${index + 1}. ${obs.from_description.slice(0, 25)} → ${obs.to_description.slice(0, 25)}`,
      className: 'constellation',
      meta: `strength: ${Math.round(strength * 100)}%`,
      onClick: async () => {
        // Click to elaborate
        setThinking(true, 'Elaborating...');
        const elab = await Claude.elaborate(
          obs.connection_text,
          obs.from_region.x_pct,
          obs.from_region.y_pct
        );
        setThinking(false, 'Ready');
        if (elab && elab.elaboration) {
          Panel.addCard(elab.elaboration, {
            source: `↳ deeper on #${index + 1}`,
            className: 'constellation'
          });
        }
      }
    });
  },

  createStar(x, y, description, color, index) {
    const star = document.createElement('div');
    star.className = 'constellation-star';
    star.style.left = `${x - 6}px`;
    star.style.top = `${y - 6}px`;
    star.style.background = `radial-gradient(circle, ${color}, ${color.replace('0.9', '0.3')})`;
    star.style.color = color.replace('0.9', '0.5');
    star.style.pointerEvents = 'auto';
    star.style.opacity = '0';
    star.style.transform = 'scale(0)';
    star.style.transition = 'opacity 0.4s ease, transform 0.4s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.2s ease';

    setTimeout(() => {
      star.style.opacity = '1';
      star.style.transform = 'scale(1)';
    }, 50);

    // Short label on the star itself
    const label = document.createElement('span');
    label.className = 'star-label';
    label.textContent = description.slice(0, 30);
    star.appendChild(label);

    // Mouse glow
    star.addEventListener('mouseenter', () => {
      star.style.boxShadow = `0 0 20px ${color}, 0 0 40px ${color.replace('0.9', '0.3')}`;
      star.style.transform = 'scale(1.5)';
    });
    star.addEventListener('mouseleave', () => {
      star.style.boxShadow = '';
      star.style.transform = 'scale(1)';
    });

    // Draggable
    let isDragging = false;
    let dragOff = { x: 0, y: 0 };
    star.addEventListener('mousedown', (e) => {
      isDragging = true;
      dragOff.x = e.clientX - star.offsetLeft;
      dragOff.y = e.clientY - star.offsetTop;
      star.style.cursor = 'grabbing';
      star.style.zIndex = '100';
      e.stopPropagation();
    });
    document.addEventListener('mousemove', (e) => {
      if (!isDragging) return;
      star.style.left = `${e.clientX - dragOff.x}px`;
      star.style.top = `${e.clientY - dragOff.y}px`;
    });
    document.addEventListener('mouseup', () => {
      if (isDragging) {
        isDragging = false;
        star.style.cursor = 'pointer';
        star.style.zIndex = '25';
        this.checkStarCollision(star, description);
      }
    });

    annotationsLayer.appendChild(star);
    this.stars.push({ el: star, description, x, y });
    return star;
  },

  async checkStarCollision(draggedStar, draggedDesc) {
    const rect = draggedStar.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;

    for (const s of this.stars) {
      if (s.el === draggedStar || !s.description) continue;
      const sr = s.el.getBoundingClientRect();
      const scx = sr.left + sr.width / 2;
      const scy = sr.top + sr.height / 2;
      const dist = Math.sqrt((cx - scx) ** 2 + (cy - scy) ** 2);

      if (dist < 50) {
        setThinking(true, 'Ideas colliding...');
        const result = await Claude.synthesize(draggedDesc, s.description);
        setThinking(false, 'Ready');

        if (result && result.synthesis) {
          // Flash on glass
          const flash = document.createElement('div');
          flash.style.cssText = `
            position: fixed;
            left: ${cx - 40}px; top: ${cy - 40}px;
            width: 80px; height: 80px; border-radius: 50%;
            background: radial-gradient(circle, rgba(251,191,36,0.4), transparent);
            pointer-events: none; z-index: 200;
            animation: flashFade 0.6s ease-out forwards;
          `;
          document.body.appendChild(flash);
          setTimeout(() => flash.remove(), 600);

          // Synthesis text goes to panel
          Panel.addDivider();
          Panel.addCard(result.synthesis, {
            source: `⚡ collision: ${draggedDesc.slice(0, 20)} × ${s.description.slice(0, 20)}`,
            className: 'synthesis',
            meta: result.spark ? `spark: ${result.spark}` : ''
          });
        }
        break;
      }
    }
  },

  playScanEffect() {
    const scan = document.createElement('div');
    scan.style.cssText = `
      position: fixed; left: 0; right: 0;
      height: 2px; top: 0;
      background: linear-gradient(90deg,
        transparent 0%,
        rgba(129, 140, 248, 0.3) 20%,
        rgba(129, 140, 248, 0.6) 50%,
        rgba(129, 140, 248, 0.3) 80%,
        transparent 100%);
      pointer-events: none; z-index: 200;
      box-shadow: 0 0 30px rgba(129, 140, 248, 0.2);
      transition: top 0.8s ease-in-out;
    `;
    document.getElementById('glass-surface').appendChild(scan);
    requestAnimationFrame(() => { scan.style.top = '100vh'; });
    setTimeout(() => {
      scan.style.opacity = '0';
      setTimeout(() => scan.remove(), 300);
    }, 800);
  },

  clear() {
    this.threads.forEach(t => t.remove());
    this.stars.forEach(s => s.el.remove());
    this.threads = [];
    this.stars = [];

    connectionsGroup.querySelectorAll('.constellation-thread').forEach(el => el.remove());
    annotationsLayer.querySelectorAll('.constellation-star, .connection-label, .overall-shape').forEach(el => el.remove());
  }
};

// Override global
window.runConstellation = () => Constellation.run();
window.clearConstellation = () => Constellation.clear();

console.log('✦ constellation.js loaded — Stars on glass, text in panel');

// CuteMonkeyController.js — SVG-based cute monkey that replaces the 3D physics version
// Same public API as MonkeyController so it's a drop-in replacement

class CuteMonkeyController {
  constructor() {
    this.isHidden = false;
    this.isSpeaking = false;
    this.currentBubble = null;
    this.bubbleTimer = null;
    this.bubbleFadeTimer = null;
    this.autoTimer = null;
    this.lookCount = 0;
    this.currentObservation = '';
    this.x = 0;
    this.y = 50;
    this.isDragging = false;
    this.dragOffset = { x: 0, y: 0 };
    this.lastDragX = 0;
    this.dragVelocityX = 0;
    this.facing = 'front';
    this.facingDir = 'right';
    this.currentExpression = 'normal';
    this.viewTimer = null;

    this.monkeyEl = null;
    this.vineEl = null;
  }

  async init() {
    const screenSize = await window.glass.getScreenSize();
    const sw = screenSize.width;

    // Inject CSS
    this._injectStyles();

    // Inject SVG monkey into the glass surface
    const container = document.getElementById('glass-surface');
    this._injectMonkeyHTML(container);

    this.monkeyEl = document.getElementById('cute-monkey');
    this.vineEl = document.getElementById('cute-vine');

    this.x = sw * 0.45;
    this.y = 50;
    this._updatePosition();

    this._setupDrag();
    this._setupClick();
    this._setupEyeTracking();
    this._setupIdleViews();

    // Bounce in
    this.monkeyEl.classList.add('cm-bounce');
    setTimeout(() => {
      this.monkeyEl.classList.remove('cm-bounce');
      this.monkeyEl.classList.add('cm-idle');
    }, 700);
  }

  _injectStyles() {
    const style = document.createElement('style');
    style.textContent = `
      /* ===== CUTE MONKEY ===== */
      #cute-monkey {
        position: fixed;
        width: 120px; height: 180px;
        z-index: 998;
        cursor: grab;
        pointer-events: auto;
        transition: left 0.6s cubic-bezier(0.34, 1.56, 0.64, 1),
                    top 0.6s cubic-bezier(0.34, 1.56, 0.64, 1);
        filter: drop-shadow(0 4px 12px rgba(0,0,0,0.25));
      }
      #cute-monkey:active { cursor: grabbing; }
      #cute-monkey.cm-hidden { opacity: 0; pointer-events: none; transform: scale(0); transition: all 0.3s ease; }

      /* Vine */
      #cute-vine {
        position: fixed; top: 0; width: 3px;
        background: linear-gradient(180deg, #5a8a3a, #3d6828);
        border-radius: 2px; z-index: 997; pointer-events: none;
        transition: left 0.6s cubic-bezier(0.34, 1.56, 0.64, 1),
                    height 0.6s cubic-bezier(0.34, 1.56, 0.64, 1);
      }
      #cute-vine::before {
        content: ''; position: absolute; top: 30%; left: -6px;
        width: 14px; height: 8px; background: #5daa3a;
        border-radius: 50% 50% 50% 0; transform: rotate(-20deg);
      }
      #cute-vine::after {
        content: ''; position: absolute; top: 55%; right: -6px;
        width: 12px; height: 7px; background: #4a9030;
        border-radius: 50% 50% 0 50%; transform: rotate(15deg);
      }

      /* Idle sway */
      @keyframes cmSway { 0%, 100% { transform: rotate(-2deg); } 50% { transform: rotate(2deg); } }
      #cute-monkey.cm-idle { animation: cmSway 3s ease-in-out infinite; transform-origin: top center; }

      /* Bounce */
      @keyframes cmBounce {
        0% { transform: scale(0) translateY(-30px); opacity: 0; }
        50% { transform: scale(1.15) translateY(5px); opacity: 1; }
        70% { transform: scale(0.95) translateY(-2px); }
        100% { transform: scale(1) translateY(0); opacity: 1; }
      }
      #cute-monkey.cm-bounce { animation: cmBounce 0.6s cubic-bezier(0.34, 1.56, 0.64, 1) forwards; }

      /* Squish */
      @keyframes cmSquish {
        0% { transform: scale(1, 1); } 30% { transform: scale(1.15, 0.85); }
        60% { transform: scale(0.95, 1.05); } 100% { transform: scale(1, 1); }
      }
      #cute-monkey.cm-squish { animation: cmSquish 0.4s ease forwards; }

      /* Vine swing */
      @keyframes cmSwing {
        0% { transform: rotate(-25deg); } 25% { transform: rotate(20deg); }
        50% { transform: rotate(-15deg); } 75% { transform: rotate(10deg); }
        100% { transform: rotate(-25deg); }
      }
      #cute-monkey.cm-swinging { animation: cmSwing 2.2s cubic-bezier(0.37, 0, 0.63, 1) infinite; transform-origin: top center; }

      /* Hanging */
      @keyframes cmHang { 0%, 100% { transform: rotate(-1deg) translateY(0px); } 50% { transform: rotate(1deg) translateY(2px); } }
      #cute-monkey.cm-hanging { animation: cmHang 4s ease-in-out infinite; transform-origin: top center; }

      /* Climbing */
      @keyframes cmClimb {
        0%, 100% { transform: translateY(0) rotate(-3deg); } 25% { transform: translateY(-4px) rotate(2deg); }
        50% { transform: translateY(-8px) rotate(-2deg); } 75% { transform: translateY(-4px) rotate(3deg); }
      }
      #cute-monkey.cm-climbing { animation: cmClimb 0.8s ease-in-out infinite; transform-origin: top center; }

      /* Head tilt */
      @keyframes cmHeadTilt { 0%, 100% { transform: rotate(0deg); } 50% { transform: rotate(12deg); } }

      /* Ears */
      .cm-ear { transition: transform 0.3s ease; transform-origin: center; }
      #cute-monkey:hover .cm-ear-left { transform: rotate(-8deg) scale(1.05); }
      #cute-monkey:hover .cm-ear-right { transform: rotate(8deg) scale(1.05); }

      /* Blink */
      @keyframes cmBlink { 0%, 90%, 100% { transform: scaleY(1); } 95% { transform: scaleY(0.1); } }
      .cm-eye { animation: cmBlink 4s ease-in-out infinite; }
      .cm-eye:nth-child(2) { animation-delay: 0.1s; }

      /* Blush */
      .cm-blush { opacity: 0; transition: opacity 0.5s ease; }
      #cute-monkey.cm-blushing .cm-blush { opacity: 0.6; }
      #cute-monkey:hover .cm-blush { opacity: 0.4; }

      /* Tail wag */
      @keyframes cmTailWag { 0%, 100% { transform: rotate(0deg); } 25% { transform: rotate(15deg); } 75% { transform: rotate(-10deg); } }
      .cm-tail { animation: cmTailWag 2s ease-in-out infinite; transform-origin: 15% 10%; }

      /* Eye tracking */
      .cm-pupil { transition: transform 0.15s ease-out; }

      /* Side view mirror */
      #cute-monkey.cm-facing-left svg { transform: scaleX(-1); }

      /* Vine stretch */
      @keyframes cmVineStretch { 0%, 100% { transform: scaleY(1) rotate(-1deg); } 50% { transform: scaleY(1.02) rotate(1deg); } }
      #cute-vine.cm-stretching { animation: cmVineStretch 2.2s ease-in-out infinite; transform-origin: top center; }

      /* Particles */
      .cm-particle {
        position: fixed; pointer-events: none; z-index: 999; font-size: 16px; opacity: 0;
        animation: cmFloatUp 1.5s ease-out forwards;
      }
      @keyframes cmFloatUp {
        0% { opacity: 1; transform: translateY(0) scale(0.5); }
        50% { opacity: 1; transform: translateY(-30px) scale(1.2); }
        100% { opacity: 0; transform: translateY(-60px) scale(0.8) rotate(20deg); }
      }
    `;
    document.head.appendChild(style);
  }

  _injectMonkeyHTML(container) {
    // Vine
    const vine = document.createElement('div');
    vine.id = 'cute-vine';
    container.appendChild(vine);

    // Monkey wrapper
    const monkey = document.createElement('div');
    monkey.id = 'cute-monkey';
    monkey.className = 'cm-idle';
    monkey.innerHTML = `
      <svg viewBox="0 0 120 180" fill="none" xmlns="http://www.w3.org/2000/svg">
        <!-- FRONT VIEW -->
        <g id="cm-view-front">
          <g class="cm-tail">
            <path d="M38 130 Q25 145 20 155 Q15 168 25 172 Q35 176 38 165 Q40 158 35 150" stroke="#a06830" stroke-width="5" fill="none" stroke-linecap="round"/>
            <path d="M38 130 Q25 145 20 155 Q15 168 25 172 Q35 176 38 165" stroke="#c08040" stroke-width="2.5" fill="none" stroke-linecap="round" opacity="0.3"/>
          </g>
          <ellipse cx="60" cy="128" rx="22" ry="28" fill="#a06830"/>
          <ellipse cx="60" cy="132" rx="16" ry="20" fill="#d4a574"/>
          <g><path d="M38 118 Q28 128 26 140 Q24 148 30 148" stroke="#a06830" stroke-width="8" fill="none" stroke-linecap="round"/><circle cx="30" cy="148" r="5" fill="#d4a574"/></g>
          <g><path d="M82 118 Q92 128 94 140 Q96 148 90 148" stroke="#a06830" stroke-width="8" fill="none" stroke-linecap="round"/><circle cx="90" cy="148" r="5" fill="#d4a574"/></g>
          <path d="M48 152 Q42 164 44 170" stroke="#a06830" stroke-width="7" fill="none" stroke-linecap="round"/><ellipse cx="44" cy="172" rx="6" ry="4" fill="#d4a574"/>
          <path d="M72 152 Q78 164 76 170" stroke="#a06830" stroke-width="7" fill="none" stroke-linecap="round"/><ellipse cx="76" cy="172" rx="6" ry="4" fill="#d4a574"/>
          <g id="cm-head-front">
            <g class="cm-ear cm-ear-left"><circle cx="18" cy="48" r="14" fill="#a06830"/><circle cx="18" cy="48" r="9" fill="#d4a574"/></g>
            <g class="cm-ear cm-ear-right"><circle cx="102" cy="48" r="14" fill="#a06830"/><circle cx="102" cy="48" r="9" fill="#d4a574"/></g>
            <ellipse cx="60" cy="52" rx="42" ry="40" fill="#a06830"/>
            <ellipse cx="60" cy="58" rx="33" ry="30" fill="#d4a574"/>
            <g class="cm-eye" id="cm-eye-left">
              <ellipse cx="44" cy="50" rx="11" ry="12" fill="white" stroke="#8a6040" stroke-width="0.5"/>
              <g class="cm-pupil" id="cm-pupil-left"><circle cx="44" cy="51" r="6" fill="#3a2a1a"/><circle cx="44" cy="51" r="4" fill="#1a1008"/><circle cx="41" cy="48" r="2.5" fill="white" opacity="0.9"/><circle cx="46" cy="53" r="1.2" fill="white" opacity="0.5"/></g>
            </g>
            <g class="cm-eye" id="cm-eye-right">
              <ellipse cx="76" cy="50" rx="11" ry="12" fill="white" stroke="#8a6040" stroke-width="0.5"/>
              <g class="cm-pupil" id="cm-pupil-right"><circle cx="76" cy="51" r="6" fill="#3a2a1a"/><circle cx="76" cy="51" r="4" fill="#1a1008"/><circle cx="73" cy="48" r="2.5" fill="white" opacity="0.9"/><circle cx="78" cy="53" r="1.2" fill="white" opacity="0.5"/></g>
            </g>
            <line id="cm-brow-left" x1="34" y1="36" x2="50" y2="37" stroke="#7a5020" stroke-width="2.5" stroke-linecap="round"/>
            <line id="cm-brow-right" x1="70" y1="37" x2="86" y2="36" stroke="#7a5020" stroke-width="2.5" stroke-linecap="round"/>
            <ellipse cx="60" cy="64" rx="5" ry="3.5" fill="#8a5e3c"/><circle cx="57" cy="64" r="1.5" fill="#6a4020"/><circle cx="63" cy="64" r="1.5" fill="#6a4020"/>
            <g id="cm-mouth-group"><path id="cm-mouth" d="M50 72 Q60 80 70 72" stroke="#7a5020" stroke-width="2" fill="none" stroke-linecap="round"/></g>
            <ellipse class="cm-blush" cx="32" cy="66" rx="7" ry="4" fill="#e8a0a0" transform="rotate(-5 32 66)"/>
            <ellipse class="cm-blush" cx="88" cy="66" rx="7" ry="4" fill="#e8a0a0" transform="rotate(5 88 66)"/>
          </g>
        </g>

        <!-- SIDE VIEW -->
        <g id="cm-view-side" style="display:none">
          <g class="cm-tail">
            <path d="M35 130 Q15 125 8 140 Q2 158 12 168 Q22 175 28 165 Q32 158 25 148" stroke="#a06830" stroke-width="5" fill="none" stroke-linecap="round"/>
            <path d="M35 130 Q15 125 8 140 Q2 158 12 168 Q22 175 28 165" stroke="#c08040" stroke-width="2.5" fill="none" stroke-linecap="round" opacity="0.3"/>
          </g>
          <ellipse cx="58" cy="128" rx="18" ry="28" fill="#a06830"/>
          <ellipse cx="62" cy="132" rx="12" ry="20" fill="#d4a574"/>
          <path d="M45 118 Q38 128 36 140 Q34 148 38 148" stroke="#8a5828" stroke-width="7" fill="none" stroke-linecap="round"/><circle cx="38" cy="148" r="4.5" fill="#c09060"/>
          <path d="M48 152 Q44 164 46 170" stroke="#8a5828" stroke-width="6" fill="none" stroke-linecap="round"/><ellipse cx="46" cy="172" rx="5" ry="3.5" fill="#c09060"/>
          <path d="M65 152 Q70 164 68 170" stroke="#a06830" stroke-width="7" fill="none" stroke-linecap="round"/><ellipse cx="68" cy="172" rx="6" ry="4" fill="#d4a574"/>
          <path d="M68 118 Q78 128 80 140 Q82 148 78 148" stroke="#a06830" stroke-width="8" fill="none" stroke-linecap="round"/><circle cx="78" cy="148" r="5" fill="#d4a574"/>
          <g>
            <g class="cm-ear"><circle cx="38" cy="42" r="13" fill="#a06830"/><circle cx="38" cy="42" r="8" fill="#d4a574"/></g>
            <ellipse cx="62" cy="50" rx="34" ry="38" fill="#a06830"/>
            <ellipse cx="68" cy="56" rx="26" ry="28" fill="#d4a574"/>
            <g class="cm-eye">
              <ellipse cx="74" cy="48" rx="10" ry="11" fill="white" stroke="#8a6040" stroke-width="0.5"/>
              <g class="cm-pupil" id="cm-pupil-side"><circle cx="76" cy="49" r="5.5" fill="#3a2a1a"/><circle cx="76" cy="49" r="3.5" fill="#1a1008"/><circle cx="73" cy="46" r="2.2" fill="white" opacity="0.9"/><circle cx="78" cy="51" r="1" fill="white" opacity="0.5"/></g>
            </g>
            <line x1="66" y1="35" x2="82" y2="36" stroke="#7a5020" stroke-width="2.5" stroke-linecap="round"/>
            <ellipse cx="88" cy="58" rx="4" ry="3" fill="#8a5e3c"/><circle cx="89" cy="58" r="1.3" fill="#6a4020"/>
            <path d="M78 66 Q84 70 90 66" stroke="#7a5020" stroke-width="2" fill="none" stroke-linecap="round"/>
            <ellipse class="cm-blush" cx="82" cy="62" rx="6" ry="3.5" fill="#e8a0a0" transform="rotate(5 82 62)"/>
            <path d="M54 16 Q58 10 62 16 Q66 8 70 16" stroke="#a06830" stroke-width="3" fill="none" stroke-linecap="round"/>
          </g>
        </g>

        <!-- BEHIND VIEW -->
        <g id="cm-view-behind" style="display:none">
          <g class="cm-tail">
            <path d="M60 125 Q45 110 35 120 Q25 132 30 145 Q35 155 42 148 Q48 140 42 132" stroke="#a06830" stroke-width="5.5" fill="none" stroke-linecap="round"/>
            <path d="M60 125 Q45 110 35 120 Q25 132 30 145 Q35 155 42 148" stroke="#c08040" stroke-width="2.5" fill="none" stroke-linecap="round" opacity="0.3"/>
          </g>
          <ellipse cx="60" cy="128" rx="24" ry="28" fill="#a06830"/>
          <!-- Anthropic logo butthole -->
          <g transform="translate(60, 138)">
            <circle cx="0" cy="0" r="5" fill="#c09060" opacity="0.6"/>
            <line x1="0" y1="-4" x2="0" y2="-1.5" stroke="#8a5e3c" stroke-width="1.2" stroke-linecap="round"/>
            <line x1="3.5" y1="-2" x2="1.3" y2="-0.75" stroke="#8a5e3c" stroke-width="1.2" stroke-linecap="round"/>
            <line x1="3.5" y1="2" x2="1.3" y2="0.75" stroke="#8a5e3c" stroke-width="1.2" stroke-linecap="round"/>
            <line x1="0" y1="4" x2="0" y2="1.5" stroke="#8a5e3c" stroke-width="1.2" stroke-linecap="round"/>
            <line x1="-3.5" y1="2" x2="-1.3" y2="0.75" stroke="#8a5e3c" stroke-width="1.2" stroke-linecap="round"/>
            <line x1="-3.5" y1="-2" x2="-1.3" y2="-0.75" stroke="#8a5e3c" stroke-width="1.2" stroke-linecap="round"/>
            <circle cx="0" cy="0" r="1.2" fill="#8a5e3c"/>
          </g>
          <path d="M36 118 Q26 128 24 140 Q22 148 28 148" stroke="#a06830" stroke-width="8" fill="none" stroke-linecap="round"/><circle cx="28" cy="148" r="5" fill="#d4a574"/>
          <path d="M84 118 Q94 128 96 140 Q98 148 92 148" stroke="#a06830" stroke-width="8" fill="none" stroke-linecap="round"/><circle cx="92" cy="148" r="5" fill="#d4a574"/>
          <path d="M46 152 Q40 164 42 170" stroke="#a06830" stroke-width="7" fill="none" stroke-linecap="round"/><ellipse cx="42" cy="172" rx="6" ry="4" fill="#d4a574"/>
          <path d="M74 152 Q80 164 78 170" stroke="#a06830" stroke-width="7" fill="none" stroke-linecap="round"/><ellipse cx="78" cy="172" rx="6" ry="4" fill="#d4a574"/>
          <g>
            <g class="cm-ear"><circle cx="20" cy="48" r="14" fill="#a06830"/><circle cx="20" cy="48" r="9" fill="#d4a574"/></g>
            <g class="cm-ear"><circle cx="100" cy="48" r="14" fill="#a06830"/><circle cx="100" cy="48" r="9" fill="#d4a574"/></g>
            <ellipse cx="60" cy="52" rx="42" ry="40" fill="#a06830"/>
            <path d="M40 20 Q45 14 50 20 Q55 12 60 18 Q65 12 70 20 Q75 14 80 20" stroke="#8a5828" stroke-width="2.5" fill="none" stroke-linecap="round" opacity="0.5"/>
            <path d="M60 35 Q56 30 60 28 Q64 26 62 32" stroke="#8a5828" stroke-width="1.5" fill="none" stroke-linecap="round" opacity="0.4"/>
          </g>
        </g>
      </svg>
    `;
    container.appendChild(monkey);
  }

  // ===== POSITION =====
  _updatePosition() {
    this.monkeyEl.style.left = (this.x - 60) + 'px';
    this.monkeyEl.style.top = this.y + 'px';
    this.vineEl.style.left = (this.x - 1) + 'px';
    this.vineEl.style.height = (this.y + 15) + 'px';
  }

  // ===== DRAG =====
  _setupDrag() {
    this.monkeyEl.addEventListener('mousedown', (e) => {
      e.preventDefault();
      this.isDragging = true;
      this.dragOffset.x = e.clientX - this.x;
      this.dragOffset.y = e.clientY - this.y;
      this.lastDragX = e.clientX;
      this.dragVelocityX = 0;
      this.monkeyEl.classList.remove('cm-idle', 'cm-hanging', 'cm-swinging', 'cm-climbing');
      this.monkeyEl.style.transition = 'none';
      this.vineEl.style.transition = 'none';
      this.setExpression('surprised');
    });

    document.addEventListener('mousemove', (e) => {
      if (!this.isDragging) return;
      const dx = e.clientX - this.lastDragX;
      const dy = e.clientY - (this.y + this.dragOffset.y);
      this.dragVelocityX = dx;
      this.lastDragX = e.clientX;
      this.x = e.clientX - this.dragOffset.x;
      this.y = Math.max(0, e.clientY - this.dragOffset.y);
      this._updatePosition();

      if (Math.abs(dx) > 3) {
        this.setView('side', dx > 0 ? 'right' : 'left');
      }
      if (dy < -4 && this.y < 100) {
        if (!this.monkeyEl.classList.contains('cm-climbing')) {
          this.monkeyEl.classList.add('cm-climbing');
          this.setView('front');
          this.setExpression('excited');
        }
      } else {
        this.monkeyEl.classList.remove('cm-climbing');
      }
    });

    document.addEventListener('mouseup', () => {
      if (!this.isDragging) return;
      this.isDragging = false;
      this.monkeyEl.style.transition = '';
      this.vineEl.style.transition = '';
      this.vineEl.classList.remove('cm-stretching');
      this.monkeyEl.classList.remove('cm-climbing');

      const wasFast = Math.abs(this.dragVelocityX) > 8;
      const wasHigh = this.y < 120;

      if (wasFast) {
        this.monkeyEl.classList.add('cm-swinging');
        this.vineEl.classList.add('cm-stretching');
        this.setView('side', this.dragVelocityX > 0 ? 'right' : 'left');
        this.setExpression('excited');
        this.spawnParticles(this.x, this.y + 60, ['💨', '🌟']);
        setTimeout(() => {
          this.monkeyEl.classList.remove('cm-swinging');
          this.vineEl.classList.remove('cm-stretching');
          this.setView('behind');
          this.spawnParticles(this.x, this.y + 130, ['🍑', '✨']);
          setTimeout(() => {
            this.setView('front');
            this.setExpression('mischief', 1500);
            this.monkeyEl.classList.add('cm-idle');
          }, 1500);
        }, 3000);
      } else if (wasHigh) {
        this.monkeyEl.classList.add('cm-hanging');
        this.setExpression('happy', 2000);
        this.spawnParticles(this.x, this.y + 60, ['✨', '⭐']);
        setTimeout(() => {
          this.monkeyEl.classList.remove('cm-hanging');
          this.monkeyEl.classList.add('cm-idle');
        }, 4000);
      } else {
        this.setView('front');
        this.setExpression('happy', 1500);
        this.spawnParticles(this.x, this.y + 60, ['✨', '⭐']);
        setTimeout(() => this.monkeyEl.classList.add('cm-idle'), 200);
      }
    });
  }

  // ===== CLICK =====
  _setupClick() {
    let lastClick = 0;
    this.monkeyEl.addEventListener('click', (e) => {
      if (this.isDragging) return;
      const now = Date.now();
      if (now - lastClick < 400) {
        if (this.currentObservation && window.InlineChat) {
          this.removeBubble();
          window.InlineChat.openDeep(this.currentObservation);
        }
        lastClick = 0;
        return;
      }
      lastClick = now;

      this.monkeyEl.classList.remove('cm-idle', 'cm-squish');
      void this.monkeyEl.offsetWidth;
      this.monkeyEl.classList.add('cm-squish');
      setTimeout(() => {
        this.monkeyEl.classList.remove('cm-squish');
        this.monkeyEl.classList.add('cm-idle');
      }, 450);

      setTimeout(() => {
        if (Date.now() - lastClick > 350 && !this.isSpeaking) {
          this.look();
        }
      }, 420);
    });
  }

  // ===== EYE TRACKING =====
  _setupEyeTracking() {
    const pupilL = document.getElementById('cm-pupil-left');
    const pupilR = document.getElementById('cm-pupil-right');

    document.addEventListener('mousemove', (e) => {
      if (this.facing !== 'front') return;
      const dx = e.clientX - this.x;
      const dy = e.clientY - (this.y + 50);
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist > 30 && dist < 500 && pupilL && pupilR) {
        const maxMove = 3;
        const px = Math.max(-maxMove, Math.min(maxMove, (dx / 200) * maxMove));
        const py = Math.max(-maxMove, Math.min(maxMove, (dy / 200) * maxMove));
        pupilL.style.transform = `translate(${px}px, ${py}px)`;
        pupilR.style.transform = `translate(${px}px, ${py}px)`;
      }
    });
  }

  // ===== IDLE VIEW SWITCHING =====
  _setupIdleViews() {
    this.viewTimer = setInterval(() => {
      if (this.isDragging || this.isSpeaking || this.isHidden) return;
      const r = Math.random();
      if (r < 0.08) {
        this.setView('behind');
        this.spawnParticles(this.x, this.y + 130, ['🍑', '✨']);
        setTimeout(() => { if (!this.isDragging) this.setView('front'); }, 2500 + Math.random() * 2000);
      } else if (r < 0.2) {
        const dir = Math.random() > 0.5 ? 'right' : 'left';
        this.setView('side', dir);
        setTimeout(() => { if (!this.isDragging) this.setView('front'); }, 2000 + Math.random() * 2000);
      }
    }, 8000);
  }

  // ===== VIEW SWITCHING =====
  setView(view, dir) {
    if (view === this.facing && (!dir || dir === this.facingDir)) return;
    this.facing = view;
    if (dir) this.facingDir = dir;

    const front = document.getElementById('cm-view-front');
    const side = document.getElementById('cm-view-side');
    const behind = document.getElementById('cm-view-behind');

    if (front) front.style.display = view === 'front' ? '' : 'none';
    if (side) side.style.display = view === 'side' ? '' : 'none';
    if (behind) behind.style.display = view === 'behind' ? '' : 'none';

    if (view === 'side' && this.facingDir === 'left') {
      this.monkeyEl.classList.add('cm-facing-left');
    } else {
      this.monkeyEl.classList.remove('cm-facing-left');
    }
  }

  // ===== EXPRESSIONS =====
  setExpression(name, durationMs = 0) {
    this.currentExpression = name;
    const mouth = document.getElementById('cm-mouth');
    const browL = document.getElementById('cm-brow-left');
    const browR = document.getElementById('cm-brow-right');
    if (!mouth || !browL || !browR) return;

    const expressions = {
      normal:   { mouth: 'M50 72 Q60 80 70 72', browL: [34,36,50,37], browR: [70,37,86,36], blush: false },
      happy:    { mouth: 'M46 70 Q60 84 74 70', browL: [34,34,50,35], browR: [70,35,86,34], blush: true },
      excited:  { mouth: 'M48 68 Q60 86 72 68', browL: [34,32,50,33], browR: [70,33,86,32], blush: true },
      thinking: { mouth: 'M50 74 Q60 76 70 74', browL: [34,34,50,38], browR: [70,36,86,34], blush: false, headTilt: true },
      surprised:{ mouth: 'M54 70 Q60 80 66 70 Q60 82 54 70', browL: [34,32,50,32], browR: [70,32,86,32], blush: false },
      mischief: { mouth: 'M48 74 Q58 78 70 70', browL: [34,37,50,37], browR: [70,37,86,33], blush: false },
      sleepy:   { mouth: 'M50 74 Q60 78 70 74', browL: [34,38,50,38], browR: [70,38,86,38], blush: false },
      love:     { mouth: 'M46 70 Q60 84 74 70', browL: [34,34,50,35], browR: [70,35,86,34], blush: true },
    };

    const expr = expressions[name] || expressions.normal;
    mouth.setAttribute('d', expr.mouth);
    browL.setAttribute('x1', expr.browL[0]); browL.setAttribute('y1', expr.browL[1]);
    browL.setAttribute('x2', expr.browL[2]); browL.setAttribute('y2', expr.browL[3]);
    browR.setAttribute('x1', expr.browR[0]); browR.setAttribute('y1', expr.browR[1]);
    browR.setAttribute('x2', expr.browR[2]); browR.setAttribute('y2', expr.browR[3]);

    if (expr.blush) this.monkeyEl.classList.add('cm-blushing');
    else this.monkeyEl.classList.remove('cm-blushing');

    const head = document.getElementById('cm-head-front');
    if (head) {
      head.style.animation = expr.headTilt ? 'cmHeadTilt 2s ease-in-out infinite' : '';
    }

    if (durationMs > 0) {
      setTimeout(() => this.setExpression('normal'), durationMs);
    }
  }

  // ===== PARTICLES =====
  spawnParticles(x, y, emojis) {
    const container = document.getElementById('glass-surface');
    for (let i = 0; i < 3; i++) {
      const p = document.createElement('div');
      p.className = 'cm-particle';
      p.textContent = emojis[Math.floor(Math.random() * emojis.length)];
      p.style.left = (x - 10 + Math.random() * 30) + 'px';
      p.style.top = (y - 10 + Math.random() * 20) + 'px';
      p.style.animationDelay = (i * 0.15) + 's';
      container.appendChild(p);
      setTimeout(() => p.remove(), 2000);
    }
  }

  // ===== PUBLIC API (matches MonkeyController interface) =====

  getScreenPosition() { return { x: this.x, y: this.y + 60 }; }

  isOverMonkey(x, y) {
    const dx = x - this.x;
    const dy = y - (this.y + 60);
    return Math.sqrt(dx * dx + dy * dy) < 70;
  }

  setPositionHint(hint) {
    if (!hint || hint === 'normal') return;
    const sw = window.innerWidth;
    if (hint === 'corner') { this.x = sw - 80; this.y = 30; }
    else if (hint === 'side') { this.x = sw - 80; this.y = 50; }
    this._updatePosition();
  }

  dismiss() {
    this.isHidden = true;
    this.monkeyEl.classList.add('cm-hidden');
    this.vineEl.style.opacity = '0';
    this.removeBubble();
    this.stopAutoTalk();
    const tail = document.getElementById('monkey-tail');
    if (tail) {
      tail.classList.add('visible');
      tail.style.left = Math.min(this.x, window.innerWidth - 50) + 'px';
    }
  }

  summon() {
    this.isHidden = false;
    const tail = document.getElementById('monkey-tail');
    if (tail) tail.classList.remove('visible');
    const sw = window.innerWidth;
    this.x = sw * (0.3 + Math.random() * 0.4);
    this.y = 50;
    this.vineEl.style.opacity = '1';
    this.monkeyEl.classList.remove('cm-hidden');
    this.monkeyEl.classList.add('cm-bounce');
    this._updatePosition();
    setTimeout(() => {
      this.monkeyEl.classList.remove('cm-bounce');
      this.monkeyEl.classList.add('cm-idle');
    }, 700);
    this.setExpression('excited', 1500);
    this.spawnParticles(this.x, this.y + 50, ['🌟', '✨', '💛']);
    this.startAutoTalk();
  }

  onGlassToggle(active) {
    if (active) {
      if (!this.isHidden) {
        this.startAutoTalk();
        this.setExpression('happy', 1500);
        this.spawnParticles(this.x, this.y + 50, ['🌟', '✨']);
      }
    } else {
      this.removeBubble();
      this.stopAutoTalk();
    }
  }

  // ===== AI OBSERVATION =====
  async look() {
    if (this.isSpeaking || this.isHidden) return;
    this.isSpeaking = true;
    this.setExpression('thinking');

    const statusEl = document.getElementById('status-activity');
    if (statusEl) statusEl.textContent = 'thinking...';

    try {
      const prompts = [
        `What is the user trying to figure out or work on right now? Make a helpful, specific observation about the CONTENT you see.`,
        `Find something genuinely interesting in the content visible — a pattern, an idea worth pulling on, a detail most people would miss.`,
        `What question should the user be asking right now that they probably aren't?`,
        `Connect two specific ideas or pieces of content visible on screen in a surprising way.`,
        `What's the most useful thing you could point out right now?`,
        `How is the user spending their time right now? If entertainment, gently nudge. If working hard, suggest a break.`,
        `Share a surprising fun fact or trivia related to the specific topic you see on screen.`,
      ];
      const idx = this.lookCount % prompts.length;
      this.lookCount++;

      const result = await window.callClaude(
        `You are an adorable monkey on a transparent glass overlay. Short, warm, playful. 1-2 sentences. Focus on content, not apps. Return JSON: { "says": "observation", "context": "browsing", "position": "normal", "widget": null }`,
        prompts[idx]
      );

      if (result && result.says) {
        this.currentObservation = result.says;
        this.setExpression('happy', 3000);
        this.showBubble(result.says);
        this.spawnParticles(this.x, this.y + 40, ['💭', '✨']);
      }
    } catch (err) {
      console.error('look() error:', err);
    } finally {
      this.isSpeaking = false;
      if (statusEl) statusEl.textContent = 'watching...';
    }
  }

  startAutoTalk() {
    this.stopAutoTalk();
    this.autoTimer = setInterval(() => this.look(), 18000);
    setTimeout(() => this.look(), 2000);
  }

  stopAutoTalk() {
    if (this.autoTimer) { clearInterval(this.autoTimer); this.autoTimer = null; }
  }

  // ===== BUBBLES =====
  showBubble(text) {
    this.removeBubble();
    const glassSurface = document.getElementById('glass-surface');
    const screenMid = window.innerWidth / 2;

    const bubble = document.createElement('div');
    bubble.className = 'thought-bubble';

    const trail = document.createElement('div');
    trail.className = 'thought-trail';
    for (let i = 0; i < 3; i++) trail.appendChild(Object.assign(document.createElement('div'), { className: 'thought-dot' }));
    bubble.appendChild(trail);

    const cloud = document.createElement('div');
    cloud.className = 'thought-cloud';
    const textDiv = document.createElement('div');
    textDiv.className = 'bubble-text';
    textDiv.textContent = text;
    textDiv.style.userSelect = 'text';
    textDiv.style.cursor = 'text';
    cloud.appendChild(textDiv);

    const hint = document.createElement('div');
    hint.className = 'expand-hint';
    hint.innerHTML = `<span class="chat-hint" style="cursor:pointer">chat</span>
      <button class="go-deeper-btn">go deeper 🍌</button>`;
    cloud.appendChild(hint);
    bubble.appendChild(cloud);

    let bLeft = this.x < screenMid ? this.x + 70 : this.x - 350;
    bLeft = Math.max(10, Math.min(bLeft, window.innerWidth - 350));
    bubble.style.left = bLeft + 'px';
    bubble.style.top = Math.max(30, this.y - 10) + 'px';

    glassSurface.appendChild(bubble);
    requestAnimationFrame(() => bubble.classList.add('visible'));

    cloud.querySelector('.chat-hint')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.removeBubble();
      if (window.InlineChat) window.InlineChat.open(this.currentObservation);
    });

    cloud.querySelector('.go-deeper-btn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      const obs = this.currentObservation;
      this.removeBubble();
      if (window.InlineChat) window.InlineChat.openDeep(obs);
    });

    bubble.addEventListener('click', (e) => {
      if (e.target.closest('.go-deeper-btn') || e.target.closest('.chat-hint')) return;
      e.stopPropagation();
      this.removeBubble();
      if (window.InlineChat) window.InlineChat.open(this.currentObservation);
    });

    this.currentBubble = bubble;
    this.bubbleFadeTimer = setTimeout(() => { if (this.currentBubble) this.currentBubble.classList.add('fading'); }, 15000);
    this.bubbleTimer = setTimeout(() => this.removeBubble(), 20000);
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
}

// ===== AUTO-BOOTSTRAP =====
(async () => {
  const controller = new CuteMonkeyController();
  await controller.init();
  window.monkeyController = controller;
  console.log('Cute monkey controller ready');
})();

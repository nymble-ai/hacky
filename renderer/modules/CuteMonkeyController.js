// CuteMonkeyController.js — SVG-based cute monkey hanging from vine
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
    this.wasDragged = false; // track if an actual drag happened
    this.dragOffset = { x: 0, y: 0 };
    this.lastDragX = 0;
    this.dragVelocityX = 0;
    this.facing = 'front';
    this.facingDir = 'right';
    this.currentExpression = 'normal';
    this.viewTimer = null;

    this.monkeyEl = null;
    this.vineEl = null;
    this.fartTimer = null;

    // Compatibility shim: index.html calls mc.expressions.set('thinking')
    this.expressions = {
      set: (name, duration) => this.setExpression(name, duration)
    };
  }

  async init() {
    const screenSize = await window.glass.getScreenSize();
    const sw = screenSize.width;

    this._injectStyles();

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
        width: 140px; height: 210px;
        z-index: 998;
        cursor: grab;
        pointer-events: auto;
        transition: left 0.6s cubic-bezier(0.34, 1.56, 0.64, 1),
                    top 0.6s cubic-bezier(0.34, 1.56, 0.64, 1);
        filter: drop-shadow(0 4px 12px rgba(0,0,0,0.2));
      }
      #cute-monkey:active { cursor: grabbing; }
      #cute-monkey.cm-hidden {
        opacity: 0; pointer-events: none;
        transform: translateY(-60px) scale(0.3);
        transition: all 0.5s cubic-bezier(0.6, -0.28, 0.74, 0.05);
      }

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
        content: ''; position: absolute; top: 60%; right: -6px;
        width: 12px; height: 7px; background: #4a9030;
        border-radius: 50% 50% 0 50%; transform: rotate(15deg);
      }

      /* Idle sway */
      @keyframes cmSway { 0%, 100% { transform: rotate(-2deg); } 50% { transform: rotate(2deg); } }
      #cute-monkey.cm-idle { animation: cmSway 3s ease-in-out infinite; transform-origin: top center; }

      /* Bounce in */
      @keyframes cmBounce {
        0% { transform: scale(0) translateY(-40px); opacity: 0; }
        50% { transform: scale(1.1) translateY(5px); opacity: 1; }
        70% { transform: scale(0.95) translateY(-2px); }
        100% { transform: scale(1) translateY(0); opacity: 1; }
      }
      #cute-monkey.cm-bounce { animation: cmBounce 0.6s cubic-bezier(0.34, 1.56, 0.64, 1) forwards; }

      /* Squish */
      @keyframes cmSquish {
        0% { transform: scale(1, 1); } 30% { transform: scale(1.12, 0.88); }
        60% { transform: scale(0.96, 1.04); } 100% { transform: scale(1, 1); }
      }
      #cute-monkey.cm-squish { animation: cmSquish 0.35s ease forwards; }

      /* Vine swing */
      @keyframes cmSwing {
        0% { transform: rotate(-22deg); } 25% { transform: rotate(18deg); }
        50% { transform: rotate(-12deg); } 75% { transform: rotate(8deg); }
        100% { transform: rotate(-22deg); }
      }
      #cute-monkey.cm-swinging { animation: cmSwing 2s cubic-bezier(0.37, 0, 0.63, 1) infinite; transform-origin: top center; }

      /* Hanging */
      @keyframes cmHang { 0%, 100% { transform: rotate(-1deg) translateY(0); } 50% { transform: rotate(1deg) translateY(2px); } }
      #cute-monkey.cm-hanging { animation: cmHang 4s ease-in-out infinite; transform-origin: top center; }

      /* Head tilt */
      @keyframes cmHeadTilt { 0%, 100% { transform: rotate(0deg); } 50% { transform: rotate(10deg); } }

      /* Ears */
      .cm-ear { transition: transform 0.3s ease; transform-origin: center; }
      #cute-monkey:hover .cm-ear-left { transform: rotate(-6deg) scale(1.04); }
      #cute-monkey:hover .cm-ear-right { transform: rotate(6deg) scale(1.04); }

      /* Blink */
      @keyframes cmBlink { 0%, 90%, 100% { transform: scaleY(1); } 95% { transform: scaleY(0.1); } }
      .cm-eye { animation: cmBlink 4s ease-in-out infinite; }

      /* Blush */
      .cm-blush { opacity: 0; transition: opacity 0.5s ease; }
      #cute-monkey.cm-blushing .cm-blush { opacity: 0.5; }
      #cute-monkey:hover .cm-blush { opacity: 0.35; }

      /* Tail wag */
      @keyframes cmTailWag { 0%, 100% { transform: rotate(0deg); } 25% { transform: rotate(12deg); } 75% { transform: rotate(-8deg); } }
      .cm-tail { animation: cmTailWag 2s ease-in-out infinite; transform-origin: 15% 10%; }

      /* Pupil tracking */
      .cm-pupil { transition: transform 0.15s ease-out; }

      /* Side view mirror */
      #cute-monkey.cm-facing-left svg { transform: scaleX(-1); }

      /* Vine stretch */
      @keyframes cmVineStretch { 0%, 100% { transform: scaleY(1) rotate(-1deg); } 50% { transform: scaleY(1.02) rotate(1deg); } }
      #cute-vine.cm-stretching { animation: cmVineStretch 2s ease-in-out infinite; transform-origin: top center; }

      /* Particles */
      .cm-particle {
        position: fixed; pointer-events: none; z-index: 999; font-size: 14px; opacity: 0;
        animation: cmFloatUp 1.2s ease-out forwards;
      }
      @keyframes cmFloatUp {
        0% { opacity: 0.8; transform: translateY(0) scale(0.5); }
        50% { opacity: 0.6; transform: translateY(-20px) scale(1); }
        100% { opacity: 0; transform: translateY(-40px) scale(0.7); }
      }

      /* Fart particles */
      .cm-fart-particle {
        position: fixed; pointer-events: none; z-index: 999; opacity: 0;
        animation: cmFartFloat 1.5s ease-out forwards;
      }
      @keyframes cmFartFloat {
        0% { opacity: 0.9; transform: translate(0, 0) scale(0.4) rotate(0deg); }
        30% { opacity: 0.8; transform: translate(calc(var(--tx) * 0.5), calc(var(--ty) * 0.3)) scale(1) rotate(15deg); }
        100% { opacity: 0; transform: translate(var(--tx), var(--ty)) scale(0.6) rotate(30deg); }
      }
      .cm-fart-puff {
        position: fixed; pointer-events: none; z-index: 998;
        width: 40px; height: 30px;
        background: radial-gradient(ellipse, rgba(120, 180, 80, 0.25), rgba(120, 180, 80, 0) 70%);
        border-radius: 50%;
        animation: cmPuffFade 1s ease-out forwards;
      }
      @keyframes cmPuffFade {
        0% { opacity: 0.6; transform: scale(0.5); }
        50% { opacity: 0.4; transform: scale(1.5); }
        100% { opacity: 0; transform: scale(2.5); }
      }

      /* Go-deeper button override */
      .go-deeper-btn {
        color: rgba(100, 160, 220, 0.9) !important;
        cursor: pointer;
        padding: 4px 12px !important;
        border: 1.5px solid rgba(100, 160, 220, 0.3) !important;
        border-radius: 12px !important;
        transition: all 0.2s ease;
        font-size: 11px !important;
        font-family: 'IBM Plex Mono', monospace;
        background: rgba(100, 160, 220, 0.08) !important;
        letter-spacing: 0.02em;
      }
      .go-deeper-btn:hover {
        background: rgba(100, 160, 220, 0.18) !important;
        color: rgba(80, 140, 200, 1) !important;
        border-color: rgba(100, 160, 220, 0.5) !important;
        transform: translateY(-1px);
        box-shadow: 0 2px 8px rgba(100, 160, 220, 0.15);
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
      <svg viewBox="0 0 140 210" fill="none" xmlns="http://www.w3.org/2000/svg">

        <!-- ====== FRONT VIEW ====== -->
        <g id="cm-view-front">
          <!-- Tail -->
          <g class="cm-tail">
            <path d="M45 155 Q30 165 25 175 Q20 188 30 192 Q40 195 42 184 Q44 176 38 168"
                  stroke="#a06830" stroke-width="5" fill="none" stroke-linecap="round"/>
            <path d="M45 155 Q30 165 25 175 Q20 188 30 192 Q40 195 42 184"
                  stroke="#c08040" stroke-width="2.5" fill="none" stroke-linecap="round" opacity="0.3"/>
          </g>

          <!-- Body -->
          <ellipse cx="70" cy="148" rx="22" ry="26" fill="#a06830"/>
          <!-- Belly -->
          <ellipse cx="70" cy="152" rx="16" ry="18" fill="#d4a574"/>
          <!-- Belly button -->
          <circle cx="70" cy="156" r="2" fill="#8a5e3c" opacity="0.35"/>
          <path d="M69 155 Q70 158 71 155" stroke="#8a5e3c" stroke-width="0.8" fill="none" opacity="0.4"/>

          <!-- LEFT ARM with elbow joint -->
          <path d="M50 130 Q44 108 42 82" stroke="#a06830" stroke-width="8" fill="none" stroke-linecap="round"/>
          <circle cx="42" cy="82" r="5" fill="#a06830"/>
          <path d="M42 82 Q46 48 60 12" stroke="#a06830" stroke-width="7" fill="none" stroke-linecap="round"/>
          <circle cx="60" cy="12" r="5" fill="#d4a574"/>

          <!-- RIGHT ARM with elbow joint -->
          <path d="M90 130 Q96 108 98 82" stroke="#a06830" stroke-width="8" fill="none" stroke-linecap="round"/>
          <circle cx="98" cy="82" r="5" fill="#a06830"/>
          <path d="M98 82 Q94 48 80 12" stroke="#a06830" stroke-width="7" fill="none" stroke-linecap="round"/>
          <circle cx="80" cy="12" r="5" fill="#d4a574"/>

          <!-- Left Leg -->
          <path d="M56 170 Q50 184 52 192" stroke="#a06830" stroke-width="7" fill="none" stroke-linecap="round"/>
          <ellipse cx="52" cy="194" rx="6" ry="4" fill="#d4a574"/>
          <!-- Right Leg -->
          <path d="M84 170 Q90 184 88 192" stroke="#a06830" stroke-width="7" fill="none" stroke-linecap="round"/>
          <ellipse cx="88" cy="194" rx="6" ry="4" fill="#d4a574"/>

          <!-- NECK (short, simple line — head sits close to body) -->
          <line x1="70" y1="117" x2="70" y2="123" stroke="#a06830" stroke-width="9" stroke-linecap="round"/>

          <!-- HEAD -->
          <g id="cm-head-front">
            <!-- Left Ear -->
            <g class="cm-ear cm-ear-left">
              <circle cx="40" cy="82" r="11" fill="#a06830"/>
              <circle cx="40" cy="82" r="7" fill="#d4a574"/>
            </g>
            <!-- Right Ear -->
            <g class="cm-ear cm-ear-right">
              <circle cx="100" cy="82" r="11" fill="#a06830"/>
              <circle cx="100" cy="82" r="7" fill="#d4a574"/>
            </g>

            <!-- Skull -->
            <ellipse cx="70" cy="86" rx="32" ry="29" fill="#a06830"/>
            <!-- Face -->
            <ellipse cx="70" cy="91" rx="24" ry="20" fill="#d4a574"/>

            <!-- Eyes — cute but not oversized -->
            <g class="cm-eye" id="cm-eye-left">
              <ellipse cx="57" cy="86" rx="9" ry="10.5" fill="white" stroke="#b0c4de" stroke-width="0.5"/>
              <g class="cm-pupil" id="cm-pupil-left">
                <circle cx="57" cy="88" r="6" fill="#4a90d9"/>
                <circle cx="57" cy="88" r="4" fill="#2a5fa0"/>
                <circle cx="54.5" cy="84.5" r="2.8" fill="white" opacity="0.95"/>
                <circle cx="59" cy="90" r="1.3" fill="white" opacity="0.55"/>
                <circle cx="55.5" cy="87" r="0.8" fill="white" opacity="0.35"/>
              </g>
            </g>
            <g class="cm-eye" id="cm-eye-right">
              <ellipse cx="83" cy="86" rx="9" ry="10.5" fill="white" stroke="#b0c4de" stroke-width="0.5"/>
              <g class="cm-pupil" id="cm-pupil-right">
                <circle cx="83" cy="88" r="6" fill="#4a90d9"/>
                <circle cx="83" cy="88" r="4" fill="#2a5fa0"/>
                <circle cx="80.5" cy="84.5" r="2.8" fill="white" opacity="0.95"/>
                <circle cx="85" cy="90" r="1.3" fill="white" opacity="0.55"/>
                <circle cx="81.5" cy="87" r="0.8" fill="white" opacity="0.35"/>
              </g>
            </g>

            <!-- Eyebrows — visible arcs -->
            <path id="cm-brow-left" d="M49 74 Q55 71 63 74" stroke="#8a6a4a" stroke-width="2.2" fill="none" stroke-linecap="round"/>
            <path id="cm-brow-right" d="M77 74 Q85 71 91 74" stroke="#8a6a4a" stroke-width="2.2" fill="none" stroke-linecap="round"/>

            <!-- Nose -->
            <ellipse cx="70" cy="97" rx="3.5" ry="2.5" fill="#8a5e3c"/>
            <circle cx="68" cy="97" r="1.1" fill="#6a4020"/>
            <circle cx="72" cy="97" r="1.1" fill="#6a4020"/>

            <!-- Mouth -->
            <g id="cm-mouth-group">
              <path id="cm-mouth" d="M62 103 Q70 111 78 103" stroke="#7a5020" stroke-width="2" fill="none" stroke-linecap="round"/>
            </g>

            <!-- Blush -->
            <ellipse class="cm-blush" cx="44" cy="98" rx="6" ry="3.5" fill="#e8a0a0" transform="rotate(-5 44 98)"/>
            <ellipse class="cm-blush" cx="96" cy="98" rx="6" ry="3.5" fill="#e8a0a0" transform="rotate(5 96 98)"/>
          </g>
        </g>

        <!-- ====== SIDE VIEW (3/4 angle — improved) ====== -->
        <g id="cm-view-side" style="display:none">
          <!-- Tail -->
          <g class="cm-tail">
            <path d="M40 155 Q20 150 12 162 Q6 178 16 186 Q26 192 30 182 Q34 174 26 166"
                  stroke="#a06830" stroke-width="5" fill="none" stroke-linecap="round"/>
            <path d="M40 155 Q20 150 12 162 Q6 178 16 186 Q26 192 30 182"
                  stroke="#c08040" stroke-width="2.5" fill="none" stroke-linecap="round" opacity="0.3"/>
          </g>

          <!-- Body -->
          <ellipse cx="72" cy="148" rx="20" ry="26" fill="#a06830"/>
          <ellipse cx="76" cy="152" rx="14" ry="18" fill="#d4a574"/>
          <!-- Belly button (side) -->
          <circle cx="78" cy="156" r="1.8" fill="#8a5e3c" opacity="0.3"/>

          <!-- Back arm with elbow -->
          <path d="M55 130 Q50 108 48 82" stroke="#8a5828" stroke-width="7" fill="none" stroke-linecap="round"/>
          <circle cx="48" cy="82" r="4" fill="#8a5828"/>
          <path d="M48 82 Q50 48 60 10" stroke="#8a5828" stroke-width="6" fill="none" stroke-linecap="round"/>
          <circle cx="60" cy="10" r="4.5" fill="#c09060"/>

          <!-- Back leg -->
          <path d="M58 170 Q52 184 54 192" stroke="#8a5828" stroke-width="6" fill="none" stroke-linecap="round"/>
          <ellipse cx="54" cy="194" rx="5" ry="3.5" fill="#c09060"/>

          <!-- Front leg -->
          <path d="M86 170 Q92 184 90 192" stroke="#a06830" stroke-width="7" fill="none" stroke-linecap="round"/>
          <ellipse cx="90" cy="194" rx="6" ry="4" fill="#d4a574"/>

          <!-- Front arm with elbow -->
          <path d="M88 130 Q94 108 96 82" stroke="#a06830" stroke-width="8" fill="none" stroke-linecap="round"/>
          <circle cx="96" cy="82" r="5" fill="#a06830"/>
          <path d="M96 82 Q92 48 80 10" stroke="#a06830" stroke-width="7" fill="none" stroke-linecap="round"/>
          <circle cx="80" cy="10" r="5" fill="#d4a574"/>

          <!-- NECK (short line — head close to body) -->
          <line x1="74" y1="117" x2="74" y2="123" stroke="#a06830" stroke-width="8" stroke-linecap="round"/>

          <!-- HEAD (3/4 view — improved proportions) -->
          <g>
            <!-- Back ear (partially hidden) -->
            <g class="cm-ear">
              <circle cx="48" cy="78" r="10" fill="#a06830"/>
              <circle cx="48" cy="78" r="6.5" fill="#d4a574"/>
            </g>

            <!-- Skull — shifted right for 3/4 perspective -->
            <ellipse cx="74" cy="84" rx="30" ry="28" fill="#a06830"/>
            <!-- Face — muzzle extends toward viewer -->
            <ellipse cx="80" cy="90" rx="22" ry="19" fill="#d4a574"/>

            <!-- Front ear (prominent, closer to viewer) -->
            <g class="cm-ear">
              <circle cx="102" cy="76" r="11" fill="#a06830"/>
              <circle cx="102" cy="76" r="7" fill="#d4a574"/>
            </g>

            <!-- Far eye (smaller, perspective) -->
            <g class="cm-eye">
              <ellipse cx="68" cy="84" rx="7" ry="8.5" fill="white" stroke="#b0c4de" stroke-width="0.5"/>
              <g class="cm-pupil">
                <circle cx="69" cy="86" r="4.5" fill="#4a90d9"/>
                <circle cx="69" cy="86" r="3" fill="#2a5fa0"/>
                <circle cx="67" cy="83" r="2" fill="white" opacity="0.9"/>
                <circle cx="71" cy="88" r="0.8" fill="white" opacity="0.4"/>
              </g>
            </g>

            <!-- Near eye (full size, toward viewer) -->
            <g class="cm-eye">
              <ellipse cx="92" cy="84" rx="9" ry="10.5" fill="white" stroke="#b0c4de" stroke-width="0.5"/>
              <g class="cm-pupil" id="cm-pupil-side">
                <circle cx="93" cy="86" r="6" fill="#4a90d9"/>
                <circle cx="93" cy="86" r="4" fill="#2a5fa0"/>
                <circle cx="90.5" cy="82.5" r="2.8" fill="white" opacity="0.95"/>
                <circle cx="95" cy="88" r="1.2" fill="white" opacity="0.5"/>
                <circle cx="91" cy="85" r="0.7" fill="white" opacity="0.35"/>
              </g>
            </g>

            <!-- Brows (angled for 3/4 perspective) -->
            <path d="M60 73 Q66 70 74 73" stroke="#8a6a4a" stroke-width="2" fill="none" stroke-linecap="round"/>
            <path d="M84 72 Q92 69 100 73" stroke="#8a6a4a" stroke-width="2.2" fill="none" stroke-linecap="round"/>

            <!-- Nose (pushed to the side, 3/4) -->
            <ellipse cx="98" cy="93" rx="3.5" ry="2.5" fill="#8a5e3c"/>
            <circle cx="97" cy="93" r="1" fill="#6a4020"/>

            <!-- Mouth (3/4) -->
            <path d="M84 100 Q94 107 102 101" stroke="#7a5020" stroke-width="2" fill="none" stroke-linecap="round"/>

            <!-- Blush (one visible, near side) -->
            <ellipse class="cm-blush" cx="100" cy="96" rx="5" ry="3" fill="#e8a0a0"/>

            <!-- Hair tuft -->
            <path d="M62 56 Q68 50 74 56 Q80 48 86 56" stroke="#a06830" stroke-width="2.5" fill="none" stroke-linecap="round"/>
          </g>
        </g>

        <!-- ====== BEHIND VIEW ====== -->
        <g id="cm-view-behind" style="display:none">
          <!-- Tail -->
          <g class="cm-tail">
            <path d="M70 148 Q55 132 42 142 Q30 155 36 168 Q42 178 50 170 Q56 162 48 152"
                  stroke="#a06830" stroke-width="5.5" fill="none" stroke-linecap="round"/>
            <path d="M70 148 Q55 132 42 142 Q30 155 36 168 Q42 178 50 170"
                  stroke="#c08040" stroke-width="2.5" fill="none" stroke-linecap="round" opacity="0.3"/>
          </g>

          <!-- Body -->
          <ellipse cx="70" cy="148" rx="24" ry="26" fill="#a06830"/>

          <!-- Anthropic logo butthole (orange & white) -->
          <g transform="translate(70, 158)">
            <circle cx="0" cy="0" r="5.5" fill="#d97706" opacity="0.45"/>
            <line x1="0" y1="-4.5" x2="0" y2="-1.5" stroke="#f97316" stroke-width="1.4" stroke-linecap="round"/>
            <line x1="3.9" y1="-2.25" x2="1.3" y2="-0.75" stroke="#f97316" stroke-width="1.4" stroke-linecap="round"/>
            <line x1="3.9" y1="2.25" x2="1.3" y2="0.75" stroke="#f97316" stroke-width="1.4" stroke-linecap="round"/>
            <line x1="0" y1="4.5" x2="0" y2="1.5" stroke="#f97316" stroke-width="1.4" stroke-linecap="round"/>
            <line x1="-3.9" y1="2.25" x2="-1.3" y2="0.75" stroke="#f97316" stroke-width="1.4" stroke-linecap="round"/>
            <line x1="-3.9" y1="-2.25" x2="-1.3" y2="-0.75" stroke="#f97316" stroke-width="1.4" stroke-linecap="round"/>
            <circle cx="0" cy="0" r="1.5" fill="white" opacity="0.9"/>
          </g>

          <!-- Arms with elbows (from behind) -->
          <path d="M48 130 Q42 108 40 82" stroke="#a06830" stroke-width="8" fill="none" stroke-linecap="round"/>
          <circle cx="40" cy="82" r="5" fill="#a06830"/>
          <path d="M40 82 Q44 48 58 10" stroke="#a06830" stroke-width="7" fill="none" stroke-linecap="round"/>
          <circle cx="58" cy="10" r="5" fill="#d4a574"/>

          <path d="M92 130 Q98 108 100 82" stroke="#a06830" stroke-width="8" fill="none" stroke-linecap="round"/>
          <circle cx="100" cy="82" r="5" fill="#a06830"/>
          <path d="M100 82 Q96 48 82 10" stroke="#a06830" stroke-width="7" fill="none" stroke-linecap="round"/>
          <circle cx="82" cy="10" r="5" fill="#d4a574"/>

          <!-- Legs -->
          <path d="M56 170 Q50 184 52 192" stroke="#a06830" stroke-width="7" fill="none" stroke-linecap="round"/>
          <ellipse cx="52" cy="194" rx="6" ry="4" fill="#d4a574"/>
          <path d="M84 170 Q90 184 88 192" stroke="#a06830" stroke-width="7" fill="none" stroke-linecap="round"/>
          <ellipse cx="88" cy="194" rx="6" ry="4" fill="#d4a574"/>

          <!-- NECK (short) -->
          <line x1="70" y1="117" x2="70" y2="123" stroke="#a06830" stroke-width="9" stroke-linecap="round"/>

          <!-- Head from behind -->
          <g>
            <g class="cm-ear"><circle cx="38" cy="82" r="11" fill="#a06830"/><circle cx="38" cy="82" r="7" fill="#d4a574"/></g>
            <g class="cm-ear"><circle cx="102" cy="82" r="11" fill="#a06830"/><circle cx="102" cy="82" r="7" fill="#d4a574"/></g>
            <ellipse cx="70" cy="86" rx="32" ry="29" fill="#a06830"/>
            <!-- Hair/fur -->
            <path d="M50 60 Q56 54 62 60 Q68 52 74 58 Q80 52 86 60 Q92 54 98 60"
                  stroke="#8a5828" stroke-width="2.5" fill="none" stroke-linecap="round" opacity="0.45"/>
            <path d="M70 66 Q66 60 70 58 Q74 56 72 62" stroke="#8a5828" stroke-width="1.5" fill="none" stroke-linecap="round" opacity="0.35"/>
          </g>
        </g>

      </svg>
    `;
    container.appendChild(monkey);
  }

  // ===== POSITION =====
  _updatePosition() {
    this.monkeyEl.style.left = (this.x - 70) + 'px';
    this.monkeyEl.style.top = this.y + 'px';
    this.vineEl.style.left = (this.x - 1) + 'px';
    this.vineEl.style.height = (this.y + 10) + 'px';
  }

  // ===== DRAG =====
  _setupDrag() {
    this.monkeyEl.addEventListener('mousedown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.isDragging = true;
      this.wasDragged = false; // reset — hasn't moved yet
      this.dragOffset.x = e.clientX - this.x;
      this.dragOffset.y = e.clientY - this.y;
      this.lastDragX = e.clientX;
      this.dragVelocityX = 0;
      this.monkeyEl.classList.remove('cm-idle', 'cm-hanging', 'cm-swinging');
      this.monkeyEl.style.transition = 'none';
      this.vineEl.style.transition = 'none';
      this.setExpression('surprised');
    });

    document.addEventListener('mousemove', (e) => {
      if (!this.isDragging) return;
      const dx = e.clientX - this.lastDragX;
      this.dragVelocityX = dx;
      this.lastDragX = e.clientX;

      // If moved more than 5px, it counts as a real drag
      const totalDx = Math.abs(e.clientX - (this.x + this.dragOffset.x));
      const totalDy = Math.abs(e.clientY - (this.y + this.dragOffset.y));
      if (totalDx > 5 || totalDy > 5) {
        this.wasDragged = true;
      }

      this.x = e.clientX - this.dragOffset.x;
      // Clamp Y: monkey stays attached to vine, can't fall off
      this.y = Math.max(0, Math.min(280, e.clientY - this.dragOffset.y));
      this._updatePosition();

      // Update trail dots if bubble is open
      if (this.currentBubble) this._updateTrailDots(this.currentBubble);

      if (Math.abs(dx) > 3) {
        this.setView('side', dx > 0 ? 'right' : 'left');
      }
    });

    document.addEventListener('mouseup', () => {
      if (!this.isDragging) return;
      this.isDragging = false;
      this.monkeyEl.style.transition = '';
      this.vineEl.style.transition = '';
      this.vineEl.classList.remove('cm-stretching');

      // Only do drag-release animations if actually dragged
      if (!this.wasDragged) return;

      const wasFast = Math.abs(this.dragVelocityX) > 8;

      if (wasFast) {
        this.monkeyEl.classList.add('cm-swinging');
        this.vineEl.classList.add('cm-stretching');
        this.setView('side', this.dragVelocityX > 0 ? 'right' : 'left');
        this.setExpression('excited');
        this.spawnParticles(this.x, this.y + 60, ['💨']);
        setTimeout(() => {
          this.monkeyEl.classList.remove('cm-swinging');
          this.vineEl.classList.remove('cm-stretching');
          this.setView('behind');
          this.spawnParticles(this.x, this.y + 150, ['🍑']);
          setTimeout(() => {
            this.setView('front');
            this.setExpression('mischief', 1500);
            this.monkeyEl.classList.add('cm-idle');
          }, 1500);
        }, 2500);
      } else {
        this.setView('front');
        this.setExpression('happy', 1500);
        setTimeout(() => this.monkeyEl.classList.add('cm-idle'), 200);
      }
    });
  }

  // ===== CLICK — single click (no drag) = DISMISS =====
  _setupClick() {
    this.monkeyEl.addEventListener('click', (e) => {
      // Only dismiss on a clean click — not after a drag
      if (this.wasDragged) return;
      e.stopPropagation();

      this.monkeyEl.classList.remove('cm-idle', 'cm-squish');
      void this.monkeyEl.offsetWidth;
      this.monkeyEl.classList.add('cm-squish');

      setTimeout(() => {
        this.dismiss();
      }, 350);
    });
  }

  // ===== EYE TRACKING =====
  _setupEyeTracking() {
    document.addEventListener('mousemove', (e) => {
      if (this.facing !== 'front' || this.isHidden) return;
      const pupilL = document.getElementById('cm-pupil-left');
      const pupilR = document.getElementById('cm-pupil-right');
      if (!pupilL || !pupilR) return;

      const dx = e.clientX - this.x;
      const dy = e.clientY - (this.y + 86);
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist > 30 && dist < 500) {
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
      if (r < 0.06) {
        this.setView('behind');
        setTimeout(() => { if (!this.isDragging) this.setView('front'); }, 2500 + Math.random() * 2000);
      } else if (r < 0.18) {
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

    // Fart when showing behind
    if (view === 'behind') {
      this._startFartTimer();
    } else {
      this._stopFartTimer();
    }
  }

  // ===== EXPRESSIONS =====
  setExpression(name, durationMs = 0) {
    this.currentExpression = name;
    const mouth = document.getElementById('cm-mouth');
    const browL = document.getElementById('cm-brow-left');
    const browR = document.getElementById('cm-brow-right');
    if (!mouth) return;

    const expressions = {
      normal:   { mouth: 'M62 103 Q70 111 78 103', browL: 'M49 74 Q55 71 63 74', browR: 'M77 74 Q85 71 91 74', blush: false },
      happy:    { mouth: 'M58 101 Q70 114 82 101', browL: 'M49 72 Q55 69 63 72', browR: 'M77 72 Q85 69 91 72', blush: true },
      excited:  { mouth: 'M60 99 Q70 116 80 99',   browL: 'M49 70 Q55 67 63 70', browR: 'M77 70 Q85 67 91 70', blush: true },
      thinking: { mouth: 'M62 105 Q70 108 78 105',  browL: 'M49 72 Q55 75 63 73', browR: 'M77 73 Q85 70 91 73', blush: false, headTilt: true },
      surprised:{ mouth: 'M66 101 Q70 109 74 101 Q70 111 66 101', browL: 'M49 69 Q55 66 63 69', browR: 'M77 69 Q85 66 91 69', blush: false },
      mischief: { mouth: 'M60 105 Q68 110 80 102',  browL: 'M49 74 Q55 72 63 74', browR: 'M77 72 Q85 69 91 73', blush: false },
      sleepy:   { mouth: 'M62 105 Q70 109 78 105',  browL: 'M49 76 Q55 76 63 76', browR: 'M77 76 Q85 76 91 76', blush: false },
      love:     { mouth: 'M58 101 Q70 114 82 101',  browL: 'M49 72 Q55 69 63 72', browR: 'M77 72 Q85 69 91 72', blush: true },
    };

    const expr = expressions[name] || expressions.normal;
    mouth.setAttribute('d', expr.mouth);
    if (browL) browL.setAttribute('d', expr.browL);
    if (browR) browR.setAttribute('d', expr.browR);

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

  // ===== FART ANIMATION =====
  _startFartTimer() {
    this._stopFartTimer();
    // Random farts every 4-8 seconds when showing behind
    const scheduleNext = () => {
      this.fartTimer = setTimeout(() => {
        if (this.facing === 'behind' && !this.isHidden) {
          this._doFart();
        }
        if (this.facing === 'behind') scheduleNext();
      }, 4000 + Math.random() * 4000);
    };
    // First fart after 1-3 seconds
    this.fartTimer = setTimeout(() => {
      if (this.facing === 'behind' && !this.isHidden) this._doFart();
      scheduleNext();
    }, 1000 + Math.random() * 2000);
  }

  _stopFartTimer() {
    if (this.fartTimer) { clearTimeout(this.fartTimer); this.fartTimer = null; }
  }

  _doFart() {
    const buttX = this.x;
    const buttY = this.y + 158; // butthole position in behind view
    const container = document.getElementById('glass-surface');

    // Fart cloud particles
    const fartEmojis = ['💨', '💨', '☁️', '💩', '🌬️'];
    const count = 2 + Math.floor(Math.random() * 3);
    for (let i = 0; i < count; i++) {
      const p = document.createElement('div');
      p.className = 'cm-fart-particle';
      p.textContent = fartEmojis[Math.floor(Math.random() * fartEmojis.length)];
      // Spread outward from butt
      const angle = -90 + (Math.random() - 0.5) * 120; // mostly downward/sideways
      const dist = 15 + Math.random() * 30;
      const rad = angle * Math.PI / 180;
      const tx = Math.cos(rad) * dist;
      const ty = Math.sin(rad) * dist;
      p.style.left = (buttX - 8 + Math.random() * 16) + 'px';
      p.style.top = (buttY - 4 + Math.random() * 8) + 'px';
      p.style.setProperty('--tx', tx + 'px');
      p.style.setProperty('--ty', Math.abs(ty) + 'px'); // always go down
      p.style.animationDelay = (i * 0.1) + 's';
      p.style.fontSize = (12 + Math.random() * 8) + 'px';
      container.appendChild(p);
      setTimeout(() => p.remove(), 1800);
    }

    // Subtle green puff behind the monkey
    const puff = document.createElement('div');
    puff.className = 'cm-fart-puff';
    puff.style.left = (buttX - 20) + 'px';
    puff.style.top = (buttY - 10) + 'px';
    container.appendChild(puff);
    setTimeout(() => puff.remove(), 1200);

    // Mischief expression during fart
    this.setExpression('mischief', 1500);
  }

  // ===== PARTICLES (subtle, fewer) =====
  spawnParticles(x, y, emojis) {
    const container = document.getElementById('glass-surface');
    for (let i = 0; i < 2; i++) {
      const p = document.createElement('div');
      p.className = 'cm-particle';
      p.textContent = emojis[Math.floor(Math.random() * emojis.length)];
      p.style.left = (x - 8 + Math.random() * 20) + 'px';
      p.style.top = (y - 8 + Math.random() * 16) + 'px';
      p.style.animationDelay = (i * 0.2) + 's';
      container.appendChild(p);
      setTimeout(() => p.remove(), 1500);
    }
  }

  // ===== PUBLIC API =====

  getScreenPosition() { return { x: this.x, y: this.y + 86 }; }

  isOverMonkey(x, y) {
    const dx = x - this.x;
    const dy = y - (this.y + 86);
    return Math.sqrt(dx * dx + dy * dy) < 80;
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
    this.monkeyEl.classList.remove('cm-idle', 'cm-squish');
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
    this.spawnParticles(this.x, this.y + 50, ['✨']);
    this.startAutoTalk();
  }

  onGlassToggle(active) {
    if (active) {
      if (!this.isHidden) {
        this.startAutoTalk();
        this.setExpression('happy', 1500);
      }
    } else {
      this.removeBubble();
      this.stopAutoTalk();
    }
  }

  // ===== AI OBSERVATION =====
  async look() {
    if (this.isSpeaking || this.isHidden) return;
    // Don't spawn new thoughts if panels/chat are open or agent is running
    if (window._agentRunning) return;
    if (window.PanelManager && window.PanelManager.panels.length > 0) return;
    if (window.InlineChat && window.InlineChat.isOpen) return;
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
        this.spawnParticles(this.x, this.y + 40, ['💭']);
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
  _updateTrailDots(bubble) {
    const trail = bubble.querySelector('.thought-trail');
    if (!trail) return;
    const dots = trail.querySelectorAll('.thought-dot');
    if (dots.length < 3) return;

    // Monkey head position (screen coordinates)
    const mx = this.x;
    const my = this.y + 60; // near the head

    // Bubble edge position (left edge at vertical center of the cloud)
    const bLeft = bubble.offsetLeft;
    const bTop = bubble.offsetTop;
    const cloud = bubble.querySelector('.thought-cloud');
    const bw = cloud ? cloud.offsetWidth : 300;
    const bh = cloud ? cloud.offsetHeight : 100;

    // Determine which edge to connect to
    const bCenterX = bLeft + bw / 2;
    const bCenterY = bTop + bh / 2;

    // Find the bubble edge point closest to monkey
    let edgeX, edgeY;
    if (mx < bLeft) {
      edgeX = bLeft;
      edgeY = Math.max(bTop, Math.min(bTop + bh, my));
    } else if (mx > bLeft + bw) {
      edgeX = bLeft + bw;
      edgeY = Math.max(bTop, Math.min(bTop + bh, my));
    } else {
      edgeX = Math.max(bLeft, Math.min(bLeft + bw, mx));
      edgeY = my < bTop ? bTop : bTop + bh;
    }

    // Place 3 dots along the path from monkey to bubble edge
    const steps = [0.7, 0.5, 0.25]; // closer to bubble first
    const sizes = [16, 10, 6];
    for (let i = 0; i < 3; i++) {
      const t = steps[i];
      const dx = mx + (edgeX - mx) * t;
      const dy = my + (edgeY - my) * t;
      dots[i].style.position = 'fixed';
      dots[i].style.left = (dx - sizes[i] / 2) + 'px';
      dots[i].style.top = (dy - sizes[i] / 2) + 'px';
      dots[i].style.width = sizes[i] + 'px';
      dots[i].style.height = sizes[i] + 'px';
    }

    // Override trail positioning since dots are now fixed
    trail.style.position = 'static';
    trail.style.width = '0';
    trail.style.height = '0';
    trail.style.overflow = 'visible';
  }

  showBubble(text) {
    this.removeBubble();
    const glassSurface = document.getElementById('glass-surface');
    const screenMid = window.innerWidth / 2;

    const bubble = document.createElement('div');
    bubble.className = 'thought-bubble';
    bubble.style.cursor = 'grab';

    // Close button
    const closeBtn = document.createElement('div');
    closeBtn.className = 'panel-close';
    closeBtn.textContent = '\u00d7';
    closeBtn.style.cssText = 'position:absolute;top:-10px;right:-10px;width:26px;height:26px;background:rgba(255,253,245,0.95);border:1.5px solid rgba(200,160,120,0.25);border-radius:50%;color:rgba(139,94,60,0.5);font-size:14px;line-height:23px;text-align:center;cursor:pointer;z-index:10;pointer-events:auto;box-shadow:0 2px 6px rgba(0,0,0,0.1);';
    closeBtn.addEventListener('click', (e) => { e.stopPropagation(); this.removeBubble(); });
    bubble.appendChild(closeBtn);

    // Trail dots (will be positioned dynamically)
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

    // Action buttons: think / build / find + copy + chat
    const actions = document.createElement('div');
    actions.className = 'bubble-actions';
    actions.innerHTML = `
      <span class="bubble-action-btn act-think" data-action="think">think</span>
      <span class="bubble-action-btn act-build" data-action="build">build</span>
      <span class="bubble-action-btn act-find" data-action="find">find</span>
      <span class="copy-icon-btn" title="copy">
        <svg viewBox="0 0 24 24" style="width:12px;height:12px;stroke:rgba(139,94,60,0.35);fill:none;stroke-width:2;" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg>
      </span>
      <span class="bubble-action-btn" data-action="chat">chat</span>`;
    cloud.appendChild(actions);
    bubble.appendChild(cloud);

    let bLeft = this.x < screenMid ? this.x + 80 : this.x - 350;
    bLeft = Math.max(10, Math.min(bLeft, window.innerWidth - 350));
    bubble.style.left = bLeft + 'px';
    bubble.style.top = Math.max(30, this.y + 20) + 'px';

    glassSurface.appendChild(bubble);
    requestAnimationFrame(() => {
      bubble.classList.add('visible');
      this._updateTrailDots(bubble);
    });

    // Wire up action buttons
    actions.querySelectorAll('[data-action]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const action = btn.dataset.action;
        const obs = this.currentObservation;
        if (action === 'chat') {
          this.removeBubble();
          if (window.InlineChat) window.InlineChat.open(obs);
        } else if (window.runSingleAgent) {
          window.runSingleAgent(action, obs);
        }
      });
    });

    // Copy button — use Electron clipboard (navigator.clipboard doesn't work in transparent overlay)
    actions.querySelector('.copy-icon-btn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      try {
        if (window.glass?.copyText) {
          window.glass.copyText(text);
        } else {
          navigator.clipboard.writeText(text);
        }
        const svg = e.currentTarget.querySelector('svg');
        if (svg) { svg.style.stroke = 'rgba(107,196,160,0.8)'; setTimeout(() => { svg.style.stroke = ''; }, 1000); }
      } catch (err) {
        console.error('Copy failed:', err);
      }
    });

    // Make bubble draggable — trail dots follow (drag from anywhere except buttons)
    let bubbleDragging = false, bubbleOff = { x: 0, y: 0 };
    bubble.addEventListener('mousedown', (e) => {
      if (e.target.closest('.bubble-action-btn') || e.target.closest('.copy-icon-btn') || e.target.closest('.panel-close')) return;
      bubbleDragging = true;
      bubbleOff.x = e.clientX - bubble.offsetLeft;
      bubbleOff.y = e.clientY - bubble.offsetTop;
      bubble.style.cursor = 'grabbing';
      e.preventDefault();
    });
    document.addEventListener('mousemove', (e) => {
      if (!bubbleDragging) return;
      bubble.style.left = `${e.clientX - bubbleOff.x}px`;
      bubble.style.top = `${e.clientY - bubbleOff.y}px`;
      this._updateTrailDots(bubble);
    });
    document.addEventListener('mouseup', () => {
      if (bubbleDragging) { bubbleDragging = false; bubble.style.cursor = 'grab'; }
    });

    this.currentBubble = bubble;
    this.bubbleFadeTimer = setTimeout(() => { if (this.currentBubble) this.currentBubble.classList.add('fading'); }, 15000);
    this.bubbleTimer = setTimeout(() => this.removeBubble(), 20000);
  }

  removeBubble() {
    if (this.bubbleTimer) { clearTimeout(this.bubbleTimer); this.bubbleTimer = null; }
    if (this.bubbleFadeTimer) { clearTimeout(this.bubbleFadeTimer); this.bubbleFadeTimer = null; }
    if (this.currentBubble) {
      const b = this.currentBubble;
      this.currentBubble = null;
      // Kill cloudIn animation that uses forwards fill
      const cloud = b.querySelector('.thought-cloud');
      if (cloud) cloud.style.animation = 'none';
      b.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
      b.style.opacity = '0';
      b.style.transform = 'scale(0.85)';
      b.style.pointerEvents = 'none';
      setTimeout(() => b.remove(), 350);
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

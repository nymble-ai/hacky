// ===== DRAWING.JS — Enhanced Drawing Tools =====
// Freehand pen with Catmull-Rom smoothing, variable stroke width,
// keyboard shortcuts, undo stack

const Drawing = {
  undoStack: [],
  maxUndo: 30,
  penPoints: [],
  isPenning: false,
  currentPenPath: null,

  init() {
    this.addPenTool();
    this.setupKeyboardShortcuts();
    this.enhanceCanvasHandlers();
    console.log('✦ drawing.js — Enhanced drawing tools initialized');
  },

  // Add pen tool to toolbar
  addPenTool() {
    const separator = toolbar.querySelector('.tool-separator');
    if (!separator) return;

    const penBtn = document.createElement('button');
    penBtn.className = 'tool-btn';
    penBtn.dataset.tool = 'pen';
    penBtn.title = 'Freehand Pen';
    penBtn.textContent = '✎';
    penBtn.style.color = 'rgba(251, 191, 36, 0.7)';

    // Insert before first separator
    separator.parentNode.insertBefore(penBtn, separator);
  },

  // Keyboard shortcuts
  setupKeyboardShortcuts() {
    document.addEventListener('keydown', (e) => {
      if (!state.glassActive || !state.drawMode) return;
      if (e.target.tagName === 'TEXTAREA' || e.target.tagName === 'INPUT') return;

      // Tool shortcuts
      const toolMap = { '1': 'select', '2': 'sticky', '3': 'circle', '4': 'arrow', '5': 'pen' };
      if (toolMap[e.key]) {
        e.preventDefault();
        state.currentTool = toolMap[e.key];
        toolbar.querySelectorAll('.tool-btn').forEach(b => b.classList.remove('active'));
        const btn = toolbar.querySelector(`[data-tool="${toolMap[e.key]}"]`);
        if (btn) btn.classList.add('active');
        return;
      }

      // Undo: Cmd+Z / Ctrl+Z
      if ((e.metaKey || e.ctrlKey) && e.key === 'z') {
        e.preventDefault();
        this.undo();
        return;
      }

      // Delete: remove last drawing
      if (e.key === 'Delete' || e.key === 'Backspace') {
        const last = drawingsGroup.lastElementChild;
        if (last) {
          this.undoStack.push({ type: 'remove', element: last.cloneNode(true), parent: drawingsGroup });
          last.remove();
        }
      }
    });
  },

  // Enhance the existing canvas mouse handlers to support pen tool
  enhanceCanvasHandlers() {
    // Intercept mousedown for pen tool
    const origMouseDown = canvasSvg.onmousedown;

    canvasSvg.addEventListener('mousedown', (e) => {
      if (!state.drawMode || state.currentTool !== 'pen') return;
      e.stopPropagation();

      this.isPenning = true;
      this.penPoints = [{ x: e.clientX, y: e.clientY, time: Date.now() }];

      // Create SVG path
      this.currentPenPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      this.currentPenPath.setAttribute('fill', 'none');
      this.currentPenPath.setAttribute('stroke', 'rgba(251, 191, 36, 0.6)');
      this.currentPenPath.setAttribute('stroke-width', '2');
      this.currentPenPath.setAttribute('stroke-linecap', 'round');
      this.currentPenPath.setAttribute('stroke-linejoin', 'round');
      this.currentPenPath.setAttribute('filter', 'url(#glow)');
      drawingsGroup.appendChild(this.currentPenPath);
    }, true); // Use capture to intercept before existing handlers

    canvasSvg.addEventListener('mousemove', (e) => {
      if (!this.isPenning || !this.currentPenPath) return;

      this.penPoints.push({ x: e.clientX, y: e.clientY, time: Date.now() });

      // Calculate speed for variable width
      if (this.penPoints.length > 1) {
        const prev = this.penPoints[this.penPoints.length - 2];
        const curr = this.penPoints[this.penPoints.length - 1];
        const dx = curr.x - prev.x;
        const dy = curr.y - prev.y;
        const speed = Math.sqrt(dx * dx + dy * dy) / Math.max(1, curr.time - prev.time);
        // Slower = thicker, faster = thinner
        const width = Math.max(1, Math.min(4, 3 - speed * 5));
        this.currentPenPath.setAttribute('stroke-width', width.toFixed(1));
      }

      // Build smooth path using simplified Catmull-Rom
      this.currentPenPath.setAttribute('d', this.pointsToSmoothPath(this.penPoints));
    }, true);

    canvasSvg.addEventListener('mouseup', (e) => {
      if (!this.isPenning) return;
      this.isPenning = false;

      if (this.currentPenPath && this.penPoints.length > 1) {
        // Final smooth path
        this.currentPenPath.setAttribute('d', this.pointsToSmoothPath(this.penPoints));

        // Add to undo stack
        this.undoStack.push({
          type: 'add',
          element: this.currentPenPath
        });
        if (this.undoStack.length > this.maxUndo) this.undoStack.shift();
      } else if (this.currentPenPath) {
        this.currentPenPath.remove();
      }

      this.currentPenPath = null;
      this.penPoints = [];
    }, true);
  },

  // Convert points to smooth SVG path (simplified Catmull-Rom)
  pointsToSmoothPath(points) {
    if (points.length < 2) return '';
    if (points.length === 2) {
      return `M ${points[0].x} ${points[0].y} L ${points[1].x} ${points[1].y}`;
    }

    // Reduce points if too many (every other point for perf)
    let pts = points;
    if (pts.length > 100) {
      pts = pts.filter((_, i) => i % 2 === 0 || i === pts.length - 1);
    }

    let path = `M ${pts[0].x} ${pts[0].y}`;

    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)];
      const p1 = pts[i];
      const p2 = pts[Math.min(pts.length - 1, i + 1)];
      const p3 = pts[Math.min(pts.length - 1, i + 2)];

      // Control points
      const cp1x = p1.x + (p2.x - p0.x) / 6;
      const cp1y = p1.y + (p2.y - p0.y) / 6;
      const cp2x = p2.x - (p3.x - p1.x) / 6;
      const cp2y = p2.y - (p3.y - p1.y) / 6;

      path += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${p2.x} ${p2.y}`;
    }

    return path;
  },

  undo() {
    if (this.undoStack.length === 0) return;

    const action = this.undoStack.pop();
    if (action.type === 'add' && action.element.parentNode) {
      action.element.remove();
    } else if (action.type === 'remove') {
      action.parent.appendChild(action.element);
    }
  }
};

// Also track SVG drawings from the original handlers for undo
const _origMouseUp = onCanvasMouseUp;
window.onCanvasMouseUp = function(e) {
  _origMouseUp(e);
  // Find newly added element (no longer has 'drawing-temp' id)
  const lastChild = drawingsGroup.lastElementChild;
  if (lastChild && !lastChild.id) {
    Drawing.undoStack.push({ type: 'add', element: lastChild });
    if (Drawing.undoStack.length > Drawing.maxUndo) Drawing.undoStack.shift();
  }
};

// Re-bind the canvas event to use our enhanced version
canvasSvg.removeEventListener('mouseup', _origMouseUp);
canvasSvg.addEventListener('mouseup', window.onCanvasMouseUp);

// Initialize
Drawing.init();

console.log('✦ drawing.js loaded — Freehand pen, shortcuts, undo');

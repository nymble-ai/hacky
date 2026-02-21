# NymbleAI Frontend Design Skill

> A design system for AI-powered sales coaching interfaces where **minimalism enables focus** and **automation reduces cognitive load**.

## Design Philosophy

NymbleAI is an AI sales coaching platform. The interface should embody the principle: **"Let the AI do the work."** Every design decision should reduce friction for agents viewing their coaching insights and admins managing the system.

**Core Tenets:**
- **Radical Clarity** — Information hierarchy so obvious that users never search for what matters
- **Purposeful Emptiness** — White space isn't wasted space; it's breathing room for complex data
- **Invisible Automation** — The best AI features feel like magic, not machinery
- **Professional Calm** — A CRM that feels like a well-organized desk, not a cockpit

---

## Color System

### Dark Theme (Primary)
NymbleAI's dark theme is the default. It reduces eye strain during extended sessions and makes data visualizations pop.

```css
/* Backgrounds — Deep, layered purples */
--bg-primary: #08060f;      /* Base canvas */
--bg-secondary: #100a1f;    /* Elevated surfaces */
--bg-elevated: #1b1425;     /* Cards, modals */
--bg-glass: rgba(255, 255, 255, 0.03);  /* Glassmorphism */

/* Text — High contrast for readability */
--text-primary: #e8ecf5;    /* Primary content */
--text-secondary: #979dae;  /* Supporting text */
--text-muted: #64748b;      /* Hints, placeholders */

/* Accent Palette — Confident blues with purpose */
--accent-primary: #4a9dff;      /* Primary actions, links */
--accent-hover: #5eadff;        /* Hover states */
--accent-subtle: rgba(74, 157, 255, 0.15);  /* Backgrounds, badges */

/* Semantic Colors — Clear intent */
--success: #33cc99;         /* Positive metrics, confirmations */
--warning: #f4bd4f;         /* Attention needed */
--error: #dc3545;           /* Critical issues */
--info: #4c7ef3;            /* Neutral notifications */
```

### Light Theme (Alternative)
For users who prefer light mode. Maintain the same visual weight and hierarchy.

```css
--bg-primary: #f7faff;
--bg-secondary: #ffffff;
--bg-elevated: #ffffff;
--text-primary: #08060f;
--text-secondary: #64748b;
--accent-primary: #3274c4;
```

### Thoughtful Color Usage

**DO:**
- Use `--accent-primary` sparingly for primary CTAs only
- Let data visualizations own the color spectrum; UI should be neutral
- Apply success/warning/error colors only for actual states, never decoration
- Use glassmorphism (`backdrop-filter: blur(16px)`) for overlays and sidebars

**DON'T:**
- Scatter accent colors across the interface
- Use gradients gratuitously (reserve for hero sections and key moments)
- Apply semantic colors to non-semantic elements

---

## Typography

NymbleAI uses **Inter** as the primary typeface — clean, professional, and optimized for data-dense interfaces.

```css
font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
```

### Type Scale

| Role | Size | Weight | Usage |
|------|------|--------|-------|
| Display | 36-60px | 900 | Hero sections, landing pages only |
| Page Title | 30px | 600 | Top of each page |
| Section Title | 24px | 600 | Card headers, major sections |
| Subsection | 18px | 500 | Table headers, widget titles |
| Body | 16px | 400 | Primary content |
| Small | 14px | 400 | Secondary info, metadata |
| Caption | 12px | 400 | Labels, timestamps |

### Typography Principles

- **Numbers should be tabular**: Use `font-variant-numeric: tabular-nums` for metrics
- **Truncate with purpose**: Use `text-overflow: ellipsis` rather than wrapping long content
- **Contrast through weight, not size**: 600 vs 400 weight creates hierarchy without size jumps

---

## Animation & Motion

### Philosophy
Motion should feel **effortless and professional** — like a luxury car accelerating smoothly, not a sports car lurching forward.

### Framer Motion Patterns

Use [Motion](https://motion.dev/) (formerly Framer Motion) for all React animations:

```tsx
// Staggered list reveal — use for dashboards, tables, card grids
const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.05,
      delayChildren: 0.1
    }
  }
};

const itemVariants = {
  hidden: { opacity: 0, y: 8 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.3, ease: [0.25, 0.46, 0.45, 0.94] }
  }
};

// Usage
<motion.div variants={containerVariants} initial="hidden" animate="visible">
  {items.map(item => (
    <motion.div key={item.id} variants={itemVariants}>
      {item.content}
    </motion.div>
  ))}
</motion.div>
```

```tsx
// Subtle entrance for modals and sidebars
const slideIn = {
  initial: { opacity: 0, x: 20 },
  animate: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: 20 },
  transition: { duration: 0.25, ease: [0.25, 0.46, 0.45, 0.94] }
};

// Micro-interaction for buttons
const buttonTap = { scale: 0.98 };
const buttonHover = { y: -1 };
```

### CSS-Only Transitions

For non-React contexts or simple interactions:

```css
/* Base transition — use everywhere */
--transition-fast: 150ms cubic-bezier(0.25, 0.46, 0.45, 0.94);
--transition-normal: 250ms cubic-bezier(0.25, 0.46, 0.45, 0.94);
--transition-slow: 400ms cubic-bezier(0.25, 0.46, 0.45, 0.94);

/* Hover lift — cards, buttons */
.interactive-card {
  transition: transform var(--transition-normal),
              box-shadow var(--transition-normal);
}
.interactive-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.15);
}
```

### Animation Guidelines

**DO:**
- Use staggered reveals for lists and grids (0.03-0.08s delay between items)
- Keep animations under 300ms for UI responses
- Use `ease-out` curves for entering, `ease-in` for exiting
- Animate `transform` and `opacity` only for 60fps performance

**DON'T:**
- Animate layout properties (`width`, `height`, `margin`)
- Use bounce or elastic easing — too playful for CRM
- Add animations to frequently-updating data (real-time metrics)
- Delay critical interactions with entrance animations

---

## Component Patterns

### Cards
The primary container for all content units:

```css
.nymble-card {
  background: var(--bg-elevated);
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 8px;
  padding: 24px;
  transition: all var(--transition-normal);
}

/* Glassmorphic variant for overlays */
.nymble-card--glass {
  background: rgba(255, 255, 255, 0.03);
  backdrop-filter: blur(16px);
  border: 1px solid rgba(255, 255, 255, 0.08);
}
```

### Buttons

```css
/* Primary — single CTA per view */
.btn-primary {
  background: var(--accent-primary);
  color: white;
  font-weight: 500;
  padding: 10px 20px;
  border-radius: 6px;
  border: none;
  transition: all var(--transition-fast);
}
.btn-primary:hover {
  background: var(--accent-hover);
  transform: translateY(-1px);
}

/* Secondary — supporting actions */
.btn-secondary {
  background: transparent;
  color: var(--text-primary);
  border: 1px solid rgba(255, 255, 255, 0.1);
}

/* Ghost — tertiary, inline actions */
.btn-ghost {
  background: transparent;
  color: var(--accent-primary);
  padding: 6px 12px;
}
```

### Data Tables

Tables are central to CRM work. Optimize for scannability:

```css
.nymble-table {
  width: 100%;
  border-collapse: separate;
  border-spacing: 0;
}

.nymble-table th {
  text-align: left;
  font-size: 12px;
  font-weight: 500;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  padding: 12px 16px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
}

.nymble-table td {
  padding: 16px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.03);
  font-variant-numeric: tabular-nums;
}

.nymble-table tr:hover td {
  background: rgba(255, 255, 255, 0.02);
}
```

### Forms

Inputs should feel substantial but not heavy:

```css
.nymble-input {
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 6px;
  padding: 12px 16px;
  color: var(--text-primary);
  font-size: 16px;
  transition: border-color var(--transition-fast);
}

.nymble-input:focus {
  outline: none;
  border-color: var(--accent-primary);
  box-shadow: 0 0 0 3px var(--accent-subtle);
}

.nymble-input::placeholder {
  color: var(--text-muted);
}
```

---

## Layout Principles

### Spacing Scale

```css
--space-1: 4px;
--space-2: 8px;
--space-3: 12px;
--space-4: 16px;
--space-5: 24px;
--space-6: 32px;
--space-7: 48px;
--space-8: 64px;
```

### Grid Philosophy

- **Dashboard layouts**: Use CSS Grid with `repeat(auto-fit, minmax(300px, 1fr))`
- **Content pages**: Max-width of 1400px with comfortable margins
- **Sidebar + main**: Fixed 280px sidebar, fluid main content

### Whitespace

**Be generous with whitespace.** A CRM filled with coaching data and metrics needs visual breathing room:

- Card padding: minimum 24px
- Section gaps: minimum 32px
- Between unrelated content: 48-64px

---

## Accessibility & Performance

### Accessibility
- Maintain 4.5:1 contrast ratio for text
- All interactive elements must have visible focus states
- Animations respect `prefers-reduced-motion`

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
```

### Performance
- Use `will-change` sparingly for animated elements
- Prefer CSS transforms over layout changes
- Lazy-load off-screen content
- Skeleton states for loading, not spinners

---

## Anti-Patterns to Avoid

**Generic AI Aesthetic:**
- Random purple gradients
- Overuse of blur effects
- Floating orbs and abstract shapes in functional areas

**CRM Clutter:**
- Dense toolbars with 20+ icons
- Nested modals within modals
- Inline editing everywhere (prefer focused edit views)

**Animation Excess:**
- Loading animations longer than 200ms
- Parallax scrolling in data-heavy views
- Animated backgrounds

---

## Implementation Notes

### Tech Stack Alignment
NymbleAI uses:
- **React** with TypeScript
- **Tailwind CSS** for utilities
- **Radix UI** for accessible primitives
- **Motion** (Framer Motion) for animations
- **Material UI** for complex components

### When Building New Features

1. **Start with the data**: What does the user need to see? Build outward from that.
2. **Reduce, then reduce again**: Question every element. Does it earn its pixels?
3. **Animate intentionally**: One good entrance animation per view, not twenty.
4. **Test with real data**: Designs that work with 3 items often break with 300.

---

*"The best interface is the one you forget you're using while you focus on the work that matters."*

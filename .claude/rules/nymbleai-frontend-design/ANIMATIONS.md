# NymbleAI Animation Library

> Professional, sleek animations that make you feel cool doing work.

## Framer Motion Presets

Copy these patterns directly into NymbleAI components.

---

## Page & Layout Animations

### Page Fade In
For route transitions and full page loads:

```tsx
import { motion } from 'framer-motion';

export const PageTransition = ({ children }: { children: React.ReactNode }) => (
  <motion.div
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    exit={{ opacity: 0 }}
    transition={{ duration: 0.2, ease: 'easeOut' }}
  >
    {children}
  </motion.div>
);
```

### Staggered Dashboard Cards
The signature NymbleAI dashboard entrance:

```tsx
const dashboardVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.06,
      delayChildren: 0.15
    }
  }
};

const cardVariants = {
  hidden: {
    opacity: 0,
    y: 12,
    scale: 0.98
  },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      duration: 0.35,
      ease: [0.25, 0.46, 0.45, 0.94] // NymbleAI ease curve
    }
  }
};

// Usage
export const Dashboard = ({ cards }) => (
  <motion.div
    className="grid grid-cols-3 gap-6"
    variants={dashboardVariants}
    initial="hidden"
    animate="visible"
  >
    {cards.map((card) => (
      <motion.div key={card.id} variants={cardVariants}>
        <Card>{card.content}</Card>
      </motion.div>
    ))}
  </motion.div>
);
```

---

## List & Table Animations

### Staggered List Items
For call logs, activity feeds, notifications:

```tsx
const listVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.04,
      delayChildren: 0.1
    }
  }
};

const itemVariants = {
  hidden: { opacity: 0, x: -8 },
  visible: {
    opacity: 1,
    x: 0,
    transition: { duration: 0.25, ease: 'easeOut' }
  }
};

export const ActivityList = ({ activities }) => (
  <motion.ul
    variants={listVariants}
    initial="hidden"
    animate="visible"
  >
    {activities.map((activity) => (
      <motion.li key={activity.id} variants={itemVariants}>
        <ActivityItem {...activity} />
      </motion.li>
    ))}
  </motion.ul>
);
```

### Table Row Reveal
For data tables with new data:

```tsx
const tableRowVariants = {
  hidden: { opacity: 0, backgroundColor: 'rgba(74, 157, 255, 0.1)' },
  visible: {
    opacity: 1,
    backgroundColor: 'rgba(74, 157, 255, 0)',
    transition: {
      opacity: { duration: 0.2 },
      backgroundColor: { duration: 0.8, delay: 0.2 }
    }
  }
};

// Highlights new rows then fades the highlight
export const AnimatedTableRow = ({ children, isNew }) => (
  <motion.tr
    variants={tableRowVariants}
    initial={isNew ? 'hidden' : 'visible'}
    animate="visible"
  >
    {children}
  </motion.tr>
);
```

---

## Modal & Overlay Animations

### Sidebar Slide-In
For the main navigation sidebar:

```tsx
const sidebarVariants = {
  closed: {
    x: '-100%',
    transition: {
      duration: 0.3,
      ease: [0.25, 0.46, 0.45, 0.94]
    }
  },
  open: {
    x: 0,
    transition: {
      duration: 0.35,
      ease: [0.25, 0.46, 0.45, 0.94]
    }
  }
};

const backdropVariants = {
  closed: { opacity: 0 },
  open: { opacity: 1 }
};

export const Sidebar = ({ isOpen, onClose, children }) => (
  <AnimatePresence>
    {isOpen && (
      <>
        <motion.div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40"
          variants={backdropVariants}
          initial="closed"
          animate="open"
          exit="closed"
          onClick={onClose}
        />
        <motion.aside
          className="fixed left-0 top-0 h-full w-80 bg-bg-primary z-50"
          variants={sidebarVariants}
          initial="closed"
          animate="open"
          exit="closed"
        >
          {children}
        </motion.aside>
      </>
    )}
  </AnimatePresence>
);
```

### Modal Scale-In
For dialogs and confirmation modals:

```tsx
const modalVariants = {
  hidden: {
    opacity: 0,
    scale: 0.95,
    y: 8
  },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: {
      duration: 0.2,
      ease: [0.25, 0.46, 0.45, 0.94]
    }
  },
  exit: {
    opacity: 0,
    scale: 0.98,
    transition: { duration: 0.15 }
  }
};

export const Modal = ({ isOpen, children }) => (
  <AnimatePresence>
    {isOpen && (
      <motion.div
        className="fixed inset-0 flex items-center justify-center z-50"
        variants={modalVariants}
        initial="hidden"
        animate="visible"
        exit="exit"
      >
        <div className="bg-bg-elevated rounded-lg shadow-xl max-w-md w-full">
          {children}
        </div>
      </motion.div>
    )}
  </AnimatePresence>
);
```

---

## Micro-Interactions

### Button Press
Subtle tactile feedback:

```tsx
const buttonTap = { scale: 0.97 };
const buttonHover = {
  y: -1,
  transition: { duration: 0.15 }
};

export const Button = ({ children, onClick }) => (
  <motion.button
    onClick={onClick}
    whileHover={buttonHover}
    whileTap={buttonTap}
    className="btn-primary"
  >
    {children}
  </motion.button>
);
```

### Card Hover Lift
For interactive cards:

```tsx
const cardHover = {
  y: -4,
  boxShadow: '0 12px 32px rgba(0, 0, 0, 0.2)',
  transition: { duration: 0.2, ease: 'easeOut' }
};

export const InteractiveCard = ({ children, onClick }) => (
  <motion.div
    onClick={onClick}
    whileHover={cardHover}
    className="nymble-card cursor-pointer"
  >
    {children}
  </motion.div>
);
```

### Icon Button Rotation
For refresh/sync buttons:

```tsx
export const RefreshButton = ({ onClick, isLoading }) => (
  <motion.button
    onClick={onClick}
    animate={isLoading ? { rotate: 360 } : { rotate: 0 }}
    transition={isLoading ? {
      duration: 1,
      repeat: Infinity,
      ease: 'linear'
    } : { duration: 0.2 }}
    className="btn-ghost"
  >
    <RefreshIcon />
  </motion.button>
);
```

---

## Data Visualization Animations

### Number Counter
For metrics that update:

```tsx
import { useSpring, animated } from '@react-spring/web';

export const AnimatedNumber = ({ value }: { value: number }) => {
  const { number } = useSpring({
    from: { number: 0 },
    number: value,
    config: { tension: 120, friction: 14 }
  });

  return (
    <animated.span className="tabular-nums">
      {number.to((n) => n.toFixed(0))}
    </animated.span>
  );
};
```

### Progress Ring
For score indicators:

```tsx
const circumference = 2 * Math.PI * 45; // radius = 45

export const ScoreRing = ({ score }: { score: number }) => (
  <svg width="100" height="100" className="-rotate-90">
    <circle
      cx="50"
      cy="50"
      r="45"
      fill="none"
      stroke="rgba(255,255,255,0.1)"
      strokeWidth="6"
    />
    <motion.circle
      cx="50"
      cy="50"
      r="45"
      fill="none"
      stroke="var(--accent-primary)"
      strokeWidth="6"
      strokeLinecap="round"
      initial={{ strokeDashoffset: circumference }}
      animate={{
        strokeDashoffset: circumference - (score / 100) * circumference
      }}
      transition={{ duration: 0.8, ease: 'easeOut', delay: 0.2 }}
      style={{ strokeDasharray: circumference }}
    />
  </svg>
);
```

---

## Notification Animations

### Toast Enter/Exit
For sonner or custom toasts:

```tsx
const toastVariants = {
  hidden: { opacity: 0, y: -20, scale: 0.95 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.25, ease: 'easeOut' }
  },
  exit: {
    opacity: 0,
    x: 100,
    transition: { duration: 0.2, ease: 'easeIn' }
  }
};

export const Toast = ({ message, type }) => (
  <motion.div
    variants={toastVariants}
    initial="hidden"
    animate="visible"
    exit="exit"
    className={`toast toast--${type}`}
  >
    {message}
  </motion.div>
);
```

---

## Skeleton Loading States

Prefer skeletons over spinners — they hint at content structure:

```tsx
export const SkeletonCard = () => (
  <div className="nymble-card animate-pulse">
    <div className="h-4 bg-white/5 rounded w-1/3 mb-4" />
    <div className="space-y-2">
      <div className="h-3 bg-white/5 rounded w-full" />
      <div className="h-3 bg-white/5 rounded w-4/5" />
    </div>
  </div>
);

// Shimmer effect with CSS
const shimmerStyle = `
  .skeleton-shimmer {
    background: linear-gradient(
      90deg,
      rgba(255,255,255,0.03) 0%,
      rgba(255,255,255,0.08) 50%,
      rgba(255,255,255,0.03) 100%
    );
    background-size: 200% 100%;
    animation: shimmer 1.5s infinite;
  }

  @keyframes shimmer {
    0% { background-position: 200% 0; }
    100% { background-position: -200% 0; }
  }
`;
```

---

## Easing Reference

NymbleAI standard easing curve:

```ts
// The NymbleAI ease — smooth acceleration, gentle deceleration
const nymbleEase = [0.25, 0.46, 0.45, 0.94];

// CSS equivalent
// cubic-bezier(0.25, 0.46, 0.45, 0.94)

// Alternative easings for specific contexts:
const easeOut = [0, 0, 0.2, 1];       // Entering elements
const easeIn = [0.4, 0, 1, 1];        // Exiting elements
const easeInOut = [0.4, 0, 0.2, 1];   // Symmetric transitions
```

---

## Accessibility: Reduced Motion

Always respect user preferences:

```tsx
import { useReducedMotion } from 'framer-motion';

export const AnimatedComponent = () => {
  const shouldReduceMotion = useReducedMotion();

  return (
    <motion.div
      initial={{ opacity: 0, y: shouldReduceMotion ? 0 : 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: shouldReduceMotion ? 0 : 0.3
      }}
    >
      Content
    </motion.div>
  );
};
```

---

*Animation should be felt, not noticed. When users say "this feels smooth" without mentioning animation specifically, you've done it right.*

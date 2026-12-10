'use client';

import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Loader2 } from 'lucide-react';

export function AdminPageTransition({ routeKey, children }) {
  const prefersReduced = useReducedMotion();
  if (prefersReduced) return children;

  return (
    <motion.div
      key={routeKey}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

export function AdminCard({ children, delay = 0, hoverLift = true, className = '' }) {
  const prefersReduced = useReducedMotion();
  if (prefersReduced) return <div className={className}>{children}</div>;

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: delay / 1000, ease: [0.22, 1, 0.36, 1] }}
      whileHover={hoverLift ? { y: -3, transition: { duration: 0.2 } } : undefined}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function AdminCounter({ value, className = '' }) {
  const prefersReduced = useReducedMotion();
  const target = Number(value);
  const [display, setDisplay] = useState(Number.isFinite(target) ? 0 : value);

  useEffect(() => {
    if (!Number.isFinite(target) || prefersReduced) {
      setDisplay(value);
      return;
    }

    let rafId = 0;
    const duration = 900;
    const start = performance.now();

    const step = (now) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(target * eased).toLocaleString());
      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [target, value, prefersReduced]);

  return <span className={className}>{display}</span>;
}

export function AdminButton({
  children,
  loading = false,
  disabled = false,
  className = '',
  type = 'button',
  onClick,
  ...rest
}) {
  const prefersReduced = useReducedMotion();
  return (
    <motion.button
      type={type}
      disabled={disabled || loading}
      onClick={onClick}
      whileHover={!prefersReduced && !disabled && !loading ? { scale: 1.02 } : undefined}
      whileTap={!prefersReduced && !disabled && !loading ? { scale: 0.97 } : undefined}
      transition={{ duration: 0.15 }}
      className={`inline-flex items-center justify-center gap-1.5 disabled:opacity-60 ${className}`}
      {...rest}
    >
      {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
      {children}
    </motion.button>
  );
}

export function TableLoadingSkeleton({ rows = 5, cols = 4 }) {
  return (
    <div className="space-y-2.5 py-2">
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="grid gap-3 animate-pulse" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
          {Array.from({ length: cols }).map((__, c) => (
            <div key={c} className="h-9 rounded-xl bg-slate-100" />
          ))}
        </div>
      ))}
    </div>
  );
}

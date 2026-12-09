'use client';

import { useEffect, useRef, useState } from 'react';
import {
  motion,
  AnimatePresence,
  useInView,
  useMotionValue,
  useSpring,
  useTransform,
  useReducedMotion,
} from 'framer-motion';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export function SmoothScrollProvider({ children }) {
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    if (prefersReduced) return;
    const lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.5,
    });

    lenis.on('scroll', ScrollTrigger.update);

    const raf = (time) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(raf);
      lenis.destroy();
    };
  }, [prefersReduced]);

  return children;
}

export function PageLoader({ logoUrl = '/images/school-logo.jpg', schoolName = 'RoboTech Academy' }) {
  const prefersReduced = useReducedMotion();
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (prefersReduced) return;
    if (typeof window !== 'undefined' && !sessionStorage.getItem('school_intro_seen')) {
      setShow(true);
      const timer = setTimeout(() => {
        setShow(false);
        sessionStorage.setItem('school_intro_seen', '1');
      }, 650);
      return () => clearTimeout(timer);
    }
  }, [prefersReduced]);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] } }}
          className="fixed inset-0 z-[100] bg-gradient-to-br from-[#140d36] via-[#1e1348] to-[#311e8a] flex flex-col items-center justify-center pointer-events-none"
        >
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-col items-center gap-3"
          >
            <img
              src={logoUrl}
              alt={schoolName}
              className="w-16 h-16 rounded-2xl object-cover border-2 border-[#e6f26e] shadow-2xl"
            />
            <div className="text-sm font-bold text-white tracking-wide">{schoolName}</div>
            <motion.div
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 0.5, ease: 'easeInOut' }}
              className="w-28 h-1 rounded-full bg-gradient-to-r from-[#6d4aff] via-[#17b5c8] to-[#e6f26e] origin-left"
            />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function Reveal({ children, delay = 0, direction = 'up', duration = 0.6, className = '' }) {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  const initialOffsets = {
    up: { opacity: 0, y: 26 },
    down: { opacity: 0, y: -26 },
    left: { opacity: 0, x: 32 },
    right: { opacity: 0, x: -32 },
    scale: { opacity: 0, scale: 0.94 },
    none: { opacity: 0 },
  };

  return (
    <motion.div
      initial={initialOffsets[direction] || initialOffsets.up}
      whileInView={{ opacity: 1, x: 0, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{
        duration,
        delay: delay / 1000,
        ease: [0.22, 1, 0.36, 1],
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function TiltCard({ children, className = '' }) {
  const prefersReduced = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rotateX = useSpring(useTransform(y, [-0.5, 0.5], [6, -6]), { stiffness: 260, damping: 22 });
  const rotateY = useSpring(useTransform(x, [-0.5, 0.5], [-6, 6]), { stiffness: 260, damping: 22 });

  const handleMouseMove = (e) => {
    if (prefersReduced) return;
    const rect = e.currentTarget.getBoundingClientRect();
    x.set((e.clientX - rect.left) / rect.width - 0.5);
    y.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  const handleMouseLeave = () => {
    x.set(0);
    y.set(0);
  };

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{ rotateX, rotateY, transformPerspective: 900 }}
      className={`will-change-transform ${className}`}
    >
      {children}
    </motion.div>
  );
}

export function AnimatedCounter({ value, className = '' }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount: 0.4 });
  const prefersReduced = useReducedMotion();
  const raw = String(value ?? '');
  const match = raw.match(/^([^0-9.-]*)([0-9,.]+)(.*)$/);
  const [display, setDisplay] = useState(raw);

  useEffect(() => {
    if (!inView || !match || prefersReduced) {
      setDisplay(raw);
      return;
    }

    const prefix = match[1] || '';
    const numStr = match[2].replace(/,/g, '');
    const suffix = match[3] || '';
    const target = parseFloat(numStr);
    const decimals = numStr.includes('.') ? numStr.split('.')[1].length : 0;
    const hasComma = match[2].includes(',');

    if (Number.isNaN(target)) {
      setDisplay(raw);
      return;
    }

    const obj = { val: 0 };
    const tween = gsap.to(obj, {
      val: target,
      duration: 1.5,
      ease: 'power3.out',
      onUpdate: () => {
        const formatted = decimals > 0
          ? obj.val.toFixed(decimals)
          : hasComma
            ? Math.round(obj.val).toLocaleString()
            : String(Math.round(obj.val));
        setDisplay(`${prefix}${formatted}${suffix}`);
      },
    });

    return () => tween.kill();
  }, [inView, raw, prefersReduced]);

  return (
    <span ref={ref} className={className}>
      {display}
    </span>
  );
}

export function CircularProgressRing({ percent = 95, size = 56, stroke = 5, color = '#e6f26e' }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount: 0.3 });
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;

  return (
    <svg ref={ref} width={size} height={size} className="-rotate-90 shrink-0">
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke="rgba(255,255,255,0.14)"
        strokeWidth={stroke}
      />
      <motion.circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke={color}
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={circumference}
        initial={{ strokeDashoffset: circumference }}
        animate={inView ? { strokeDashoffset: circumference * (1 - Math.min(100, Math.max(0, percent)) / 100) } : {}}
        transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1] }}
      />
    </svg>
  );
}

export function FloatingEducationShapes() {
  const prefersReduced = useReducedMotion();
  if (prefersReduced) return null;

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {/* Graduation Cap SVG */}
      <motion.svg
        animate={{ y: [0, -14, 0], rotate: [-4, 4, -4] }}
        transition={{ duration: 6.5, repeat: Infinity, ease: 'easeInOut' }}
        viewBox="0 0 64 64"
        className="hidden md:block absolute top-14 right-[10%] w-14 h-14 text-[#e6f26e]/25"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
      >
        <path d="M32 10L6 22l26 12 26-12L32 10z" />
        <path d="M16 27v14c0 5 7 9 16 9s16-4 16-9V27" />
        <path d="M54 24v16" />
      </motion.svg>

      {/* Open Book SVG */}
      <motion.svg
        animate={{ y: [0, 12, 0], rotate: [3, -3, 3] }}
        transition={{ duration: 7.5, repeat: Infinity, ease: 'easeInOut', delay: 1 }}
        viewBox="0 0 64 64"
        className="hidden md:block absolute bottom-16 left-[6%] w-12 h-12 text-[#17b5c8]/25"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
      >
        <path d="M32 18c-6-4-16-4-22 0v30c6-4 16-4 22 0 6-4 16-4 22 0V18c-6-4-16-4-22 0z" />
        <path d="M32 18v30" />
      </motion.svg>

      {/* Atom / STEM Orbit SVG */}
      <motion.svg
        animate={{ rotate: [0, 360] }}
        transition={{ duration: 28, repeat: Infinity, ease: 'linear' }}
        viewBox="0 0 64 64"
        className="hidden lg:block absolute top-1/2 right-[34%] w-16 h-16 text-[#6d4aff]/25"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
      >
        <ellipse cx="32" cy="32" rx="24" ry="9" transform="rotate(30 32 32)" />
        <ellipse cx="32" cy="32" rx="24" ry="9" transform="rotate(-30 32 32)" />
        <ellipse cx="32" cy="32" rx="24" ry="9" transform="rotate(90 32 32)" />
        <circle cx="32" cy="32" r="3" fill="currentColor" />
      </motion.svg>
    </div>
  );
}

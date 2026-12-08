'use client';

import React, { useEffect, useRef } from 'react';
import { motion, useSpring } from 'motion/react';

interface HairlineSpringNumberProps {
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  className?: string;
  'data-testid'?: string;
}

/**
 * Hairline rolling tabular number powered by Motion spring physics.
 * Updates DOM text directly without causing per-frame React re-renders.
 */
export function HairlineSpringNumber({
  value,
  decimals = 0,
  prefix = '',
  suffix = '',
  className,
  'data-testid': testId,
}: HairlineSpringNumberProps) {
  const spanRef = useRef<HTMLSpanElement>(null);
  const spring = useSpring(value, { stiffness: 260, damping: 28, mass: 0.6 });

  useEffect(() => {
    spring.set(value);
  }, [spring, value]);

  useEffect(() => {
    const unsubscribe = spring.on('change', (latest) => {
      if (spanRef.current) {
        const formatted =
          decimals > 0 ? latest.toFixed(decimals) : String(Math.round(latest));
        spanRef.current.textContent = `${prefix}${formatted}${suffix}`;
      }
    });
    return unsubscribe;
  }, [spring, decimals, prefix, suffix]);

  const initialFormatted =
    decimals > 0 ? value.toFixed(decimals) : String(Math.round(value));

  return (
    <span ref={spanRef} data-testid={testId} className={`tabular-nums ${className ?? ''}`}>
      {prefix}
      {initialFormatted}
      {suffix}
    </span>
  );
}

export interface SegmentedOption<T extends string | number> {
  value: T;
  label: string;
  icon?: React.ReactNode;
}

interface HairlineSegmentedControlProps<T extends string | number> {
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (next: T) => void;
  layoutId: string;
  ariaLabel: string;
  fullWidth?: boolean;
  mono?: boolean;
}

/**
 * Hairline precision segmented control with a shared-layout spring indicator pill.
 */
export function HairlineSegmentedControl<T extends string | number>({
  options,
  value,
  onChange,
  layoutId,
  ariaLabel,
  fullWidth = false,
  mono = false,
}: HairlineSegmentedControlProps<T>) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className={`inline-flex items-center gap-1 p-1 rounded-[var(--radius-md)] bg-[var(--surface-subtle)] border-[1.5px] border-[var(--border-ink)] ${
        fullWidth ? 'w-full' : 'flex-wrap'
      }`}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={String(opt.value)}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(opt.value)}
            className={`relative px-3 py-1.5 text-xs font-bold rounded-[var(--radius-sm)] transition-colors whitespace-nowrap select-none min-h-[34px] ${
              fullWidth ? 'flex-1 justify-center' : ''
            } ${mono ? 'font-mono tabular-nums' : ''} inline-flex items-center gap-1.5 ${
              active
                ? 'text-[var(--ink-primary)]'
                : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
            }`}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={{ type: 'spring', stiffness: 440, damping: 30 }}
                className="absolute inset-0 rounded-[var(--radius-sm)] bg-[var(--surface-card)] border-[1.5px] border-[var(--border-ink)] shadow-[1.5px_1.5px_0_#161922]"
                aria-hidden="true"
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-1.5">
              {opt.icon}
              <span>{opt.label}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

/**
 * Hairline SVG path-draw checkmark for tactile completion moments.
 */
export function HairlineCheckDraw({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <motion.circle
        cx="12"
        cy="12"
        r="9.5"
        stroke="currentColor"
        strokeWidth="2"
        initial={{ pathLength: 0, opacity: 0.4 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
      />
      <motion.path
        d="M8.2 12.4L10.9 15L16.2 9.4"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.28, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
      />
    </svg>
  );
}

const BURST_PARTICLES = [
  { x: -24, y: -18, color: 'var(--sage-primary)', size: 6 },
  { x: 24, y: -20, color: 'var(--coral-primary)', size: 6 },
  { x: -30, y: 4, color: 'var(--accent-primary)', size: 5 },
  { x: 30, y: 6, color: 'var(--sand-primary)', size: 5 },
  { x: -12, y: -26, color: 'var(--sand-primary)', size: 4 },
  { x: 14, y: -25, color: 'var(--sage-primary)', size: 4 },
];

/**
 * Subtle, non-distracting Soft Botanical micro-spark burst on passing tests or solving a lab.
 */
export function HairlineCelebrationBurst({ active }: { active: boolean }) {
  if (!active) return null;
  return (
    <span className="pointer-events-none relative inline-block w-0 h-0 align-middle" aria-hidden="true">
      {BURST_PARTICLES.map((p, idx) => (
        <motion.span
          key={idx}
          initial={{ x: 0, y: 0, scale: 0, opacity: 1 }}
          animate={{ x: p.x, y: p.y, scale: [0, 1.15, 0.7], opacity: [1, 1, 0] }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1], delay: idx * 0.02 }}
          style={{
            position: 'absolute',
            width: p.size,
            height: p.size,
            borderRadius: 999,
            backgroundColor: p.color,
          }}
        />
      ))}
    </span>
  );
}

interface HairlineProgressRingProps {
  percent: number;
  size?: number;
  strokeWidth?: number;
  color?: string;
  trackColor?: string;
}

/**
 * Spring-animated circular SVG progress ring for Course Progress & mastery milestones.
 */
export function HairlineProgressRing({
  percent,
  size = 44,
  strokeWidth = 4.5,
  color = 'var(--sage-primary)',
  trackColor = 'var(--surface-subtle)',
}: HairlineProgressRingProps) {
  const clamped = Math.max(0, Math.min(100, percent));
  const radius = (size - strokeWidth) / 2;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      className="-rotate-90 shrink-0"
      aria-hidden="true"
    >
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke={trackColor}
        strokeWidth={strokeWidth}
      />
      <motion.circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: clamped / 100 }}
        transition={{ type: 'spring', stiffness: 220, damping: 28 }}
      />
    </svg>
  );
}


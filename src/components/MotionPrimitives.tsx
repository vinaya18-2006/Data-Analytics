import React, { useEffect, useState } from 'react';
import { motion, useSpring } from 'motion/react';

interface AnimatedMetricProps {
  value: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  className?: string;
}

export function AnimatedMetric({
  value,
  prefix = '',
  suffix = '',
  decimals = 0,
  className = '',
}: AnimatedMetricProps) {
  const spring = useSpring(value, { stiffness: 220, damping: 28, mass: 0.7 });
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    spring.set(value);
  }, [spring, value]);

  useEffect(() => {
    return spring.on('change', (latest) => {
      setDisplay(latest);
    });
  }, [spring]);

  const formatted =
    decimals > 0
      ? display.toFixed(decimals)
      : Math.round(display).toLocaleString();

  return (
    <span className={`font-mono tabular-nums ${className}`}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}

interface SegmentedOption<T extends string> {
  id: T;
  label: string;
}

interface SegmentedTabsProps<T extends string> {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  layoutId: string;
}

export function SegmentedTabs<T extends string>({
  options,
  value,
  onChange,
  layoutId,
}: SegmentedTabsProps<T>) {
  return (
    <div className="inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-lg bg-slate-100 p-1">
      {options.map((opt) => {
        const active = opt.id === value;
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => onChange(opt.id)}
            className={`relative rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              active ? 'text-slate-900' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={{ type: 'spring', stiffness: 480, damping: 35 }}
                className="absolute inset-0 rounded-md bg-white shadow-xs"
              />
            )}
            <span className="relative z-10">{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export function ProjectSparkline({ projectId }: { projectId: string }) {
  // Lightweight, domain-authentic animated SVG data preview per project
  switch (projectId) {
    case 'l1-p1-retail-eda':
      return (
        <svg viewBox="0 0 180 44" className="h-11 w-full overflow-visible" aria-hidden="true">
          <motion.path
            d="M4 34 L24 31 L44 27 L64 29 L84 23 L104 25 L124 19 L144 13 L164 8 L176 5"
            fill="none"
            stroke="#1d4ed8"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{ pathLength: 0, opacity: 0.4 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
          />
          <motion.circle
            cx="176"
            cy="5"
            r="3"
            fill="#1d4ed8"
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.55, duration: 0.2 }}
          />
        </svg>
      );

    case 'l1-p2-customer-seg':
      return (
        <svg viewBox="0 0 180 44" className="h-11 w-full" aria-hidden="true">
          {[
            { cx: 26, cy: 14, c: '#1d4ed8' },
            { cx: 36, cy: 19, c: '#1d4ed8' },
            { cx: 22, cy: 23, c: '#1d4ed8' },
            { cx: 78, cy: 28, c: '#0f766e' },
            { cx: 88, cy: 24, c: '#0f766e' },
            { cx: 95, cy: 33, c: '#0f766e' },
            { cx: 132, cy: 12, c: '#d97706' },
            { cx: 144, cy: 16, c: '#d97706' },
            { cx: 160, cy: 31, c: '#dc2626' },
            { cx: 168, cy: 26, c: '#dc2626' },
          ].map((pt, i) => (
            <motion.circle
              key={i}
              cx={pt.cx}
              cy={pt.cy}
              r="3.2"
              fill={pt.c}
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 0.9 }}
              transition={{ delay: i * 0.04, duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            />
          ))}
        </svg>
      );

    case 'l1-p3-data-cleaning':
      return (
        <svg viewBox="0 0 180 44" className="h-11 w-full" aria-hidden="true">
          {[
            { x: 10, h: 16, fill: '#cbd5e1' },
            { x: 34, h: 32, fill: '#1d4ed8' },
            { x: 66, h: 12, fill: '#cbd5e1' },
            { x: 90, h: 36, fill: '#16a34a' },
            { x: 122, h: 20, fill: '#cbd5e1' },
            { x: 146, h: 34, fill: '#1d4ed8' },
          ].map((b, i) => (
            <motion.rect
              key={i}
              x={b.x}
              y={40 - b.h}
              width="16"
              height={b.h}
              rx="3"
              fill={b.fill}
              initial={{ scaleY: 0 }}
              animate={{ scaleY: 1 }}
              style={{ transformOrigin: 'bottom' }}
              transition={{ delay: i * 0.05, duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            />
          ))}
        </svg>
      );

    case 'l1-p4-sentiment':
      return (
        <svg viewBox="0 0 180 44" className="h-11 w-full" aria-hidden="true">
          {[
            { y: 6, w: 132, fill: '#16a34a' },
            { y: 18, w: 74, fill: '#64748b' },
            { y: 30, w: 82, fill: '#dc2626' },
          ].map((row, i) => (
            <motion.rect
              key={i}
              x="6"
              y={row.y}
              height="8"
              width={row.w}
              rx="3"
              fill={row.fill}
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              style={{ transformOrigin: 'left' }}
              transition={{ delay: i * 0.08, duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            />
          ))}
        </svg>
      );

    case 'l2-p1-house-prices':
      return (
        <svg viewBox="0 0 180 44" className="h-11 w-full overflow-visible" aria-hidden="true">
          <motion.line
            x1="8"
            y1="38"
            x2="172"
            y2="6"
            stroke="#1d4ed8"
            strokeWidth="2"
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          />
          {[
            [24, 34],
            [48, 31],
            [72, 24],
            [98, 22],
            [126, 13],
            [154, 11],
          ].map(([cx, cy], i) => (
            <motion.circle
              key={i}
              cx={cx}
              cy={cy}
              r="2.8"
              fill="#0f766e"
              initial={{ opacity: 0, scale: 0 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.12 + i * 0.05, duration: 0.2 }}
            />
          ))}
        </svg>
      );

    case 'l2-p2-wine-quality':
      return (
        <svg viewBox="0 0 180 44" className="h-11 w-full" aria-hidden="true">
          {[5, 11, 36, 33, 18, 6].map((h, i) => (
            <motion.rect
              key={i}
              x={14 + i * 26}
              y={40 - h}
              width="18"
              height={h}
              rx="3"
              fill={i === 2 || i === 3 ? '#1d4ed8' : '#94a3b8'}
              initial={{ scaleY: 0 }}
              animate={{ scaleY: 1 }}
              style={{ transformOrigin: 'bottom' }}
              transition={{ delay: i * 0.05, duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            />
          ))}
        </svg>
      );

    case 'l2-p3-fraud-detection':
      return (
        <svg viewBox="0 0 180 44" className="h-11 w-full overflow-visible" aria-hidden="true">
          <line x1="8" y1="38" x2="172" y2="6" stroke="#cbd5e1" strokeWidth="1.2" strokeDasharray="3 3" />
          <motion.path
            d="M8 38 C 16 14, 42 7, 172 6"
            fill="none"
            stroke="#dc2626"
            strokeWidth="2.2"
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
          />
        </svg>
      );

    case 'l2-p4-play-store':
      return (
        <svg viewBox="0 0 180 44" className="h-11 w-full" aria-hidden="true">
          {[36, 28, 25, 19, 17, 14, 11].map((h, i) => (
            <motion.rect
              key={i}
              x={8 + i * 24}
              y={40 - h}
              width="16"
              height={h}
              rx="3"
              fill={i < 2 ? '#0f766e' : '#1d4ed8'}
              initial={{ scaleY: 0 }}
              animate={{ scaleY: 1 }}
              style={{ transformOrigin: 'bottom' }}
              transition={{ delay: i * 0.045, duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            />
          ))}
        </svg>
      );

    default:
      return (
        <svg viewBox="0 0 180 44" className="h-11 w-full" aria-hidden="true">
          {[148, 120, 96, 68].map((w, i) => (
            <motion.rect
              key={i}
              x="6"
              y={5 + i * 9.5}
              width={w}
              height="6"
              rx="2.5"
              fill={i === 0 ? '#1d4ed8' : '#64748b'}
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              style={{ transformOrigin: 'left' }}
              transition={{ delay: i * 0.06, duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            />
          ))}
        </svg>
      );
  }
}

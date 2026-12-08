'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { motion } from 'motion/react';
import { SimulationKind } from '@/lib/types';
import {
  RotateCcw,
  StepForward,
  FlaskConical,
  Sparkles,
  Play,
  Pause,
  MousePointerClick,
} from 'lucide-react';
import {
  HairlineSpringNumber,
  HairlineSegmentedControl,
  HairlineCheckDraw,
  HairlineCelebrationBurst,
} from './HairlinePrimitives';

interface InteractiveLabProps {
  kind: SimulationKind;
  title: string;
  caption: string;
}

interface RegressionPoint {
  id: string;
  x: number;
  y: number;
  custom?: boolean;
}

const DEFAULT_REGRESSION_POINTS: RegressionPoint[] = [
  { id: 'r1', x: 1, y: 2.6 },
  { id: 'r2', x: 2, y: 4.1 },
  { id: 'r3', x: 3, y: 5.2 },
  { id: 'r4', x: 4, y: 7.3 },
  { id: 'r5', x: 5, y: 8.6 },
  { id: 'r6', x: 6, y: 10.1 },
];

interface BoundaryPoint {
  id: string;
  x: number;
  y: number;
  cls: 0 | 1;
  custom?: boolean;
}

const DEFAULT_BOUNDARY_POINTS: BoundaryPoint[] = [
  { id: 'b1', x: 1.5, y: 2.2, cls: 0 },
  { id: 'b2', x: 2.1, y: 3.1, cls: 0 },
  { id: 'b3', x: 2.8, y: 1.8, cls: 0 },
  { id: 'b4', x: 3.4, y: 2.7, cls: 0 },
  { id: 'b5', x: 3.9, y: 4.1, cls: 0 },
  { id: 'b6', x: 4.4, y: 2.3, cls: 0 },
  { id: 'b7', x: 4.8, y: 6.4, cls: 1 },
  { id: 'b8', x: 5.5, y: 5.3, cls: 1 },
  { id: 'b9', x: 6.1, y: 7.5, cls: 1 },
  { id: 'b10', x: 6.8, y: 6.1, cls: 1 },
  { id: 'b11', x: 7.4, y: 8.2, cls: 1 },
  { id: 'b12', x: 8.0, y: 6.9, cls: 1 },
];

function computeOlsFit(points: RegressionPoint[]): { slope: number; intercept: number } {
  const n = points.length;
  if (n < 2) return { slope: 1.5, intercept: 1.0 };
  const meanX = points.reduce((s, p) => s + p.x, 0) / n;
  const meanY = points.reduce((s, p) => s + p.y, 0) / n;
  let num = 0;
  let den = 0;
  for (const p of points) {
    num += (p.x - meanX) * (p.y - meanY);
    den += (p.x - meanX) ** 2;
  }
  if (den === 0) return { slope: 0, intercept: meanY };
  const slope = Math.max(0.2, Math.min(2.5, Math.round((num / den) * 100) / 100));
  const intercept = Math.max(-1.0, Math.min(4.0, Math.round((meanY - slope * meanX) * 100) / 100));
  return { slope, intercept };
}

export function InteractiveLab({ kind, title, caption }: InteractiveLabProps) {
  return (
    <section aria-label={title} className="riso-sheet overflow-hidden">
      <div className="px-6 py-4 bg-[var(--sage-container)] border-b-[1.5px] border-[var(--border-ink)] flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-[var(--radius-sm)] bg-[var(--surface-card)] border-[1.5px] border-[var(--border-ink)] text-[var(--sage-primary)] flex items-center justify-center shrink-0">
            <FlaskConical className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h3 className="text-lg font-display font-extrabold text-[var(--ink-primary)] truncate">
              02. {title}
            </h3>
            <p className="text-xs font-semibold text-[var(--sage-ink)] max-w-[68ch] mt-0.5">
              {caption}
            </p>
          </div>
        </div>
        <span className="hidden sm:inline font-mono text-[11px] font-bold text-[var(--sage-ink)] whitespace-nowrap shrink-0">
          Interactive Drafting Lab
        </span>
      </div>

      <div className="p-6">
        {kind === 'linear-regression' && <LinearRegressionLab />}
        {kind === 'gradient-descent' && <GradientDescentLab />}
        {kind === 'neural-activation' && <NeuralActivationLab />}
        {kind === 'distribution-explorer' && <DistributionLab />}
        {kind === 'decision-boundary' && <DecisionBoundaryLab />}
        {kind === 'numpy-vectorize' && <VectorScaleLab />}
        {kind === 'python-loop-trace' && <LoopTraceLab />}
      </div>
    </section>
  );
}

function LinearRegressionLab() {
  const [points, setPoints] = useState<RegressionPoint[]>(DEFAULT_REGRESSION_POINTS);
  const [slope, setSlope] = useState(1.1);
  const [intercept, setIntercept] = useState(2.2);

  const mse = useMemo(() => {
    const sumSq = points.reduce((acc, p) => {
      const pred = slope * p.x + intercept;
      return acc + (p.y - pred) ** 2;
    }, 0);
    return sumSq / Math.max(1, points.length);
  }, [points, slope, intercept]);

  const toX = (x: number) => 44 + (x / 7) * 370;
  const toY = (y: number) => 220 - (y / 12) * 190;

  const handlePlotClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (points.length >= 12) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const svgX = ((e.clientX - rect.left) / rect.width) * 440;
    const svgY = ((e.clientY - rect.top) / rect.height) * 250;
    const x = Math.max(0.4, Math.min(6.7, ((svgX - 44) / 370) * 7));
    const y = Math.max(0.5, Math.min(11.4, ((220 - svgY) / 190) * 12));
    setPoints((prev) => [
      ...prev,
      {
        id: `custom-${prev.length + 1}`,
        x: Math.round(x * 10) / 10,
        y: Math.round(y * 10) / 10,
        custom: true,
      },
    ]);
  };

  const snapOptimal = () => {
    const fit = computeOlsFit(points);
    setSlope(fit.slope);
    setIntercept(fit.intercept);
  };

  const hasCustom = points.length > DEFAULT_REGRESSION_POINTS.length;
  const solved = mse < 0.15;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-8 riso-dot-grid border-[1.5px] border-[var(--border-ink)] rounded-[var(--radius-md)] p-4 space-y-2">
        <div className="flex items-center justify-between text-[11px] font-semibold text-[var(--ink-muted)] px-1">
          <span className="inline-flex items-center gap-1.5">
            <MousePointerClick className="w-3.5 h-3.5 text-[var(--sage-primary)]" />
            <span>Click anywhere on the plot to add points or outliers ({points.length}/12)</span>
          </span>
          {hasCustom && (
            <button
              type="button"
              onClick={() => setPoints(DEFAULT_REGRESSION_POINTS)}
              className="text-[var(--indigo-ink)] hover:underline"
            >
              Reset points
            </button>
          )}
        </div>

        <svg
          viewBox="0 0 440 250"
          onClick={handlePlotClick}
          data-testid="lab-regression-svg"
          className="w-full h-auto block cursor-crosshair select-none"
          role="img"
          aria-label={`Linear regression plot with slope ${slope.toFixed(2)}, intercept ${intercept.toFixed(2)}, and MSE ${mse.toFixed(2)}. Click to add points.`}
        >
          {[2, 4, 6, 8, 10].map((v) => (
            <g key={v}>
              <line
                x1="44"
                y1={toY(v)}
                x2="418"
                y2={toY(v)}
                stroke="var(--border-hairline)"
                strokeWidth="1"
              />
              <text
                x="34"
                y={toY(v) + 4}
                textAnchor="end"
                fontSize="10"
                fill="var(--ink-muted)"
                className="font-mono"
              >
                {v}
              </text>
            </g>
          ))}
          <line x1="44" y1="220" x2="418" y2="220" stroke="var(--border-strong)" strokeWidth="1.4" />
          <line x1="44" y1="24" x2="44" y2="220" stroke="var(--border-strong)" strokeWidth="1.4" />

          {points.map((p) => {
            const pred = slope * p.x + intercept;
            return (
              <line
                key={`res-${p.id}`}
                x1={toX(p.x)}
                y1={toY(p.y)}
                x2={toX(p.x)}
                y2={toY(pred)}
                stroke="var(--coral-primary)"
                strokeWidth="2"
                strokeDasharray="4 3"
              />
            );
          })}

          <line
            x1={toX(0)}
            y1={toY(intercept)}
            x2={toX(7)}
            y2={toY(slope * 7 + intercept)}
            stroke="var(--accent-primary)"
            strokeWidth="3"
            strokeLinecap="round"
          />

          {points.map((p) => (
            <circle
              key={`pt-${p.id}`}
              cx={toX(p.x)}
              cy={toY(p.y)}
              r={p.custom ? 6 : 5.5}
              fill={p.custom ? 'var(--coral-primary)' : 'var(--sage-primary)'}
              stroke="var(--surface-card)"
              strokeWidth="1.8"
            />
          ))}

          <text x="230" y="244" textAnchor="middle" fontSize="11" fill="var(--ink-secondary)">
            Input Feature (x)
          </text>
        </svg>
      </div>

      <div className="lg:col-span-4 space-y-5">
        <div
          className={`p-4 rounded-[var(--radius-md)] border transition-colors ${
            solved
              ? 'bg-[var(--sage-container)] border-[var(--sage-border)]'
              : 'bg-[var(--surface-canvas)] border-[var(--border-hairline)]'
          }`}
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold text-[var(--ink-muted)]">Mean Squared Error (MSE)</p>
            {solved && (
              <span className="inline-flex items-center text-[var(--sage-primary)]">
                <HairlineCelebrationBurst active={solved} />
                <HairlineCheckDraw className="w-4 h-4" />
              </span>
            )}
          </div>
          <p
            data-testid="lab-metric-value"
            className="text-2xl font-bold font-mono tabular-nums text-[var(--ink-primary)] mt-1"
          >
            <HairlineSpringNumber value={mse} decimals={3} />
          </p>
          <p className="text-xs font-semibold text-[var(--ink-secondary)] mt-1">
            {solved
              ? 'Bullseye! Those coral error lines practically vanished.'
              : 'Drag slope & intercept, or drop an outlier dot to see how squared error reacts.'}
          </p>
        </div>

        <div className="space-y-4">
          <div>
            <div className="flex items-center justify-between text-sm mb-2">
              <label htmlFor="reg-slope" className="font-bold text-[var(--ink-primary)]">
                Slope (w)
              </label>
              <span className="font-mono tabular-nums text-xs font-bold text-[var(--indigo-ink)] bg-[var(--indigo-container)] px-2 py-0.5 rounded-[var(--radius-sm)]">
                {slope.toFixed(2)}
              </span>
            </div>
            <input
              id="reg-slope"
              type="range"
              min="0.2"
              max="2.5"
              step="0.05"
              value={slope}
              onChange={(e) => setSlope(Number(e.target.value))}
              className="w-full"
            />
          </div>

          <div>
            <div className="flex items-center justify-between text-sm mb-2">
              <label htmlFor="reg-intercept" className="font-bold text-[var(--ink-primary)]">
                Intercept (b)
              </label>
              <span className="font-mono tabular-nums text-xs font-bold text-[var(--indigo-ink)] bg-[var(--indigo-container)] px-2 py-0.5 rounded-[var(--radius-sm)]">
                {intercept.toFixed(2)}
              </span>
            </div>
            <input
              id="reg-intercept"
              type="range"
              min="-1.0"
              max="4.0"
              step="0.1"
              value={intercept}
              onChange={(e) => setIntercept(Number(e.target.value))}
              className="w-full"
            />
          </div>

          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={snapOptimal}
              className="m3-btn-tactile flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-xs font-display font-medium rounded-[var(--radius-md)] bg-[var(--accent-primary)] text-[var(--ink-inverse)] hover:bg-[var(--accent-hover)] whitespace-nowrap min-h-[40px]"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Snap to Optimal Fit</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setPoints(DEFAULT_REGRESSION_POINTS);
                setSlope(1.1);
                setIntercept(2.2);
              }}
              aria-label="Reset regression parameters and points"
              className="m3-btn-tactile inline-flex items-center justify-center px-3 py-2.5 text-xs font-semibold rounded-[var(--radius-md)] border border-[var(--border-hairline)] bg-[var(--surface-card)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] min-h-[40px]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function GradientDescentLab() {
  const [lr, setLr] = useState(0.2);
  const [history, setHistory] = useState<number[]>([-2.4]);
  const [autoRunning, setAutoRunning] = useState(false);
  const autoStepsRef = React.useRef(0);
  const latestWRef = React.useRef(-2.4);

  const currentW = history[history.length - 1];
  const loss = (w: number) => (w - 1.5) ** 2 + 0.8;
  const grad = (w: number) => 2 * (w - 1.5);

  useEffect(() => {
    latestWRef.current = currentW;
  }, [currentW]);

  const stepForward = () => {
    setHistory((prev) => {
      const w = prev[prev.length - 1];
      const next = Math.max(-3.8, Math.min(6.8, w - lr * grad(w)));
      latestWRef.current = next;
      return [...prev.slice(-14), next];
    });
  };

  useEffect(() => {
    if (!autoRunning) {
      autoStepsRef.current = 0;
      return;
    }
    const timer = window.setInterval(() => {
      const w = latestWRef.current;
      if (Math.abs(w - 1.5) < 0.03 || autoStepsRef.current >= 24) {
        setAutoRunning(false);
        return;
      }
      autoStepsRef.current += 1;
      const next = Math.max(-3.8, Math.min(6.8, w - lr * (2 * (w - 1.5))));
      latestWRef.current = next;
      setHistory((prev) => [...prev.slice(-14), next]);
      if (Math.abs(next - 1.5) < 0.03 || autoStepsRef.current >= 24) {
        setAutoRunning(false);
      }
    }, 340);
    return () => window.clearInterval(timer);
  }, [autoRunning, lr]);

  const reset = () => {
    autoStepsRef.current = 0;
    latestWRef.current = -2.4;
    setAutoRunning(false);
    setHistory([-2.4]);
  };

  const toX = (w: number) => 44 + ((w + 3.5) / 10) * 370;
  const toY = (l: number) => 216 - Math.min(28, l) * 6.8;

  const handleCurveClick = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const svgX = ((e.clientX - rect.left) / rect.width) * 440;
    const droppedW = Math.max(-3.2, Math.min(6.2, ((svgX - 44) / 370) * 10 - 3.5));
    setAutoRunning(false);
    setHistory([Math.round(droppedW * 100) / 100]);
  };

  const curvePath = useMemo(() => {
    const pts: string[] = [];
    for (let w = -3.5; w <= 6.5; w += 0.2) {
      pts.push(`${pts.length === 0 ? 'M' : 'L'} ${toX(w).toFixed(1)} ${toY(loss(w)).toFixed(1)}`);
    }
    return pts.join(' ');
  }, []);

  const currentLoss = loss(currentW);
  const currentGrad = grad(currentW);
  const converged = Math.abs(currentW - 1.5) < 0.08;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-8 bg-[var(--surface-canvas)] border border-[var(--border-hairline)] rounded-[var(--radius-md)] p-3.5 space-y-2">
        <div className="flex items-center justify-between text-[11px] font-semibold text-[var(--ink-muted)] px-1">
          <span className="inline-flex items-center gap-1.5">
            <MousePointerClick className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
            <span>Click anywhere on the curve to drop weight w at a new starting spot</span>
          </span>
        </div>

        <svg
          viewBox="0 0 440 250"
          onClick={handleCurveClick}
          data-testid="lab-gd-svg"
          className="w-full h-auto block cursor-pointer select-none"
          role="img"
          aria-label={`Gradient descent loss curve at weight ${currentW.toFixed(2)} and loss ${currentLoss.toFixed(2)}. Click curve to reposition weight.`}
        >
          <line x1="44" y1="216" x2="418" y2="216" stroke="var(--border-strong)" strokeWidth="1.4" />
          <line x1="44" y1="22" x2="44" y2="216" stroke="var(--border-strong)" strokeWidth="1.4" />
          <path d={curvePath} fill="none" stroke="var(--ink-secondary)" strokeWidth="2.4" />

          <line
            x1={toX(1.5)}
            y1={toY(0.8)}
            x2={toX(1.5)}
            y2="216"
            stroke="var(--sage-primary)"
            strokeWidth="1.6"
            strokeDasharray="4 3"
          />
          <text
            x={toX(1.5)}
            y="234"
            textAnchor="middle"
            fontSize="10"
            fill="var(--sage-ink)"
            className="font-mono font-bold"
          >
            valley (w=1.5)
          </text>

          {history.map((w, idx) => {
            if (idx === 0) return null;
            const prevW = history[idx - 1];
            return (
              <line
                key={`step-${idx}`}
                x1={toX(prevW)}
                y1={toY(loss(prevW))}
                x2={toX(w)}
                y2={toY(loss(w))}
                stroke="var(--coral-primary)"
                strokeWidth="2"
                strokeOpacity="0.75"
              />
            );
          })}

          {history.map((w, idx) => (
            <circle
              key={`dot-${idx}`}
              cx={toX(w)}
              cy={toY(loss(w))}
              r={idx === history.length - 1 ? 6.5 : 3.5}
              fill={idx === history.length - 1 ? 'var(--accent-primary)' : 'var(--coral-primary)'}
              stroke="var(--surface-card)"
              strokeWidth={idx === history.length - 1 ? '2' : '1'}
            />
          ))}
        </svg>
      </div>

      <div className="lg:col-span-4 space-y-4">
        <div
          className={`p-4 rounded-[var(--radius-md)] border space-y-1.5 transition-colors ${
            converged
              ? 'bg-[var(--sage-container)] border-[var(--sage-border)]'
              : 'bg-[var(--surface-canvas)] border-[var(--border-hairline)]'
          }`}
        >
          <div className="flex justify-between items-center text-xs font-bold text-[var(--ink-muted)]">
            <span>Step {history.length - 1}</span>
            <span className="inline-flex items-center gap-1">
              {converged && (
                <span className="text-[var(--sage-primary)]">
                  <HairlineCheckDraw className="w-4 h-4" />
                </span>
              )}
              <span>Target w = 1.50</span>
            </span>
          </div>
          <div className="grid grid-cols-2 gap-3 pt-1">
            <div>
              <p className="text-xs text-[var(--ink-muted)]">Weight (w)</p>
              <p
                data-testid="lab-metric-value"
                className="text-xl font-bold font-mono tabular-nums text-[var(--ink-primary)]"
              >
                <HairlineSpringNumber value={currentW} decimals={2} />
              </p>
            </div>
            <div>
              <p className="text-xs text-[var(--ink-muted)]">Loss</p>
              <p className="text-xl font-bold font-mono tabular-nums text-[var(--ink-primary)]">
                <HairlineSpringNumber value={currentLoss} decimals={2} />
              </p>
            </div>
          </div>
          <p className="text-xs text-[var(--indigo-ink)] font-semibold pt-1 font-mono tabular-nums">
            gradient = {currentGrad.toFixed(2)}
          </p>
          <p className="text-xs text-[var(--ink-secondary)]">
            {lr >= 1.0
              ? 'Whoa! Learning rate ≥ 1.0 bounces past the valley floor.'
              : converged
              ? 'Landed right inside the valley floor!'
              : 'Tap Step or Auto-Play to watch w roll downhill.'}
          </p>
        </div>

        <div>
          <div className="flex items-center justify-between text-sm mb-2">
            <label htmlFor="gd-lr" className="font-bold text-[var(--ink-primary)]">
              Learning rate (α)
            </label>
            <span className="font-mono tabular-nums text-xs font-bold text-[var(--indigo-ink)] bg-[var(--indigo-container)] px-2 py-0.5 rounded-[var(--radius-sm)]">
              {lr.toFixed(2)}
            </span>
          </div>
          <input
            id="gd-lr"
            type="range"
            min="0.05"
            max="1.10"
            step="0.05"
            value={lr}
            onChange={(e) => setLr(Number(e.target.value))}
            className="w-full"
          />
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setAutoRunning((v) => !v)}
            data-testid="gd-autoplay-btn"
            className={`m3-btn-tactile flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-display font-medium rounded-[var(--radius-md)] whitespace-nowrap min-h-[40px] ${
              autoRunning
                ? 'bg-[var(--coral-primary)] text-[var(--ink-inverse)]'
                : 'bg-[var(--sage-primary)] text-[var(--ink-inverse)] hover:opacity-95'
            }`}
          >
            {autoRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{autoRunning ? 'Pause' : 'Auto-Play'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setAutoRunning(false);
              stepForward();
            }}
            className="m3-btn-tactile inline-flex items-center justify-center gap-1 px-3 py-2.5 text-xs font-display font-medium rounded-[var(--radius-md)] bg-[var(--accent-primary)] text-[var(--ink-inverse)] hover:bg-[var(--accent-hover)] whitespace-nowrap min-h-[40px]"
          >
            <StepForward className="w-3.5 h-3.5" />
            <span>Step</span>
          </button>
          <button
            type="button"
            onClick={reset}
            aria-label="Reset gradient descent"
            className="m3-btn-tactile inline-flex items-center justify-center px-3 py-2.5 text-xs font-semibold rounded-[var(--radius-md)] border border-[var(--border-hairline)] bg-[var(--surface-card)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] min-h-[40px]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}

const ACTIVATION_OPTIONS = [
  { value: 'relu', label: 'ReLU' },
  { value: 'sigmoid', label: 'Sigmoid' },
  { value: 'tanh', label: 'Tanh' },
] as const;

function NeuralActivationLab() {
  const [fn, setFn] = useState<'relu' | 'sigmoid' | 'tanh'>('relu');
  const [inputX, setInputX] = useState(1.2);

  const evaluate = (x: number) => {
    if (fn === 'relu') return Math.max(0, x);
    if (fn === 'sigmoid') return 1 / (1 + Math.exp(-x));
    return Math.tanh(x);
  };

  const derivative = (x: number) => {
    if (fn === 'relu') return x > 0 ? 1 : 0;
    if (fn === 'sigmoid') {
      const s = 1 / (1 + Math.exp(-x));
      return s * (1 - s);
    }
    const t = Math.tanh(x);
    return 1 - t * t;
  };

  const toX = (x: number) => 220 + (x / 5) * 180;
  const toY = (y: number) => {
    if (fn === 'relu') return 205 - (y / 5) * 165;
    if (fn === 'sigmoid') return 205 - y * 165;
    return 125 - y * 80;
  };

  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const svgX = ((e.clientX - rect.left) / rect.width) * 440;
    const x = Math.max(-4.5, Math.min(4.5, ((svgX - 220) / 180) * 5));
    setInputX(Math.round(x * 10) / 10);
  };

  const path = useMemo(() => {
    const evalFn = (x: number) => {
      if (fn === 'relu') return Math.max(0, x);
      if (fn === 'sigmoid') return 1 / (1 + Math.exp(-x));
      return Math.tanh(x);
    };
    const mapY = (y: number) => {
      if (fn === 'relu') return 205 - (y / 5) * 165;
      if (fn === 'sigmoid') return 205 - y * 165;
      return 125 - y * 80;
    };
    const pts: string[] = [];
    for (let x = -5; x <= 5; x += 0.2) {
      const px = 220 + (x / 5) * 180;
      pts.push(`${pts.length === 0 ? 'M' : 'L'} ${px.toFixed(1)} ${mapY(evalFn(x)).toFixed(1)}`);
    }
    return pts.join(' ');
  }, [fn]);

  const yVal = evaluate(inputX);
  const slopeVal = derivative(inputX);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-8 bg-[var(--surface-canvas)] border border-[var(--border-hairline)] rounded-[var(--radius-md)] p-3.5 space-y-2">
        <div className="text-[11px] font-semibold text-[var(--ink-muted)] px-1 inline-flex items-center gap-1.5">
          <MousePointerClick className="w-3.5 h-3.5 text-[var(--coral-primary)]" />
          <span>Click anywhere along the curve to probe f(x) and its gradient</span>
        </div>
        <svg
          viewBox="0 0 440 240"
          onClick={handleSvgClick}
          className="w-full h-auto block cursor-pointer select-none"
          role="img"
          aria-label={`${fn} activation plot. Click to move input x.`}
        >
          <line x1="40" y1={toY(0)} x2="405" y2={toY(0)} stroke="var(--border-strong)" strokeWidth="1.2" />
          <line x1="220" y1="24" x2="220" y2="220" stroke="var(--border-strong)" strokeWidth="1.2" />
          <path d={path} fill="none" stroke="var(--accent-primary)" strokeWidth="3" strokeLinecap="round" />
          <line
            x1={toX(inputX)}
            y1={toY(0)}
            x2={toX(inputX)}
            y2={toY(yVal)}
            stroke="var(--coral-primary)"
            strokeWidth="1.6"
            strokeDasharray="4 3"
          />
          <circle
            cx={toX(inputX)}
            cy={toY(yVal)}
            r="6.5"
            fill="var(--coral-primary)"
            stroke="var(--surface-card)"
            strokeWidth="2"
          />
        </svg>
      </div>

      <div className="lg:col-span-4 space-y-4">
        <HairlineSegmentedControl
          options={ACTIVATION_OPTIONS}
          value={fn}
          onChange={setFn}
          layoutId="neural-act-tab"
          ariaLabel="Select activation function"
          fullWidth
        />

        <div className="p-4 rounded-[var(--radius-md)] bg-[var(--surface-canvas)] border border-[var(--border-hairline)] grid grid-cols-2 gap-3">
          <div>
            <p className="text-xs font-bold text-[var(--ink-muted)]">Output f(x)</p>
            <p
              data-testid="lab-metric-value"
              className="text-xl font-bold font-mono tabular-nums text-[var(--ink-primary)]"
            >
              <HairlineSpringNumber value={yVal} decimals={3} />
            </p>
          </div>
          <div>
            <p className="text-xs font-bold text-[var(--ink-muted)]">Local Gradient</p>
            <p className="text-xl font-bold font-mono tabular-nums text-[var(--ink-primary)]">
              <HairlineSpringNumber value={slopeVal} decimals={3} />
            </p>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between text-sm mb-2">
            <label htmlFor="act-x" className="font-bold text-[var(--ink-primary)]">
              Pre-activation input (x)
            </label>
            <span className="font-mono tabular-nums text-xs font-bold text-[var(--indigo-ink)] bg-[var(--indigo-container)] px-2 py-0.5 rounded-[var(--radius-sm)]">
              {inputX.toFixed(1)}
            </span>
          </div>
          <input
            id="act-x"
            type="range"
            min="-4.5"
            max="4.5"
            step="0.1"
            value={inputX}
            onChange={(e) => setInputX(Number(e.target.value))}
            className="w-full"
          />
        </div>
      </div>
    </div>
  );
}

function DistributionLab() {
  const [mean, setMean] = useState(50);
  const [std, setStd] = useState(12);
  const [probe, setProbe] = useState(68);

  const zScore = (probe - mean) / std;
  const pdf = (x: number) =>
    (1 / (std * Math.sqrt(2 * Math.PI))) * Math.exp(-0.5 * ((x - mean) / std) ** 2);

  const maxPdf = pdf(mean);
  const toX = (x: number) => 36 + (x / 100) * 370;
  const toY = (y: number) => 210 - (y / Math.max(0.01, maxPdf)) * 165;

  const handleBellClick = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const svgX = ((e.clientX - rect.left) / rect.width) * 440;
    const nextProbe = Math.round(Math.max(5, Math.min(95, ((svgX - 36) / 370) * 100)));
    setProbe(nextProbe);
  };

  const curvePath = useMemo(() => {
    const calcPdf = (x: number) =>
      (1 / (std * Math.sqrt(2 * Math.PI))) * Math.exp(-0.5 * ((x - mean) / std) ** 2);
    const peak = Math.max(0.01, calcPdf(mean));
    const pts: string[] = [];
    for (let x = 0; x <= 100; x += 2) {
      const px = 36 + (x / 100) * 370;
      const py = 210 - (calcPdf(x) / peak) * 165;
      pts.push(`${pts.length === 0 ? 'M' : 'L'} ${px.toFixed(1)} ${py.toFixed(1)}`);
    }
    return pts.join(' ');
  }, [mean, std]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-8 bg-[var(--surface-canvas)] border border-[var(--border-hairline)] rounded-[var(--radius-md)] p-3.5 space-y-2">
        <div className="text-[11px] font-semibold text-[var(--ink-muted)] px-1 inline-flex items-center gap-1.5">
          <MousePointerClick className="w-3.5 h-3.5 text-[var(--sage-primary)]" />
          <span>Click anywhere on the bell curve to move the coral probe pin</span>
        </div>
        <svg
          viewBox="0 0 440 240"
          onClick={handleBellClick}
          className="w-full h-auto block cursor-pointer select-none"
          role="img"
          aria-label="Normal distribution curve. Click to move probe value."
        >
          <line x1="36" y1="210" x2="406" y2="210" stroke="var(--border-strong)" strokeWidth="1.4" />
          <line
            x1={toX(mean)}
            y1="40"
            x2={toX(mean)}
            y2="210"
            stroke="var(--sand-primary)"
            strokeWidth="1.5"
            strokeDasharray="4 3"
          />
          <path d={curvePath} fill="none" stroke="var(--sage-primary)" strokeWidth="2.8" strokeLinecap="round" />
          <line
            x1={toX(probe)}
            y1={toY(pdf(probe))}
            x2={toX(probe)}
            y2="210"
            stroke="var(--coral-primary)"
            strokeWidth="2.4"
          />
          <circle
            cx={toX(probe)}
            cy={toY(pdf(probe))}
            r="6"
            fill="var(--coral-primary)"
            stroke="var(--surface-card)"
            strokeWidth="2"
          />
          <text x={toX(mean)} y="228" textAnchor="middle" fontSize="10" fill="var(--sand-ink)" className="font-mono font-bold">
            μ = {mean}
          </text>
        </svg>
      </div>

      <div className="lg:col-span-4 space-y-4">
        <div className="p-4 rounded-[var(--radius-md)] bg-[var(--surface-canvas)] border border-[var(--border-hairline)]">
          <p className="text-xs font-bold text-[var(--ink-muted)]">Standardized Z-Score</p>
          <p
            data-testid="lab-metric-value"
            className="text-2xl font-bold font-mono tabular-nums text-[var(--ink-primary)] mt-1"
          >
            <HairlineSpringNumber
              value={zScore}
              decimals={2}
              prefix={zScore >= 0 ? '+' : ''}
              suffix="σ"
            />
          </p>
          <p className="text-xs font-semibold text-[var(--ink-secondary)] mt-1">
            {Math.abs(zScore) >= 2
              ? 'Outlier territory — more than 2σ from the mean.'
              : 'Cozy inside the typical spread (±2σ).'}
          </p>
        </div>

        <div>
          <div className="flex justify-between text-sm mb-1.5">
            <label htmlFor="dist-mean" className="font-bold">Mean (μ)</label>
            <span className="font-mono text-xs font-bold tabular-nums">{mean}</span>
          </div>
          <input
            id="dist-mean"
            type="range"
            min="25"
            max="75"
            value={mean}
            onChange={(e) => setMean(Number(e.target.value))}
            className="w-full"
          />
        </div>

        <div>
          <div className="flex justify-between text-sm mb-1.5">
            <label htmlFor="dist-std" className="font-bold">Std Dev (σ)</label>
            <span className="font-mono text-xs font-bold tabular-nums">{std}</span>
          </div>
          <input
            id="dist-std"
            type="range"
            min="5"
            max="22"
            value={std}
            onChange={(e) => setStd(Number(e.target.value))}
            className="w-full"
          />
        </div>

        <div>
          <div className="flex justify-between text-sm mb-1.5">
            <label htmlFor="dist-probe" className="font-bold">Probe Value (x)</label>
            <span className="font-mono text-xs font-bold tabular-nums">{probe}</span>
          </div>
          <input
            id="dist-probe"
            type="range"
            min="5"
            max="95"
            value={probe}
            onChange={(e) => setProbe(Number(e.target.value))}
            className="w-full"
          />
        </div>
      </div>
    </div>
  );
}

const BOUNDARY_CLASS_OPTIONS = [
  { value: 0, label: 'Add Class 0' },
  { value: 1, label: 'Add Class 1' },
] as const;

function DecisionBoundaryLab() {
  const [points, setPoints] = useState<BoundaryPoint[]>(DEFAULT_BOUNDARY_POINTS);
  const [addClass, setAddClass] = useState<0 | 1>(1);
  const [cutoff, setCutoff] = useState(8.8);
  const [weightRatio, setWeightRatio] = useState(1.0);

  const accuracy = useMemo(() => {
    const correct = points.filter((p) => {
      const score = p.x * weightRatio + p.y;
      const pred = score >= cutoff ? 1 : 0;
      return pred === p.cls;
    }).length;
    return Math.round((correct / Math.max(1, points.length)) * 100);
  }, [points, cutoff, weightRatio]);

  const toX = (x: number) => 42 + (x / 9.5) * 370;
  const toY = (y: number) => 218 - (y / 9.5) * 190;

  const handlePlotClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (points.length >= 22) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const svgX = ((e.clientX - rect.left) / rect.width) * 440;
    const svgY = ((e.clientY - rect.top) / rect.height) * 242;
    const x = Math.max(0.5, Math.min(9.0, ((svgX - 42) / 370) * 9.5));
    const y = Math.max(0.5, Math.min(9.0, ((218 - svgY) / 190) * 9.5));
    setPoints((prev) => [
      ...prev,
      {
        id: `b-custom-${prev.length + 1}`,
        x: Math.round(x * 10) / 10,
        y: Math.round(y * 10) / 10,
        cls: addClass,
        custom: true,
      },
    ]);
  };

  const yAt0 = cutoff;
  const yAt9 = cutoff - 9.5 * weightRatio;
  const hasCustom = points.length > DEFAULT_BOUNDARY_POINTS.length;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-8 bg-[var(--surface-canvas)] border border-[var(--border-hairline)] rounded-[var(--radius-md)] p-3.5 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <span className="text-[11px] font-semibold text-[var(--ink-muted)] inline-flex items-center gap-1.5">
            <MousePointerClick className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
            <span>Click plot to drop a {addClass === 0 ? 'Sage Class 0' : 'Coral Class 1'} point</span>
          </span>
          {hasCustom && (
            <button
              type="button"
              onClick={() => setPoints(DEFAULT_BOUNDARY_POINTS)}
              className="text-[11px] font-semibold text-[var(--indigo-ink)] hover:underline"
            >
              Reset points
            </button>
          )}
        </div>

        <svg
          viewBox="0 0 440 242"
          onClick={handlePlotClick}
          className="w-full h-auto block cursor-crosshair select-none"
          role="img"
          aria-label="2D classification boundary. Click to add points."
        >
          <line x1="42" y1="218" x2="412" y2="218" stroke="var(--border-strong)" strokeWidth="1.4" />
          <line x1="42" y1="24" x2="42" y2="218" stroke="var(--border-strong)" strokeWidth="1.4" />
          <line
            x1={toX(0)}
            y1={toY(yAt0)}
            x2={toX(9.5)}
            y2={toY(yAt9)}
            stroke="var(--accent-primary)"
            strokeWidth="3"
            strokeLinecap="round"
          />
          {points.map((p) => (
            <g key={p.id}>
              {p.cls === 1 ? (
                <circle
                  cx={toX(p.x)}
                  cy={toY(p.y)}
                  r="6"
                  fill="var(--coral-primary)"
                  stroke="var(--surface-card)"
                  strokeWidth="1.5"
                />
              ) : (
                <rect
                  x={toX(p.x) - 5.5}
                  y={toY(p.y) - 5.5}
                  width="11"
                  height="11"
                  rx="3"
                  fill="var(--sage-primary)"
                  stroke="var(--surface-card)"
                  strokeWidth="1.5"
                />
              )}
            </g>
          ))}
        </svg>
      </div>

      <div className="lg:col-span-4 space-y-4">
        <div
          className={`p-4 rounded-[var(--radius-md)] border transition-colors ${
            accuracy === 100
              ? 'bg-[var(--sage-container)] border-[var(--sage-border)]'
              : 'bg-[var(--surface-canvas)] border-[var(--border-hairline)]'
          }`}
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold text-[var(--ink-muted)]">Classification Accuracy</p>
            {accuracy === 100 && (
              <span className="inline-flex items-center text-[var(--sage-primary)]">
                <HairlineCelebrationBurst active={accuracy === 100} />
                <HairlineCheckDraw className="w-4 h-4" />
              </span>
            )}
          </div>
          <p
            data-testid="lab-metric-value"
            className="text-2xl font-bold font-mono tabular-nums text-[var(--ink-primary)] mt-1"
          >
            <HairlineSpringNumber value={accuracy} suffix="%" />
          </p>
          <p className="text-xs font-semibold text-[var(--ink-secondary)] mt-1">
            Sage Squares = Class 0 · Coral Circles = Class 1
          </p>
        </div>

        <HairlineSegmentedControl
          options={BOUNDARY_CLASS_OPTIONS}
          value={addClass}
          onChange={setAddClass}
          layoutId="db-add-mode"
          ariaLabel="Choose point class to drop on plot"
          fullWidth
        />

        <div>
          <div className="flex justify-between text-sm mb-1.5">
            <label htmlFor="db-cutoff" className="font-bold">Decision Threshold</label>
            <span className="font-mono text-xs font-bold tabular-nums">{cutoff.toFixed(1)}</span>
          </div>
          <input
            id="db-cutoff"
            type="range"
            min="4"
            max="14"
            step="0.2"
            value={cutoff}
            onChange={(e) => setCutoff(Number(e.target.value))}
            className="w-full"
          />
        </div>

        <div>
          <div className="flex justify-between text-sm mb-1.5">
            <label htmlFor="db-angle" className="font-bold">Feature Weight Ratio</label>
            <span className="font-mono text-xs font-bold tabular-nums">{weightRatio.toFixed(2)}</span>
          </div>
          <input
            id="db-angle"
            type="range"
            min="0.3"
            max="1.8"
            step="0.05"
            value={weightRatio}
            onChange={(e) => setWeightRatio(Number(e.target.value))}
            className="w-full"
          />
        </div>
      </div>
    </div>
  );
}

const VECTOR_RAW = [12, 24, 36, 48, 60];

function VectorScaleLab() {
  const [multiplier, setMultiplier] = useState(1.0);
  const [normalize, setNormalize] = useState(true);

  const transformed = useMemo(() => {
    const scaled = VECTOR_RAW.map((v) => v * multiplier);
    if (!normalize) return scaled;
    const lo = Math.min(...scaled);
    const hi = Math.max(...scaled);
    const span = hi - lo || 1;
    return scaled.map((v) => (v - lo) / span);
  }, [multiplier, normalize]);

  const maxVal = Math.max(...transformed, 1);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-8 bg-[var(--surface-canvas)] border border-[var(--border-hairline)] rounded-[var(--radius-md)] p-5">
        <div className="grid grid-cols-5 gap-3 items-end h-44 pt-4">
          {transformed.map((val, idx) => {
            const pct = Math.max(10, Math.round((val / maxVal) * 100));
            return (
              <div key={idx} className="flex flex-col items-center justify-end h-full gap-2">
                <span className="text-xs font-mono font-bold tabular-nums text-[var(--ink-primary)]">
                  {normalize ? val.toFixed(2) : val.toFixed(0)}
                </span>
                <div className="w-full flex items-end justify-center h-32">
                  <motion.div
                    animate={{ height: `${pct}%` }}
                    transition={{ type: 'spring', stiffness: 320, damping: 28 }}
                    className="w-11 rounded-t-[var(--radius-sm)]"
                    style={{
                      backgroundColor: normalize ? 'var(--sage-primary)' : 'var(--accent-primary)',
                    }}
                  />
                </div>
                <span className="text-[11px] font-mono text-[var(--ink-muted)]">x[{idx}]</span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="lg:col-span-4 space-y-4">
        <div className="p-4 rounded-[var(--radius-md)] bg-[var(--surface-canvas)] border border-[var(--border-hairline)]">
          <p className="text-xs font-bold text-[var(--ink-muted)]">Output Range</p>
          <p
            data-testid="lab-metric-value"
            className="text-lg font-bold font-mono tabular-nums text-[var(--ink-primary)] mt-1"
          >
            [<HairlineSpringNumber value={transformed[0]} decimals={2} />,{' '}
            <HairlineSpringNumber value={transformed[transformed.length - 1]} decimals={2} />]
          </p>
          <p className="text-xs font-semibold text-[var(--ink-secondary)] mt-1">
            {normalize
              ? 'Nicely scaled into [0.00, 1.00] regardless of raw size.'
              : 'Raw scaled vector without min-max normalization.'}
          </p>
        </div>

        <div>
          <div className="flex justify-between text-sm mb-1.5">
            <label htmlFor="vec-mult" className="font-bold">Raw Scale Multiplier</label>
            <span className="font-mono text-xs font-bold tabular-nums">{multiplier.toFixed(1)}x</span>
          </div>
          <input
            id="vec-mult"
            type="range"
            min="0.5"
            max="5.0"
            step="0.5"
            value={multiplier}
            onChange={(e) => setMultiplier(Number(e.target.value))}
            className="w-full"
          />
        </div>

        <label className="flex items-center gap-2.5 p-3 rounded-[var(--radius-md)] bg-[var(--surface-canvas)] border border-[var(--border-hairline)] text-sm font-semibold text-[var(--ink-primary)] cursor-pointer select-none">
          <input
            type="checkbox"
            checked={normalize}
            onChange={(e) => setNormalize(e.target.checked)}
            className="w-4 h-4 accent-[var(--sage-primary)]"
          />
          <span>Apply min-max normalization [0, 1]</span>
        </label>
      </div>
    </div>
  );
}

const DEFAULT_LOOP_ITEMS = [2, 5, 8, 3, 11, 6, 4, 9];

function LoopTraceLab() {
  const [threshold, setThreshold] = useState(5);
  const [items, setItems] = useState<number[]>(DEFAULT_LOOP_ITEMS);
  const kept = items.filter((n) => n > threshold);

  const cycleTile = (idx: number) => {
    setItems((prev) => prev.map((v, i) => (i === idx ? (v >= 12 ? 1 : v + 1) : v)));
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-8 bg-[var(--surface-canvas)] border border-[var(--border-hairline)] rounded-[var(--radius-md)] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="font-mono text-xs font-medium text-[var(--indigo-ink)] bg-[var(--indigo-container)] border border-[var(--accent-border)] rounded-[var(--radius-sm)] px-3.5 py-2.5 flex-1">
            {`[x for x in [${items.join(', ')}] if x > ${threshold}]`}
          </div>
          <button
            type="button"
            onClick={() => setItems(DEFAULT_LOOP_ITEMS)}
            aria-label="Reset list numbers"
            className="text-xs font-semibold px-2.5 py-2 rounded-[var(--radius-sm)] border border-[var(--border-hairline)] bg-[var(--surface-card)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
          >
            Reset
          </button>
        </div>

        <p className="text-[11px] font-semibold text-[var(--ink-muted)] inline-flex items-center gap-1.5">
          <MousePointerClick className="w-3.5 h-3.5 text-[var(--sage-primary)]" />
          <span>Click any tile below to bump its number (+1) and watch the filter react live</span>
        </p>

        <div className="grid grid-cols-4 sm:grid-cols-8 gap-2.5">
          {items.map((val, idx) => {
            const pass = val > threshold;
            return (
              <motion.button
                key={idx}
                type="button"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.94 }}
                transition={{ type: 'spring', stiffness: 450, damping: 24 }}
                onClick={() => cycleTile(idx)}
                aria-label={`List item ${idx + 1}, value ${val}. Click to increment.`}
                className={`p-2.5 rounded-[var(--radius-md)] border-2 text-center transition-colors ${
                  pass
                    ? 'bg-[var(--sage-container)] border-[var(--sage-border)] text-[var(--sage-ink)]'
                    : 'bg-[var(--surface-card)] border-[var(--border-hairline)] text-[var(--ink-muted)] hover:border-[var(--accent-border)]'
                }`}
              >
                <div className="font-mono text-sm font-bold tabular-nums">{val}</div>
                <div className="text-[10px] font-bold mt-0.5">{pass ? 'Keep' : 'Skip'}</div>
              </motion.button>
            );
          })}
        </div>

        <div className="text-xs font-mono font-bold text-[var(--ink-primary)] bg-[var(--surface-card)] border border-[var(--border-hairline)] rounded-[var(--radius-sm)] px-3 py-2">
          Result: [{kept.join(', ')}]
        </div>
      </div>

      <div className="lg:col-span-4 space-y-4">
        <div className="p-4 rounded-[var(--radius-md)] bg-[var(--surface-canvas)] border border-[var(--border-hairline)]">
          <p className="text-xs font-bold text-[var(--ink-muted)]">Items Kept</p>
          <p
            data-testid="lab-metric-value"
            className="text-2xl font-bold font-mono tabular-nums text-[var(--ink-primary)] mt-1"
          >
            <HairlineSpringNumber value={kept.length} /> / {items.length}
          </p>
          <p className="text-xs font-semibold text-[var(--ink-secondary)] mt-1">
            Only numbers strictly larger than {threshold} hop into the new list.
          </p>
        </div>

        <div>
          <div className="flex justify-between text-sm mb-1.5">
            <label htmlFor="loop-thresh" className="font-bold">Filter Threshold</label>
            <span className="font-mono text-xs font-bold tabular-nums">{threshold}</span>
          </div>
          <input
            id="loop-thresh"
            type="range"
            min="1"
            max="11"
            step="1"
            value={threshold}
            onChange={(e) => setThreshold(Number(e.target.value))}
            className="w-full"
          />
        </div>
      </div>
    </div>
  );
}

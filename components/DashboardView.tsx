'use client';

import React, { useState, useMemo } from 'react';
import Image from 'next/image';
import pipAtelier from '@/src/assets/images/risograph_pip_atelier_1796717078987.jpg';
import worldModelsPrint from '@/src/assets/images/risograph_world_models_1796717080888.jpg';
import { LearnerGoal, LearningState, ScheduledTask, TrackId } from '@/lib/types';
import { LESSONS, TRACKS, getLessonById } from '@/lib/curriculum';
import { computeMilestones, GOAL_METADATA } from '@/lib/scheduleEngine';
import { getDueCards, getTodayIso } from '@/lib/spacedRepetition';
import { TRACK_THEMES } from '@/lib/trackTheme';
import {
  HairlineSpringNumber,
  HairlineCheckDraw,
  HairlineCelebrationBurst,
  HairlineProgressRing,
} from './HairlinePrimitives';
import {
  ArrowRight,
  Circle,
  Sparkles,
  Play,
  RotateCcw,
  Sliders,
  Compass,
  Award,
} from 'lucide-react';
import { motion } from 'motion/react';

interface DashboardViewProps {
  state: LearningState;
  schedule: ScheduledTask[];
  recommendedLessonId: string;
  recommendedReason: string;
  onSelectGoal: (goal: LearnerGoal) => void;
  onMarkPlaygroundTried: () => void;
  onOpenLesson: (lessonId: string) => void;
  onNavigateTab: (tab: 'curriculum' | 'assessments' | 'review' | 'schedule') => void;
  onToggleTask: (taskId: string, durationMinutes: number) => void;
}

interface ToyPoint {
  id: string;
  x: number;
  y: number;
  custom?: boolean;
}

const DEFAULT_MINI_TOY_POINTS: ToyPoint[] = [
  { id: 'p1', x: 1, y: 2.3 },
  { id: 'p2', x: 2, y: 3.9 },
  { id: 'p3', x: 3, y: 5.2 },
  { id: 'p4', x: 4, y: 6.8 },
  { id: 'p5', x: 5, y: 8.3 },
];

const GOAL_INK_ACCENTS: Record<LearnerGoal, { tint: string; ink: string; num: string }> = {
  foundations: { tint: 'var(--sage-container)', ink: 'var(--sage-ink)', num: '01' },
  'data-science': { tint: 'var(--indigo-container)', ink: 'var(--indigo-ink)', num: '02' },
  'ml-engineer': { tint: 'var(--coral-container)', ink: 'var(--coral-ink)', num: '03' },
  'deep-learning': { tint: 'var(--sand-container)', ink: 'var(--sand-ink)', num: '04' },
};

function computeBestSlope(points: ToyPoint[], fixedIntercept = 0.8): number {
  let num = 0;
  let den = 0;
  for (const p of points) {
    num += p.x * (p.y - fixedIntercept);
    den += p.x * p.x;
  }
  if (den === 0) return 1.5;
  const raw = num / den;
  return Math.max(0.3, Math.min(2.2, Math.round(raw * 20) / 20));
}

export function DashboardView({
  state,
  schedule,
  recommendedLessonId,
  recommendedReason,
  onSelectGoal,
  onMarkPlaygroundTried,
  onOpenLesson,
  onNavigateTab,
  onToggleTask,
}: DashboardViewProps) {
  const todayIso = getTodayIso();
  const dueCards = getDueCards(state.reviewCards, todayIso, state.skillScores);
  const completionPct = Math.round((state.completedLessonIds.length / LESSONS.length) * 100);
  const recommendedLesson = getLessonById(recommendedLessonId) ?? LESSONS[0];
  const milestones = computeMilestones(state, todayIso);
  const goalMeta = GOAL_METADATA[state.preferences.goal];

  const isBrandNew =
    state.completedLessonIds.length === 0 && state.lastAssessmentDate === null;

  // Interactive Specimen 01 drafting bench right inside the Hero Stage
  const [toyPoints, setToyPoints] = useState<ToyPoint[]>(DEFAULT_MINI_TOY_POINTS);
  const [toySlope, setToySlope] = useState<number>(() =>
    state.starterPlaygroundTried ? 1.5 : 0.75
  );
  const [justSolvedToy, setJustSolvedToy] = useState(false);

  const toyMse = useMemo(() => {
    const sum = toyPoints.reduce((acc, p) => {
      const pred = toySlope * p.x + 0.8;
      return acc + (p.y - pred) ** 2;
    }, 0);
    return sum / Math.max(1, toyPoints.length);
  }, [toyPoints, toySlope]);

  const bestSlopeForPoints = useMemo(() => computeBestSlope(toyPoints, 0.8), [toyPoints]);
  const toySolved = toyMse < 0.18 || Math.abs(toySlope - bestSlopeForPoints) <= 0.05;
  const hasCustomPoints = toyPoints.length > DEFAULT_MINI_TOY_POINTS.length;

  const handleToyChange = (val: number) => {
    setToySlope(val);
    const nextSum = toyPoints.reduce((acc, p) => {
      const pred = val * p.x + 0.8;
      return acc + (p.y - pred) ** 2;
    }, 0);
    const nextMse = nextSum / Math.max(1, toyPoints.length);
    if (nextMse < 0.18 || Math.abs(val - bestSlopeForPoints) <= 0.05) {
      if (!state.starterPlaygroundTried) {
        setJustSolvedToy(true);
      }
      onMarkPlaygroundTried();
    }
  };

  const handlePlotClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (toyPoints.length >= 10) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const svgX = ((e.clientX - rect.left) / rect.width) * 320;
    const svgY = ((e.clientY - rect.top) / rect.height) * 168;
    const dataX = Math.max(0.4, Math.min(5.4, ((svgX - 30) / 266) * 5.6));
    const dataY = Math.max(0.6, Math.min(9.6, ((148 - svgY) / 124) * 10));
    const roundedX = Math.round(dataX * 10) / 10;
    const roundedY = Math.round(dataY * 10) / 10;
    setToyPoints((prev) => [
      ...prev,
      { id: `custom-${prev.length + 1}`, x: roundedX, y: roundedY, custom: true },
    ]);
  };

  const starterSteps = [
    {
      id: 'quest-goal',
      title: 'Pick your learning path',
      detail: state.hasSelectedGoal
        ? `Active path: ${goalMeta.label}`
        : 'Stamp any of the four paths above to tune Neurio',
      done: state.hasSelectedGoal,
      actionLabel: state.hasSelectedGoal ? 'Picked' : 'Stamp path',
      onClick: () => onSelectGoal(state.preferences.goal),
    },
    {
      id: 'quest-toy',
      title: 'Fit your first ML model line',
      detail: state.starterPlaygroundTried
        ? 'Residual error minimized on Specimen 01!'
        : 'Move the studio fader above until error drops low',
      done: state.starterPlaygroundTried,
      actionLabel: state.starterPlaygroundTried ? 'Verified' : 'Auto-fit →',
      onClick: () => handleToyChange(bestSlopeForPoints),
    },
    {
      id: 'quest-code',
      title: 'Pass your first Python workbench',
      detail:
        state.completedLessonIds.length > 0
          ? `${state.completedLessonIds.length} lesson completed!`
          : 'Open Lesson 01 and run your first verified Python function',
      done: state.completedLessonIds.length > 0,
      actionLabel: 'Open Lesson',
      onClick: () => onOpenLesson(recommendedLesson.id),
    },
  ];

  const questDoneCount = starterSteps.filter((s) => s.done).length;

  const openFirstLessonInTrack = (trackId: TrackId) => {
    const firstIncomplete = LESSONS.find(
      (l) => l.trackId === trackId && !state.completedLessonIds.includes(l.id)
    );
    const firstAny = LESSONS.find((l) => l.trackId === trackId);
    if (firstIncomplete) onOpenLesson(firstIncomplete.id);
    else if (firstAny) onOpenLesson(firstAny.id);
  };

  const toToyX = (x: number) => 30 + (x / 5.6) * 266;
  const toToyY = (y: number) => 148 - (y / 10) * 124;

  return (
    <div className="space-y-10">
      {/* 1. HERO ATELIER STAGE — Asymmetric Editorial Spread + Live Specimen 01 Drafting Bench */}
      <section aria-label="Neurio Welcome Atelier" className="grid grid-cols-1 xl:grid-cols-12 gap-7 items-stretch">
        {/* Left: Expressive Editorial Manifesto & Tactile Path Stamps */}
        <div className="xl:col-span-7 flex flex-col justify-between gap-7 py-1">
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[var(--ink-secondary)]">
              <span className="font-mono font-bold text-[var(--accent-primary)]">No. 01</span>
              <span aria-hidden="true">/</span>
              <span>{isBrandNew ? 'Fresh Studio Notebook' : 'Studio Notebook'}</span>
              <span aria-hidden="true">·</span>
              <span>{goalMeta.label}</span>
            </div>

            <h1 className="text-4xl sm:text-[2.85rem] font-display font-extrabold tracking-tight text-[var(--ink-primary)] leading-[1.06]">
              {isBrandNew ? (
                <>
                  Learn Python &amp; Machine Learning by{' '}
                  <span className="riso-highlight">playing with real models.</span>
                </>
              ) : (
                <>
                  Welcome back,{' '}
                  <span className="riso-highlight">{goalMeta.label}.</span>
                </>
              )}
            </h1>

            <p className="text-base text-[var(--ink-secondary)] max-w-[54ch] leading-relaxed">
              {isBrandNew
                ? 'Skip dense textbooks. Stamp your starting path, drag live curves on drafting paper, and verify real Python functions at your own calm pace.'
                : recommendedReason}
            </p>

            {/* 4 Tactile Risograph Path Stamps */}
            <div className="space-y-2.5 pt-1">
              <p className="text-xs font-bold text-[var(--ink-muted)]">
                Choose your starting studio path (switch anytime):
              </p>
              <div
                className="grid grid-cols-2 gap-2.5"
                role="group"
                aria-label="Choose your learning goal"
              >
                {(Object.keys(GOAL_METADATA) as LearnerGoal[]).map((goalKey) => {
                  const meta = GOAL_METADATA[goalKey];
                  const accent = GOAL_INK_ACCENTS[goalKey];
                  const active = state.preferences.goal === goalKey && state.hasSelectedGoal;
                  return (
                    <motion.button
                      key={goalKey}
                      type="button"
                      whileTap={{ scale: 0.98 }}
                      onClick={() => onSelectGoal(goalKey)}
                      aria-pressed={active}
                      style={{
                        backgroundColor: active ? accent.tint : 'var(--surface-card)',
                      }}
                      className={`riso-btn text-left p-3.5 rounded-[var(--radius-md)] border-[1.5px] transition-all min-h-[78px] flex flex-col justify-between ${
                        active
                          ? 'border-[var(--border-ink)] shadow-[3px_3px_0_#161922]'
                          : 'border-[var(--border-hairline)] hover:border-[var(--border-ink)] hover:shadow-[2px_2px_0_rgba(22,25,34,0.12)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 w-full">
                        <span className="font-display text-sm font-bold text-[var(--ink-primary)] leading-snug">
                          {meta.label}
                        </span>
                        <span
                          className="font-mono text-[11px] font-bold tabular-nums shrink-0"
                          style={{ color: accent.ink }}
                        >
                          {accent.num}
                        </span>
                      </div>
                      <span className="block text-xs text-[var(--ink-secondary)] mt-1 line-clamp-2 leading-snug">
                        {meta.summary}
                      </span>
                    </motion.button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => onOpenLesson(recommendedLesson.id)}
              className="riso-btn riso-btn-ink inline-flex items-center gap-2.5 px-5 sm:px-6 py-3.5 rounded-[var(--radius-md)] bg-[var(--accent-primary)] text-[var(--ink-inverse)] font-display text-sm font-bold hover:bg-[var(--accent-hover)] max-w-full min-h-[48px]"
            >
              <Play className="w-4 h-4 fill-current shrink-0" />
              <span className="truncate">
                {isBrandNew ? `Start: ${recommendedLesson.title}` : `Continue: ${recommendedLesson.title}`}
              </span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab('assessments')}
              className="riso-btn inline-flex items-center gap-2 px-5 py-3.5 rounded-[var(--radius-md)] bg-[var(--surface-card)] border-[1.5px] border-[var(--border-ink)] text-[var(--ink-primary)] font-display text-sm font-bold hover:bg-[var(--sand-container)] whitespace-nowrap min-h-[48px]"
            >
              <Sparkles className="w-4 h-4 text-[var(--coral-primary)] shrink-0" />
              <span>3-Min Skill Check</span>
            </button>
          </div>
        </div>

        {/* Right: THE STAR FOCAL ELEMENT — Specimen 01 Interactive Drafting Bench + Risograph Pip */}
        <div className="xl:col-span-5 riso-sheet overflow-hidden flex flex-col justify-between">
          {/* Specimen Plate Header */}
          <div className="px-5 py-3.5 border-b-[1.5px] border-[var(--border-ink)] bg-[var(--surface-rail)] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-bold text-[var(--ink-primary)]">
              <Sliders className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
              <span>Specimen 01</span>
              <span aria-hidden="true" className="text-[var(--ink-muted)]">/</span>
              <span className="text-[var(--ink-secondary)]">Live Linear Fit</span>
            </div>
            <div className="flex items-center gap-1.5 text-xs font-mono font-bold tabular-nums">
              <span className="text-[var(--ink-muted)]">MSE</span>
              <HairlineCelebrationBurst active={justSolvedToy} />
              <span
                data-testid="home-toy-mse"
                className={toySolved ? 'text-[var(--sage-primary)]' : 'text-[var(--coral-primary)]'}
              >
                <HairlineSpringNumber value={toyMse} decimals={2} />
              </span>
            </div>
          </div>

          {/* Interactive Dot-Grid Drafting Canvas */}
          <div className="p-4 riso-dot-grid flex-1 flex flex-col justify-center gap-3.5">
            <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-[var(--ink-secondary)]">
              <span>Click paper to stamp dots ({toyPoints.length}/10)</span>
              <div className="flex items-center gap-2.5">
                {!toySolved && (
                  <button
                    type="button"
                    onClick={() => handleToyChange(bestSlopeForPoints)}
                    className="font-mono font-bold text-[var(--accent-primary)] hover:underline"
                  >
                    Snap best fit
                  </button>
                )}
                {hasCustomPoints && (
                  <button
                    type="button"
                    onClick={() => setToyPoints(DEFAULT_MINI_TOY_POINTS)}
                    className="inline-flex items-center gap-1 font-bold text-[var(--coral-ink)] hover:underline"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Reset</span>
                  </button>
                )}
              </div>
            </div>

            <div className="rounded-[var(--radius-md)] bg-[var(--surface-card)]/95 border border-[var(--border-hairline)] p-2">
              <svg
                viewBox="0 0 320 168"
                onClick={handlePlotClick}
                data-testid="home-toy-plot"
                className="w-full h-48 block cursor-crosshair select-none"
                role="img"
                aria-label={`Interactive linear regression drafting plot with slope ${toySlope.toFixed(2)} and MSE ${toyMse.toFixed(2)}. Click to stamp data points.`}
              >
                <line x1="30" y1="148" x2="300" y2="148" stroke="var(--border-ink)" strokeWidth="1.4" />
                <line x1="30" y1="18" x2="30" y2="148" stroke="var(--border-ink)" strokeWidth="1.4" />

                {toyPoints.map((p) => {
                  const pred = toySlope * p.x + 0.8;
                  return (
                    <line
                      key={`mini-res-${p.id}`}
                      x1={toToyX(p.x)}
                      y1={toToyY(p.y)}
                      x2={toToyX(p.x)}
                      y2={toToyY(pred)}
                      stroke="var(--coral-primary)"
                      strokeWidth="2"
                      strokeDasharray="4 3"
                    />
                  );
                })}

                <line
                  x1={toToyX(0)}
                  y1={toToyY(0.8)}
                  x2={toToyX(5.5)}
                  y2={toToyY(toySlope * 5.5 + 0.8)}
                  stroke={toySolved ? 'var(--sage-primary)' : 'var(--accent-primary)'}
                  strokeWidth="3.2"
                  strokeLinecap="round"
                />

                {toyPoints.map((p) => (
                  <circle
                    key={`mini-pt-${p.id}`}
                    cx={toToyX(p.x)}
                    cy={toToyY(p.y)}
                    r={p.custom ? 6.5 : 5.5}
                    fill={p.custom ? 'var(--coral-primary)' : 'var(--ink-primary)'}
                    stroke="var(--surface-card)"
                    strokeWidth="2"
                  />
                ))}
              </svg>
            </div>

            {/* Mechanical Studio Fader Control */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="home-toy-slope" className="font-bold text-[var(--ink-primary)]">
                  Slope Weight (w)
                </label>
                <span className="font-mono font-bold tabular-nums text-[var(--accent-primary)]">
                  {toySlope.toFixed(2)}
                </span>
              </div>
              <input
                id="home-toy-slope"
                type="range"
                min="0.3"
                max="2.2"
                step="0.05"
                value={toySlope}
                onChange={(e) => handleToyChange(Number(e.target.value))}
                className="w-full"
              />
            </div>
          </div>

          {/* Pip Risograph Studio Companion Footer Strip */}
          <div className="px-4 py-3.5 border-t-[1.5px] border-[var(--border-ink)] bg-[var(--surface-card)] flex items-center gap-3.5 relative">
            <motion.div
              data-testid="mascot-showcase"
              animate={
                toySolved
                  ? { y: [0, -10, 0, -5, 0], rotate: [0, -4, 4, 0] }
                  : { y: [0, -3, 0], rotate: 0 }
              }
              transition={
                toySolved
                  ? { duration: 0.75, ease: [0.16, 1, 0.3, 1] }
                  : { duration: 3.6, repeat: Infinity, ease: 'easeInOut' }
              }
              className="relative w-16 h-16 rounded-[var(--radius-md)] overflow-hidden border-[1.5px] border-[var(--border-ink)] bg-[var(--surface-canvas)] shrink-0 shadow-[2px_2px_0_#161922]"
            >
              <Image
                src={pipAtelier}
                alt="Pip the Neurio Risograph mascot pointing at a scatter curve"
                fill
                sizes="64px"
                priority
                referrerPolicy="no-referrer"
                className="object-cover"
              />
            </motion.div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-display font-bold text-[var(--ink-primary)]">
                  Pip · Studio Buddy
                </span>
                {toySolved && (
                  <motion.span
                    initial={{ opacity: 0, scale: 0.8, rotate: -8 }}
                    animate={{ opacity: 1, scale: 1, rotate: -3 }}
                    transition={{ type: 'spring', stiffness: 420, damping: 22 }}
                    data-testid="mascot-celebration-badge"
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[var(--radius-sm)] bg-[var(--sage-primary)] text-[var(--ink-inverse)] font-mono text-[10px] font-bold border border-[var(--border-ink)] shrink-0"
                  >
                    <span>FIT VERIFIED</span>
                  </motion.span>
                )}
              </div>
              <p className="text-xs text-[var(--ink-secondary)] mt-0.5 leading-snug">
                {toySolved
                  ? '“Awesome fit! You minimized squared error like an ML engineer.”'
                  : `“Nudge the slope near ${bestSlopeForPoints.toFixed(2)} or click the grid to add an outlier!”`}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. UNIFIED PRINT LEDGER — 4-Column Telemetry Strip (Single Crisp Frame, Zero Floating Stat Clutter) */}
      <section
        aria-label="Progress Summary"
        className="riso-sheet grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[var(--border-ink)] overflow-hidden"
      >
        <div className="p-5 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold text-[var(--ink-muted)]">Course Progress</p>
            <p
              data-testid="metric-completion"
              className="text-3xl font-display font-extrabold tabular-nums text-[var(--ink-primary)] mt-1"
            >
              <HairlineSpringNumber value={completionPct} suffix="%" />
            </p>
            <p className="text-xs text-[var(--ink-secondary)] tabular-nums mt-0.5">
              {state.completedLessonIds.length} of {LESSONS.length} lessons
            </p>
          </div>
          <HairlineProgressRing percent={completionPct} size={46} strokeWidth={4.5} />
        </div>

        <div className="p-5">
          <p className="text-xs font-bold text-[var(--ink-muted)]">Active Streak</p>
          <p className="text-3xl font-display font-extrabold tabular-nums text-[var(--ink-primary)] mt-1">
            {state.streakDays} {state.streakDays === 1 ? 'day' : 'days'}
          </p>
          <p className="text-xs text-[var(--ink-secondary)] mt-0.5">
            {state.streakDays === 0
              ? 'Finish any step to start'
              : `Target: ${state.preferences.studyDaysPerWeek} days / week`}
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs font-bold text-[var(--ink-muted)]">Time Practiced</p>
          <p className="text-3xl font-display font-extrabold tabular-nums text-[var(--ink-primary)] mt-1">
            {state.minutesStudied < 60
              ? `${state.minutesStudied}m`
              : `${Math.floor(state.minutesStudied / 60)}h ${state.minutesStudied % 60}m`}
          </p>
          <p className="text-xs text-[var(--ink-secondary)] tabular-nums mt-0.5">
            {state.passedExerciseIds.length} Python scripts verified
          </p>
        </div>

        <div className="p-5 flex flex-col justify-between gap-1 bg-[var(--sand-container)]/45">
          <div>
            <p className="text-xs font-bold text-[var(--sand-ink)]">Memory Deck</p>
            <p
              data-testid="metric-due-reviews"
              className="text-3xl font-display font-extrabold tabular-nums text-[var(--ink-primary)] mt-1"
            >
              {dueCards.length} ready
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('review')}
            className="text-left text-xs font-bold text-[var(--accent-primary)] hover:underline whitespace-nowrap"
          >
            Flip recall cards →
          </button>
        </div>
      </section>

      {/* 3. ASYMMETRIC STUDIO SPREAD — Starter Quest Checklist + Risograph Exhibition Print */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left (6 cols): 3-Step Starter Quest */}
        <div className="lg:col-span-6 riso-sheet p-6 flex flex-col justify-between gap-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-bold text-[var(--coral-ink)]">Starter Quest</p>
              <h2 className="text-xl font-display font-extrabold text-[var(--ink-primary)] mt-0.5">
                Your 3-step studio kickoff
              </h2>
              <p className="text-sm text-[var(--ink-secondary)] mt-1">
                Three tiny hands-on actions to personalize your notebook.
              </p>
            </div>
            <span
              data-testid="starter-quest-count"
              className="font-mono text-sm font-bold tabular-nums text-[var(--ink-primary)] px-3 py-1.5 rounded-[var(--radius-sm)] bg-[var(--coral-container)] border-[1.5px] border-[var(--border-ink)] shrink-0"
            >
              {questDoneCount} / 3
            </span>
          </div>

          <ul className="divide-y divide-[var(--border-hairline)] border-t border-[var(--border-hairline)]">
            {starterSteps.map((step, idx) => (
              <li
                key={step.id}
                className="py-3.5 flex items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3 min-w-0">
                  {step.done ? (
                    <span className="text-[var(--sage-primary)] shrink-0 mt-0.5">
                      <HairlineCheckDraw className="w-5 h-5" />
                    </span>
                  ) : (
                    <span className="font-mono text-xs font-bold text-[var(--ink-muted)] w-5 h-5 rounded-[var(--radius-sm)] border border-[var(--border-strong)] inline-flex items-center justify-center shrink-0 mt-0.5">
                      {idx + 1}
                    </span>
                  )}
                  <div className="min-w-0">
                    <p
                      className={`text-sm font-bold ${
                        step.done ? 'line-through text-[var(--ink-muted)]' : 'text-[var(--ink-primary)]'
                      }`}
                    >
                      {step.title}
                    </p>
                    <p className="text-xs text-[var(--ink-secondary)] mt-0.5">{step.detail}</p>
                  </div>
                </div>

                {!step.done && (
                  <button
                    type="button"
                    onClick={step.onClick}
                    className="riso-btn px-3 py-1.5 rounded-[var(--radius-sm)] bg-[var(--surface-canvas)] border-[1.5px] border-[var(--border-ink)] text-xs font-bold text-[var(--ink-primary)] hover:bg-[var(--indigo-container)] whitespace-nowrap shrink-0"
                  >
                    {step.actionLabel}
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>

        {/* Right (6 cols): Editorial Risograph Landscape Print Card */}
        <div className="lg:col-span-6 riso-sheet overflow-hidden flex flex-col justify-between">
          <div className="relative h-52 sm:h-56 w-full overflow-hidden border-b-[1.5px] border-[var(--border-ink)] bg-[var(--surface-canvas)]">
            <Image
              src={worldModelsPrint}
              alt="Risograph editorial print of a marble rolling down a geometric gradient descent valley"
              fill
              sizes="(max-width: 1024px) 100vw, 560px"
              referrerPolicy="no-referrer"
              className="object-cover"
            />
          </div>
          <div className="p-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4 bg-[var(--surface-card)]">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-[var(--ink-muted)]">
                Featured Interactive Lab · World 04
              </p>
              <h2 className="text-xl font-display font-extrabold text-[var(--ink-primary)]">
                Watch Gradient Descent roll downhill live
              </h2>
              <p className="text-sm text-[var(--ink-secondary)] max-w-[44ch]">
                Drop weights onto the loss valley, tune the learning rate, and press Auto-Play to see convergence happen step by step.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenLesson('ml-gradient-descent')}
              className="riso-btn riso-btn-ink inline-flex items-center gap-1.5 px-4 py-2.5 rounded-[var(--radius-md)] bg-[var(--coral-primary)] text-[var(--ink-inverse)] font-display text-xs font-bold whitespace-nowrap shrink-0 min-h-[42px]"
            >
              <span>Open Lab</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* 4. SIX ML WORLDS — Editorial Studio Index (Asymmetric 2-Col + 3-Col Rhythm, Zero Pill Sandwiches) */}
      <section aria-label="Explore the Six Learning Worlds" className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4 pb-3 border-b-[1.5px] border-[var(--border-ink)]">
          <div>
            <p className="text-xs font-bold text-[var(--sage-ink)]">Curriculum Atlas</p>
            <h2 className="text-2xl sm:text-3xl font-display font-extrabold text-[var(--ink-primary)] mt-0.5">
              Six ML Worlds Waiting to Be Explored
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('curriculum')}
            className="inline-flex items-center gap-1.5 text-sm font-display font-bold text-[var(--accent-primary)] hover:underline whitespace-nowrap"
          >
            <Compass className="w-4 h-4" />
            <span>Open Full Winding Atlas →</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
          {TRACKS.map((track, idx) => {
            const theme = TRACK_THEMES[track.id];
            const trackLessons = LESSONS.filter((l) => l.trackId === track.id);
            const doneCount = trackLessons.filter((l) =>
              state.completedLessonIds.includes(l.id)
            ).length;
            const score = state.skillScores[track.id] ?? 0;
            // Deliberate asymmetric rhythm: Worlds 01 & 04 span 3 cols on top/bottom rows, paired with 3 cols or 2+2+2
            const spanClass =
              idx === 0 || idx === 1
                ? 'md:col-span-3'
                : 'md:col-span-3 lg:col-span-3 xl:col-span-3';

            return (
              <button
                key={track.id}
                type="button"
                onClick={() => openFirstLessonInTrack(track.id)}
                className={`${spanClass} riso-sheet riso-tile text-left p-5 flex flex-col justify-between gap-4 group`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-[var(--ink-muted)]">
                      <span style={{ color: theme.inkColor }} className="font-bold">
                        {theme.worldLabel}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{track.difficulty}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {doneCount}/{trackLessons.length} lessons
                      </span>
                    </div>
                    <h3 className="text-xl font-display font-extrabold text-[var(--ink-primary)] group-hover:text-[var(--accent-primary)] transition-colors">
                      {track.title}
                    </h3>
                    <p className="text-sm text-[var(--ink-secondary)] leading-relaxed max-w-[46ch]">
                      {track.description}
                    </p>
                  </div>

                  <span
                    className="font-display text-3xl font-extrabold tabular-nums leading-none shrink-0"
                    style={{ color: theme.barColor }}
                  >
                    {theme.chapterNum}
                  </span>
                </div>

                <div className="space-y-1.5 pt-3 border-t border-[var(--border-hairline)]">
                  <div className="flex items-center justify-between text-xs tabular-nums">
                    <span className="font-mono font-semibold" style={{ color: theme.inkColor }}>
                      {score === 0 ? 'Ready to explore' : `${score}% mastery`}
                    </span>
                    <span className="font-bold text-[var(--ink-primary)] group-hover:translate-x-0.5 transition-transform">
                      Enter →
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[var(--surface-subtle)] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.max(doneCount > 0 || score > 0 ? 10 : 0, score)}%`,
                        backgroundColor: theme.barColor,
                      }}
                    />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 5. BOTTOM LEDGER — Weekly Study Plan Snapshot + Milestones */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 riso-sheet p-6 space-y-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--border-hairline)]">
            <div>
              <h2 className="text-lg font-display font-extrabold text-[var(--ink-primary)]">
                Your Weekly Study Plan
              </h2>
              <p className="text-xs text-[var(--ink-muted)] mt-0.5 tabular-nums">
                {goalMeta.label} · {state.preferences.minutesPerDay} min/day ·{' '}
                {state.preferences.studyDaysPerWeek} days/week
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('schedule')}
              className="text-xs font-bold text-[var(--accent-primary)] hover:underline whitespace-nowrap"
            >
              Customize →
            </button>
          </div>

          <ul className="divide-y divide-[var(--border-hairline)]">
            {schedule.slice(0, 4).map((task) => {
              const done = state.completedTaskIds.includes(task.id);
              return (
                <li key={task.id} className="py-3 flex items-start gap-3">
                  <button
                    type="button"
                    onClick={() => onToggleTask(task.id, task.durationMinutes)}
                    aria-label={`${done ? 'Mark incomplete' : 'Mark complete'}: ${task.title}`}
                    className="mt-0.5 text-[var(--ink-muted)] hover:text-[var(--sage-primary)] transition-colors shrink-0"
                  >
                    {done ? (
                      <span className="text-[var(--sage-primary)]">
                        <HairlineCheckDraw className="w-5 h-5" />
                      </span>
                    ) : (
                      <Circle className="w-5 h-5" />
                    )}
                  </button>
                  <div className="min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() => {
                        if (task.lessonId) onOpenLesson(task.lessonId);
                        else if (task.taskType === 'Review') onNavigateTab('review');
                        else if (task.taskType === 'Assessment') onNavigateTab('assessments');
                      }}
                      className={`text-left text-sm font-bold block truncate w-full hover:text-[var(--accent-primary)] transition-colors ${
                        done ? 'line-through text-[var(--ink-muted)]' : 'text-[var(--ink-primary)]'
                      }`}
                    >
                      {task.title}
                    </button>
                    <p className="text-xs text-[var(--ink-muted)] mt-0.5 tabular-nums">
                      {task.dayLabel} · {task.taskType} · {task.durationMinutes} min
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="lg:col-span-5 riso-sheet p-6 space-y-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--border-hairline)]">
            <div>
              <h2 className="text-lg font-display font-extrabold text-[var(--ink-primary)]">
                Studio Milestones
              </h2>
              <p className="text-xs text-[var(--ink-muted)] mt-0.5">
                Stamps unlock automatically as you practice.
              </p>
            </div>
            <Award className="w-5 h-5 text-[var(--sand-primary)] shrink-0" />
          </div>

          <ul className="divide-y divide-[var(--border-hairline)]">
            {milestones.map((ms) => (
              <li
                key={ms.id}
                className="py-3 flex items-start justify-between gap-3"
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  {ms.unlocked ? (
                    <span className="text-[var(--sage-primary)] shrink-0 mt-0.5">
                      <HairlineCheckDraw className="w-4 h-4" />
                    </span>
                  ) : (
                    <span className="w-4 h-4 rounded-[4px] border border-[var(--border-strong)] shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[var(--ink-primary)]">{ms.title}</p>
                    <p className="text-xs text-[var(--ink-secondary)] mt-0.5">{ms.description}</p>
                  </div>
                </div>
                <span
                  className={`text-[11px] font-mono font-bold tabular-nums whitespace-nowrap shrink-0 ${
                    ms.unlocked ? 'text-[var(--sage-ink)]' : 'text-[var(--ink-muted)]'
                  }`}
                >
                  {ms.progressLabel}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}

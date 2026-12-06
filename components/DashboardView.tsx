'use client';

import React, { useState, useMemo } from 'react';
import Image from 'next/image';
import mascotWelcome from '@/src/assets/images/neurio_mascot_welcome_1796538886433.jpg';
import { LearnerGoal, LearningState, ScheduledTask, TrackId } from '@/lib/types';
import { LESSONS, TRACKS, getLessonById, getTrackById } from '@/lib/curriculum';
import { computeMilestones, GOAL_METADATA } from '@/lib/scheduleEngine';
import { getDueCards, getTodayIso } from '@/lib/spacedRepetition';
import { TRACK_THEMES } from '@/lib/trackTheme';
import {
  ArrowRight,
  CheckCircle2,
  Circle,
  Compass,
  Sparkles,
  Code2,
  Sliders,
  Play,
  Flame,
  Clock,
  Layers,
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

const MINI_TOY_POINTS = [
  { x: 1, y: 2.3 },
  { x: 2, y: 3.9 },
  { x: 3, y: 5.2 },
  { x: 4, y: 6.8 },
  { x: 5, y: 8.3 },
];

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
  const recommendedTrack = getTrackById(recommendedLesson.trackId);
  const milestones = computeMilestones(state, todayIso);
  const goalMeta = GOAL_METADATA[state.preferences.goal];

  const isBrandNew =
    state.completedLessonIds.length === 0 && state.lastAssessmentDate === null;

  // Mini interactive ML taste-test slider right on Home!
  const [toySlope, setToySlope] = useState(0.75);
  const toyMse = useMemo(() => {
    const sum = MINI_TOY_POINTS.reduce((acc, p) => {
      const pred = toySlope * p.x + 0.8;
      return acc + (p.y - pred) ** 2;
    }, 0);
    return sum / MINI_TOY_POINTS.length;
  }, [toySlope]);

  const toySolved = toyMse < 0.12;

  const handleToyChange = (val: number) => {
    setToySlope(val);
    const nextSum = MINI_TOY_POINTS.reduce((acc, p) => {
      const pred = val * p.x + 0.8;
      return acc + (p.y - pred) ** 2;
    }, 0);
    if (nextSum / MINI_TOY_POINTS.length < 0.12) {
      onMarkPlaygroundTried();
    }
  };

  const starterSteps = [
    {
      id: 'quest-goal',
      title: 'Pick your learning path',
      detail: state.hasSelectedGoal
        ? `Selected: ${goalMeta.label}`
        : 'Tap any goal tile above to personalize Neurio',
      done: state.hasSelectedGoal,
      actionLabel: state.hasSelectedGoal ? 'Picked' : 'Choose above',
      onClick: () => onSelectGoal(state.preferences.goal),
    },
    {
      id: 'quest-toy',
      title: 'Tune your first ML model line',
      detail: state.starterPlaygroundTried
        ? 'You minimized loss under 0.12!'
        : 'Slide the Coral knob on the right until error drops low',
      done: state.starterPlaygroundTried,
      actionLabel: state.starterPlaygroundTried ? 'Solved' : 'Try slider →',
      onClick: () => handleToyChange(1.5),
    },
    {
      id: 'quest-code',
      title: 'Run your first Python lesson',
      detail:
        state.completedLessonIds.length > 0
          ? `${state.completedLessonIds.length} lesson completed!`
          : 'Open Lesson 1 and pass the interactive Python challenge',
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

  const toToyX = (x: number) => 28 + (x / 5.6) * 230;
  const toToyY = (y: number) => 130 - (y / 10) * 108;

  return (
    <div className="space-y-8">
      {/* Hero Welcome Hub with Mascot & 1-Tap Goal Picker */}
      <section className="m3-card p-6 sm:p-8 overflow-hidden">
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-center">
          <div className="xl:col-span-8 space-y-5">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[var(--sage-ink)]">
              <span>{isBrandNew ? 'Welcome to Neurio' : 'Welcome back to Neurio'}</span>
              <span aria-hidden="true">·</span>
              <span>{goalMeta.label}</span>
              <span aria-hidden="true">·</span>
              <span>Zero-pressure interactive ML</span>
            </div>

            <h1 className="text-3xl sm:text-4xl font-display font-bold tracking-tight text-[var(--ink-primary)] leading-tight">
              {isBrandNew
                ? 'Learn Python & Machine Learning by playing with real models.'
                : `Ready for your next discovery, ${goalMeta.label}?`}
            </h1>

            <p className="text-base text-[var(--ink-secondary)] max-w-[60ch]">
              {isBrandNew
                ? 'No intimidating textbooks or dry lectures. Pick what excites you most, tinker with live visual playgrounds, and write real Python step by step.'
                : recommendedReason}
            </p>

            {/* 1-Tap Interactive Goal Picker */}
            <div className="space-y-2.5 pt-1">
              <p className="text-xs font-semibold text-[var(--ink-muted)]">
                Choose your starting vibe (you can switch anytime):
              </p>
              <div
                className="grid grid-cols-2 sm:grid-cols-4 gap-2.5"
                role="group"
                aria-label="Choose your learning goal"
              >
                {(Object.keys(GOAL_METADATA) as LearnerGoal[]).map((goalKey) => {
                  const meta = GOAL_METADATA[goalKey];
                  const active = state.preferences.goal === goalKey && state.hasSelectedGoal;
                  const isCurrentDefault = state.preferences.goal === goalKey;
                  return (
                    <motion.button
                      key={goalKey}
                      type="button"
                      whileHover={{ y: -2 }}
                      whileTap={{ scale: 0.97 }}
                      onClick={() => onSelectGoal(goalKey)}
                      aria-pressed={active}
                      className={`flex flex-col justify-start items-start text-left px-3.5 py-3 rounded-2xl border transition-colors ${
                        active
                          ? 'bg-[var(--indigo-container)] border-[var(--accent-primary)] text-[var(--indigo-ink)] shadow-[var(--shadow-subtle)]'
                          : isCurrentDefault
                          ? 'bg-[var(--surface-canvas)] border-[var(--border-strong)] text-[var(--ink-primary)]'
                          : 'bg-[var(--surface-canvas)] border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:border-[var(--accent-border)] hover:text-[var(--ink-primary)]'
                      }`}
                    >
                      <span className="block font-display text-sm font-semibold leading-snug">
                        {meta.label}
                      </span>
                      <span className="block text-[11px] opacity-80 mt-0.5 line-clamp-2">
                        {meta.summary}
                      </span>
                    </motion.button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <motion.button
                type="button"
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => onOpenLesson(recommendedLesson.id)}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-[var(--accent-primary)] text-[var(--ink-inverse)] font-display text-sm font-semibold shadow-[var(--shadow-subtle)] hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>
                  {isBrandNew ? `Start: ${recommendedLesson.title}` : `Continue: ${recommendedLesson.title}`}
                </span>
                <ArrowRight className="w-4 h-4" />
              </motion.button>

              <motion.button
                type="button"
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => onNavigateTab('assessments')}
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-2xl bg-[var(--sage-container)] border border-[var(--sage-border)] text-[var(--sage-ink)] font-display text-sm font-semibold hover:bg-[#d7eadf] transition-colors whitespace-nowrap"
              >
                <Sparkles className="w-4 h-4" />
                <span>3-Min Skill Check</span>
              </motion.button>
            </div>
          </div>

          {/* Mascot Showcase Card */}
          <div className="xl:col-span-4 flex flex-col items-center justify-center">
            <motion.div
              animate={{ y: [0, -6, 0] }}
              transition={{ duration: 4.2, repeat: Infinity, ease: 'easeInOut' }}
              className="relative w-52 h-52 sm:w-60 sm:h-60 rounded-[28px] overflow-hidden border-2 border-[var(--sage-border)] bg-[var(--surface-canvas)] shadow-[var(--shadow-elevated)]"
            >
              <Image
                src={mascotWelcome}
                alt="Neurio friendly clay machine learning mascot waving hello"
                fill
                sizes="240px"
                priority
                referrerPolicy="no-referrer"
                className="object-cover"
              />
            </motion.div>
            <p className="mt-3 text-center text-xs font-semibold text-[var(--ink-secondary)] max-w-[26ch]">
              {toySolved
                ? '“Awesome fit! You’re already thinking like an ML engineer.”'
                : '“Hi! I’m Pip. Pick a vibe or play with the mini model below!”'}
            </p>
          </div>
        </div>
      </section>

      {/* Starter Quest + Interactive 60-Second ML Taste Test */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Starter Quest Checklist */}
        <div className="lg:col-span-6 m3-card p-6 flex flex-col justify-between gap-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-[var(--coral-ink)]">Starter Quest</p>
              <h2 className="text-xl font-display font-bold text-[var(--ink-primary)] mt-0.5">
                Your playful 3-step kickoff
              </h2>
              <p className="text-sm text-[var(--ink-secondary)] mt-1">
                No pressure—just three quick actions to bring your workspace to life.
              </p>
            </div>
            <div
              data-testid="starter-quest-count"
              className="px-3.5 py-2 rounded-2xl bg-[var(--coral-container)] border border-[var(--coral-border)] text-[var(--coral-ink)] font-display text-sm font-bold tabular-nums shrink-0"
            >
              {questDoneCount} / 3
            </div>
          </div>

          <ul className="space-y-3">
            {starterSteps.map((step, idx) => (
              <li
                key={step.id}
                className={`p-4 rounded-2xl border flex items-center justify-between gap-3 transition-colors ${
                  step.done
                    ? 'bg-[var(--sage-container)] border-[var(--sage-border)]'
                    : 'bg-[var(--surface-canvas)] border-[var(--border-hairline)]'
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  {step.done ? (
                    <CheckCircle2 className="w-5 h-5 text-[var(--sage-primary)] shrink-0 mt-0.5" />
                  ) : (
                    <span className="w-5 h-5 rounded-full border-2 border-[var(--border-strong)] inline-flex items-center justify-center text-[11px] font-bold text-[var(--ink-muted)] shrink-0 mt-0.5">
                      {idx + 1}
                    </span>
                  )}
                  <div className="min-w-0">
                    <p
                      className={`text-sm font-bold ${
                        step.done ? 'text-[var(--sage-ink)]' : 'text-[var(--ink-primary)]'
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
                    className="px-3 py-1.5 rounded-xl bg-[var(--surface-card)] border border-[var(--border-hairline)] text-xs font-semibold text-[var(--indigo-ink)] hover:border-[var(--accent-primary)] transition-colors whitespace-nowrap shrink-0"
                  >
                    {step.actionLabel}
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>

        {/* Right: Live Mini ML Toy right on Home */}
        <div className="lg:col-span-6 m3-card p-6 flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-[var(--indigo-ink)] flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5" />
                <span>Mini ML Playground</span>
              </p>
              <h2 className="text-xl font-display font-bold text-[var(--ink-primary)] mt-0.5">
                Fit the line to the dots!
              </h2>
              <p className="text-sm text-[var(--ink-secondary)] mt-0.5">
                Drag the slope slider to shrink the dashed error gaps—this is how linear models learn.
              </p>
            </div>
            <div className="text-right shrink-0">
              <p className="text-[11px] font-semibold text-[var(--ink-muted)]">Loss (MSE)</p>
              <p
                data-testid="home-toy-mse"
                className={`text-xl font-mono font-bold tabular-nums ${
                  toySolved ? 'text-[var(--sage-primary)]' : 'text-[var(--coral-primary)]'
                }`}
              >
                {toyMse.toFixed(2)}
              </p>
            </div>
          </div>

          <div className="rounded-2xl bg-[var(--surface-canvas)] border border-[var(--border-hairline)] p-3">
            <svg
              viewBox="0 0 280 148"
              className="w-full h-36 block"
              role="img"
              aria-label={`Mini linear regression playground with slope ${toySlope.toFixed(2)} and MSE ${toyMse.toFixed(2)}`}
            >
              <line x1="28" y1="130" x2="262" y2="130" stroke="var(--border-strong)" strokeWidth="1.2" />
              <line x1="28" y1="16" x2="28" y2="130" stroke="var(--border-strong)" strokeWidth="1.2" />

              {MINI_TOY_POINTS.map((p) => {
                const pred = toySlope * p.x + 0.8;
                return (
                  <line
                    key={`mini-res-${p.x}`}
                    x1={toToyX(p.x)}
                    y1={toToyY(p.y)}
                    x2={toToyX(p.x)}
                    y2={toToyY(pred)}
                    stroke="var(--coral-primary)"
                    strokeWidth="2"
                    strokeDasharray="3 3"
                  />
                );
              })}

              <line
                x1={toToyX(0)}
                y1={toToyY(0.8)}
                x2={toToyX(5.5)}
                y2={toToyY(toySlope * 5.5 + 0.8)}
                stroke={toySolved ? 'var(--sage-primary)' : 'var(--accent-primary)'}
                strokeWidth="3"
                strokeLinecap="round"
              />

              {MINI_TOY_POINTS.map((p) => (
                <circle
                  key={`mini-pt-${p.x}`}
                  cx={toToyX(p.x)}
                  cy={toToyY(p.y)}
                  r="5.5"
                  fill="var(--ink-primary)"
                  stroke="var(--surface-card)"
                  strokeWidth="2"
                />
              ))}
            </svg>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="home-toy-slope" className="font-semibold text-[var(--ink-primary)]">
                Model Slope (weight)
              </label>
              <span className="font-mono font-semibold tabular-nums text-[var(--indigo-ink)]">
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
            <p className="text-xs font-semibold text-[var(--sage-ink)] min-h-[1.25rem]">
              {toySolved
                ? 'Bullseye! You just trained your first line with near-zero error.'
                : 'Tip: Nudge the slope closer to 1.50 to match the trend.'}
            </p>
          </div>
        </div>
      </section>

      {/* Live Progress Strip (Starts cleanly at 0% on a fresh launch, fills dynamically as you learn) */}
      <section
        aria-label="Progress Summary"
        className="grid grid-cols-2 lg:grid-cols-4 gap-4"
      >
        <div className="m3-card p-5 space-y-1">
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--ink-muted)]">
            <span>Course Progress</span>
            <Compass className="w-4 h-4 text-[var(--sage-primary)]" />
          </div>
          <p
            data-testid="metric-completion"
            className="text-3xl font-display font-bold tabular-nums text-[var(--ink-primary)]"
          >
            {completionPct}%
          </p>
          <p className="text-xs text-[var(--ink-secondary)] tabular-nums">
            {state.completedLessonIds.length} of {LESSONS.length} lessons completed
          </p>
        </div>

        <div className="m3-card p-5 space-y-1">
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--ink-muted)]">
            <span>Active Streak</span>
            <Flame className="w-4 h-4 text-[var(--coral-primary)]" />
          </div>
          <p className="text-3xl font-display font-bold tabular-nums text-[var(--ink-primary)]">
            {state.streakDays} {state.streakDays === 1 ? 'day' : 'days'}
          </p>
          <p className="text-xs text-[var(--ink-secondary)]">
            {state.streakDays === 0
              ? 'Complete any mini-step to light it up'
              : `Goal: ${state.preferences.studyDaysPerWeek} days / week`}
          </p>
        </div>

        <div className="m3-card p-5 space-y-1">
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--ink-muted)]">
            <span>Time Practiced</span>
            <Clock className="w-4 h-4 text-[var(--accent-primary)]" />
          </div>
          <p className="text-3xl font-display font-bold tabular-nums text-[var(--ink-primary)]">
            {state.minutesStudied < 60
              ? `${state.minutesStudied}m`
              : `${Math.floor(state.minutesStudied / 60)}h ${state.minutesStudied % 60}m`}
          </p>
          <p className="text-xs text-[var(--ink-secondary)] tabular-nums">
            {state.passedExerciseIds.length} Python scripts verified
          </p>
        </div>

        <div className="m3-card p-5 flex flex-col justify-between gap-1">
          <div>
            <div className="flex items-center justify-between text-xs font-semibold text-[var(--ink-muted)]">
              <span>Memory Deck</span>
              <Layers className="w-4 h-4 text-[var(--sand-primary)]" />
            </div>
            <p
              data-testid="metric-due-reviews"
              className="text-3xl font-display font-bold tabular-nums text-[var(--ink-primary)] mt-1"
            >
              {dueCards.length} ready
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('review')}
            className="text-left text-xs font-bold text-[var(--indigo-ink)] hover:underline"
          >
            Flip flashcards →
          </button>
        </div>
      </section>

      {/* Six Soft Botanical ML Worlds Ready to Explore */}
      <section aria-label="Explore the Six Learning Worlds" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl font-display font-bold text-[var(--ink-primary)]">
              Six ML Worlds Waiting for You
            </h2>
            <p className="text-sm text-[var(--ink-secondary)]">
              Jump into any world—each lesson blends plain-English intuition, live toys, and real Python.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('curriculum')}
            className="text-sm font-bold text-[var(--indigo-ink)] hover:underline whitespace-nowrap"
          >
            View full Learning Map →
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {TRACKS.map((track) => {
            const theme = TRACK_THEMES[track.id];
            const trackLessons = LESSONS.filter((l) => l.trackId === track.id);
            const doneCount = trackLessons.filter((l) =>
              state.completedLessonIds.includes(l.id)
            ).length;
            const score = state.skillScores[track.id] ?? 0;

            return (
              <motion.button
                key={track.id}
                type="button"
                whileHover={{ y: -3 }}
                whileTap={{ scale: 0.985 }}
                onClick={() => openFirstLessonInTrack(track.id)}
                className="text-left m3-card p-5 flex flex-col justify-between gap-4 hover:shadow-[var(--shadow-elevated)] transition-shadow"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="text-xs font-bold px-2.5 py-1 rounded-xl"
                      style={{
                        backgroundColor: theme.surfaceBg,
                        color: theme.inkColor,
                      }}
                    >
                      {theme.worldLabel}
                    </span>
                    <span className="text-xs font-semibold text-[var(--ink-muted)]">
                      {track.difficulty}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-lg font-display font-bold text-[var(--ink-primary)]">
                      {track.title}
                    </h3>
                    <p className="text-sm text-[var(--ink-secondary)] mt-1 leading-relaxed">
                      {track.description}
                    </p>
                  </div>
                </div>

                <div className="space-y-2 pt-2 border-t border-[var(--border-hairline)]">
                  <div className="flex items-center justify-between text-xs tabular-nums">
                    <span className="font-semibold text-[var(--ink-secondary)]">
                      {doneCount}/{trackLessons.length} lessons
                    </span>
                    <span className="font-mono font-semibold" style={{ color: theme.inkColor }}>
                      {score === 0 ? 'Ready to start' : `${score}% mastery`}
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[var(--surface-subtle)] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.max(doneCount > 0 || score > 0 ? 8 : 0, score)}%`,
                        backgroundColor: theme.barColor,
                      }}
                    />
                  </div>
                </div>
              </motion.button>
            );
          })}
        </div>
      </section>

      {/* Bottom Row: Weekly Study Plan Snapshot & Unlockable Milestones */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 m3-card p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-display font-bold text-[var(--ink-primary)]">
                Your Personalized Study Plan
              </h2>
              <p className="text-xs text-[var(--ink-muted)] mt-0.5">
                {goalMeta.label} · {state.preferences.minutesPerDay} min/day · {state.preferences.studyDaysPerWeek} days/week
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('schedule')}
              className="text-xs font-bold text-[var(--indigo-ink)] hover:underline whitespace-nowrap"
            >
              Customize schedule
            </button>
          </div>

          <ul className="space-y-2.5">
            {schedule.slice(0, 4).map((task) => {
              const done = state.completedTaskIds.includes(task.id);
              return (
                <li
                  key={task.id}
                  className="p-3.5 rounded-2xl bg-[var(--surface-canvas)] border border-[var(--border-hairline)] flex items-start gap-3"
                >
                  <button
                    type="button"
                    onClick={() => onToggleTask(task.id, task.durationMinutes)}
                    aria-label={`${done ? 'Mark incomplete' : 'Mark complete'}: ${task.title}`}
                    className="mt-0.5 text-[var(--ink-muted)] hover:text-[var(--sage-primary)] transition-colors shrink-0"
                  >
                    {done ? (
                      <CheckCircle2 className="w-5 h-5 text-[var(--sage-primary)]" />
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

        <div className="lg:col-span-5 m3-card p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-display font-bold text-[var(--ink-primary)]">
                Milestones to Unlock
              </h2>
              <p className="text-xs text-[var(--ink-muted)] mt-0.5">
                Every little step counts—watch these light up as you explore.
              </p>
            </div>
            <Award className="w-5 h-5 text-[var(--sand-primary)] shrink-0" />
          </div>

          <ul className="space-y-2.5">
            {milestones.map((ms) => (
              <li
                key={ms.id}
                className={`p-3.5 rounded-2xl border flex items-start justify-between gap-3 ${
                  ms.unlocked
                    ? 'bg-[var(--sage-container)] border-[var(--sage-border)]'
                    : 'bg-[var(--surface-canvas)] border-[var(--border-hairline)]'
                }`}
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  {ms.unlocked ? (
                    <CheckCircle2 className="w-4 h-4 text-[var(--sage-primary)] shrink-0 mt-0.5" />
                  ) : (
                    <Code2 className="w-4 h-4 text-[var(--ink-muted)] shrink-0 mt-0.5" />
                  )}
                  <div>
                    <p className="text-sm font-bold text-[var(--ink-primary)]">{ms.title}</p>
                    <p className="text-xs text-[var(--ink-secondary)] mt-0.5">{ms.description}</p>
                  </div>
                </div>
                <span className="text-[11px] font-mono font-semibold tabular-nums text-[var(--ink-muted)] whitespace-nowrap shrink-0">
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

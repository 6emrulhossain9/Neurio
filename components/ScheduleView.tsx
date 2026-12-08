'use client';

import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { LearnerGoal, LearningState, ScheduledTask, StudyPreferences } from '@/lib/types';
import { GOAL_METADATA } from '@/lib/scheduleEngine';
import { Circle, ArrowRight, RotateCcw } from 'lucide-react';
import {
  HairlineSegmentedControl,
  HairlineSpringNumber,
  HairlineCheckDraw,
  HairlineCelebrationBurst,
} from './HairlinePrimitives';

interface ScheduleViewProps {
  state: LearningState;
  schedule: ScheduledTask[];
  onUpdatePreferences: (partial: Partial<StudyPreferences>) => void;
  onToggleTask: (taskId: string, durationMinutes: number) => void;
  onOpenLesson: (lessonId: string) => void;
  onNavigateTab: (tab: 'review' | 'assessments') => void;
  onResetProgress: () => void;
}

const DAILY_OPTIONS = [
  { value: 15, label: '15 min' },
  { value: 20, label: '20 min' },
  { value: 30, label: '30 min' },
  { value: 45, label: '45 min' },
  { value: 60, label: '60 min' },
] as const;

const DAY_COUNT_OPTIONS = [
  { value: 3, label: '3 days' },
  { value: 4, label: '4 days' },
  { value: 5, label: '5 days' },
  { value: 6, label: '6 days' },
  { value: 7, label: '7 days' },
] as const;

const GOAL_TINTS: Record<LearnerGoal, { bg: string; num: string }> = {
  foundations: { bg: 'var(--sage-container)', num: '01' },
  'data-science': { bg: 'var(--indigo-container)', num: '02' },
  'ml-engineer': { bg: 'var(--coral-container)', num: '03' },
  'deep-learning': { bg: 'var(--sand-container)', num: '04' },
};

export function ScheduleView({
  state,
  schedule,
  onUpdatePreferences,
  onToggleTask,
  onOpenLesson,
  onNavigateTab,
  onResetProgress,
}: ScheduleViewProps) {
  const [confirmReset, setConfirmReset] = useState(false);
  const [celebratedTaskId, setCelebratedTaskId] = useState<string | null>(null);

  const totalWeeklyMinutes = useMemo(
    () => schedule.reduce((sum, task) => sum + task.durationMinutes, 0),
    [schedule]
  );

  const groupedByDay = useMemo(() => {
    const map = new Map<string, ScheduledTask[]>();
    for (const task of schedule) {
      const list = map.get(task.dayLabel) ?? [];
      list.push(task);
      map.set(task.dayLabel, list);
    }
    return Array.from(map.entries());
  }, [schedule]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b-[1.5px] border-[var(--border-ink)]">
        <div className="space-y-1.5">
          <p className="text-xs font-semibold text-[var(--ink-secondary)]">
            <span className="font-mono font-bold text-[var(--accent-primary)]">Adaptive Weekly Rhythm</span>
            <span aria-hidden="true"> · </span>
            <span>Auto-Balances Lessons &amp; Recall</span>
          </p>
          <h1 className="text-3xl sm:text-4xl font-display font-extrabold tracking-tight text-[var(--ink-primary)]">
            Study Plan
          </h1>
          <p className="text-[15px] text-[var(--ink-secondary)] max-w-[65ch]">
            Pick your learning path and comfortable daily pace. Neurio reshapes your 7-day notebook immediately.
          </p>
        </div>

        <div className="px-4 py-3 rounded-[var(--radius-md)] bg-[var(--sage-container)] border-[1.5px] border-[var(--border-ink)] shadow-[2.5px_2.5px_0_#161922] text-left sm:text-right shrink-0">
          <p className="text-xs font-bold text-[var(--sage-ink)]">Weekly Budget</p>
          <p
            data-testid="schedule-weekly-minutes"
            className="text-xl font-bold font-mono tabular-nums text-[var(--ink-primary)]"
          >
            <HairlineSpringNumber value={totalWeeklyMinutes} suffix=" min" /> · {schedule.length} tasks
          </p>
        </div>
      </div>

      {/* Goal & Availability Dials */}
      <section aria-label="Study Goals and Availability" className="riso-sheet p-6 space-y-6">
        <div className="space-y-3">
          <h2 className="text-base font-display font-extrabold text-[var(--ink-primary)]">
            Your Learning Path
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {(Object.keys(GOAL_METADATA) as LearnerGoal[]).map((goalKey) => {
              const info = GOAL_METADATA[goalKey];
              const tint = GOAL_TINTS[goalKey];
              const active = state.preferences.goal === goalKey;
              return (
                <button
                  key={goalKey}
                  type="button"
                  onClick={() => onUpdatePreferences({ goal: goalKey })}
                  style={{ backgroundColor: active ? tint.bg : 'var(--surface-canvas)' }}
                  className={`riso-btn text-left p-4 rounded-[var(--radius-md)] border-[1.5px] transition-all ${
                    active
                      ? 'border-[var(--border-ink)] shadow-[3px_3px_0_#161922]'
                      : 'border-[var(--border-hairline)] hover:border-[var(--border-ink)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-display font-bold text-[var(--ink-primary)]">
                      {info.label}
                    </p>
                    <span className="font-mono text-[11px] font-bold text-[var(--ink-muted)]">
                      {tint.num}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--ink-secondary)] mt-1 leading-relaxed">
                    {info.summary}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-5 border-t border-[var(--border-hairline)]">
          <div className="space-y-2.5">
            <p className="text-sm font-bold text-[var(--ink-primary)]">Daily study time</p>
            <HairlineSegmentedControl
              options={DAILY_OPTIONS}
              value={state.preferences.minutesPerDay}
              onChange={(mins) => onUpdatePreferences({ minutesPerDay: mins })}
              layoutId="schedule-daily-mins"
              ariaLabel="Daily study minutes"
              mono
            />
          </div>

          <div className="space-y-2.5">
            <p className="text-sm font-bold text-[var(--ink-primary)]">Study days per week</p>
            <HairlineSegmentedControl
              options={DAY_COUNT_OPTIONS}
              value={state.preferences.studyDaysPerWeek}
              onChange={(days) => onUpdatePreferences({ studyDaysPerWeek: days })}
              layoutId="schedule-days-week"
              ariaLabel="Study days per week"
              mono
            />
          </div>
        </div>
      </section>

      {/* Animated Weekly Plan Sheets */}
      <section aria-label="Generated Weekly Plan" className="space-y-4">
        {groupedByDay.map(([dayLabel, tasks]) => {
          const dayMinutes = tasks.reduce((s, t) => s + t.durationMinutes, 0);
          return (
            <motion.div
              key={dayLabel}
              layout
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 360, damping: 30 }}
              className="riso-sheet overflow-hidden"
            >
              <div className="px-6 py-3.5 border-b-[1.5px] border-[var(--border-ink)] bg-[var(--surface-rail)] flex items-center justify-between">
                <h3 className="text-base font-display font-extrabold text-[var(--ink-primary)]">
                  {dayLabel}
                </h3>
                <span className="text-xs font-mono font-bold tabular-nums text-[var(--ink-secondary)]">
                  {dayMinutes} min planned
                </span>
              </div>

              <ul className="divide-y divide-[var(--border-hairline)]">
                {tasks.map((task) => {
                  const done = state.completedTaskIds.includes(task.id);
                  const typeColor =
                    task.taskType === 'Lesson'
                      ? 'text-[var(--sage-ink)]'
                      : task.taskType === 'Review'
                      ? 'text-[var(--sand-ink)]'
                      : 'text-[var(--coral-ink)]';

                  return (
                    <motion.li
                      key={task.id}
                      layout
                      transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                      className={`px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                        done ? 'bg-[var(--sage-container)]/45' : ''
                      }`}
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <button
                          type="button"
                          onClick={() => {
                            if (!done) {
                              setCelebratedTaskId(task.id);
                            } else if (celebratedTaskId === task.id) {
                              setCelebratedTaskId(null);
                            }
                            onToggleTask(task.id, task.durationMinutes);
                          }}
                          aria-label={`${done ? 'Mark incomplete' : 'Mark complete'}: ${task.title}`}
                          className="relative mt-0.5 text-[var(--ink-muted)] hover:text-[var(--sage-primary)] transition-colors shrink-0"
                        >
                          {done ? (
                            <span className="inline-flex text-[var(--status-success)]">
                              <HairlineCheckDraw className="w-5 h-5" />
                            </span>
                          ) : (
                            <Circle className="w-5 h-5" />
                          )}
                          <span className="absolute top-1/2 left-1/2">
                            <HairlineCelebrationBurst active={done && celebratedTaskId === task.id} />
                          </span>
                        </button>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-baseline gap-2">
                            <span className={`font-mono text-[11px] font-bold ${typeColor}`}>
                              {task.taskType}
                            </span>
                            <span aria-hidden="true" className="text-[var(--ink-muted)] text-xs">
                              ·
                            </span>
                            <p
                              className={`text-sm font-bold ${
                                done
                                  ? 'line-through text-[var(--ink-muted)]'
                                  : 'text-[var(--ink-primary)]'
                              }`}
                            >
                              {task.title}
                            </p>
                          </div>
                          <p className="text-xs text-[var(--ink-secondary)] mt-1 tabular-nums">
                            {task.durationMinutes} min · {task.reason}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          if (task.lessonId) onOpenLesson(task.lessonId);
                          else if (task.taskType === 'Review') onNavigateTab('review');
                          else onNavigateTab('assessments');
                        }}
                        className="riso-btn inline-flex items-center gap-1 px-3 py-1.5 rounded-[var(--radius-sm)] border-[1.5px] border-[var(--border-ink)] bg-[var(--surface-card)] text-[var(--ink-primary)] text-xs font-bold hover:bg-[var(--indigo-container)] whitespace-nowrap shrink-0 self-start sm:self-center"
                      >
                        <span>Open</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </motion.li>
                  );
                })}
              </ul>
            </motion.div>
          );
        })}
      </section>

      {/* Clean Fresh-Start Reset Option (inline confirmation) */}
      <section
        aria-label="Reset Learning Progress"
        className="riso-sheet p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[var(--surface-rail)]"
      >
        <div>
          <h3 className="text-sm font-display font-extrabold text-[var(--ink-primary)]">
            Want a clean notebook?
          </h3>
          <p className="text-xs text-[var(--ink-secondary)] mt-0.5">
            Reset all completed lessons, streaks, skill scores, and starter quests back to 0%.
          </p>
        </div>

        {!confirmReset ? (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="riso-btn inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-[var(--radius-md)] border-[1.5px] border-[var(--border-ink)] bg-[var(--surface-card)] text-[var(--ink-primary)] hover:bg-[var(--coral-container)] whitespace-nowrap min-h-[40px] self-start sm:self-center"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Progress</span>
          </button>
        ) : (
          <div className="flex items-center gap-2 self-start sm:self-center">
            <button
              type="button"
              onClick={() => {
                onResetProgress();
                setConfirmReset(false);
              }}
              className="riso-btn riso-btn-ink px-3.5 py-2 text-xs font-bold rounded-[var(--radius-md)] bg-[var(--coral-primary)] text-[var(--ink-inverse)] whitespace-nowrap min-h-[40px]"
            >
              Yes, reset to 0%
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="riso-btn px-3.5 py-2 text-xs font-bold rounded-[var(--radius-md)] border-[1.5px] border-[var(--border-ink)] bg-[var(--surface-card)] text-[var(--ink-primary)] min-h-[40px]"
            >
              Cancel
            </button>
          </div>
        )}
      </section>
    </div>
  );
}

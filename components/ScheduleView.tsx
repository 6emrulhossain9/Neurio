'use client';

import React, { useMemo, useState } from 'react';
import { LearnerGoal, LearningState, ScheduledTask, StudyPreferences } from '@/lib/types';
import { GOAL_METADATA } from '@/lib/scheduleEngine';
import { CheckCircle2, Circle, ArrowRight, CalendarDays, RotateCcw } from 'lucide-react';

interface ScheduleViewProps {
  state: LearningState;
  schedule: ScheduledTask[];
  onUpdatePreferences: (partial: Partial<StudyPreferences>) => void;
  onToggleTask: (taskId: string, durationMinutes: number) => void;
  onOpenLesson: (lessonId: string) => void;
  onNavigateTab: (tab: 'review' | 'assessments') => void;
  onResetProgress: () => void;
}

const DAILY_OPTIONS = [15, 30, 45, 60, 90];
const DAY_COUNT_OPTIONS = [3, 4, 5, 6, 7];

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
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-[var(--radius-sm)] bg-[var(--indigo-container)] text-[var(--indigo-ink)] text-xs font-bold">
            <CalendarDays className="w-3.5 h-3.5" />
            <span>Auto-Adapts to Your Rhythm</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--ink-primary)]">
            Study Plan
          </h1>
          <p className="text-[15px] text-[var(--ink-secondary)] max-w-[65ch]">
            Pick your adventure goal and how much time feels comfy each day. Neurio reshapes your weekly plan instantly.
          </p>
        </div>

        <div className="px-4 py-3 rounded-[var(--radius-lg)] bg-[var(--sage-container)] border border-[var(--sage-border)] text-left sm:text-right shrink-0">
          <p className="text-xs font-bold text-[var(--sage-ink)]">Weekly Rhythm</p>
          <p
            data-testid="schedule-weekly-minutes"
            className="text-xl font-bold font-mono tabular-nums text-[var(--ink-primary)]"
          >
            {totalWeeklyMinutes} min · {schedule.length} tasks
          </p>
        </div>
      </div>

      {/* Goal & Availability Controls */}
      <section aria-label="Study Goals and Availability" className="m3-card p-6 space-y-6">
        <div className="space-y-3">
          <h2 className="text-base font-semibold text-[var(--ink-primary)]">
            Your Learning Path
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {(Object.keys(GOAL_METADATA) as LearnerGoal[]).map((goalKey) => {
              const info = GOAL_METADATA[goalKey];
              const active = state.preferences.goal === goalKey;
              return (
                <button
                  key={goalKey}
                  type="button"
                  onClick={() => onUpdatePreferences({ goal: goalKey })}
                  className={`m3-btn-tactile text-left p-4 rounded-[var(--radius-md)] border-2 transition-colors ${
                    active
                      ? 'border-[var(--accent-primary)] bg-[var(--indigo-container)]'
                      : 'border-[var(--border-hairline)] bg-[var(--surface-canvas)] hover:border-[var(--accent-border)]'
                  }`}
                >
                  <p className="text-sm font-display font-semibold text-[var(--ink-primary)]">
                    {info.label}
                  </p>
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
            <p className="text-sm font-bold text-[var(--ink-primary)]">
              Daily study time
            </p>
            <div
              className="inline-flex flex-wrap items-center gap-1 p-1 rounded-[var(--radius-md)] bg-[var(--surface-subtle)]"
              role="group"
              aria-label="Daily study minutes"
            >
              {DAILY_OPTIONS.map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => onUpdatePreferences({ minutesPerDay: mins })}
                  className={`px-3.5 py-2 text-xs font-bold font-mono tabular-nums rounded-[var(--radius-sm)] transition-colors whitespace-nowrap ${
                    state.preferences.minutesPerDay === mins
                      ? 'bg-[var(--surface-card)] text-[var(--indigo-ink)] shadow-[var(--shadow-subtle)]'
                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  {mins} min
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2.5">
            <p className="text-sm font-bold text-[var(--ink-primary)]">
              Study days per week
            </p>
            <div
              className="inline-flex flex-wrap items-center gap-1 p-1 rounded-[var(--radius-md)] bg-[var(--surface-subtle)]"
              role="group"
              aria-label="Study days per week"
            >
              {DAY_COUNT_OPTIONS.map((days) => (
                <button
                  key={days}
                  type="button"
                  onClick={() => onUpdatePreferences({ studyDaysPerWeek: days })}
                  className={`px-3.5 py-2 text-xs font-bold font-mono tabular-nums rounded-[var(--radius-sm)] transition-colors whitespace-nowrap ${
                    state.preferences.studyDaysPerWeek === days
                      ? 'bg-[var(--surface-card)] text-[var(--indigo-ink)] shadow-[var(--shadow-subtle)]'
                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  {days} days
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Automated Weekly Plan */}
      <section aria-label="Generated Weekly Plan" className="space-y-4">
        {groupedByDay.map(([dayLabel, tasks]) => {
          const dayMinutes = tasks.reduce((s, t) => s + t.durationMinutes, 0);
          return (
            <div key={dayLabel} className="m3-card overflow-hidden">
              <div className="px-6 py-3.5 border-b border-[var(--border-hairline)] bg-[var(--surface-canvas)] flex items-center justify-between">
                <h3 className="text-sm font-display font-semibold text-[var(--ink-primary)]">
                  {dayLabel}
                </h3>
                <span className="text-xs font-mono font-bold tabular-nums px-2.5 py-0.5 rounded-[var(--radius-sm)] bg-[var(--surface-card)] text-[var(--ink-secondary)] border border-[var(--border-hairline)]">
                  {dayMinutes} min planned
                </span>
              </div>

              <ul className="divide-y divide-[var(--border-hairline)]">
                {tasks.map((task) => {
                  const done = state.completedTaskIds.includes(task.id);
                  const badgeStyle =
                    task.taskType === 'Lesson'
                      ? 'bg-[var(--sage-container)] text-[var(--sage-ink)]'
                      : task.taskType === 'Review'
                      ? 'bg-[var(--sand-container)] text-[var(--sand-ink)]'
                      : 'bg-[var(--coral-container)] text-[var(--coral-ink)]';

                  return (
                    <li
                      key={task.id}
                      className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <button
                          type="button"
                          onClick={() => onToggleTask(task.id, task.durationMinutes)}
                          aria-label={`${done ? 'Mark incomplete' : 'Mark complete'}: ${task.title}`}
                          className="mt-0.5 text-[var(--ink-muted)] hover:text-[var(--sage-primary)] transition-colors shrink-0"
                        >
                          {done ? (
                            <CheckCircle2 className="w-5 h-5 text-[var(--status-success)]" />
                          ) : (
                            <Circle className="w-5 h-5" />
                          )}
                        </button>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`text-[11px] font-bold px-2 py-0.5 rounded-[var(--radius-sm)] ${badgeStyle}`}
                            >
                              {task.taskType}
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
                          <p className="text-xs text-[var(--ink-secondary)] mt-1">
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
                        className="m3-btn-tactile inline-flex items-center gap-1 px-3 py-1.5 rounded-[var(--radius-sm)] bg-[var(--indigo-container)] text-[var(--indigo-ink)] text-xs font-bold hover:bg-[var(--accent-border)] whitespace-nowrap shrink-0 self-start sm:self-center"
                      >
                        <span>Open</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </section>

      {/* Clean Fresh-Start Reset Option (inline confirmation, no native alert/confirm) */}
      <section
        aria-label="Reset Learning Progress"
        className="m3-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[var(--surface-canvas)]"
      >
        <div>
          <h3 className="text-sm font-display font-semibold text-[var(--ink-primary)]">
            Want a clean slate?
          </h3>
          <p className="text-xs text-[var(--ink-secondary)] mt-0.5">
            Reset all completed lessons, streaks, skill scores, and starter quests back to 0%.
          </p>
        </div>

        {!confirmReset ? (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="m3-btn-tactile inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-[var(--radius-md)] border border-[var(--border-hairline)] bg-[var(--surface-card)] text-[var(--ink-secondary)] hover:text-[var(--coral-ink)] hover:border-[var(--coral-border)] whitespace-nowrap min-h-[40px] self-start sm:self-center"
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
              className="m3-btn-tactile px-3.5 py-2 text-xs font-bold rounded-[var(--radius-md)] bg-[var(--coral-primary)] text-[var(--ink-inverse)] hover:opacity-95 whitespace-nowrap min-h-[40px]"
            >
              Yes, reset to 0%
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="m3-btn-tactile px-3.5 py-2 text-xs font-bold rounded-[var(--radius-md)] border border-[var(--border-hairline)] bg-[var(--surface-card)] text-[var(--ink-secondary)] min-h-[40px]"
            >
              Cancel
            </button>
          </div>
        )}
      </section>
    </div>
  );
}

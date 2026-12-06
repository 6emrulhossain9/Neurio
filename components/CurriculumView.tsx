'use client';

import React, { useState, useMemo } from 'react';
import { motion } from 'motion/react';
import { DifficultyLevel, LearningState } from '@/lib/types';
import { TRACKS, getLessonsByTrack } from '@/lib/curriculum';
import { TRACK_THEMES } from '@/lib/trackTheme';
import { CheckCircle2, Circle, ChevronRight, Search, Compass, Clock, FlaskConical } from 'lucide-react';

interface CurriculumViewProps {
  state: LearningState;
  onOpenLesson: (lessonId: string) => void;
}

export function CurriculumView({ state, onOpenLesson }: CurriculumViewProps) {
  const [difficultyFilter, setDifficultyFilter] = useState<'All' | DifficultyLevel>('All');
  const [query, setQuery] = useState('');

  const filteredTracks = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TRACKS.map((track) => {
      const lessons = getLessonsByTrack(track.id).filter((lesson) => {
        const diffOk = difficultyFilter === 'All' || lesson.difficulty === difficultyFilter;
        const textOk =
          !q ||
          lesson.title.toLowerCase().includes(q) ||
          lesson.summary.toLowerCase().includes(q) ||
          track.title.toLowerCase().includes(q);
        return diffOk && textOk;
      });
      return { track, lessons };
    }).filter((entry) => entry.lessons.length > 0);
  }, [difficultyFilter, query]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-[var(--radius-sm)] bg-[var(--sage-container)] text-[var(--sage-ink)] text-xs font-bold">
            <Compass className="w-3.5 h-3.5" />
            <span>6 Interactive Worlds · 12 Bite-Sized Steps</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--ink-primary)]">
            Learning Map
          </h1>
          <p className="text-[15px] text-[var(--ink-secondary)] max-w-[65ch]">
            Explore at your own pace — every step pairs a plain-language idea, a live visual lab, and a hands-on Python challenge.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search
              className="w-4 h-4 text-[var(--ink-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <label htmlFor="curriculum-search" className="sr-only">
              Search lessons
            </label>
            <input
              id="curriculum-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search topics…"
              className="pl-10 pr-3.5 py-2.5 text-sm rounded-[var(--radius-md)] border border-[var(--border-hairline)] bg-[var(--surface-card)] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] w-52 sm:w-56 min-h-[44px]"
            />
          </div>

          <div
            className="inline-flex items-center gap-1 p-1 rounded-[var(--radius-md)] bg-[var(--surface-subtle)]"
            role="group"
            aria-label="Filter learning map by difficulty"
          >
            {(['All', 'Beginner', 'Intermediate', 'Advanced'] as const).map((level) => (
              <button
                key={level}
                type="button"
                onClick={() => setDifficultyFilter(level)}
                className={`px-3 py-2 text-xs font-bold rounded-[var(--radius-sm)] transition-colors whitespace-nowrap ${
                  difficultyFilter === level
                    ? 'bg-[var(--surface-card)] text-[var(--indigo-ink)] shadow-[var(--shadow-subtle)]'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                {level}
              </button>
            ))}
          </div>
        </div>
      </div>

      {filteredTracks.length === 0 ? (
        <div className="m3-card p-8 text-center space-y-3">
          <p className="text-base font-display font-semibold text-[var(--ink-primary)]">
            No lessons match “{query}”.
          </p>
          <p className="text-sm text-[var(--ink-secondary)]">
            Try clearing your search or switching back to all difficulty levels.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setDifficultyFilter('All');
            }}
            className="m3-btn-tactile px-4 py-2.5 text-sm font-display font-medium rounded-[var(--radius-md)] bg-[var(--accent-primary)] text-[var(--ink-inverse)] hover:bg-[var(--accent-hover)] min-h-[44px]"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {filteredTracks.map(({ track, lessons }) => {
            const theme = TRACK_THEMES[track.id];
            const trackScore = state.skillScores[track.id] ?? 0;
            const completedInTrack = lessons.filter((l) =>
              state.completedLessonIds.includes(l.id)
            ).length;
            const worldPct = Math.round((completedInTrack / Math.max(1, lessons.length)) * 100);

            return (
              <section
                key={track.id}
                aria-label={track.title}
                className="m3-card overflow-hidden"
              >
                <div
                  className="px-6 py-5 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  style={{
                    backgroundColor: theme.surfaceBg,
                    borderColor: theme.surfaceBorder,
                  }}
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-bold tabular-nums">
                      <span
                        className="px-2.5 py-0.5 rounded-[var(--radius-sm)] bg-[var(--surface-card)]"
                        style={{ color: theme.inkColor }}
                      >
                        {theme.worldLabel}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-[var(--radius-sm)] bg-[var(--surface-card)] text-[var(--ink-secondary)]">
                        {track.difficulty}
                      </span>
                      <span style={{ color: theme.inkColor }}>
                        {completedInTrack === 0
                          ? `${lessons.length} steps ready`
                          : `${completedInTrack} / ${lessons.length} done`}
                      </span>
                    </div>
                    <h2 className="text-lg font-semibold text-[var(--ink-primary)]">
                      {track.title}
                    </h2>
                    <p className="text-sm text-[var(--ink-secondary)] max-w-[65ch]">
                      {track.description}
                    </p>
                  </div>

                  <div className="sm:w-40 shrink-0 space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span style={{ color: theme.inkColor }}>Mastery</span>
                      <span className="font-mono tabular-nums text-[var(--ink-primary)]">
                        {trackScore}%
                      </span>
                    </div>
                    <div className="h-2.5 rounded-full bg-[var(--surface-card)] overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.max(worldPct, trackScore)}%` }}
                        transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                        className="h-full rounded-full"
                        style={{ backgroundColor: theme.barColor }}
                      />
                    </div>
                  </div>
                </div>

                <ul className="divide-y divide-[var(--border-hairline)]">
                  {lessons.map((lesson) => {
                    const completed = state.completedLessonIds.includes(lesson.id);
                    const exercisePassed = state.passedExerciseIds.includes(lesson.id);
                    return (
                      <li key={lesson.id}>
                        <button
                          type="button"
                          onClick={() => onOpenLesson(lesson.id)}
                          className="w-full text-left px-6 py-4 flex items-center justify-between gap-4 hover:bg-[var(--surface-canvas)] transition-colors group"
                        >
                          <div className="flex items-start gap-3.5 min-w-0">
                            {completed ? (
                              <CheckCircle2 className="w-5 h-5 text-[var(--status-success)] shrink-0 mt-0.5" />
                            ) : (
                              <Circle className="w-5 h-5 text-[var(--border-strong)] shrink-0 mt-0.5 group-hover:text-[var(--accent-primary)] transition-colors" />
                            )}
                            <div className="min-w-0">
                              <p className="text-[15px] font-bold text-[var(--ink-primary)] group-hover:text-[var(--accent-primary)] transition-colors">
                                {lesson.order}. {lesson.title}
                              </p>
                              <p className="text-sm text-[var(--ink-secondary)] mt-0.5 line-clamp-1">
                                {lesson.summary}
                              </p>
                              <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--ink-muted)] mt-1.5 tabular-nums font-semibold">
                                <span className="inline-flex items-center gap-1">
                                  <Clock className="w-3.5 h-3.5" />
                                  <span>{lesson.durationMinutes} min</span>
                                </span>
                                <span className="inline-flex items-center gap-1">
                                  <FlaskConical className="w-3.5 h-3.5" />
                                  <span>{lesson.simulationTitle}</span>
                                </span>
                                {exercisePassed && (
                                  <span className="text-[var(--status-success)]">
                                    Code passed
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          <span className="inline-flex items-center gap-1 text-xs font-bold text-[var(--accent-primary)] shrink-0">
                            <span className="hidden sm:inline">
                              {completed ? 'Revisit' : 'Start'}
                            </span>
                            <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}

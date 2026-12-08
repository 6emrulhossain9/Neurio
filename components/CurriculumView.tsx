'use client';

import React, { useState, useMemo } from 'react';
import Image from 'next/image';
import { motion } from 'motion/react';
import neuralPrint from '@/src/assets/images/risograph_world_neural_1796717075100.jpg';
import { DifficultyLevel, LearningState } from '@/lib/types';
import { LESSONS, TRACKS, getLessonsByTrack } from '@/lib/curriculum';
import { TRACK_THEMES } from '@/lib/trackTheme';
import { Circle, ChevronRight, Search, Clock, FlaskConical } from 'lucide-react';
import {
  HairlineCheckDraw,
  HairlineProgressRing,
  HairlineSegmentedControl,
} from './HairlinePrimitives';

const DIFFICULTY_OPTIONS = [
  { value: 'All', label: 'All' },
  { value: 'Beginner', label: 'Beginner' },
  { value: 'Intermediate', label: 'Intermediate' },
  { value: 'Advanced', label: 'Advanced' },
] as const;

interface CurriculumViewProps {
  state: LearningState;
  onOpenLesson: (lessonId: string) => void;
}

export function CurriculumView({ state, onOpenLesson }: CurriculumViewProps) {
  const [difficultyFilter, setDifficultyFilter] = useState<'All' | DifficultyLevel>('All');
  const [query, setQuery] = useState('');

  const completionPct = Math.round((state.completedLessonIds.length / LESSONS.length) * 100);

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
      {/* Editorial Atlas Header + Filter Controls */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 pb-5 border-b-[1.5px] border-[var(--border-ink)]">
        <div className="space-y-1.5">
          <p className="text-xs font-semibold text-[var(--ink-secondary)]">
            <span className="font-mono font-bold text-[var(--sage-ink)]">06 Worlds</span>
            <span aria-hidden="true"> · </span>
            <span>12 Interactive Steps</span>
            <span aria-hidden="true"> · </span>
            <span>Self-Paced Studio Trail</span>
          </p>
          <h1 className="text-3xl sm:text-4xl font-display font-extrabold tracking-tight text-[var(--ink-primary)]">
            Learning Map
          </h1>
          <p className="text-[15px] text-[var(--ink-secondary)] max-w-[60ch]">
            Follow the connected trail from Python fundamentals to neural networks — every stop pairs an interactive drafting lab with verified code.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search
              className="w-4 h-4 text-[var(--ink-primary)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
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
              className="pl-10 pr-3.5 py-2 text-sm rounded-[var(--radius-md)] border-[1.5px] border-[var(--border-ink)] bg-[var(--surface-card)] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] w-52 sm:w-56 min-h-[44px]"
            />
          </div>

          <HairlineSegmentedControl
            options={DIFFICULTY_OPTIONS}
            value={difficultyFilter}
            onChange={setDifficultyFilter}
            layoutId="curriculum-diff-tab"
            ariaLabel="Filter learning map by difficulty"
          />
        </div>
      </div>

      {/* Panoramic Risograph Atlas Showcase Strip */}
      <section className="riso-sheet overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-7 relative h-44 lg:h-auto min-h-[176px] overflow-hidden border-b-[1.5px] lg:border-b-0 lg:border-r-[1.5px] border-[var(--border-ink)] bg-[var(--surface-canvas)]">
          <Image
            src={neuralPrint}
            alt="Risograph botanical neural network greenhouse with glowing geometric lantern nodes"
            fill
            sizes="(max-width: 1024px) 100vw, 620px"
            referrerPolicy="no-referrer"
            className="object-cover"
          />
        </div>
        <div className="lg:col-span-5 p-6 flex items-center justify-between gap-4 bg-[var(--surface-card)]">
          <div className="space-y-1.5">
            <p className="text-xs font-bold text-[var(--accent-primary)]">Atlas Progress</p>
            <h2 className="text-xl font-display font-extrabold text-[var(--ink-primary)]">
              {state.completedLessonIds.length === 0
                ? 'Ready for World 01'
                : `${state.completedLessonIds.length} of ${LESSONS.length} steps stamped`}
            </h2>
            <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">
              Every chapter connects plain-language intuition, visual experiments, and runnable Python tests.
            </p>
          </div>
          <div className="relative flex items-center justify-center shrink-0">
            <HairlineProgressRing percent={completionPct} size={60} strokeWidth={5} />
            <span className="absolute font-mono text-xs font-bold tabular-nums text-[var(--ink-primary)]">
              {completionPct}%
            </span>
          </div>
        </div>
      </section>

      {/* Winding Editorial Trail of Chapters */}
      {filteredTracks.length === 0 ? (
        <div className="riso-sheet p-8 text-center space-y-3">
          <p className="text-base font-display font-bold text-[var(--ink-primary)]">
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
            className="riso-btn riso-btn-ink px-4 py-2.5 text-sm font-display font-bold rounded-[var(--radius-md)] bg-[var(--accent-primary)] text-[var(--ink-inverse)] min-h-[44px]"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="relative space-y-6">
          {/* Vertical dashed studio trail spine on desktop */}
          <div
            aria-hidden="true"
            className="hidden md:block absolute left-6 top-6 bottom-6 w-px border-l-2 border-dashed border-[var(--border-strong)]"
          />

          {filteredTracks.map(({ track, lessons }) => {
            const theme = TRACK_THEMES[track.id];
            const trackScore = state.skillScores[track.id] ?? 0;
            const completedInTrack = lessons.filter((l) =>
              state.completedLessonIds.includes(l.id)
            ).length;
            const worldPct = Math.round((completedInTrack / Math.max(1, lessons.length)) * 100);
            const allDone = completedInTrack === lessons.length && lessons.length > 0;

            return (
              <div key={track.id} className="relative md:pl-16">
                {/* Connected Trail Chapter Node */}
                <div
                  aria-hidden="true"
                  style={{
                    backgroundColor: allDone ? 'var(--sage-primary)' : theme.surfaceBg,
                    color: allDone ? 'var(--ink-inverse)' : theme.inkColor,
                  }}
                  className="hidden md:flex absolute left-0 top-6 w-12 h-12 rounded-[var(--radius-md)] border-[1.5px] border-[var(--border-ink)] shadow-[2px_2px_0_#161922] items-center justify-center font-display text-lg font-extrabold tabular-nums z-10"
                >
                  {theme.chapterNum}
                </div>

                <section
                  aria-label={track.title}
                  className="riso-sheet overflow-hidden grid grid-cols-1 lg:grid-cols-12"
                >
                  {/* Left Chapter Overview Plate */}
                  <div
                    className="lg:col-span-5 p-6 border-b-[1.5px] lg:border-b-0 lg:border-r-[1.5px] border-[var(--border-ink)] flex flex-col justify-between gap-5"
                    style={{ backgroundColor: theme.surfaceBg }}
                  >
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold tabular-nums">
                        <span style={{ color: theme.inkColor }}>
                          World {theme.chapterNum} · {theme.worldLabel}
                        </span>
                        <span aria-hidden="true" className="text-[var(--ink-muted)]">/</span>
                        <span className="text-[var(--ink-secondary)]">{track.difficulty}</span>
                      </div>
                      <h2 className="text-2xl font-display font-extrabold text-[var(--ink-primary)] leading-tight">
                        {track.title}
                      </h2>
                      <p className="text-sm text-[var(--ink-secondary)] leading-relaxed">
                        {track.description}
                      </p>
                    </div>

                    <div className="space-y-1.5 pt-3 border-t border-[var(--border-hairline)]">
                      <div className="flex items-center justify-between text-xs font-bold tabular-nums">
                        <span style={{ color: theme.inkColor }}>
                          {completedInTrack === 0
                            ? `${lessons.length} steps ready`
                            : `${completedInTrack} of ${lessons.length} complete`}
                        </span>
                        <span className="font-mono text-[var(--ink-primary)]">
                          {trackScore}% mastery
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-[var(--surface-card)] border border-[var(--border-hairline)] overflow-hidden">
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

                  {/* Right Interactive Lesson Stops */}
                  <ul className="lg:col-span-7 divide-y divide-[var(--border-hairline)] bg-[var(--surface-card)]">
                    {lessons.map((lesson) => {
                      const completed = state.completedLessonIds.includes(lesson.id);
                      const exercisePassed = state.passedExerciseIds.includes(lesson.id);
                      return (
                        <li key={lesson.id}>
                          <button
                            type="button"
                            onClick={() => onOpenLesson(lesson.id)}
                            className="w-full text-left px-6 py-5 flex items-center justify-between gap-4 hover:bg-[var(--surface-canvas)] transition-colors group"
                          >
                            <div className="flex items-start gap-3.5 min-w-0">
                              {completed ? (
                                <span className="text-[var(--sage-primary)] shrink-0 mt-0.5">
                                  <HairlineCheckDraw className="w-5 h-5" />
                                </span>
                              ) : (
                                <Circle className="w-5 h-5 text-[var(--border-strong)] shrink-0 mt-0.5 group-hover:text-[var(--accent-primary)] transition-colors" />
                              )}
                              <div className="min-w-0">
                                <p className="text-[15px] font-display font-bold text-[var(--ink-primary)] group-hover:text-[var(--accent-primary)] transition-colors">
                                  {String(lesson.order).padStart(2, '0')}. {lesson.title}
                                </p>
                                <p className="text-sm text-[var(--ink-secondary)] mt-0.5 line-clamp-1">
                                  {lesson.summary}
                                </p>
                                <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--ink-muted)] mt-2 tabular-nums font-semibold">
                                  <span className="inline-flex items-center gap-1">
                                    <Clock className="w-3.5 h-3.5" />
                                    <span>{lesson.durationMinutes} min</span>
                                  </span>
                                  <span aria-hidden="true">·</span>
                                  <span className="inline-flex items-center gap-1">
                                    <FlaskConical className="w-3.5 h-3.5" />
                                    <span>{lesson.simulationTitle}</span>
                                  </span>
                                  {exercisePassed && (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span className="text-[var(--sage-ink)] font-bold">
                                        Code verified
                                      </span>
                                    </>
                                  )}
                                </div>
                              </div>
                            </div>

                            <span className="inline-flex items-center gap-1 text-xs font-display font-bold text-[var(--accent-primary)] shrink-0 whitespace-nowrap">
                              <span className="hidden sm:inline">
                                {completed ? 'Revisit' : 'Open'}
                              </span>
                              <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

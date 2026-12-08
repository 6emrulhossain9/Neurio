'use client';

import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Lesson } from '@/lib/types';
import { getTrackById, LESSONS } from '@/lib/curriculum';
import { TRACK_THEMES } from '@/lib/trackTheme';
import { InteractiveLab } from './InteractiveLab';
import { CodePractice } from './CodePractice';
import { HairlineCelebrationBurst, HairlineCheckDraw } from './HairlinePrimitives';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  XCircle,
  Sparkles,
  ChevronDown,
  Lightbulb,
} from 'lucide-react';
import { InlineCodeText } from './InlineCodeText';

interface LessonViewProps {
  lesson: Lesson;
  completedLessonIds: string[];
  passedExerciseIds: string[];
  passedQuizIds: string[];
  onBackToCurriculum: () => void;
  onSelectLesson: (lessonId: string) => void;
  onExercisePass: (lessonId: string) => void;
  onQuizPass: (lessonId: string, ratio: number) => void;
  onCodeChange: (code: string) => void;
  onAskTutor: () => void;
}

const LETTER_KEYS = ['A', 'B', 'C', 'D'] as const;

export function LessonView({
  lesson,
  completedLessonIds,
  passedExerciseIds,
  passedQuizIds,
  onBackToCurriculum,
  onSelectLesson,
  onExercisePass,
  onQuizPass,
  onCodeChange,
  onAskTutor,
}: LessonViewProps) {
  const track = getTrackById(lesson.trackId);
  const theme = TRACK_THEMES[lesson.trackId];
  const currentIdx = LESSONS.findIndex((l) => l.id === lesson.id);
  const prevLesson = currentIdx > 0 ? LESSONS[currentIdx - 1] : null;
  const nextLesson = currentIdx < LESSONS.length - 1 ? LESSONS[currentIdx + 1] : null;

  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [openInsights, setOpenInsights] = useState<Record<string, boolean>>({});
  const [justPassedExercise, setJustPassedExercise] = useState(false);

  const isCompleted = completedLessonIds.includes(lesson.id);
  const isExercisePassed = passedExerciseIds.includes(lesson.id);
  const isQuizPassed = passedQuizIds.includes(lesson.id);

  const toggleInsight = (heading: string) => {
    setOpenInsights((prev) => ({ ...prev, [heading]: !prev[heading] }));
  };

  const handleSubmitQuiz = () => {
    const correctCount = lesson.knowledgeCheck.filter(
      (q) => selectedAnswers[q.id] === q.correctIndex
    ).length;
    setQuizSubmitted(true);
    onQuizPass(lesson.id, correctCount / lesson.knowledgeCheck.length);
  };

  const allQuestionsAnswered = lesson.knowledgeCheck.every(
    (q) => selectedAnswers[q.id] !== undefined
  );

  const quizCorrectCount = lesson.knowledgeCheck.filter(
    (q) => selectedAnswers[q.id] === q.correctIndex
  ).length;

  return (
    <div className="space-y-8">
      {/* Top Navigation + Editorial Risograph Chapter Sheet */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBackToCurriculum}
            className="riso-btn inline-flex items-center gap-2 px-3.5 py-2 rounded-[var(--radius-md)] bg-[var(--surface-card)] border-[1.5px] border-[var(--border-ink)] text-xs font-bold text-[var(--ink-primary)] hover:bg-[var(--surface-rail)] min-h-[40px]"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Learning Map</span>
          </button>

          {/* 4-Stage Studio Jump Links */}
          <nav
            aria-label="Lesson sections"
            className="hidden sm:flex items-center gap-4 text-xs font-bold text-[var(--ink-secondary)]"
          >
            <a href="#section-ideas" className="hover:text-[var(--ink-primary)] hover:underline whitespace-nowrap">
              01 Ideas
            </a>
            <a href="#section-lab" className="hover:text-[var(--ink-primary)] hover:underline whitespace-nowrap">
              02 Drafting Lab
            </a>
            <a href="#section-code" className="hover:text-[var(--ink-primary)] hover:underline whitespace-nowrap">
              03 Python Bench
            </a>
            <a href="#section-check" className="hover:text-[var(--ink-primary)] hover:underline whitespace-nowrap">
              04 Quick Check
            </a>
          </nav>
        </div>

        <section
          aria-label="Lesson Header"
          className="riso-sheet p-6 sm:p-8"
          style={{ backgroundColor: theme.surfaceBg }}
        >
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold tabular-nums">
              <span style={{ color: theme.inkColor }}>
                World {theme.chapterNum} · {theme.worldLabel}
              </span>
              <span aria-hidden="true" className="text-[var(--ink-muted)]">/</span>
              <span className="text-[var(--ink-secondary)]">
                Step {String(lesson.order).padStart(2, '0')} of {LESSONS.length}
              </span>
              <span aria-hidden="true" className="text-[var(--ink-muted)]">·</span>
              <span className="text-[var(--ink-secondary)]">{lesson.durationMinutes} min</span>
              <span aria-hidden="true" className="text-[var(--ink-muted)]">·</span>
              <span className="text-[var(--ink-secondary)]">{lesson.difficulty}</span>
            </div>

            {isCompleted && (
              <motion.span
                initial={{ scale: 0.9, opacity: 0, rotate: -4 }}
                animate={{ scale: 1, opacity: 1, rotate: -2 }}
                transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-[var(--radius-sm)] bg-[var(--sage-primary)] text-[var(--ink-inverse)] border-[1.5px] border-[var(--border-ink)] font-mono text-[11px] font-bold"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>STAMPED COMPLETE</span>
              </motion.span>
            )}
          </div>

          <h1 className="text-3xl sm:text-4xl font-display font-extrabold tracking-tight text-[var(--ink-primary)] leading-tight">
            {lesson.title}
          </h1>
          <p className="text-[15px] text-[var(--ink-secondary)] max-w-[65ch] mt-2 leading-relaxed">
            {lesson.summary}
          </p>
          {track && (
            <p className="text-xs font-bold mt-3" style={{ color: theme.inkColor }}>
              Track: {track.title}
            </p>
          )}
        </section>
      </div>

      {/* 01. Plain-language concept breakdown */}
      <section id="section-ideas" aria-label="Core Concepts" className="space-y-4 scroll-mt-6">
        <div className="flex items-baseline justify-between gap-3 pb-2 border-b border-[var(--border-hairline)]">
          <h2 className="text-xl font-display font-extrabold text-[var(--ink-primary)]">
            01. Bite-Sized Ideas
          </h2>
          <span className="text-xs font-mono text-[var(--ink-muted)]">
            {lesson.concepts.length} concept cards
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {lesson.concepts.map((concept, idx) => (
            <article
              key={concept.heading}
              className="riso-sheet p-6 flex flex-col justify-between gap-5"
            >
              <div className="space-y-3">
                <div className="flex items-baseline gap-2.5">
                  <span
                    className="font-mono text-sm font-bold tabular-nums shrink-0"
                    style={{ color: theme.barColor }}
                  >
                    0{idx + 1}.
                  </span>
                  <h3 className="text-lg font-display font-extrabold text-[var(--ink-primary)]">
                    {concept.heading}
                  </h3>
                </div>
                <p className="text-[15px] leading-relaxed text-[var(--ink-secondary)] max-w-[65ch]">
                  <InlineCodeText text={concept.body} />
                </p>
                {concept.codeExample && (
                  <pre className="rounded-[var(--radius-md)] bg-[var(--surface-code)] text-[var(--ink-inverse)] border-[1.5px] border-[var(--border-ink)] p-4 text-xs font-mono overflow-x-auto leading-relaxed">
                    <code>{concept.codeExample}</code>
                  </pre>
                )}
              </div>

              <div className="rounded-[var(--radius-md)] bg-[var(--sand-container)] border-[1.5px] border-[var(--border-ink)] overflow-hidden">
                <button
                  type="button"
                  onClick={() => toggleInsight(concept.heading)}
                  aria-expanded={Boolean(openInsights[concept.heading])}
                  className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left text-xs font-bold text-[var(--sand-ink)] hover:bg-[#f2e2b8] transition-colors min-h-[42px]"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Lightbulb className="w-3.5 h-3.5 shrink-0" />
                    <span>Quick Insight</span>
                  </span>
                  <motion.span
                    animate={{ rotate: openInsights[concept.heading] ? 180 : 0 }}
                    transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                    className="shrink-0"
                  >
                    <ChevronDown className="w-4 h-4" />
                  </motion.span>
                </button>
                <AnimatePresence initial={false}>
                  {openInsights[concept.heading] && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                      className="overflow-hidden"
                    >
                      <div className="px-3.5 pb-3.5 pt-2 text-xs text-[var(--ink-primary)] leading-relaxed border-t border-[var(--border-hairline)]">
                        <InlineCodeText text={concept.takeaway} />
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 02. Interactive Visual Drafting Lab */}
      <div id="section-lab" className="scroll-mt-6">
        <InteractiveLab
          kind={lesson.simulationKind}
          title={lesson.simulationTitle}
          caption={lesson.simulationCaption}
        />
      </div>

      {/* 03. Interactive Python Coding Workbench */}
      <div id="section-code" className="scroll-mt-6">
        <CodePractice
          key={lesson.id}
          lessonId={lesson.id}
          exercise={lesson.exercise}
          alreadyPassed={isExercisePassed}
          onPass={() => {
            setJustPassedExercise(true);
            onExercisePass(lesson.id);
          }}
          onCodeChange={onCodeChange}
          onAskTutor={onAskTutor}
        />
      </div>

      {/* Stamped Completion Certificate Banner on Passing Lesson Exercise */}
      <AnimatePresence>
        {isExercisePassed && (
          <motion.section
            role="status"
            aria-live="polite"
            data-testid="lesson-celebration-banner"
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 360, damping: 26 }}
            className="riso-sheet p-5 sm:p-6 bg-[var(--sage-container)] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="flex items-start gap-3.5 min-w-0">
              <div className="relative w-11 h-11 rounded-[var(--radius-md)] bg-[var(--surface-card)] border-[1.5px] border-[var(--border-ink)] shadow-[2px_2px_0_#161922] text-[var(--sage-primary)] flex items-center justify-center shrink-0">
                <HairlineCheckDraw className="w-6 h-6" />
                <span className="absolute top-1/2 left-1/2">
                  <HairlineCelebrationBurst active={justPassedExercise} />
                </span>
              </div>
              <div className="min-w-0">
                <h3 className="text-lg font-display font-extrabold text-[var(--ink-primary)]">
                  Lesson Verified — “{lesson.title}”
                </h3>
                <p className="text-xs sm:text-sm text-[var(--sage-ink)] mt-0.5 leading-relaxed">
                  Every Python test passed, your streak and world mastery updated, and this step is stamped in your notebook.
                </p>
              </div>
            </div>

            {nextLesson ? (
              <button
                type="button"
                onClick={() => onSelectLesson(nextLesson.id)}
                className="riso-btn riso-btn-ink inline-flex items-center gap-2 px-5 py-2.5 text-xs sm:text-sm font-display font-bold rounded-[var(--radius-md)] bg-[var(--sage-primary)] text-[var(--ink-inverse)] whitespace-nowrap shrink-0 min-h-[44px]"
              >
                <span>Next: {nextLesson.title}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onBackToCurriculum}
                className="riso-btn riso-btn-ink inline-flex items-center gap-2 px-5 py-2.5 text-xs sm:text-sm font-display font-bold rounded-[var(--radius-md)] bg-[var(--sage-primary)] text-[var(--ink-inverse)] whitespace-nowrap shrink-0 min-h-[44px]"
              >
                <span>Back to Learning Map</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </motion.section>
        )}
      </AnimatePresence>

      {/* 04. Quick Knowledge Check */}
      <section
        id="section-check"
        aria-label="Knowledge Check"
        className="riso-sheet overflow-hidden scroll-mt-6"
      >
        <div className="px-6 py-4 bg-[var(--coral-container)] border-b-[1.5px] border-[var(--border-ink)] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-display font-extrabold text-[var(--ink-primary)]">
              04. Quick Knowledge Check
            </h3>
            <p className="text-xs font-semibold text-[var(--coral-ink)]">
              Lock in your intuition with two rapid questions.
            </p>
          </div>
          {isQuizPassed && (
            <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-[var(--sage-ink)]">
              <CheckCircle2 className="w-4 h-4 text-[var(--sage-primary)]" />
              <span>Checked</span>
            </span>
          )}
        </div>

        <div className="p-6 space-y-6">
          {lesson.knowledgeCheck.map((q, qIdx) => {
            const picked = selectedAnswers[q.id];
            const isCorrect = picked === q.correctIndex;
            return (
              <div key={q.id} className="space-y-3">
                <p className="text-[15px] font-bold text-[var(--ink-primary)]">
                  {qIdx + 1}. <InlineCodeText text={q.question} />
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {q.options.map((opt, optIdx) => {
                    const selected = picked === optIdx;
                    let stateClasses =
                      'border-[var(--border-hairline)] bg-[var(--surface-card)] hover:border-[var(--border-ink)] hover:bg-[var(--surface-canvas)]';
                    if (quizSubmitted) {
                      if (optIdx === q.correctIndex) {
                        stateClasses =
                          'border-[var(--border-ink)] bg-[var(--sage-container)] font-bold shadow-[2px_2px_0_#161922]';
                      } else if (selected) {
                        stateClasses =
                          'border-[var(--status-error)] bg-[var(--status-error-bg)]';
                      }
                    } else if (selected) {
                      stateClasses =
                        'border-[var(--border-ink)] bg-[var(--indigo-container)] font-bold shadow-[2px_2px_0_#161922]';
                    }

                    return (
                      <motion.button
                        key={opt}
                        type="button"
                        whileTap={!quizSubmitted ? { scale: 0.985 } : undefined}
                        onClick={() => {
                          if (!quizSubmitted) {
                            setSelectedAnswers((prev) => ({ ...prev, [q.id]: optIdx }));
                          }
                        }}
                        className={`text-left px-4 py-3.5 rounded-[var(--radius-md)] border-[1.5px] text-sm text-[var(--ink-primary)] transition-all min-h-[50px] flex items-start gap-3 ${stateClasses}`}
                      >
                        <span className="hairline-kbd shrink-0 mt-0.5">
                          {LETTER_KEYS[optIdx] ?? optIdx + 1}
                        </span>
                        <span className="leading-snug">
                          <InlineCodeText text={opt} />
                        </span>
                      </motion.button>
                    );
                  })}
                </div>

                {quizSubmitted && (
                  <motion.div
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`flex items-start gap-2.5 p-3.5 rounded-[var(--radius-md)] border text-xs leading-relaxed ${
                      isCorrect
                        ? 'bg-[var(--sage-container)] border-[var(--sage-border)] text-[var(--sage-ink)]'
                        : 'bg-[var(--coral-container)] border-[var(--coral-border)] text-[var(--coral-ink)]'
                    }`}
                  >
                    {isCorrect ? (
                      <CheckCircle2 className="w-4 h-4 text-[var(--status-success)] shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="w-4 h-4 text-[var(--status-error)] shrink-0 mt-0.5" />
                    )}
                    <p className="text-[var(--ink-primary)]">
                      <span className="font-bold">
                        {isCorrect ? 'Spot on — ' : 'Good takeaway — '}
                      </span>
                      <InlineCodeText text={q.explanation} />
                    </p>
                  </motion.div>
                )}
              </div>
            );
          })}

          <div className="flex flex-wrap items-center gap-3 pt-2">
            {!quizSubmitted ? (
              <button
                type="button"
                disabled={!allQuestionsAnswered}
                onClick={handleSubmitQuiz}
                className="riso-btn riso-btn-ink px-5 py-2.5 text-sm font-display font-bold rounded-[var(--radius-md)] bg-[var(--accent-primary)] text-[var(--ink-inverse)] hover:bg-[var(--accent-hover)] disabled:opacity-45 disabled:cursor-not-allowed min-h-[44px]"
              >
                Check Answers
              </button>
            ) : (
              <>
                <span className="inline-flex items-center gap-1.5 text-sm font-mono font-bold text-[var(--sage-ink)]">
                  <Sparkles className="w-4 h-4 text-[var(--sage-primary)]" />
                  <span>
                    Score: {quizCorrectCount} / {lesson.knowledgeCheck.length}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedAnswers({});
                    setQuizSubmitted(false);
                  }}
                  className="riso-btn px-4 py-2.5 text-sm font-bold rounded-[var(--radius-md)] border-[1.5px] border-[var(--border-ink)] bg-[var(--surface-card)] text-[var(--ink-primary)] hover:bg-[var(--surface-canvas)] min-h-[44px]"
                >
                  Try Again
                </button>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Previous / Next Lesson sequence footer */}
      <nav
        aria-label="Lesson sequence"
        className="flex flex-wrap items-center justify-between gap-4 pt-5 border-t-[1.5px] border-[var(--border-ink)]"
      >
        {prevLesson ? (
          <button
            type="button"
            onClick={() => onSelectLesson(prevLesson.id)}
            className="riso-btn inline-flex items-center gap-2 px-4 py-2.5 rounded-[var(--radius-md)] border-[1.5px] border-[var(--border-ink)] bg-[var(--surface-card)] text-sm font-bold text-[var(--ink-primary)] hover:bg-[var(--surface-rail)] min-h-[44px]"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span className="truncate max-w-[200px] sm:max-w-xs">{prevLesson.title}</span>
          </button>
        ) : (
          <div />
        )}

        {nextLesson && (
          <button
            type="button"
            onClick={() => onSelectLesson(nextLesson.id)}
            className="riso-btn riso-btn-ink inline-flex items-center gap-2 px-5 py-2.5 text-sm font-display font-bold rounded-[var(--radius-md)] bg-[var(--accent-primary)] text-[var(--ink-inverse)] hover:bg-[var(--accent-hover)] whitespace-nowrap min-h-[44px]"
          >
            <span>Next: {nextLesson.title}</span>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </button>
        )}
      </nav>
    </div>
  );
}

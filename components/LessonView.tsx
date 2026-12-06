'use client';

import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Lesson } from '@/lib/types';
import { getTrackById, LESSONS } from '@/lib/curriculum';
import { TRACK_THEMES } from '@/lib/trackTheme';
import { InteractiveLab } from './InteractiveLab';
import { CodePractice } from './CodePractice';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  XCircle,
  Clock,
  Sparkles,
  BookOpen,
  HelpCircle,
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

  const isCompleted = completedLessonIds.includes(lesson.id);
  const isExercisePassed = passedExerciseIds.includes(lesson.id);
  const isQuizPassed = passedQuizIds.includes(lesson.id);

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
      {/* Top Back Button + Soft Botanical World Hero Banner */}
      <div className="space-y-4">
        <button
          type="button"
          onClick={onBackToCurriculum}
          className="m3-btn-tactile inline-flex items-center gap-2 px-3.5 py-2 rounded-[var(--radius-md)] bg-[var(--surface-card)] border border-[var(--border-hairline)] text-sm font-semibold text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:border-[var(--border-strong)]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Learning Map</span>
        </button>

        <section
          aria-label="Lesson Header"
          className="m3-card p-6 sm:p-7 border-2"
          style={{
            backgroundColor: theme.surfaceBg,
            borderColor: theme.surfaceBorder,
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
            <div className="flex flex-wrap items-center gap-2.5 text-xs font-bold">
              <span
                className="px-2.5 py-1 rounded-[var(--radius-sm)] bg-[var(--surface-card)]"
                style={{ color: theme.inkColor }}
              >
                {theme.worldLabel}
              </span>
              <span className="px-2.5 py-1 rounded-[var(--radius-sm)] bg-[var(--surface-card)] text-[var(--ink-secondary)] tabular-nums">
                Step {lesson.order} of {LESSONS.length}
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[var(--radius-sm)] bg-[var(--surface-card)] text-[var(--ink-secondary)]">
                <Clock className="w-3.5 h-3.5" />
                <span>{lesson.durationMinutes} min</span>
              </span>
              <span className="px-2.5 py-1 rounded-[var(--radius-sm)] bg-[var(--surface-card)] text-[var(--ink-secondary)]">
                {lesson.difficulty}
              </span>
            </div>

            {isCompleted && (
              <motion.span
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-[var(--radius-sm)] bg-[var(--surface-card)] text-[var(--status-success)] text-xs font-bold border border-[var(--sage-border)]"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Lesson Completed</span>
              </motion.span>
            )}
          </div>

          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--ink-primary)]">
            {lesson.title}
          </h1>
          <p className="text-[15px] text-[var(--ink-secondary)] max-w-[65ch] mt-2 leading-relaxed">
            {lesson.summary}
          </p>
          {track && (
            <p className="text-xs font-semibold mt-3" style={{ color: theme.inkColor }}>
              Track focus: {track.title}
            </p>
          )}
        </section>
      </div>

      {/* Plain-language concept breakdown */}
      <section aria-label="Core Concepts" className="space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-[var(--radius-sm)] bg-[var(--indigo-container)] text-[var(--indigo-ink)] flex items-center justify-center">
            <BookOpen className="w-4 h-4" />
          </div>
          <h2 className="text-lg font-semibold text-[var(--ink-primary)]">
            Bite-Sized Ideas
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {lesson.concepts.map((concept, idx) => (
            <article
              key={concept.heading}
              className="m3-card p-6 flex flex-col justify-between gap-5"
            >
              <div className="space-y-3">
                <div className="flex items-center gap-2.5">
                  <span
                    className="w-7 h-7 rounded-[var(--radius-sm)] text-xs font-bold font-mono tabular-nums flex items-center justify-center shrink-0"
                    style={{
                      backgroundColor: theme.surfaceBg,
                      color: theme.inkColor,
                    }}
                  >
                    0{idx + 1}
                  </span>
                  <h3 className="text-lg font-semibold text-[var(--ink-primary)]">
                    {concept.heading}
                  </h3>
                </div>
                <p className="text-[15px] leading-relaxed text-[var(--ink-secondary)] max-w-[65ch]">
                  <InlineCodeText text={concept.body} />
                </p>
                {concept.codeExample && (
                  <pre className="rounded-[var(--radius-md)] bg-[var(--surface-code)] text-[var(--ink-inverse)] p-4 text-xs font-mono overflow-x-auto leading-relaxed">
                    <code>{concept.codeExample}</code>
                  </pre>
                )}
              </div>
              <div className="p-3.5 rounded-[var(--radius-md)] bg-[var(--sand-container)] border border-[var(--sand-border)] text-xs text-[var(--ink-primary)] leading-relaxed">
                <span className="font-bold text-[var(--sand-ink)]">Remember: </span>
                <InlineCodeText text={concept.takeaway} />
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Interactive visual demonstration */}
      <InteractiveLab
        kind={lesson.simulationKind}
        title={lesson.simulationTitle}
        caption={lesson.simulationCaption}
      />

      {/* Interactive Python coding exercise */}
      <CodePractice
        key={lesson.id}
        lessonId={lesson.id}
        exercise={lesson.exercise}
        alreadyPassed={isExercisePassed}
        onPass={() => onExercisePass(lesson.id)}
        onCodeChange={onCodeChange}
        onAskTutor={onAskTutor}
      />

      {/* Quick Knowledge Check */}
      <section aria-label="Knowledge Check" className="m3-card overflow-hidden">
        <div className="px-6 py-4 bg-[var(--coral-container)] border-b border-[var(--coral-border)] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-[var(--radius-sm)] bg-[var(--surface-card)] text-[var(--coral-primary)] flex items-center justify-center shrink-0">
              <HelpCircle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-[var(--ink-primary)]">
                Quick Knowledge Check
              </h3>
              <p className="text-xs font-semibold text-[var(--coral-ink)]">
                Lock in your intuition with two quick questions.
              </p>
            </div>
          </div>
          {isQuizPassed && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-[var(--radius-sm)] bg-[var(--surface-card)] text-[var(--status-success)] text-xs font-bold border border-[var(--sage-border)]">
              <CheckCircle2 className="w-4 h-4" />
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
                      'border-[var(--border-hairline)] bg-[var(--surface-card)] hover:border-[var(--accent-primary)] hover:bg-[var(--surface-canvas)]';
                    if (quizSubmitted) {
                      if (optIdx === q.correctIndex) {
                        stateClasses =
                          'border-[var(--sage-primary)] bg-[var(--sage-container)] font-semibold';
                      } else if (selected) {
                        stateClasses =
                          'border-[var(--status-error)] bg-[var(--status-error-bg)]';
                      }
                    } else if (selected) {
                      stateClasses =
                        'border-[var(--accent-primary)] bg-[var(--indigo-container)] font-semibold';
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
                        className={`text-left px-4 py-3.5 rounded-[var(--radius-md)] border-2 text-sm text-[var(--ink-primary)] transition-colors min-h-[48px] ${stateClasses}`}
                      >
                        <InlineCodeText text={opt} />
                      </motion.button>
                    );
                  })}
                </div>

                {quizSubmitted && (
                  <motion.div
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`flex items-start gap-2.5 p-3.5 rounded-[var(--radius-md)] text-xs leading-relaxed ${
                      isCorrect
                        ? 'bg-[var(--sage-container)] text-[var(--sage-ink)]'
                        : 'bg-[var(--coral-container)] text-[var(--coral-ink)]'
                    }`}
                  >
                    {isCorrect ? (
                      <CheckCircle2 className="w-4 h-4 text-[var(--status-success)] shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="w-4 h-4 text-[var(--status-error)] shrink-0 mt-0.5" />
                    )}
                    <p>
                      <span className="font-bold">
                        {isCorrect ? 'Spot on! ' : 'Good try — here is why: '}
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
                className="m3-btn-tactile px-5 py-2.5 text-sm font-display font-medium rounded-[var(--radius-md)] bg-[var(--accent-primary)] text-[var(--ink-inverse)] hover:bg-[var(--accent-hover)] disabled:opacity-45 disabled:cursor-not-allowed min-h-[44px]"
              >
                Check Answers
              </button>
            ) : (
              <>
                <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--sage-ink)] bg-[var(--sage-container)] px-3.5 py-2 rounded-[var(--radius-md)]">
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
                  className="m3-btn-tactile px-4 py-2.5 text-sm font-semibold rounded-[var(--radius-md)] border border-[var(--border-hairline)] bg-[var(--surface-card)] text-[var(--ink-primary)] hover:bg-[var(--surface-canvas)] min-h-[44px]"
                >
                  Try Again
                </button>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Previous / Next Lesson footer */}
      <nav
        aria-label="Lesson sequence"
        className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-[var(--border-hairline)]"
      >
        {prevLesson ? (
          <button
            type="button"
            onClick={() => onSelectLesson(prevLesson.id)}
            className="m3-btn-tactile inline-flex items-center gap-2 px-4 py-2.5 rounded-[var(--radius-md)] border border-[var(--border-hairline)] bg-[var(--surface-card)] text-sm font-semibold text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] min-h-[44px]"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="truncate max-w-[200px] sm:max-w-xs">{prevLesson.title}</span>
          </button>
        ) : (
          <div />
        )}

        {nextLesson && (
          <button
            type="button"
            onClick={() => onSelectLesson(nextLesson.id)}
            className="m3-btn-tactile inline-flex items-center gap-2 px-5 py-2.5 text-sm font-display font-medium rounded-[var(--radius-md)] bg-[var(--accent-primary)] text-[var(--ink-inverse)] hover:bg-[var(--accent-hover)] whitespace-nowrap min-h-[44px]"
          >
            <span>Next: {nextLesson.title}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        )}
      </nav>
    </div>
  );
}

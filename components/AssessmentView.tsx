'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { motion } from 'motion/react';
import { LearningState, SkillReport } from '@/lib/types';
import { ASSESSMENT_QUESTIONS } from '@/lib/assessmentEngine';
import { TRACKS, getLessonById, getTrackById } from '@/lib/curriculum';
import { TRACK_THEMES } from '@/lib/trackTheme';
import {
  ArrowRight,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Award,
  TrendingUp,
} from 'lucide-react';
import { InlineCodeText } from './InlineCodeText';

interface AssessmentViewProps {
  state: LearningState;
  onSubmitAssessment: (answers: Record<string, number>) => SkillReport;
  onOpenLesson: (lessonId: string) => void;
  onNavigateReview: () => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

export function AssessmentView({
  state,
  onSubmitAssessment,
  onOpenLesson,
  onNavigateReview,
}: AssessmentViewProps) {
  const [mode, setMode] = useState<'idle' | 'quick' | 'full' | 'report'>('idle');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [report, setReport] = useState<SkillReport | null>(null);

  const activeQuestions = useMemo(() => {
    if (mode === 'quick') {
      return TRACKS.map(
        (t) => ASSESSMENT_QUESTIONS.find((q) => q.trackId === t.id)!
      ).filter(Boolean);
    }
    return ASSESSMENT_QUESTIONS;
  }, [mode]);

  const startAssessment = (kind: 'quick' | 'full') => {
    setMode(kind);
    setCurrentIndex(0);
    setAnswers({});
    setReport(null);
  };

  const currentQuestion = activeQuestions[currentIndex];
  const currentQuestionId = currentQuestion?.id ?? null;
  const optionCount = currentQuestion?.options.length ?? 0;
  const selectedOption = currentQuestionId ? answers[currentQuestionId] : undefined;

  const handleSelectOption = (optIdx: number) => {
    if (!currentQuestionId) return;
    setAnswers((prev) => ({ ...prev, [currentQuestionId]: optIdx }));
  };

  const handleNext = () => {
    if (currentIndex < activeQuestions.length - 1) {
      setCurrentIndex((prev) => prev + 1);
    } else {
      const nextReport = onSubmitAssessment(answers);
      setReport(nextReport);
      setMode('report');
    }
  };

  // Keyboard flow during active check: 1-4 selects A-D, Enter advances
  useEffect(() => {
    if ((mode !== 'quick' && mode !== 'full') || !currentQuestionId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          document.querySelector('[role="dialog"]'))
      ) {
        return;
      }
      const num = Number(e.key);
      if (num >= 1 && num <= optionCount) {
        e.preventDefault();
        setAnswers((prev) => ({ ...prev, [currentQuestionId]: num - 1 }));
      } else if (e.key === 'Enter' && selectedOption !== undefined) {
        e.preventDefault();
        if (currentIndex < activeQuestions.length - 1) {
          setCurrentIndex((prev) => prev + 1);
        } else {
          const nextReport = onSubmitAssessment(answers);
          setReport(nextReport);
          setMode('report');
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, currentQuestionId, optionCount, selectedOption, currentIndex, activeQuestions.length, answers, onSubmitAssessment]);

  return (
    <div className="space-y-8">
      <div className="space-y-1.5 pb-5 border-b-[1.5px] border-[var(--border-ink)]">
        <p className="text-xs font-semibold text-[var(--ink-secondary)]">
          <span className="font-mono font-bold text-[var(--coral-ink)]">Diagnostic Calibration</span>
          <span aria-hidden="true"> · </span>
          <span>6 Worlds</span>
          <span aria-hidden="true"> · </span>
          <span>Zero Pressure</span>
        </p>
        <h1 className="text-3xl sm:text-4xl font-display font-extrabold tracking-tight text-[var(--ink-primary)]">
          Skill Check
        </h1>
        <p className="text-[15px] text-[var(--ink-secondary)] max-w-[65ch]">
          Discover what you already know and where to focus next. Your results tune your Memory Deck and weekly Study Plan automatically.
        </p>
      </div>

      {mode === 'idle' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="riso-sheet p-6 bg-[var(--sage-container)] flex flex-col justify-between gap-6">
              <div className="space-y-2.5">
                <p className="text-xs font-mono font-bold text-[var(--sage-ink)] tabular-nums">
                  01 · 6 questions · ~3 min
                </p>
                <h2 className="text-2xl font-display font-extrabold text-[var(--ink-primary)]">
                  Quick Skill Pulse
                </h2>
                <p className="text-sm text-[var(--ink-secondary)] leading-relaxed">
                  One crisp question from each of the 6 ML worlds for fast studio calibration.
                </p>
              </div>
              <button
                type="button"
                onClick={() => startAssessment('quick')}
                className="riso-btn riso-btn-ink w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-display font-bold rounded-[var(--radius-md)] bg-[var(--sage-primary)] text-[var(--ink-inverse)] whitespace-nowrap min-h-[46px]"
              >
                <span>Start Quick Check</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="riso-sheet p-6 bg-[var(--indigo-container)] flex flex-col justify-between gap-6">
              <div className="space-y-2.5">
                <p className="text-xs font-mono font-bold text-[var(--indigo-ink)] tabular-nums">
                  02 · 12 questions · ~7 min
                </p>
                <h2 className="text-2xl font-display font-extrabold text-[var(--ink-primary)]">
                  Full Benchmark
                </h2>
                <p className="text-sm text-[var(--ink-secondary)] leading-relaxed">
                  Deeper multi-scenario check across Python, statistics, machine learning, and neural nets.
                </p>
              </div>
              <button
                type="button"
                onClick={() => startAssessment('full')}
                className="riso-btn riso-btn-ink w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-display font-bold rounded-[var(--radius-md)] bg-[var(--accent-primary)] text-[var(--ink-inverse)] hover:bg-[var(--accent-hover)] whitespace-nowrap min-h-[46px]"
              >
                <span>Start Full Benchmark</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 riso-sheet p-6 space-y-4">
            <div className="pb-3 border-b border-[var(--border-hairline)]">
              <h2 className="text-lg font-display font-extrabold text-[var(--ink-primary)]">
                Current World Profile
              </h2>
              <p className="text-xs font-semibold text-[var(--ink-muted)] mt-0.5">
                {state.lastAssessmentDate
                  ? `Last calibrated on ${state.lastAssessmentDate}`
                  : 'Fresh baseline — take a Quick Skill Pulse anytime'}
              </p>
            </div>

            <div className="space-y-3.5">
              {TRACKS.map((track) => {
                const theme = TRACK_THEMES[track.id];
                const score = state.skillScores[track.id] ?? 0;
                return (
                  <div key={track.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-bold text-[var(--ink-primary)]">
                        <span className="font-mono text-xs text-[var(--ink-muted)] mr-1.5">
                          {theme.chapterNum}
                        </span>
                        {track.title}
                      </span>
                      <span className="font-mono tabular-nums text-xs font-bold text-[var(--ink-secondary)]">
                        {score === 0 ? 'Ready · 0%' : `${score}%`}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[var(--surface-subtle)] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${score}%`,
                          backgroundColor: theme.barColor,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {(mode === 'quick' || mode === 'full') && currentQuestion && (
        <section
          aria-label="Active Skill Assessment Question"
          className="max-w-3xl riso-sheet overflow-hidden"
        >
          <div className="px-6 py-4 bg-[var(--surface-rail)] border-b-[1.5px] border-[var(--border-ink)] flex items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold tabular-nums">
              <span className="font-mono text-[var(--accent-primary)]">
                Question {currentIndex + 1} / {activeQuestions.length}
              </span>
              <span aria-hidden="true" className="text-[var(--ink-muted)]">·</span>
              <span className="text-[var(--ink-secondary)]">
                {getTrackById(currentQuestion.trackId)?.title} · {currentQuestion.difficulty}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setMode('idle')}
              className="text-xs font-bold text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] px-2.5 py-1 rounded-[var(--radius-sm)] border border-[var(--border-hairline)] bg-[var(--surface-card)]"
            >
              Exit
            </button>
          </div>

          <div className="h-2 w-full bg-[var(--surface-subtle)] border-b border-[var(--border-hairline)]">
            <motion.div
              className="h-full bg-[var(--accent-primary)]"
              initial={false}
              animate={{ width: `${((currentIndex + 1) / activeQuestions.length) * 100}%` }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            />
          </div>

          <div className="p-6 sm:p-8 space-y-6">
            <h2 className="text-xl sm:text-2xl font-display font-extrabold text-[var(--ink-primary)] leading-snug">
              <InlineCodeText text={currentQuestion.question} />
            </h2>

            {currentQuestion.codeSnippet && (
              <pre className="rounded-[var(--radius-md)] bg-[var(--surface-code)] text-[var(--ink-inverse)] border-[1.5px] border-[var(--border-ink)] p-4 text-xs font-mono overflow-x-auto leading-relaxed">
                <code>{currentQuestion.codeSnippet}</code>
              </pre>
            )}

            <div className="space-y-3">
              {currentQuestion.options.map((opt, optIdx) => {
                const isSelected = selectedOption === optIdx;
                return (
                  <motion.button
                    key={opt}
                    type="button"
                    whileTap={{ scale: 0.99 }}
                    onClick={() => handleSelectOption(optIdx)}
                    className={`w-full text-left px-4 py-3.5 rounded-[var(--radius-md)] border-[1.5px] text-sm transition-all min-h-[52px] flex items-start gap-3 ${
                      isSelected
                        ? 'border-[var(--border-ink)] bg-[var(--indigo-container)] text-[var(--ink-primary)] font-bold shadow-[2.5px_2.5px_0_#161922]'
                        : 'border-[var(--border-hairline)] bg-[var(--surface-card)] text-[var(--ink-primary)] hover:border-[var(--border-ink)] hover:bg-[var(--surface-canvas)]'
                    }`}
                  >
                    <span className="hairline-kbd shrink-0 mt-0.5">
                      {OPTION_LETTERS[optIdx] ?? optIdx + 1}
                    </span>
                    <span className="leading-snug">
                      <InlineCodeText text={opt} />
                    </span>
                  </motion.button>
                );
              })}
            </div>

            {selectedOption !== undefined && (
              <motion.div
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                className={`p-4 rounded-[var(--radius-md)] border-[1.5px] border-[var(--border-ink)] flex items-start gap-2.5 text-sm ${
                  selectedOption === currentQuestion.correctIndex
                    ? 'bg-[var(--sage-container)]'
                    : 'bg-[var(--sand-container)]'
                }`}
              >
                {selectedOption === currentQuestion.correctIndex ? (
                  <CheckCircle2 className="w-4 h-4 text-[var(--status-success)] shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="w-4 h-4 text-[var(--sand-primary)] shrink-0 mt-0.5" />
                )}
                <p className="text-[var(--ink-primary)]">
                  <span className="font-bold">
                    {selectedOption === currentQuestion.correctIndex
                      ? 'Spot on — '
                      : 'Good takeaway — '}
                  </span>
                  <InlineCodeText text={currentQuestion.explanation} />
                </p>
              </motion.div>
            )}

            <div className="flex items-center justify-between gap-3 pt-2">
              <span className="hidden sm:inline text-xs text-[var(--ink-muted)]">
                Tip: press <kbd className="hairline-kbd">1</kbd>–<kbd className="hairline-kbd">4</kbd> and{' '}
                <kbd className="hairline-kbd">↵</kbd>
              </span>
              <button
                type="button"
                disabled={selectedOption === undefined}
                onClick={handleNext}
                className="riso-btn riso-btn-ink inline-flex items-center gap-2 px-5 py-2.5 text-sm font-display font-bold rounded-[var(--radius-md)] bg-[var(--accent-primary)] text-[var(--ink-inverse)] hover:bg-[var(--accent-hover)] disabled:opacity-45 disabled:cursor-not-allowed min-h-[44px] ml-auto"
              >
                <span>
                  {currentIndex < activeQuestions.length - 1
                    ? 'Next Question'
                    : 'See My Skill Map'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </section>
      )}

      {mode === 'report' && report && (
        <section
          data-testid="assessment-report"
          aria-label="Assessment Results"
          className="space-y-6"
        >
          <div className="riso-sheet p-6 sm:p-8 bg-[var(--sage-container)] flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2">
              <p className="font-mono text-xs font-bold text-[var(--sage-ink)] tabular-nums">
                Skill Pulse Complete · Overall Score {report.overallScore}%
              </p>
              <h2 className="text-2xl sm:text-3xl font-display font-extrabold text-[var(--ink-primary)]">
                Your Personalized Next Step
              </h2>
              <p className="text-sm text-[var(--ink-secondary)] max-w-[62ch]">
                {report.recommendedAction}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => onOpenLesson(report.recommendedLessonId)}
                className="riso-btn riso-btn-ink inline-flex items-center gap-2 px-5 py-2.5 text-sm font-display font-bold rounded-[var(--radius-md)] bg-[var(--accent-primary)] text-[var(--ink-inverse)] hover:bg-[var(--accent-hover)] whitespace-nowrap min-h-[44px]"
              >
                <span>Open {getLessonById(report.recommendedLessonId)?.title}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onNavigateReview}
                className="riso-btn px-4 py-2.5 text-sm font-bold rounded-[var(--radius-md)] border-[1.5px] border-[var(--border-ink)] bg-[var(--surface-card)] text-[var(--ink-primary)] hover:bg-[var(--surface-canvas)] whitespace-nowrap min-h-[44px]"
              >
                Practice Memory Deck
              </button>
              <button
                type="button"
                onClick={() => setMode('idle')}
                className="inline-flex items-center gap-1.5 px-3 py-2.5 text-sm font-bold text-[var(--sage-ink)] hover:underline min-h-[44px]"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Retake</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="riso-sheet p-6 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-[var(--border-hairline)]">
                <h3 className="text-lg font-display font-extrabold text-[var(--ink-primary)]">
                  Your Strengths
                </h3>
                <Award className="w-5 h-5 text-[var(--sage-primary)]" />
              </div>
              {report.strengths.length > 0 ? (
                <ul className="divide-y divide-[var(--border-hairline)]">
                  {report.strengths.map((id) => (
                    <li key={id} className="py-2.5 flex items-center justify-between text-sm">
                      <span className="font-bold text-[var(--ink-primary)]">
                        {getTrackById(id)?.title}
                      </span>
                      <span className="font-mono tabular-nums font-bold text-[var(--sage-ink)]">
                        {report.domainScores[id]}%
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-[var(--ink-secondary)]">
                  Every journey starts somewhere — jump into the recommended lesson above to earn your first strength stamp.
                </p>
              )}
            </div>

            <div className="riso-sheet p-6 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-[var(--border-hairline)]">
                <h3 className="text-lg font-display font-extrabold text-[var(--ink-primary)]">
                  Best Growth Areas
                </h3>
                <TrendingUp className="w-5 h-5 text-[var(--sand-primary)]" />
              </div>
              {report.gaps.length > 0 ? (
                <ul className="divide-y divide-[var(--border-hairline)]">
                  {report.gaps.map((id) => (
                    <li key={id} className="py-2.5 flex items-center justify-between text-sm">
                      <span className="font-bold text-[var(--ink-primary)]">
                        {getTrackById(id)?.title}
                      </span>
                      <span className="font-mono tabular-nums font-bold text-[var(--sand-ink)]">
                        {report.domainScores[id]}%
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-[var(--ink-secondary)]">
                  Zero weak spots below 60%! You are ready for hands-on projects and quick memory refreshes.
                </p>
              )}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

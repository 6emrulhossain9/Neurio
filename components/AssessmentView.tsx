'use client';

import React, { useState, useMemo } from 'react';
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
  Target,
  Sparkles,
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
  const selectedOption = currentQuestion ? answers[currentQuestion.id] : undefined;

  const handleSelectOption = (optIdx: number) => {
    if (!currentQuestion) return;
    setAnswers((prev) => ({ ...prev, [currentQuestion.id]: optIdx }));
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

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-[var(--radius-sm)] bg-[var(--coral-container)] text-[var(--coral-ink)] text-xs font-bold">
          <Target className="w-3.5 h-3.5" />
          <span>Friendly Skill Pulse · Zero Pressure</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--ink-primary)]">
          Skill Check
        </h1>
        <p className="text-[15px] text-[var(--ink-secondary)] max-w-[65ch]">
          Discover what you already know and where to focus next. Your results tune your Memory Deck and weekly Study Plan right away.
        </p>
      </div>

      {mode === 'idle' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 m3-card p-6 sm:p-7 space-y-6">
            <div className="space-y-1.5">
              <h2 className="text-lg font-semibold text-[var(--ink-primary)]">
                Pick a check-in pace
              </h2>
              <p className="text-sm text-[var(--ink-secondary)] max-w-[60ch]">
                Every question gives instant plain-language feedback so you learn something new even during the check.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-5 rounded-[var(--radius-lg)] border-2 border-[var(--sage-border)] bg-[var(--sage-container)] flex flex-col justify-between gap-5">
                <div className="space-y-2">
                  <span className="inline-block px-2.5 py-0.5 rounded-[var(--radius-sm)] bg-[var(--surface-card)] text-xs font-bold text-[var(--sage-ink)] tabular-nums">
                    6 questions · ~3 min
                  </span>
                  <h3 className="text-lg font-semibold text-[var(--ink-primary)]">
                    Quick Skill Pulse
                  </h3>
                  <p className="text-sm text-[var(--ink-secondary)] leading-relaxed">
                    One crisp question from each of the 6 ML worlds for fast calibration.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => startAssessment('quick')}
                  className="m3-btn-tactile w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-display font-medium rounded-[var(--radius-md)] bg-[var(--sage-primary)] text-[var(--ink-inverse)] hover:opacity-95 whitespace-nowrap min-h-[44px]"
                >
                  <span>Start Quick Check</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5 rounded-[var(--radius-lg)] border-2 border-[var(--accent-border)] bg-[var(--indigo-container)] flex flex-col justify-between gap-5">
                <div className="space-y-2">
                  <span className="inline-block px-2.5 py-0.5 rounded-[var(--radius-sm)] bg-[var(--surface-card)] text-xs font-bold text-[var(--indigo-ink)] tabular-nums">
                    12 questions · ~7 min
                  </span>
                  <h3 className="text-lg font-semibold text-[var(--ink-primary)]">
                    Full Skill Benchmark
                  </h3>
                  <p className="text-sm text-[var(--ink-secondary)] leading-relaxed">
                    Deeper multi-scenario check across Python, stats, ML, and neural nets.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => startAssessment('full')}
                  className="m3-btn-tactile w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-display font-medium rounded-[var(--radius-md)] bg-[var(--accent-primary)] text-[var(--ink-inverse)] hover:bg-[var(--accent-hover)] whitespace-nowrap min-h-[44px]"
                >
                  <span>Start Full Benchmark</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 m3-card p-6 space-y-4">
            <div>
              <h2 className="text-base font-semibold text-[var(--ink-primary)]">
                Your Current World Levels
              </h2>
              <p className="text-xs font-semibold text-[var(--ink-muted)] mt-0.5">
                {state.lastAssessmentDate
                  ? `Last checked on ${state.lastAssessmentDate}`
                  : 'Fresh start — take a Quick Skill Pulse anytime to map your baseline'}
              </p>
            </div>

            <div className="space-y-3">
              {TRACKS.map((track) => {
                const theme = TRACK_THEMES[track.id];
                const score = state.skillScores[track.id] ?? 0;
                return (
                  <div key={track.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-bold text-[var(--ink-primary)]">{track.title}</span>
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
          className="max-w-3xl m3-card overflow-hidden"
        >
          <div className="px-6 py-4 bg-[var(--surface-canvas)] border-b border-[var(--border-hairline)] flex items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold tabular-nums">
              <span className="px-2.5 py-1 rounded-[var(--radius-sm)] bg-[var(--indigo-container)] text-[var(--indigo-ink)]">
                Question {currentIndex + 1} of {activeQuestions.length}
              </span>
              <span className="text-[var(--ink-secondary)]">
                {getTrackById(currentQuestion.trackId)?.title} · {currentQuestion.difficulty}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setMode('idle')}
              className="text-xs font-bold text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] px-2.5 py-1 rounded-[var(--radius-sm)] hover:bg-[var(--surface-subtle)]"
            >
              Exit
            </button>
          </div>

          {/* Animated Material progress bar */}
          <div className="h-2 w-full bg-[var(--surface-subtle)]">
            <motion.div
              className="h-full bg-[var(--accent-primary)] rounded-r-full"
              initial={false}
              animate={{ width: `${((currentIndex + 1) / activeQuestions.length) * 100}%` }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            />
          </div>

          <div className="p-6 sm:p-8 space-y-6">
            <h2 className="text-lg sm:text-xl font-semibold text-[var(--ink-primary)] leading-snug">
              <InlineCodeText text={currentQuestion.question} />
            </h2>

            {currentQuestion.codeSnippet && (
              <pre className="rounded-[var(--radius-md)] bg-[var(--surface-code)] text-[var(--ink-inverse)] p-4 text-xs font-mono overflow-x-auto leading-relaxed">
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
                    className={`w-full text-left px-4 py-3.5 rounded-[var(--radius-md)] border-2 text-sm transition-colors min-h-[48px] ${
                      isSelected
                        ? 'border-[var(--accent-primary)] bg-[var(--indigo-container)] text-[var(--ink-primary)] font-bold'
                        : 'border-[var(--border-hairline)] bg-[var(--surface-card)] text-[var(--ink-primary)] hover:border-[var(--accent-border)] hover:bg-[var(--surface-canvas)]'
                    }`}
                  >
                    <InlineCodeText text={opt} />
                  </motion.button>
                );
              })}
            </div>

            {selectedOption !== undefined && (
              <motion.div
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                className={`p-4 rounded-[var(--radius-md)] border flex items-start gap-2.5 text-sm ${
                  selectedOption === currentQuestion.correctIndex
                    ? 'bg-[var(--sage-container)] border-[var(--sage-border)] text-[var(--sage-ink)]'
                    : 'bg-[var(--sand-container)] border-[var(--sand-border)] text-[var(--sand-ink)]'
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
                      ? 'Nice! '
                      : 'Good takeaway: '}
                  </span>
                  <InlineCodeText text={currentQuestion.explanation} />
                </p>
              </motion.div>
            )}

            <div className="flex items-center justify-end pt-2">
              <button
                type="button"
                disabled={selectedOption === undefined}
                onClick={handleNext}
                className="m3-btn-tactile inline-flex items-center gap-2 px-5 py-2.5 text-sm font-display font-medium rounded-[var(--radius-md)] bg-[var(--accent-primary)] text-[var(--ink-inverse)] hover:bg-[var(--accent-hover)] disabled:opacity-45 disabled:cursor-not-allowed min-h-[44px]"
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
          <div className="m3-card p-6 sm:p-8 bg-[var(--sage-container)] border-2 border-[var(--sage-border)] flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-[var(--radius-sm)] bg-[var(--surface-card)] text-[var(--sage-ink)] text-xs font-bold tabular-nums">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Skill Pulse Complete · Overall Score {report.overallScore}%</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-semibold text-[var(--ink-primary)]">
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
                className="m3-btn-tactile inline-flex items-center gap-2 px-5 py-2.5 text-sm font-display font-medium rounded-[var(--radius-md)] bg-[var(--accent-primary)] text-[var(--ink-inverse)] hover:bg-[var(--accent-hover)] whitespace-nowrap min-h-[44px]"
              >
                <span>Open {getLessonById(report.recommendedLessonId)?.title}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onNavigateReview}
                className="m3-btn-tactile px-4 py-2.5 text-sm font-semibold rounded-[var(--radius-md)] border border-[var(--border-hairline)] bg-[var(--surface-card)] text-[var(--ink-primary)] hover:bg-[var(--surface-canvas)] whitespace-nowrap min-h-[44px]"
              >
                Practice Memory Deck
              </button>
              <button
                type="button"
                onClick={() => setMode('idle')}
                className="m3-btn-tactile inline-flex items-center gap-1.5 px-3 py-2.5 text-sm font-bold text-[var(--sage-ink)] hover:underline min-h-[44px]"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Retake</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="m3-card p-6 space-y-4">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-[var(--radius-sm)] bg-[var(--sage-container)] text-[var(--sage-primary)] flex items-center justify-center">
                  <Award className="w-4 h-4" />
                </div>
                <h3 className="text-base font-semibold text-[var(--ink-primary)]">
                  Your Strengths
                </h3>
              </div>
              {report.strengths.length > 0 ? (
                <ul className="divide-y divide-[var(--border-hairline)]">
                  {report.strengths.map((id) => (
                    <li
                      key={id}
                      className="py-2.5 flex items-center justify-between text-sm"
                    >
                      <span className="font-bold text-[var(--ink-primary)]">
                        {getTrackById(id)?.title}
                      </span>
                      <span className="font-mono tabular-nums font-bold px-2.5 py-0.5 rounded-[var(--radius-sm)] bg-[var(--sage-container)] text-[var(--sage-ink)]">
                        {report.domainScores[id]}%
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-[var(--ink-secondary)]">
                  Every journey starts somewhere! Jump into the recommended lesson above to light up your first strength badge.
                </p>
              )}
            </div>

            <div className="m3-card p-6 space-y-4">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-[var(--radius-sm)] bg-[var(--sand-container)] text-[var(--sand-primary)] flex items-center justify-center">
                  <TrendingUp className="w-4 h-4" />
                </div>
                <h3 className="text-base font-semibold text-[var(--ink-primary)]">
                  Best Growth Areas
                </h3>
              </div>
              {report.gaps.length > 0 ? (
                <ul className="divide-y divide-[var(--border-hairline)]">
                  {report.gaps.map((id) => (
                    <li
                      key={id}
                      className="py-2.5 flex items-center justify-between text-sm"
                    >
                      <span className="font-bold text-[var(--ink-primary)]">
                        {getTrackById(id)?.title}
                      </span>
                      <span className="font-mono tabular-nums font-bold px-2.5 py-0.5 rounded-[var(--radius-sm)] bg-[var(--sand-container)] text-[var(--sand-ink)]">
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

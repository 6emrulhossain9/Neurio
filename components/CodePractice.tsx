'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { CodingExercise } from '@/lib/types';
import { evaluatePythonExercise, EvaluationResult } from '@/lib/pythonEvaluator';
import {
  Play,
  RotateCcw,
  Lightbulb,
  CheckCircle2,
  XCircle,
  MessageSquare,
  Terminal,
  Sparkles,
} from 'lucide-react';
import { InlineCodeText } from './InlineCodeText';

interface CodePracticeProps {
  lessonId: string;
  exercise: CodingExercise;
  alreadyPassed: boolean;
  onPass: () => void;
  onCodeChange: (code: string) => void;
  onAskTutor: () => void;
}

export function CodePractice({
  lessonId,
  exercise,
  alreadyPassed,
  onPass,
  onCodeChange,
  onAskTutor,
}: CodePracticeProps) {
  const [code, setCode] = useState(exercise.starterCode);
  const [result, setResult] = useState<EvaluationResult | null>(null);
  const [showHint, setShowHint] = useState(false);

  useEffect(() => {
    onCodeChange(exercise.starterCode);
  }, [exercise.starterCode, onCodeChange]);

  const handleChange = (next: string) => {
    setCode(next);
    onCodeChange(next);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const target = e.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const updated = `${code.slice(0, start)}    ${code.slice(end)}`;
      handleChange(updated);
      requestAnimationFrame(() => {
        target.selectionStart = start + 4;
        target.selectionEnd = start + 4;
      });
    }
  };

  const runCode = () => {
    const evaluation = evaluatePythonExercise(code, exercise);
    setResult(evaluation);
    if (evaluation.passedAll) {
      onPass();
    }
  };

  return (
    <section
      aria-label="Interactive Python Exercise"
      data-lesson-id={lessonId}
      className="m3-card overflow-hidden"
    >
      <div className="px-6 py-4 bg-[var(--indigo-container)] border-b border-[var(--accent-border)] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-[var(--radius-sm)] bg-[var(--surface-card)] text-[var(--accent-primary)] flex items-center justify-center shrink-0 mt-0.5">
            <Terminal className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-[var(--ink-primary)]">
              Python Playground Challenge
            </h3>
            <p className="text-sm text-[var(--indigo-ink)] mt-0.5 max-w-[68ch]">
              <InlineCodeText text={exercise.prompt} />
            </p>
          </div>
        </div>
        {alreadyPassed && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-[var(--radius-sm)] bg-[var(--surface-card)] text-[var(--status-success)] text-xs font-bold border border-[var(--sage-border)]">
            <CheckCircle2 className="w-4 h-4" />
            <span>Passed</span>
          </span>
        )}
      </div>

      <div className="p-6 space-y-4">
        <div>
          <label htmlFor="python-editor" className="sr-only">
            Python code editor for {exercise.functionName}
          </label>
          <textarea
            id="python-editor"
            spellCheck={false}
            value={code}
            onChange={(e) => handleChange(e.target.value)}
            onKeyDown={handleKeyDown}
            rows={7}
            className="w-full font-mono text-sm leading-relaxed rounded-[var(--radius-md)] bg-[var(--surface-code)] text-[var(--ink-inverse)] p-4 border-2 border-[var(--border-hairline)] focus:outline-none focus:border-[var(--accent-primary)]"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={runCode}
              className="m3-btn-tactile inline-flex items-center gap-2 px-5 py-2.5 text-sm font-display font-medium rounded-[var(--radius-md)] bg-[var(--accent-primary)] text-[var(--ink-inverse)] hover:bg-[var(--accent-hover)] whitespace-nowrap min-h-[44px]"
            >
              <Play className="w-4 h-4" />
              <span>Run Tests</span>
            </button>

            <button
              type="button"
              onClick={() => setShowHint((prev) => !prev)}
              className="m3-btn-tactile inline-flex items-center gap-1.5 px-3.5 py-2.5 text-sm font-semibold rounded-[var(--radius-md)] border border-[var(--sand-border)] bg-[var(--sand-container)] text-[var(--sand-ink)] hover:opacity-90 whitespace-nowrap min-h-[44px]"
            >
              <Lightbulb className="w-4 h-4" />
              <span>{showHint ? 'Hide Hint' : 'Show Hint'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                handleChange(exercise.solutionCode);
                setResult(null);
              }}
              className="m3-btn-tactile px-3.5 py-2.5 text-sm font-semibold rounded-[var(--radius-md)] border border-[var(--border-hairline)] bg-[var(--surface-card)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-canvas)] whitespace-nowrap min-h-[44px]"
            >
              Load Solution
            </button>

            <button
              type="button"
              onClick={() => {
                handleChange(exercise.starterCode);
                setResult(null);
              }}
              aria-label="Reset starter code"
              className="m3-btn-tactile inline-flex items-center gap-1.5 px-3 py-2.5 text-sm font-semibold rounded-[var(--radius-md)] border border-[var(--border-hairline)] bg-[var(--surface-card)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] whitespace-nowrap min-h-[44px]"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reset</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onAskTutor}
            className="m3-btn-tactile inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-bold rounded-[var(--radius-md)] bg-[var(--indigo-container)] text-[var(--indigo-ink)] hover:bg-[var(--accent-border)] whitespace-nowrap min-h-[44px]"
          >
            <MessageSquare className="w-4 h-4" />
            <span>Ask Neurio Tutor</span>
          </button>
        </div>

        <AnimatePresence>
          {showHint && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              className="p-4 rounded-[var(--radius-md)] bg-[var(--sand-container)] border border-[var(--sand-border)] text-sm text-[var(--ink-primary)]"
            >
              <span className="font-bold text-[var(--sand-ink)]">Friendly Hint: </span>
              <InlineCodeText text={exercise.hint} />
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence mode="wait">
          {result && (
            <motion.div
              key={result.passedAll ? 'pass' : 'fail'}
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ type: 'spring', stiffness: 360, damping: 24 }}
              data-testid="exercise-feedback"
              className={`rounded-[var(--radius-md)] border-2 p-4 space-y-3 ${
                result.passedAll
                  ? 'bg-[var(--sage-container)] border-[var(--sage-border)]'
                  : 'bg-[var(--coral-container)] border-[var(--coral-border)]'
              }`}
            >
              <div className="flex items-start gap-2.5">
                {result.passedAll ? (
                  <Sparkles className="w-5 h-5 text-[var(--sage-primary)] shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="w-5 h-5 text-[var(--coral-primary)] shrink-0 mt-0.5" />
                )}
                <div>
                  <p
                    className={`text-sm font-display font-semibold ${
                      result.passedAll
                        ? 'text-[var(--sage-ink)]'
                        : 'text-[var(--coral-ink)]'
                    }`}
                  >
                    {result.passedAll ? 'Nice work! All tests passed!' : 'Almost there — give it another tweak'}
                  </p>
                  <p className="text-sm text-[var(--ink-primary)] mt-0.5">{result.feedback}</p>
                </div>
              </div>

              {result.results.length > 0 && (
                <div className="divide-y divide-[var(--border-hairline)] border border-[var(--border-hairline)] rounded-[var(--radius-sm)] bg-[var(--surface-card)]">
                  {result.results.map((tc) => (
                    <div
                      key={tc.id}
                      className="px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs font-mono"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        {tc.passed ? (
                          <CheckCircle2 className="w-4 h-4 text-[var(--status-success)] shrink-0" />
                        ) : (
                          <XCircle className="w-4 h-4 text-[var(--status-error)] shrink-0" />
                        )}
                        <span className="text-[var(--ink-primary)] truncate">{tc.label}</span>
                      </div>
                      <span className="text-[var(--ink-muted)] tabular-nums font-semibold">
                        {tc.passed ? 'Pass' : `Got ${tc.actual} · Expected ${tc.expected}`}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}

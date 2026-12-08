'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { CodingExercise } from '@/lib/types';
import { EvaluationResult } from '@/lib/pythonEvaluator';
import { evaluatePythonExerciseAsync } from '@/lib/pythonWorkerClient';
import {
  HairlineCheckDraw,
  HairlineCelebrationBurst,
} from './HairlinePrimitives';
import {
  Play,
  RotateCcw,
  Lightbulb,
  CheckCircle2,
  XCircle,
  MessageSquare,
  Terminal,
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
  const [running, setRunning] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const runSeqRef = useRef(0);

  useEffect(() => {
    onCodeChange(exercise.starterCode);
  }, [exercise.starterCode, onCodeChange]);

  const lineCount = useMemo(() => Math.max(7, code.split('\n').length), [code]);

  const handleChange = (next: string) => {
    setCode(next);
    onCodeChange(next);
  };

  const runCode = async () => {
    if (running) return;
    runSeqRef.current += 1;
    const seq = runSeqRef.current;
    setRunning(true);
    try {
      const evaluation = await evaluatePythonExerciseAsync(code, exercise);
      if (runSeqRef.current !== seq) return;
      setResult(evaluation);
      if (evaluation.passedAll) {
        onPass();
      }
    } finally {
      if (runSeqRef.current === seq) {
        setRunning(false);
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      void runCode();
      return;
    }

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

  return (
    <section
      aria-label="Interactive Python Exercise"
      data-lesson-id={lessonId}
      className="riso-sheet overflow-hidden"
    >
      <div className="px-6 py-4 bg-[var(--indigo-container)] border-b-[1.5px] border-[var(--border-ink)] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-[var(--radius-sm)] bg-[var(--surface-card)] border-[1.5px] border-[var(--border-ink)] text-[var(--accent-primary)] flex items-center justify-center shrink-0 mt-0.5">
            <Terminal className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-lg font-display font-extrabold text-[var(--ink-primary)]">
              03. Python Playground Challenge
            </h3>
            <p className="text-sm text-[var(--indigo-ink)] mt-0.5 max-w-[68ch]">
              <InlineCodeText text={exercise.prompt} />
            </p>
          </div>
        </div>
        {alreadyPassed && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-[var(--radius-sm)] bg-[var(--sage-primary)] text-[var(--ink-inverse)] border-[1.5px] border-[var(--border-ink)] font-mono text-xs font-bold">
            <HairlineCheckDraw className="w-4 h-4" />
            <span>Passed</span>
          </span>
        )}
      </div>

      <div className="p-6 space-y-4">
        {/* Carbon-ink lithography code editor with synced line-number gutter */}
        <div className="rounded-[var(--radius-md)] bg-[var(--surface-code)] border-[1.5px] border-[var(--border-ink)] focus-within:ring-2 focus-within:ring-[var(--accent-primary)] overflow-hidden transition-all">
          <div className="px-4 py-2 border-b border-white/10 flex items-center justify-between text-[11px] font-mono text-white/65">
            <span>{exercise.functionName}.py</span>
            <span>Tab indents · ⌘/Ctrl + Enter runs tests</span>
          </div>
          <div className="flex items-stretch">
            <div
              aria-hidden="true"
              className="select-none py-4 pl-3.5 pr-3 text-right font-mono text-sm leading-relaxed text-white/35 border-r border-white/10 bg-black/15 tabular-nums shrink-0"
            >
              {Array.from({ length: lineCount }, (_, i) => (
                <div key={i}>{i + 1}</div>
              ))}
            </div>
            <label htmlFor="python-editor" className="sr-only">
              Python code editor for {exercise.functionName}
            </label>
            <textarea
              id="python-editor"
              spellCheck={false}
              value={code}
              onChange={(e) => handleChange(e.target.value)}
              onKeyDown={handleKeyDown}
              rows={lineCount}
              className="flex-1 w-full font-mono text-sm leading-relaxed bg-transparent text-[var(--ink-inverse)] p-4 focus:outline-none resize-y"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={running}
              onClick={() => void runCode()}
              className="riso-btn riso-btn-ink inline-flex items-center gap-2 px-5 py-2.5 text-sm font-display font-bold rounded-[var(--radius-md)] bg-[var(--accent-primary)] text-[var(--ink-inverse)] hover:bg-[var(--accent-hover)] disabled:opacity-60 disabled:cursor-wait whitespace-nowrap min-h-[44px]"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{running ? 'Running…' : 'Run Tests'}</span>
              <kbd className="ml-0.5 px-1.5 py-0.5 text-[10px] font-mono rounded bg-white/20 text-white">
                ⌘↵
              </kbd>
            </button>

            <button
              type="button"
              onClick={() => setShowHint((prev) => !prev)}
              className="riso-btn inline-flex items-center gap-1.5 px-3.5 py-2.5 text-sm font-bold rounded-[var(--radius-md)] border-[1.5px] border-[var(--border-ink)] bg-[var(--sand-container)] text-[var(--sand-ink)] hover:bg-[#f2e2b8] whitespace-nowrap min-h-[44px]"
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
              className="riso-btn px-3.5 py-2.5 text-sm font-bold rounded-[var(--radius-md)] border-[1.5px] border-[var(--border-ink)] bg-[var(--surface-card)] text-[var(--ink-primary)] hover:bg-[var(--surface-canvas)] whitespace-nowrap min-h-[44px]"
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
              className="riso-btn inline-flex items-center gap-1.5 px-3 py-2.5 text-sm font-bold rounded-[var(--radius-md)] border-[1.5px] border-[var(--border-ink)] bg-[var(--surface-card)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] whitespace-nowrap min-h-[44px]"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reset</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onAskTutor}
            className="riso-btn inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-bold rounded-[var(--radius-md)] border-[1.5px] border-[var(--border-ink)] bg-[var(--indigo-container)] text-[var(--indigo-ink)] hover:bg-[#d5e0fa] whitespace-nowrap min-h-[44px]"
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
                  <span className="text-[var(--sage-primary)] shrink-0 mt-0.5 inline-flex items-center">
                    <HairlineCelebrationBurst active={result.passedAll} />
                    <HairlineCheckDraw className="w-5 h-5" />
                  </span>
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
                    {result.passedAll
                      ? 'Nice work! All tests passed!'
                      : 'Almost there — give it another tweak'}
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

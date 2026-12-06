'use client';

import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { LearningState, ReviewQuality } from '@/lib/types';
import { getDueCards, getTodayIso, previewIntervals } from '@/lib/spacedRepetition';
import { getTrackById } from '@/lib/curriculum';
import { TRACK_THEMES } from '@/lib/trackTheme';
import { Eye, CheckCircle2, ArrowRight, Layers, Sparkles } from 'lucide-react';
import { InlineCodeText } from './InlineCodeText';

interface ReviewViewProps {
  state: LearningState;
  onRateCard: (cardId: string, quality: ReviewQuality) => void;
  onOpenLesson: (lessonId: string) => void;
}

export function ReviewView({ state, onRateCard, onOpenLesson }: ReviewViewProps) {
  const todayIso = getTodayIso();
  const dueCards = getDueCards(state.reviewCards, todayIso, state.skillScores);
  const [practiceAllMode, setPracticeAllMode] = useState(false);
  const [practiceIdx, setPracticeIdx] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [reviewedCount, setReviewedCount] = useState(0);

  const activeCard = practiceAllMode
    ? state.reviewCards[practiceIdx % state.reviewCards.length]
    : dueCards[0];

  const handleRate = (quality: ReviewQuality) => {
    if (!activeCard) return;
    onRateCard(activeCard.id, quality);
    setRevealed(false);
    setReviewedCount((c) => c + 1);
    if (practiceAllMode) {
      setPracticeIdx((i) => (i + 1) % state.reviewCards.length);
    }
  };

  const intervals = activeCard ? previewIntervals(activeCard, todayIso) : null;
  const activeTheme = activeCard ? TRACK_THEMES[activeCard.trackId] : null;

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-[var(--radius-sm)] bg-[var(--sand-container)] text-[var(--sand-ink)] text-xs font-bold">
            <Layers className="w-3.5 h-3.5" />
            <span>Spaced Repetition · Smart Recall</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--ink-primary)]">
            Memory Deck
          </h1>
          <p className="text-[15px] text-[var(--ink-secondary)] max-w-[65ch]">
            Flip cards in 2 minutes a day to keep Python and ML concepts effortlessly fresh. Tricky ideas return sooner; easy ones space out.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-xs font-bold tabular-nums shrink-0">
          <span
            data-testid="review-due-count"
            className="px-3 py-1.5 rounded-[var(--radius-md)] bg-[var(--coral-container)] text-[var(--coral-ink)]"
          >
            Due today: {dueCards.length}
          </span>
          <span className="px-3 py-1.5 rounded-[var(--radius-md)] bg-[var(--sage-container)] text-[var(--sage-ink)]">
            Reviewed now: {reviewedCount}
          </span>
        </div>
      </div>

      {!activeCard ? (
        <div className="max-w-2xl m3-card p-8 bg-[var(--sage-container)] border-2 border-[var(--sage-border)] space-y-4">
          <div className="flex items-center gap-2.5 text-[var(--sage-ink)]">
            <Sparkles className="w-6 h-6 text-[var(--sage-primary)]" />
            <h2 className="text-xl font-semibold text-[var(--ink-primary)]">
              Deck clear for today!
            </h2>
          </div>
          <p className="text-sm text-[var(--ink-secondary)] max-w-[58ch]">
            Every due card is scheduled right when your brain will need a quick nudge. Want an extra round right now?
          </p>
          <button
            type="button"
            onClick={() => {
              setPracticeAllMode(true);
              setPracticeIdx(0);
              setRevealed(false);
            }}
            className="m3-btn-tactile px-5 py-2.5 text-sm font-display font-medium rounded-[var(--radius-md)] bg-[var(--accent-primary)] text-[var(--ink-inverse)] hover:bg-[var(--accent-hover)] min-h-[44px]"
          >
            Practice Full Deck ({state.reviewCards.length} cards)
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <AnimatePresence mode="wait">
            <motion.section
              key={activeCard.id}
              initial={{ opacity: 0, y: 8, scale: 0.99 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.99 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              aria-label="Active review flashcard"
              className="lg:col-span-8 m3-card overflow-hidden"
            >
              <div
                className="px-6 py-4 border-b flex flex-wrap items-center justify-between gap-3"
                style={{
                  backgroundColor: activeTheme?.surfaceBg,
                  borderColor: activeTheme?.surfaceBorder,
                }}
              >
                <div className="flex flex-wrap items-center gap-2 text-xs font-bold tabular-nums">
                  <span
                    className="px-2.5 py-0.5 rounded-[var(--radius-sm)] bg-[var(--surface-card)]"
                    style={{ color: activeTheme?.inkColor }}
                  >
                    {getTrackById(activeCard.trackId)?.title}
                  </span>
                  <span className="text-[var(--ink-secondary)]">
                    {activeCard.repetitions === 0
                      ? 'Fresh card'
                      : `${activeCard.repetitions} review${activeCard.repetitions === 1 ? '' : 's'}`}
                  </span>
                  <span aria-hidden="true" className="text-[var(--ink-muted)]">·</span>
                  <span className="text-[var(--ink-secondary)]">
                    Ease {activeCard.easeFactor.toFixed(2)}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenLesson(activeCard.lessonId)}
                  className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-[var(--radius-sm)] bg-[var(--surface-card)] text-[var(--accent-primary)] hover:underline"
                >
                  <span>Open lesson</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="p-6 sm:p-8 space-y-6">
                <div className="space-y-4">
                  <p className="text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                    Recall Prompt
                  </p>
                  <h2
                    data-testid="review-card-prompt"
                    className="text-xl sm:text-2xl font-semibold text-[var(--ink-primary)] leading-snug"
                  >
                    <InlineCodeText text={activeCard.prompt} />
                  </h2>

                  {activeCard.codeSnippet && (
                    <pre className="rounded-[var(--radius-md)] bg-[var(--surface-code)] text-[var(--ink-inverse)] p-4 text-xs font-mono overflow-x-auto leading-relaxed">
                      <code>{activeCard.codeSnippet}</code>
                    </pre>
                  )}
                </div>

                {!revealed ? (
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => setRevealed(true)}
                      className="m3-btn-tactile inline-flex items-center gap-2 px-6 py-3 text-sm font-display font-medium rounded-[var(--radius-md)] bg-[var(--accent-primary)] text-[var(--ink-inverse)] hover:bg-[var(--accent-hover)] min-h-[46px]"
                    >
                      <Eye className="w-4 h-4" />
                      <span>Flip to Reveal Answer</span>
                    </button>
                  </div>
                ) : (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                    className="space-y-6 pt-5 border-t border-[var(--border-hairline)]"
                  >
                    <div className="p-5 rounded-[var(--radius-md)] bg-[var(--surface-canvas)] border border-[var(--border-hairline)] space-y-2">
                      <p className="text-xs font-bold uppercase tracking-wider text-[var(--sage-ink)]">
                        Answer
                      </p>
                      <p className="text-[15px] leading-relaxed text-[var(--ink-primary)] max-w-[65ch]">
                        <InlineCodeText text={activeCard.answer} />
                      </p>
                    </div>

                    {intervals && (
                      <div className="space-y-2.5">
                        <p className="text-xs font-bold text-[var(--ink-muted)]">
                          How did that feel?
                        </p>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                          {(
                            [
                              {
                                q: 1 as ReviewQuality,
                                label: 'Again',
                                sub: intervals[1],
                                styleClass:
                                  'border-[var(--coral-border)] bg-[var(--coral-container)] text-[var(--coral-ink)] hover:border-[var(--coral-primary)]',
                              },
                              {
                                q: 2 as ReviewQuality,
                                label: 'Hard',
                                sub: intervals[2],
                                styleClass:
                                  'border-[var(--sand-border)] bg-[var(--sand-container)] text-[var(--sand-ink)] hover:border-[var(--sand-primary)]',
                              },
                              {
                                q: 3 as ReviewQuality,
                                label: 'Good',
                                sub: intervals[3],
                                styleClass:
                                  'border-[var(--accent-border)] bg-[var(--indigo-container)] text-[var(--indigo-ink)] hover:border-[var(--accent-primary)]',
                              },
                              {
                                q: 4 as ReviewQuality,
                                label: 'Easy',
                                sub: intervals[4],
                                styleClass:
                                  'border-[var(--sage-border)] bg-[var(--sage-container)] text-[var(--sage-ink)] hover:border-[var(--sage-primary)]',
                              },
                            ] as const
                          ).map((btn) => (
                            <motion.button
                              key={btn.q}
                              type="button"
                              whileTap={{ scale: 0.96 }}
                              onClick={() => handleRate(btn.q)}
                              className={`px-3 py-3 rounded-[var(--radius-md)] border-2 text-center transition-colors min-h-[56px] ${btn.styleClass}`}
                            >
                              <span className="block text-sm font-display font-semibold">
                                {btn.label}
                              </span>
                              <span className="block text-[11px] font-mono opacity-85 mt-0.5 tabular-nums">
                                {btn.sub}
                              </span>
                            </motion.button>
                          ))}
                        </div>
                      </div>
                    )}
                  </motion.div>
                )}
              </div>
            </motion.section>
          </AnimatePresence>

          <aside className="lg:col-span-4 m3-card p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-[var(--ink-primary)]">
                Deck Overview
              </h3>
              <span className="text-xs font-mono font-bold text-[var(--ink-muted)]">
                {state.reviewCards.length} cards
              </span>
            </div>
            <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">
              Cards from your newest or trickiest worlds automatically float to the top of your queue.
            </p>
            <ul className="divide-y divide-[var(--border-hairline)] max-h-80 overflow-y-auto">
              {state.reviewCards.map((c) => {
                const isDue = c.dueDateIso <= todayIso;
                return (
                  <li
                    key={c.id}
                    className="py-2.5 flex items-center justify-between gap-2 text-xs"
                  >
                    <span className="text-[var(--ink-primary)] font-semibold truncate">
                      {getTrackById(c.trackId)?.shortTitle}: {c.prompt}
                    </span>
                    <span
                      className={`font-mono tabular-nums shrink-0 px-2 py-0.5 rounded-[var(--radius-sm)] font-bold ${
                        isDue
                          ? 'bg-[var(--coral-container)] text-[var(--coral-ink)]'
                          : 'bg-[var(--sage-container)] text-[var(--sage-ink)]'
                      }`}
                    >
                      {isDue ? 'Due' : (
                        <span className="inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>{c.dueDateIso.slice(5)}</span>
                        </span>
                      )}
                    </span>
                  </li>
                );
              })}
            </ul>
          </aside>
        </div>
      )}
    </div>
  );
}
